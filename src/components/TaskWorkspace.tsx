import { useCallback, useMemo, useState } from 'react';
import type {
  ListTaskStats,
  Task,
  TaskList,
  WorkspaceView,
} from '../types/todo';
import { SummaryCards } from './SummaryCards';
import { OverviewPanel } from './OverviewPanel';
import { TaskListView } from './TaskListView';
import { ConfirmDialog } from './ConfirmDialog';
import { Toast, type ToastMessage } from './Toast';

interface TaskWorkspaceProps {
  lists: TaskList[];
  tasks: Task[];
  statsByList: Record<string, ListTaskStats>;
  activeView: WorkspaceView;
  isLoadingData: boolean;
  onSelectView: (view: WorkspaceView) => void;
  onCreateList: (name: string) => Promise<void>;
  onRenameList: (listId: string, name: string) => Promise<void>;
  onDeleteList: (listId: string) => Promise<void>;
  onCreateTask: (listId: string, description: string) => Promise<void>;
  onUpdateTaskDescription: (taskId: string, description: string) => Promise<void>;
  onToggleTaskCompletion: (taskId: string, nextCompleted: boolean) => Promise<void>;
  onDeleteTask: (taskId: string) => Promise<void>;
  onClearCompleted: (taskIds: string[]) => Promise<number>;
}

export function TaskWorkspace({
  lists,
  tasks,
  statsByList,
  activeView,
  isLoadingData,
  onSelectView,
  onCreateList,
  onRenameList,
  onDeleteList,
  onCreateTask,
  onUpdateTaskDescription,
  onToggleTaskCompletion,
  onDeleteTask,
  onClearCompleted,
}: TaskWorkspaceProps) {
  const [togglingTaskId, setTogglingTaskId] = useState<string | null>(null);
  const [confirmDeleteList, setConfirmDeleteList] = useState<TaskList | null>(null);
  const [confirmDeleteTask, setConfirmDeleteTask] = useState<Task | null>(null);
  const [confirmClearCompleted, setConfirmClearCompleted] = useState<{
    tasks: Task[];
    scopeLabel: string;
  } | null>(null);
  const [isConfirmSubmitting, setIsConfirmSubmitting] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const showToast = useCallback(
    (
      message: string,
      options?: { tone?: 'success' | 'info'; actionLabel?: string; onAction?: () => void },
    ) => {
      setToast({
        id: Date.now() + Math.floor(Math.random() * 1000),
        message,
        tone: options?.tone ?? 'success',
        actionLabel: options?.actionLabel,
        onAction: options?.onAction,
      });
    },
    [],
  );

  const totalOpenTasks = useMemo(
    () => tasks.filter((t) => !t.completed).length,
    [tasks],
  );
  const totalCompletedTasks = tasks.length - totalOpenTasks;

  const activeList = useMemo(() => {
    if (activeView.type !== 'list') return null;
    return lists.find((l) => l.id === activeView.listId) ?? null;
  }, [activeView, lists]);

  const handleCreateList = async (name: string) => {
    setActionError(null);
    await onCreateList(name);
    showToast(`Created list "${name.trim()}"`);
  };

  const handleRenameList = async (listId: string, name: string) => {
    setActionError(null);
    await onRenameList(listId, name);
    showToast(`Renamed list to "${name.trim()}"`);
  };

  const handleCreateTask = async (listId: string, description: string) => {
    setActionError(null);
    await onCreateTask(listId, description);
    showToast('Task added');
  };

  const handleUpdateTaskDescription = async (
    taskId: string,
    description: string,
  ) => {
    setActionError(null);
    await onUpdateTaskDescription(taskId, description);
    showToast('Task updated');
  };

  const handleToggleTaskCompletion = async (task: Task) => {
    setActionError(null);
    setTogglingTaskId(task.id);
    const nextCompleted = !task.completed;
    try {
      await onToggleTaskCompletion(task.id, nextCompleted);
      showToast(nextCompleted ? 'Task marked completed' : 'Task reopened', {
        actionLabel: 'Undo',
        onAction: () => {
          void onToggleTaskCompletion(task.id, !nextCompleted).catch((err) => {
            setActionError(
              err instanceof Error ? err.message : 'Unable to undo change.',
            );
          });
        },
      });
    } catch (error) {
      setActionError(
        error instanceof Error ? error.message : 'Unable to update task status.',
      );
    } finally {
      setTogglingTaskId(null);
    }
  };

  const handleConfirmDeleteList = async () => {
    if (!confirmDeleteList) return;
    setIsConfirmSubmitting(true);
    setActionError(null);
    const deletedName = confirmDeleteList.name;
    try {
      await onDeleteList(confirmDeleteList.id);
      setConfirmDeleteList(null);
      showToast(`Deleted list "${deletedName}"`, { tone: 'info' });
    } catch (error) {
      setActionError(
        error instanceof Error ? error.message : 'Unable to delete list.',
      );
      setConfirmDeleteList(null);
    } finally {
      setIsConfirmSubmitting(false);
    }
  };

  const handleConfirmDeleteTask = async () => {
    if (!confirmDeleteTask) return;
    setIsConfirmSubmitting(true);
    setActionError(null);
    try {
      await onDeleteTask(confirmDeleteTask.id);
      setConfirmDeleteTask(null);
      showToast('Task deleted', { tone: 'info' });
    } catch (error) {
      setActionError(
        error instanceof Error ? error.message : 'Unable to delete task.',
      );
      setConfirmDeleteTask(null);
    } finally {
      setIsConfirmSubmitting(false);
    }
  };

  const handleConfirmClearCompleted = async () => {
    if (!confirmClearCompleted) return;
    setIsConfirmSubmitting(true);
    setActionError(null);
    try {
      const removed = await onClearCompleted(
        confirmClearCompleted.tasks.map((t) => t.id),
      );
      setConfirmClearCompleted(null);
      showToast(
        `Cleared ${removed} completed ${removed === 1 ? 'task' : 'tasks'}`,
        { tone: 'info' },
      );
    } catch (error) {
      setActionError(
        error instanceof Error ? error.message : 'Unable to clear completed tasks.',
      );
      setConfirmClearCompleted(null);
    } finally {
      setIsConfirmSubmitting(false);
    }
  };

  if (isLoadingData) {
    return (
      <div className="space-y-6" aria-busy="true" aria-label="Loading workspace">
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((idx) => (
            <div
              key={idx}
              className="h-[116px] bg-white border border-slate-200 rounded-xl p-5 animate-pulse"
            >
              <div className="h-4 w-24 bg-slate-200 rounded mb-4" />
              <div className="h-7 w-14 bg-slate-200 rounded" />
            </div>
          ))}
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4 animate-pulse">
          <div className="h-6 w-48 bg-slate-200 rounded" />
          <div className="h-11 w-full bg-slate-100 rounded-lg" />
          <div className="h-11 w-full bg-slate-100 rounded-lg" />
          <div className="h-11 w-full bg-slate-100 rounded-lg" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <SummaryCards
        totalLists={lists.length}
        openTasks={totalOpenTasks}
        completedTasks={totalCompletedTasks}
        onNavigate={onSelectView}
      />

      {actionError && (
        <div
          role="alert"
          className="p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-800 flex items-center justify-between gap-4"
        >
          <span>{actionError}</span>
          <button
            type="button"
            onClick={() => setActionError(null)}
            className="text-xs font-medium text-red-700 hover:underline whitespace-nowrap shrink-0"
          >
            Dismiss
          </button>
        </div>
      )}

      {activeView.type === 'overview' ? (
        <OverviewPanel
          lists={lists}
          statsByList={statsByList}
          onSelectView={onSelectView}
          onCreateList={handleCreateList}
          onRenameList={handleRenameList}
          onRequestDeleteList={setConfirmDeleteList}
        />
      ) : activeView.type === 'all-tasks' ? (
        <TaskListView
          mode="all-tasks"
          activeList={null}
          lists={lists}
          tasks={tasks}
          initialFilter={activeView.initialFilter}
          togglingTaskId={togglingTaskId}
          onSelectList={(listId) => onSelectView({ type: 'list', listId })}
          onGoToOverview={() => onSelectView({ type: 'overview' })}
          onRenameList={handleRenameList}
          onRequestDeleteList={setConfirmDeleteList}
          onCreateTask={handleCreateTask}
          onUpdateTaskDescription={handleUpdateTaskDescription}
          onToggleTaskCompletion={handleToggleTaskCompletion}
          onRequestDeleteTask={setConfirmDeleteTask}
          onRequestClearCompleted={(tasksToClear, scopeLabel) =>
            setConfirmClearCompleted({ tasks: tasksToClear, scopeLabel })
          }
        />
      ) : activeList ? (
        <TaskListView
          mode="single-list"
          activeList={activeList}
          lists={lists}
          tasks={tasks}
          togglingTaskId={togglingTaskId}
          onSelectList={(listId) => onSelectView({ type: 'list', listId })}
          onGoToOverview={() => onSelectView({ type: 'overview' })}
          onRenameList={handleRenameList}
          onRequestDeleteList={setConfirmDeleteList}
          onCreateTask={handleCreateTask}
          onUpdateTaskDescription={handleUpdateTaskDescription}
          onToggleTaskCompletion={handleToggleTaskCompletion}
          onRequestDeleteTask={setConfirmDeleteTask}
          onRequestClearCompleted={(tasksToClear, scopeLabel) =>
            setConfirmClearCompleted({ tasks: tasksToClear, scopeLabel })
          }
        />
      ) : (
        <OverviewPanel
          lists={lists}
          statsByList={statsByList}
          onSelectView={onSelectView}
          onCreateList={handleCreateList}
          onRenameList={handleRenameList}
          onRequestDeleteList={setConfirmDeleteList}
        />
      )}

      <ConfirmDialog
        open={Boolean(confirmDeleteList)}
        title="Delete task list"
        description={
          confirmDeleteList
            ? `Are you sure you want to delete "${confirmDeleteList.name}"? All tasks inside this list will also be permanently deleted.`
            : ''
        }
        confirmLabel="Delete list"
        pendingLabel="Deleting..."
        isSubmitting={isConfirmSubmitting}
        onConfirm={() => void handleConfirmDeleteList()}
        onCancel={() => setConfirmDeleteList(null)}
      />

      <ConfirmDialog
        open={Boolean(confirmDeleteTask)}
        title="Delete task"
        description={
          confirmDeleteTask
            ? `Are you sure you want to permanently delete "${confirmDeleteTask.description}"?`
            : ''
        }
        confirmLabel="Delete task"
        pendingLabel="Deleting..."
        isSubmitting={isConfirmSubmitting}
        onConfirm={() => void handleConfirmDeleteTask()}
        onCancel={() => setConfirmDeleteTask(null)}
      />

      <ConfirmDialog
        open={Boolean(confirmClearCompleted)}
        title="Clear completed tasks"
        description={
          confirmClearCompleted
            ? `Permanently delete ${confirmClearCompleted.tasks.length} completed ${
                confirmClearCompleted.tasks.length === 1 ? 'task' : 'tasks'
              } from ${confirmClearCompleted.scopeLabel}?`
            : ''
        }
        confirmLabel="Clear completed"
        pendingLabel="Clearing..."
        isSubmitting={isConfirmSubmitting}
        onConfirm={() => void handleConfirmClearCompleted()}
        onCancel={() => setConfirmClearCompleted(null)}
      />

      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}
