import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Check,
  Edit3,
  FolderPlus,
  Loader2,
  Plus,
  RotateCcw,
  Search,
  Trash2,
} from 'lucide-react';
import {
  MAX_LIST_NAME_LENGTH,
  MAX_TASK_DESCRIPTION_LENGTH,
  type Task,
  type TaskList,
  type TaskStatusFilter,
  type WorkspaceView,
} from '../types/todo';
import { validateListName, validateTaskDescription } from '../lib/authErrors';
import { SummaryCards } from './SummaryCards';
import { ConfirmDialog } from './ConfirmDialog';

interface TaskWorkspaceProps {
  lists: TaskList[];
  tasks: Task[];
  openCountByList: Record<string, number>;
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
}

export function TaskWorkspace({
  lists,
  tasks,
  openCountByList,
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
}: TaskWorkspaceProps) {
  // Overview quick-create list state
  const [overviewListName, setOverviewListName] = useState('');
  const [overviewListError, setOverviewListError] = useState<string | null>(null);
  const [isCreatingOverviewList, setIsCreatingOverviewList] = useState(false);

  // List rename state
  const [isRenamingList, setIsRenamingList] = useState(false);
  const [renameListValue, setRenameListValue] = useState('');
  const [renameListError, setRenameListError] = useState<string | null>(null);
  const [isSavingRename, setIsSavingRename] = useState(false);

  // Add task state
  const [newTaskDesc, setNewTaskDesc] = useState('');
  const [newTaskError, setNewTaskError] = useState<string | null>(null);
  const [isAddingTask, setIsAddingTask] = useState(false);

  // Task filter & search state
  const [statusFilter, setStatusFilter] = useState<TaskStatusFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Inline task edit state
  const [editingTaskId, setEditingTaskId] = useState<string | null>(null);
  const [editingTaskValue, setEditingTaskValue] = useState('');
  const [editingTaskError, setEditingTaskError] = useState<string | null>(null);
  const [savingTaskId, setSavingTaskId] = useState<string | null>(null);
  const [togglingTaskId, setTogglingTaskId] = useState<string | null>(null);

  // Confirmation dialog state
  const [confirmDeleteList, setConfirmDeleteList] = useState<TaskList | null>(null);
  const [confirmDeleteTask, setConfirmDeleteTask] = useState<Task | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // Action error banner (for explicit inline mutations)
  const [actionError, setActionError] = useState<string | null>(null);

  const totalOpenTasks = useMemo(
    () => tasks.filter((t) => !t.completed).length,
    [tasks],
  );
  const totalCompletedTasks = tasks.length - totalOpenTasks;

  const activeList = useMemo(() => {
    if (activeView.type !== 'list') return null;
    return lists.find((l) => l.id === activeView.listId) ?? null;
  }, [activeView, lists]);

  const activeListId = activeList?.id ?? null;
  useEffect(() => {
    setIsRenamingList(false);
    setRenameListError(null);
    setEditingTaskId(null);
    setEditingTaskError(null);
    setNewTaskDesc('');
    setNewTaskError(null);
    setSearchQuery('');
    setStatusFilter('all');
    setActionError(null);
  }, [activeListId]);

  const listTasks = useMemo(() => {
    if (!activeList) return [];
    return tasks.filter((t) => t.listId === activeList.id);
  }, [activeList, tasks]);

  const listOpenCount = useMemo(
    () => listTasks.filter((t) => !t.completed).length,
    [listTasks],
  );
  const listCompletedCount = listTasks.length - listOpenCount;

  const filteredListTasks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return listTasks.filter((task) => {
      if (statusFilter === 'open' && task.completed) return false;
      if (statusFilter === 'completed' && !task.completed) return false;
      if (q && !task.description.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [listTasks, statusFilter, searchQuery]);

  const handleOverviewCreateList = async (event: React.FormEvent) => {
    event.preventDefault();
    setOverviewListError(null);
    const err = validateListName(overviewListName);
    if (err) {
      setOverviewListError(err);
      return;
    }

    setIsCreatingOverviewList(true);
    try {
      await onCreateList(overviewListName);
      setOverviewListName('');
    } catch (error) {
      setOverviewListError(
        error instanceof Error ? error.message : 'Unable to create list.',
      );
    } finally {
      setIsCreatingOverviewList(false);
    }
  };

  const startRenameList = () => {
    if (!activeList) return;
    setRenameListValue(activeList.name);
    setRenameListError(null);
    setIsRenamingList(true);
  };

  const handleRenameSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!activeList) return;
    setRenameListError(null);

    const err = validateListName(renameListValue);
    if (err) {
      setRenameListError(err);
      return;
    }
    if (renameListValue.trim() === activeList.name) {
      setIsRenamingList(false);
      return;
    }

    setIsSavingRename(true);
    try {
      await onRenameList(activeList.id, renameListValue);
      setIsRenamingList(false);
    } catch (error) {
      setRenameListError(
        error instanceof Error ? error.message : 'Unable to rename list.',
      );
    } finally {
      setIsSavingRename(false);
    }
  };

  const handleAddTaskSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!activeList) return;
    setNewTaskError(null);
    setActionError(null);

    const err = validateTaskDescription(newTaskDesc);
    if (err) {
      setNewTaskError(err);
      return;
    }

    setIsAddingTask(true);
    try {
      await onCreateTask(activeList.id, newTaskDesc);
      setNewTaskDesc('');
    } catch (error) {
      setNewTaskError(
        error instanceof Error ? error.message : 'Unable to add task.',
      );
    } finally {
      setIsAddingTask(false);
    }
  };

  const startEditTask = (task: Task) => {
    setEditingTaskId(task.id);
    setEditingTaskValue(task.description);
    setEditingTaskError(null);
  };

  const handleSaveTaskEdit = async (task: Task) => {
    setEditingTaskError(null);
    const err = validateTaskDescription(editingTaskValue);
    if (err) {
      setEditingTaskError(err);
      return;
    }
    if (editingTaskValue.trim() === task.description) {
      setEditingTaskId(null);
      return;
    }

    setSavingTaskId(task.id);
    try {
      await onUpdateTaskDescription(task.id, editingTaskValue);
      setEditingTaskId(null);
    } catch (error) {
      setEditingTaskError(
        error instanceof Error ? error.message : 'Unable to update task.',
      );
    } finally {
      setSavingTaskId(null);
    }
  };

  const handleToggleComplete = async (task: Task) => {
    setActionError(null);
    setTogglingTaskId(task.id);
    try {
      await onToggleTaskCompletion(task.id, !task.completed);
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
    setIsDeleting(true);
    setActionError(null);
    try {
      await onDeleteList(confirmDeleteList.id);
      setConfirmDeleteList(null);
    } catch (error) {
      setActionError(
        error instanceof Error ? error.message : 'Unable to delete list.',
      );
      setConfirmDeleteList(null);
    } finally {
      setIsDeleting(false);
    }
  };

  const handleConfirmDeleteTask = async () => {
    if (!confirmDeleteTask) return;
    setIsDeleting(true);
    setActionError(null);
    try {
      await onDeleteTask(confirmDeleteTask.id);
      setConfirmDeleteTask(null);
    } catch (error) {
      setActionError(
        error instanceof Error ? error.message : 'Unable to delete task.',
      );
      setConfirmDeleteTask(null);
    } finally {
      setIsDeleting(false);
    }
  };

  if (isLoadingData) {
    return (
      <div className="space-y-6" aria-busy="true" aria-label="Loading workspace">
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((idx) => (
            <div
              key={idx}
              className="h-28 bg-white border border-slate-200 rounded-xl p-5 animate-pulse"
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
            className="text-xs font-medium text-red-700 hover:underline whitespace-nowrap"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Overview View */}
      {activeView.type === 'overview' || !activeList ? (
        <div className="space-y-6">
          {/* Quick Create List Bar */}
          <section className="bg-white border border-slate-200 rounded-xl p-6">
            <h2 className="font-display text-lg font-semibold text-slate-900 mb-1">
              Create a new task list
            </h2>
            <p className="text-sm text-slate-600 mb-4">
              Group related deliverables into dedicated lists to track remaining open work.
            </p>
            <form
              onSubmit={handleOverviewCreateList}
              className="flex flex-col sm:flex-row items-stretch sm:items-start gap-3"
            >
              <div className="flex-1">
                <label htmlFor="overview-create-list" className="sr-only">
                  Task list name
                </label>
                <input
                  id="overview-create-list"
                  type="text"
                  maxLength={MAX_LIST_NAME_LENGTH}
                  value={overviewListName}
                  onChange={(e) => setOverviewListName(e.target.value)}
                  placeholder="Enter list name (e.g. Product Launch, Personal Errands)"
                  className="w-full min-h-[44px] px-4 py-2.5 rounded-lg border border-slate-300 bg-white text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-2 focus:outline-teal-600/20"
                />
                {overviewListError && (
                  <p role="alert" className="mt-1.5 text-xs text-red-600">
                    {overviewListError}
                  </p>
                )}
              </div>
              <button
                type="submit"
                disabled={isCreatingOverviewList}
                className="min-h-[44px] inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-teal-600 text-sm font-medium text-white hover:bg-teal-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600 transition-colors disabled:opacity-60 whitespace-nowrap shrink-0"
              >
                {isCreatingOverviewList ? (
                  <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                ) : (
                  <FolderPlus className="w-4 h-4" aria-hidden="true" />
                )}
                <span>Create list</span>
              </button>
            </form>
          </section>

          {/* Lists Directory */}
          <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
              <h2 className="font-display text-base font-semibold text-slate-900">
                Your Task Lists
              </h2>
              <span className="font-mono text-xs text-slate-500 tabular-nums">
                {lists.length} {lists.length === 1 ? 'list' : 'lists'}
              </span>
            </div>

            {lists.length === 0 ? (
              <div className="p-10 text-center max-w-md mx-auto">
                <div className="w-12 h-12 rounded-xl bg-slate-100 text-slate-500 flex items-center justify-center mx-auto mb-4">
                  <FolderPlus className="w-6 h-6" aria-hidden="true" />
                </div>
                <h3 className="font-display text-base font-semibold text-slate-900 mb-1.5">
                  No task lists yet
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Create your first list above to start adding, completing, and organizing your tasks.
                </p>
              </div>
            ) : (
              <ul className="divide-y divide-slate-200" role="list">
                {lists.map((list) => {
                  const listSpecificTasks = tasks.filter((t) => t.listId === list.id);
                  const openCount = openCountByList[list.id] ?? 0;
                  const doneCount = listSpecificTasks.length - openCount;

                  return (
                    <li
                      key={list.id}
                      className="px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50 transition-colors"
                    >
                      <button
                        type="button"
                        onClick={() => onSelectView({ type: 'list', listId: list.id })}
                        className="flex-1 text-left min-w-0 group focus-visible:outline-2 focus-visible:outline-teal-600 rounded"
                      >
                        <p className="text-sm font-semibold text-slate-900 group-hover:text-teal-700 transition-colors truncate">
                          {list.name}
                        </p>
                        <div className="flex items-center gap-2 text-xs text-slate-500 mt-1 tabular-nums">
                          <span>{openCount} open</span>
                          <span aria-hidden="true">·</span>
                          <span>{doneCount} completed</span>
                        </div>
                      </button>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => onSelectView({ type: 'list', listId: list.id })}
                          className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700 hover:border-teal-600 hover:text-teal-700 focus-visible:outline-2 focus-visible:outline-teal-600 transition-colors whitespace-nowrap"
                        >
                          <span>Open list</span>
                          <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteList(list)}
                          aria-label={`Delete list ${list.name}`}
                          className="min-h-[38px] min-w-[38px] inline-flex items-center justify-center p-2 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 focus-visible:outline-2 focus-visible:outline-red-600 transition-colors"
                        >
                          <Trash2 className="w-4 h-4" aria-hidden="true" />
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>
      ) : (
        /* Selected Task List Workspace */
        <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          {/* List Header */}
          <div className="px-6 py-5 border-b border-slate-200 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="min-w-0 flex-1">
              {isRenamingList ? (
                <form
                  onSubmit={handleRenameSubmit}
                  className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2"
                >
                  <label htmlFor="rename-list-input" className="sr-only">
                    Rename task list
                  </label>
                  <input
                    id="rename-list-input"
                    type="text"
                    autoFocus
                    maxLength={MAX_LIST_NAME_LENGTH}
                    value={renameListValue}
                    onChange={(e) => setRenameListValue(e.target.value)}
                    className="flex-1 min-h-[40px] px-3 py-1.5 rounded-lg border border-slate-300 text-sm font-semibold text-slate-900 focus:border-teal-600 focus:outline-2 focus:outline-teal-600/20"
                  />
                  <div className="flex items-center gap-2">
                    <button
                      type="submit"
                      disabled={isSavingRename}
                      className="min-h-[40px] px-4 py-1.5 rounded-lg bg-teal-600 text-xs font-medium text-white hover:bg-teal-700 transition-colors disabled:opacity-60 whitespace-nowrap"
                    >
                      {isSavingRename ? 'Saving...' : 'Save'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setIsRenamingList(false);
                        setRenameListError(null);
                      }}
                      disabled={isSavingRename}
                      className="min-h-[40px] px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              ) : (
                <>
                  <h2 className="font-display text-xl font-semibold text-slate-900 truncate">
                    {activeList.name}
                  </h2>
                  <div className="flex items-center gap-2 text-xs text-slate-500 mt-1 tabular-nums">
                    <span className="font-medium text-teal-700">
                      {listOpenCount} open {listOpenCount === 1 ? 'task' : 'tasks'} remaining
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{listCompletedCount} completed</span>
                  </div>
                </>
              )}
              {renameListError && (
                <p role="alert" className="mt-1.5 text-xs text-red-600">
                  {renameListError}
                </p>
              )}
            </div>

            {!isRenamingList && (
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={startRenameList}
                  className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-teal-600 transition-colors whitespace-nowrap"
                >
                  <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Rename list</span>
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDeleteList(activeList)}
                  className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-red-200 bg-white text-xs font-medium text-red-700 hover:bg-red-50 focus-visible:outline-2 focus-visible:outline-red-600 transition-colors whitespace-nowrap"
                >
                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Delete list</span>
                </button>
              </div>
            )}
          </div>

          {/* Add Task Form */}
          <div className="px-6 py-5 bg-slate-50/70 border-b border-slate-200">
            <form
              onSubmit={handleAddTaskSubmit}
              className="flex flex-col sm:flex-row items-stretch sm:items-start gap-3"
            >
              <div className="flex-1">
                <label htmlFor="add-task-input" className="sr-only">
                  New task description
                </label>
                <input
                  id="add-task-input"
                  type="text"
                  maxLength={MAX_TASK_DESCRIPTION_LENGTH}
                  value={newTaskDesc}
                  onChange={(e) => setNewTaskDesc(e.target.value)}
                  placeholder="Add a task to this list..."
                  className="w-full min-h-[44px] px-4 py-2.5 rounded-lg border border-slate-300 bg-white text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-2 focus:outline-teal-600/20"
                />
                {newTaskError && (
                  <p role="alert" className="mt-1.5 text-xs text-red-600">
                    {newTaskError}
                  </p>
                )}
              </div>
              <button
                type="submit"
                disabled={isAddingTask}
                className="min-h-[44px] inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-teal-600 text-sm font-medium text-white hover:bg-teal-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600 transition-colors disabled:opacity-60 whitespace-nowrap shrink-0"
              >
                {isAddingTask ? (
                  <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Plus className="w-4 h-4" aria-hidden="true" />
                )}
                <span>Add task</span>
              </button>
            </form>
          </div>

          {/* Filter & Search Toolbar */}
          <div className="px-6 py-3.5 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div
              className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg self-start"
              role="group"
              aria-label="Filter tasks by status"
            >
              {(['all', 'open', 'completed'] as const).map((tab) => {
                const count =
                  tab === 'all'
                    ? listTasks.length
                    : tab === 'open'
                      ? listOpenCount
                      : listCompletedCount;
                const label =
                  tab === 'all' ? 'All' : tab === 'open' ? 'Open' : 'Completed';

                return (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setStatusFilter(tab)}
                    className={`min-h-[34px] px-3 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 tabular-nums ${
                      statusFilter === tab
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {label} ({count})
                  </button>
                );
              })}
            </div>

            <div className="relative sm:w-64">
              <Search
                className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <label htmlFor="task-search-input" className="sr-only">
                Search tasks in this list
              </label>
              <input
                id="task-search-input"
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search tasks..."
                className="w-full min-h-[38px] pl-9 pr-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-2 focus:outline-teal-600/20"
              />
            </div>
          </div>

          {/* Tasks List */}
          {filteredListTasks.length === 0 ? (
            <div className="p-10 text-center max-w-md mx-auto">
              <h3 className="font-display text-base font-semibold text-slate-900 mb-1.5">
                {listTasks.length === 0
                  ? 'This list has no tasks yet'
                  : 'No tasks match your filter'}
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                {listTasks.length === 0
                  ? 'Use the field above to add your first task to this list.'
                  : 'Try clearing your search or switching to the All tasks filter.'}
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-slate-200" role="list">
              {filteredListTasks.map((task) => {
                const isEditing = editingTaskId === task.id;
                const isToggling = togglingTaskId === task.id;
                const isSaving = savingTaskId === task.id;

                return (
                  <li
                    key={task.id}
                    className={`px-6 py-4 transition-colors ${
                      task.completed ? 'bg-slate-50/80' : 'bg-white hover:bg-slate-50/50'
                    }`}
                  >
                    {isEditing ? (
                      <div className="space-y-2">
                        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                          <label htmlFor={`edit-task-${task.id}`} className="sr-only">
                            Edit task description
                          </label>
                          <input
                            id={`edit-task-${task.id}`}
                            type="text"
                            autoFocus
                            maxLength={MAX_TASK_DESCRIPTION_LENGTH}
                            value={editingTaskValue}
                            onChange={(e) => setEditingTaskValue(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                e.preventDefault();
                                void handleSaveTaskEdit(task);
                              } else if (e.key === 'Escape') {
                                setEditingTaskId(null);
                                setEditingTaskError(null);
                              }
                            }}
                            className="flex-1 min-h-[40px] px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-sm text-slate-900 focus:border-teal-600 focus:outline-2 focus:outline-teal-600/20"
                          />
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => void handleSaveTaskEdit(task)}
                              disabled={isSaving}
                              className="min-h-[40px] px-4 py-1.5 rounded-lg bg-teal-600 text-xs font-medium text-white hover:bg-teal-700 transition-colors disabled:opacity-60 whitespace-nowrap"
                            >
                              {isSaving ? 'Saving...' : 'Save'}
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setEditingTaskId(null);
                                setEditingTaskError(null);
                              }}
                              disabled={isSaving}
                              className="min-h-[40px] px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap"
                            >
                              Cancel
                            </button>
                          </div>
                        </div>
                        {editingTaskError && (
                          <p role="alert" className="text-xs text-red-600">
                            {editingTaskError}
                          </p>
                        )}
                      </div>
                    ) : (
                      <div className="flex items-start sm:items-center justify-between gap-4">
                        <div className="flex items-start gap-3.5 min-w-0 flex-1">
                          <button
                            type="button"
                            onClick={() => void handleToggleComplete(task)}
                            disabled={isToggling}
                            aria-label={
                              task.completed
                                ? `Reopen task: ${task.description}`
                                : `Mark task completed: ${task.description}`
                            }
                            aria-pressed={task.completed}
                            className={`mt-0.5 sm:mt-0 w-6 h-6 rounded-md border flex items-center justify-center shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600 ${
                              task.completed
                                ? 'bg-teal-600 border-teal-600 text-white hover:bg-teal-700'
                                : 'bg-white border-slate-300 text-transparent hover:border-teal-600'
                            }`}
                          >
                            {isToggling ? (
                              <Loader2
                                className={`w-3.5 h-3.5 animate-spin ${
                                  task.completed ? 'text-white' : 'text-teal-600'
                                }`}
                                aria-hidden="true"
                              />
                            ) : (
                              <Check className="w-3.5 h-3.5" aria-hidden="true" />
                            )}
                          </button>

                          <div className="min-w-0 flex-1">
                            <p
                              className={`text-sm leading-relaxed break-words ${
                                task.completed
                                  ? 'line-through text-slate-400'
                                  : 'text-slate-900 font-medium'
                              }`}
                            >
                              {task.description}
                            </p>
                            <div className="flex items-center gap-2 text-xs text-slate-500 mt-0.5">
                              <span>{task.completed ? 'Completed' : 'Open'}</span>
                              {task.completed && task.completedAt && (
                                <>
                                  <span aria-hidden="true">·</span>
                                  <span className="tabular-nums">
                                    {task.completedAt.toDate().toLocaleDateString()}
                                  </span>
                                </>
                              )}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          {task.completed ? (
                            <button
                              type="button"
                              onClick={() => void handleToggleComplete(task)}
                              disabled={isToggling}
                              aria-label={`Reopen task ${task.description}`}
                              className="min-h-[38px] inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-teal-700 hover:bg-teal-50 focus-visible:outline-2 focus-visible:outline-teal-600 transition-colors whitespace-nowrap"
                            >
                              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                              <span className="hidden sm:inline">Reopen</span>
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => startEditTask(task)}
                              aria-label={`Edit task ${task.description}`}
                              className="min-h-[38px] inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-teal-600 transition-colors whitespace-nowrap"
                            >
                              <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                              <span className="hidden sm:inline">Edit</span>
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteTask(task)}
                            aria-label={`Delete task ${task.description}`}
                            className="min-h-[38px] min-w-[38px] inline-flex items-center justify-center p-2 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 focus-visible:outline-2 focus-visible:outline-red-600 transition-colors"
                          >
                            <Trash2 className="w-4 h-4" aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      )}

      {/* Confirm Delete List Dialog */}
      <ConfirmDialog
        open={Boolean(confirmDeleteList)}
        title="Delete task list"
        description={
          confirmDeleteList
            ? `Are you sure you want to delete "${confirmDeleteList.name}"? All tasks inside this list will also be permanently deleted.`
            : ''
        }
        confirmLabel="Delete list"
        isSubmitting={isDeleting}
        onConfirm={() => void handleConfirmDeleteList()}
        onCancel={() => setConfirmDeleteList(null)}
      />

      {/* Confirm Delete Task Dialog */}
      <ConfirmDialog
        open={Boolean(confirmDeleteTask)}
        title="Delete task"
        description={
          confirmDeleteTask
            ? `Are you sure you want to permanently delete "${confirmDeleteTask.description}"?`
            : ''
        }
        confirmLabel="Delete task"
        isSubmitting={isDeleting}
        onConfirm={() => void handleConfirmDeleteTask()}
        onCancel={() => setConfirmDeleteTask(null)}
      />
    </div>
  );
}
