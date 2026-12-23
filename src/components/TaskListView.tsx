import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowUpDown,
  Edit3,
  Loader2,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import {
  MAX_LIST_NAME_LENGTH,
  MAX_TASK_DESCRIPTION_LENGTH,
  type Task,
  type TaskList,
  type TaskSortOption,
  type TaskStatusFilter,
} from '../types/todo';
import { validateListName, validateTaskDescription } from '../lib/authErrors';
import { TaskRow } from './TaskRow';

interface TaskListViewProps {
  mode: 'single-list' | 'all-tasks';
  activeList: TaskList | null;
  lists: TaskList[];
  tasks: Task[];
  initialFilter?: TaskStatusFilter;
  togglingTaskId: string | null;
  onSelectList: (listId: string) => void;
  onGoToOverview: () => void;
  onRenameList: (listId: string, name: string) => Promise<void>;
  onRequestDeleteList: (list: TaskList) => void;
  onCreateTask: (listId: string, description: string) => Promise<void>;
  onUpdateTaskDescription: (taskId: string, description: string) => Promise<void>;
  onToggleTaskCompletion: (task: Task) => Promise<void>;
  onRequestDeleteTask: (task: Task) => void;
  onRequestClearCompleted: (tasksToClear: Task[], scopeLabel: string) => void;
}

export function TaskListView({
  mode,
  activeList,
  lists,
  tasks,
  initialFilter,
  togglingTaskId,
  onSelectList,
  onGoToOverview,
  onRenameList,
  onRequestDeleteList,
  onCreateTask,
  onUpdateTaskDescription,
  onToggleTaskCompletion,
  onRequestDeleteTask,
  onRequestClearCompleted,
}: TaskListViewProps) {
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  const [isRenamingList, setIsRenamingList] = useState(false);
  const [renameListValue, setRenameListValue] = useState('');
  const [renameListError, setRenameListError] = useState<string | null>(null);
  const [isSavingRename, setIsSavingRename] = useState(false);

  const [newTaskDesc, setNewTaskDesc] = useState('');
  const [targetListId, setTargetListId] = useState<string>(
    activeList?.id ?? lists[0]?.id ?? '',
  );
  const [newTaskError, setNewTaskError] = useState<string | null>(null);
  const [isAddingTask, setIsAddingTask] = useState(false);

  const [statusFilter, setStatusFilter] = useState<TaskStatusFilter>(
    initialFilter ?? 'all',
  );
  const [sortOption, setSortOption] = useState<TaskSortOption>('open-first');
  const [searchQuery, setSearchQuery] = useState('');

  const viewKey = mode === 'single-list' ? (activeList?.id ?? 'none') : 'all-tasks';

  useEffect(() => {
    setIsRenamingList(false);
    setRenameListError(null);
    setNewTaskDesc('');
    setNewTaskError(null);
    setSearchQuery('');
    setStatusFilter(initialFilter ?? 'all');
  }, [viewKey, initialFilter]);

  useEffect(() => {
    if (mode === 'single-list' && activeList) {
      setTargetListId(activeList.id);
    } else if (!lists.some((l) => l.id === targetListId)) {
      setTargetListId(lists[0]?.id ?? '');
    }
  }, [mode, activeList, lists, targetListId]);

  // Keyboard shortcut: press "/" outside inputs to focus search
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== '/') return;
      const target = event.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase();
      if (
        tag === 'input' ||
        tag === 'textarea' ||
        tag === 'select' ||
        target?.isContentEditable
      ) {
        return;
      }
      event.preventDefault();
      searchInputRef.current?.focus();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const listNameById = useMemo(() => {
    const map: Record<string, string> = {};
    for (const list of lists) {
      map[list.id] = list.name;
    }
    return map;
  }, [lists]);

  const scopedTasks = useMemo(() => {
    if (mode === 'single-list' && activeList) {
      return tasks.filter((t) => t.listId === activeList.id);
    }
    return tasks;
  }, [mode, activeList, tasks]);

  const completedTasks = useMemo(
    () => scopedTasks.filter((t) => t.completed),
    [scopedTasks],
  );
  const openCount = scopedTasks.length - completedTasks.length;
  const completedCount = completedTasks.length;
  const completionRate =
    scopedTasks.length > 0
      ? Math.round((completedCount / scopedTasks.length) * 100)
      : 0;

  const displayedTasks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const filtered = scopedTasks.filter((task) => {
      if (statusFilter === 'open' && task.completed) return false;
      if (statusFilter === 'completed' && !task.completed) return false;
      if (q) {
        const descMatch = task.description.toLowerCase().includes(q);
        const listMatch =
          mode === 'all-tasks' &&
          (listNameById[task.listId] ?? '').toLowerCase().includes(q);
        if (!descMatch && !listMatch) return false;
      }
      return true;
    });

    const sorted = [...filtered];
    sorted.sort((a, b) => {
      if (sortOption === 'open-first') {
        if (a.completed !== b.completed) return a.completed ? 1 : -1;
        const ta = a.createdAt?.toMillis() ?? Number.MAX_SAFE_INTEGER;
        const tb = b.createdAt?.toMillis() ?? Number.MAX_SAFE_INTEGER;
        return tb - ta;
      }
      if (sortOption === 'newest') {
        const ta = a.createdAt?.toMillis() ?? Number.MAX_SAFE_INTEGER;
        const tb = b.createdAt?.toMillis() ?? Number.MAX_SAFE_INTEGER;
        return tb - ta;
      }
      if (sortOption === 'oldest') {
        const ta = a.createdAt?.toMillis() ?? Number.MAX_SAFE_INTEGER;
        const tb = b.createdAt?.toMillis() ?? Number.MAX_SAFE_INTEGER;
        return ta - tb;
      }
      return a.description.localeCompare(b.description);
    });
    return sorted;
  }, [scopedTasks, statusFilter, searchQuery, sortOption, mode, listNameById]);

  const startRename = () => {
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
    setNewTaskError(null);

    const effectiveListId =
      mode === 'single-list' ? activeList?.id : targetListId;
    if (!effectiveListId) {
      setNewTaskError('Please choose or create a list first.');
      return;
    }

    const err = validateTaskDescription(newTaskDesc);
    if (err) {
      setNewTaskError(err);
      return;
    }

    setIsAddingTask(true);
    try {
      await onCreateTask(effectiveListId, newTaskDesc);
      setNewTaskDesc('');
    } catch (error) {
      setNewTaskError(
        error instanceof Error ? error.message : 'Unable to add task.',
      );
    } finally {
      setIsAddingTask(false);
    }
  };

  const hasActiveFilter = statusFilter !== 'all' || searchQuery.trim().length > 0;
  const remainingTaskChars = MAX_TASK_DESCRIPTION_LENGTH - newTaskDesc.length;
  const showTaskCharCount = newTaskDesc.length >= MAX_TASK_DESCRIPTION_LENGTH - 80;

  return (
    <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
      {/* Header */}
      <div className="px-5 sm:px-6 py-5 border-b border-slate-200 space-y-3">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="min-w-0 flex-1">
            {mode === 'single-list' && activeList && isRenamingList ? (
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
                  onChange={(e) => {
                    setRenameListValue(e.target.value);
                    if (renameListError) setRenameListError(null);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Escape') {
                      setIsRenamingList(false);
                      setRenameListError(null);
                    }
                  }}
                  className="flex-1 min-h-[42px] px-3 py-1.5 rounded-lg border border-slate-300 text-sm font-semibold text-slate-900 focus:border-teal-600 focus:outline-2 focus:outline-teal-600/20"
                />
                <div className="flex items-center gap-2">
                  <button
                    type="submit"
                    disabled={isSavingRename}
                    className="min-h-[42px] px-4 py-1.5 rounded-lg bg-teal-600 text-xs font-medium text-white hover:bg-teal-700 transition-colors disabled:opacity-60 whitespace-nowrap"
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
                    className="min-h-[42px] px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            ) : (
              <>
                <h2 className="font-display text-xl font-semibold text-slate-900 truncate">
                  {mode === 'single-list' && activeList ? activeList.name : 'All Tasks'}
                </h2>
                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500 mt-1 tabular-nums">
                  <span className="font-medium text-teal-700">
                    {openCount} open {openCount === 1 ? 'task' : 'tasks'} remaining
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{completedCount} completed</span>
                  {scopedTasks.length > 0 && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span>{completionRate}% complete</span>
                    </>
                  )}
                </div>
              </>
            )}
            {renameListError && (
              <p role="alert" className="mt-1.5 text-xs text-red-700 font-medium">
                {renameListError}
              </p>
            )}
          </div>

          {!isRenamingList && (
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {completedCount > 0 && (
                <button
                  type="button"
                  onClick={() =>
                    onRequestClearCompleted(
                      completedTasks,
                      mode === 'single-list' && activeList
                        ? activeList.name
                        : 'all lists',
                    )
                  }
                  className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-teal-600 transition-colors whitespace-nowrap"
                >
                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Clear completed ({completedCount})</span>
                </button>
              )}
              {mode === 'single-list' && activeList && (
                <>
                  <button
                    type="button"
                    onClick={startRename}
                    className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-teal-600 transition-colors whitespace-nowrap"
                  >
                    <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Rename</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onRequestDeleteList(activeList)}
                    className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-red-200 bg-white text-xs font-medium text-red-700 hover:bg-red-50 focus-visible:outline-2 focus-visible:outline-red-600 transition-colors whitespace-nowrap"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Delete list</span>
                  </button>
                </>
              )}
            </div>
          )}
        </div>

        {scopedTasks.length > 0 && (
          <div
            className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden"
            role="progressbar"
            aria-valuenow={completionRate}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label={
              mode === 'single-list' && activeList
                ? `${activeList.name} completion progress`
                : 'All tasks completion progress'
            }
          >
            <div
              className="h-full bg-teal-600 rounded-full transition-transform duration-300 origin-left"
              style={{ transform: `scaleX(${completionRate / 100})` }}
            />
          </div>
        )}
      </div>

      {/* Add Task Form */}
      <div className="px-5 sm:px-6 py-4 bg-slate-50/70 border-b border-slate-200">
        {lists.length === 0 ? (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-sm text-slate-600">
            <span>Create a task list before adding your first task.</span>
            <button
              type="button"
              onClick={onGoToOverview}
              className="min-h-[40px] px-4 py-2 rounded-lg bg-teal-600 text-xs font-medium text-white hover:bg-teal-700 focus-visible:outline-2 focus-visible:outline-teal-600 transition-colors whitespace-nowrap self-start sm:self-auto"
            >
              Go to Dashboard
            </button>
          </div>
        ) : (
          <form onSubmit={handleAddTaskSubmit} className="space-y-2">
            <div className="flex flex-col sm:flex-row items-stretch sm:items-start gap-2.5">
              <div className="flex-1 min-w-0">
                <label htmlFor="add-task-input" className="sr-only">
                  New task description
                </label>
                <input
                  id="add-task-input"
                  type="text"
                  maxLength={MAX_TASK_DESCRIPTION_LENGTH}
                  value={newTaskDesc}
                  onChange={(e) => {
                    setNewTaskDesc(e.target.value);
                    if (newTaskError) setNewTaskError(null);
                  }}
                  placeholder={
                    mode === 'single-list' && activeList
                      ? `Add a task to ${activeList.name}...`
                      : 'Add a task...'
                  }
                  className="w-full min-h-[44px] px-4 py-2.5 rounded-lg border border-slate-300 bg-white text-sm text-slate-900 placeholder:text-slate-500 focus:border-teal-600 focus:outline-2 focus:outline-teal-600/20"
                />
              </div>

              {mode === 'all-tasks' && (
                <div className="sm:w-44 shrink-0">
                  <label htmlFor="add-task-list-select" className="sr-only">
                    Target task list
                  </label>
                  <select
                    id="add-task-list-select"
                    value={targetListId}
                    onChange={(e) => setTargetListId(e.target.value)}
                    className="w-full min-h-[44px] px-3 py-2.5 rounded-lg border border-slate-300 bg-white text-sm text-slate-900 focus:border-teal-600 focus:outline-2 focus:outline-teal-600/20"
                  >
                    {lists.map((list) => (
                      <option key={list.id} value={list.id}>
                        {list.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}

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
            </div>

            {(newTaskError || showTaskCharCount) && (
              <div className="flex items-center justify-between gap-2">
                {newTaskError ? (
                  <p role="alert" className="text-xs text-red-700 font-medium">
                    {newTaskError}
                  </p>
                ) : (
                  <span />
                )}
                {showTaskCharCount && (
                  <span
                    className={`font-mono text-xs tabular-nums ${
                      remainingTaskChars <= 20 ? 'text-amber-700' : 'text-slate-500'
                    }`}
                  >
                    {remainingTaskChars} left
                  </span>
                )}
              </div>
            )}
          </form>
        )}
      </div>

      {/* Filter, Search & Sort Toolbar */}
      <div className="px-5 sm:px-6 py-3.5 border-b border-slate-200 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div
          className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg self-start max-w-full overflow-x-auto"
          role="group"
          aria-label="Filter tasks by status"
        >
          {(['all', 'open', 'completed'] as const).map((tab) => {
            const count =
              tab === 'all'
                ? scopedTasks.length
                : tab === 'open'
                  ? openCount
                  : completedCount;
            const label =
              tab === 'all' ? 'All' : tab === 'open' ? 'Open' : 'Completed';
            const isActive = statusFilter === tab;

            return (
              <button
                key={tab}
                type="button"
                aria-pressed={isActive}
                onClick={() => setStatusFilter(tab)}
                className={`min-h-[38px] px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 tabular-nums focus-visible:outline-2 focus-visible:outline-teal-600 ${
                  isActive
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {label} ({count})
              </button>
            );
          })}
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
          <div className="relative flex-1 sm:w-64">
            <Search
              className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <label htmlFor="task-search-input" className="sr-only">
              {mode === 'all-tasks'
                ? 'Search tasks across all lists'
                : 'Search tasks in this list'}
            </label>
            <input
              ref={searchInputRef}
              id="task-search-input"
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={
                mode === 'all-tasks'
                  ? 'Search tasks or lists...'
                  : 'Search tasks...'
              }
              className="w-full min-h-[40px] pl-9 pr-9 py-1.5 rounded-lg border border-slate-200 bg-white text-xs text-slate-900 placeholder:text-slate-500 focus:border-teal-600 focus:outline-2 focus:outline-teal-600/20"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
                className="absolute right-1 top-1/2 -translate-y-1/2 p-1.5 rounded-md text-slate-400 hover:text-slate-700 focus-visible:outline-2 focus-visible:outline-teal-600"
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            )}
          </div>

          <div className="relative shrink-0">
            <ArrowUpDown
              className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <label htmlFor="task-sort-select" className="sr-only">
              Sort tasks
            </label>
            <select
              id="task-sort-select"
              value={sortOption}
              onChange={(e) => setSortOption(e.target.value as TaskSortOption)}
              className="w-full sm:w-auto min-h-[40px] pl-8 pr-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700 focus:border-teal-600 focus:outline-2 focus:outline-teal-600/20"
            >
              <option value="open-first">Open first</option>
              <option value="newest">Newest first</option>
              <option value="oldest">Oldest first</option>
              <option value="alpha">A to Z</option>
            </select>
          </div>
        </div>
      </div>

      {/* Tasks List */}
      {displayedTasks.length === 0 ? (
        <div className="p-10 text-center max-w-md mx-auto">
          <h3 className="font-display text-base font-semibold text-slate-900 mb-1.5">
            {scopedTasks.length === 0
              ? mode === 'single-list'
                ? 'This list has no tasks yet'
                : 'No tasks created yet'
              : 'No tasks match your filters'}
          </h3>
          <p className="text-sm text-slate-600 leading-relaxed mb-4">
            {scopedTasks.length === 0
              ? 'Use the field above to add your first task.'
              : 'Try adjusting your search query or switching the status filter.'}
          </p>
          {hasActiveFilter && scopedTasks.length > 0 && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setStatusFilter('all');
              }}
              className="min-h-[40px] px-4 py-2 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-teal-600 transition-colors whitespace-nowrap"
            >
              Clear filters
            </button>
          )}
        </div>
      ) : (
        <ul className="divide-y divide-slate-200" role="list">
          {displayedTasks.map((task) => (
            <TaskRow
              key={task.id}
              task={task}
              listName={mode === 'all-tasks' ? listNameById[task.listId] : undefined}
              isToggling={togglingTaskId === task.id}
              onSelectList={mode === 'all-tasks' ? onSelectList : undefined}
              onToggleComplete={onToggleTaskCompletion}
              onUpdateDescription={onUpdateTaskDescription}
              onRequestDelete={onRequestDeleteTask}
            />
          ))}
        </ul>
      )}
    </section>
  );
}
