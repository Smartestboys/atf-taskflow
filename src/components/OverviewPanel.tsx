import React, { useRef, useState } from 'react';
import {
  ArrowRight,
  Edit3,
  FolderPlus,
  Loader2,
  Trash2,
} from 'lucide-react';
import {
  MAX_LIST_NAME_LENGTH,
  type ListTaskStats,
  type TaskList,
  type WorkspaceView,
} from '../types/todo';
import { validateListName } from '../lib/authErrors';

interface OverviewPanelProps {
  lists: TaskList[];
  statsByList: Record<string, ListTaskStats>;
  onSelectView: (view: WorkspaceView) => void;
  onCreateList: (name: string) => Promise<void>;
  onRenameList: (listId: string, name: string) => Promise<void>;
  onRequestDeleteList: (list: TaskList) => void;
}

export function OverviewPanel({
  lists,
  statsByList,
  onSelectView,
  onCreateList,
  onRenameList,
  onRequestDeleteList,
}: OverviewPanelProps) {
  const createInputRef = useRef<HTMLInputElement | null>(null);
  const [overviewListName, setOverviewListName] = useState('');
  const [overviewListError, setOverviewListError] = useState<string | null>(null);
  const [isCreating, setIsCreating] = useState(false);

  const [editingListId, setEditingListId] = useState<string | null>(null);
  const [editingListName, setEditingListName] = useState('');
  const [editingListError, setEditingListError] = useState<string | null>(null);
  const [savingListId, setSavingListId] = useState<string | null>(null);

  const handleCreateSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setOverviewListError(null);
    const err = validateListName(overviewListName);
    if (err) {
      setOverviewListError(err);
      createInputRef.current?.focus();
      return;
    }

    setIsCreating(true);
    try {
      await onCreateList(overviewListName);
      setOverviewListName('');
    } catch (error) {
      setOverviewListError(
        error instanceof Error ? error.message : 'Unable to create list.',
      );
    } finally {
      setIsCreating(false);
    }
  };

  const startRename = (list: TaskList) => {
    setEditingListId(list.id);
    setEditingListName(list.name);
    setEditingListError(null);
  };

  const cancelRename = () => {
    setEditingListId(null);
    setEditingListName('');
    setEditingListError(null);
  };

  const handleSaveRename = async (list: TaskList) => {
    setEditingListError(null);
    const err = validateListName(editingListName);
    if (err) {
      setEditingListError(err);
      return;
    }
    if (editingListName.trim() === list.name) {
      cancelRename();
      return;
    }

    setSavingListId(list.id);
    try {
      await onRenameList(list.id, editingListName);
      cancelRename();
    } catch (error) {
      setEditingListError(
        error instanceof Error ? error.message : 'Unable to rename list.',
      );
    } finally {
      setSavingListId(null);
    }
  };

  const remainingChars = MAX_LIST_NAME_LENGTH - overviewListName.length;
  const showCharCount = overviewListName.length >= MAX_LIST_NAME_LENGTH - 20;

  return (
    <div className="space-y-6">
      {/* Quick Create List Bar */}
      <section className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2 mb-1">
          <h2 className="font-display text-lg font-semibold text-slate-900">
            Create a new task list
          </h2>
          {showCharCount && (
            <span
              className={`font-mono text-xs tabular-nums ${
                remainingChars <= 5 ? 'text-amber-700' : 'text-slate-500'
              }`}
            >
              {remainingChars} characters left
            </span>
          )}
        </div>
        <p className="text-sm text-slate-600 mb-4">
          Group related deliverables into dedicated lists to track remaining open work.
        </p>
        <form
          onSubmit={handleCreateSubmit}
          className="flex flex-col sm:flex-row items-stretch sm:items-start gap-3"
        >
          <div className="flex-1">
            <label htmlFor="overview-create-list" className="sr-only">
              Task list name
            </label>
            <input
              ref={createInputRef}
              id="overview-create-list"
              type="text"
              maxLength={MAX_LIST_NAME_LENGTH}
              value={overviewListName}
              onChange={(e) => {
                setOverviewListName(e.target.value);
                if (overviewListError) setOverviewListError(null);
              }}
              placeholder="Enter list name (e.g. Product Launch, Personal Errands)"
              className="w-full min-h-[44px] px-4 py-2.5 rounded-lg border border-slate-300 bg-white text-sm text-slate-900 placeholder:text-slate-500 focus:border-teal-600 focus:outline-2 focus:outline-teal-600/20"
            />
            {overviewListError && (
              <p role="alert" className="mt-1.5 text-xs text-red-700 font-medium">
                {overviewListError}
              </p>
            )}
          </div>
          <button
            type="submit"
            disabled={isCreating}
            className="min-h-[44px] inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-teal-600 text-sm font-medium text-white hover:bg-teal-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600 transition-colors disabled:opacity-60 whitespace-nowrap shrink-0"
          >
            {isCreating ? (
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
        <div className="px-5 sm:px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
          <h2 className="font-display text-base font-semibold text-slate-900">
            Your Task Lists
          </h2>
          <div className="flex items-center gap-3 text-xs text-slate-500 tabular-nums">
            <span>
              {lists.length} {lists.length === 1 ? 'list' : 'lists'}
            </span>
            {lists.length > 0 && (
              <>
                <span aria-hidden="true">·</span>
                <button
                  type="button"
                  onClick={() => onSelectView({ type: 'all-tasks' })}
                  className="font-medium text-teal-700 hover:text-teal-800 hover:underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-teal-600 rounded whitespace-nowrap"
                >
                  View all tasks
                </button>
              </>
            )}
          </div>
        </div>

        {lists.length === 0 ? (
          <div className="p-10 text-center max-w-md mx-auto">
            <div className="w-12 h-12 rounded-xl bg-slate-100 text-slate-500 flex items-center justify-center mx-auto mb-4">
              <FolderPlus className="w-6 h-6" aria-hidden="true" />
            </div>
            <h3 className="font-display text-base font-semibold text-slate-900 mb-1.5">
              No task lists yet
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed mb-5">
              Create your first list to start adding, completing, and organizing your tasks.
            </p>
            <button
              type="button"
              onClick={() => createInputRef.current?.focus()}
              className="min-h-[44px] inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-slate-900 text-sm font-medium text-white hover:bg-slate-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600 transition-colors whitespace-nowrap"
            >
              <FolderPlus className="w-4 h-4" aria-hidden="true" />
              <span>Create your first list</span>
            </button>
          </div>
        ) : (
          <ul className="divide-y divide-slate-200" role="list">
            {lists.map((list) => {
              const stats = statsByList[list.id] ?? {
                open: 0,
                completed: 0,
                total: 0,
                completionRate: 0,
              };
              const isEditing = editingListId === list.id;
              const isSaving = savingListId === list.id;

              return (
                <li
                  key={list.id}
                  className="px-5 sm:px-6 py-4 hover:bg-slate-50/70 transition-colors"
                >
                  {isEditing ? (
                    <div className="space-y-2">
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          void handleSaveRename(list);
                        }}
                        className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2"
                      >
                        <label htmlFor={`overview-rename-${list.id}`} className="sr-only">
                          Rename list {list.name}
                        </label>
                        <input
                          id={`overview-rename-${list.id}`}
                          type="text"
                          autoFocus
                          maxLength={MAX_LIST_NAME_LENGTH}
                          value={editingListName}
                          onChange={(e) => {
                            setEditingListName(e.target.value);
                            if (editingListError) setEditingListError(null);
                          }}
                          onKeyDown={(e) => {
                            if (e.key === 'Escape') {
                              cancelRename();
                            }
                          }}
                          className="flex-1 min-h-[42px] px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-sm font-medium text-slate-900 focus:border-teal-600 focus:outline-2 focus:outline-teal-600/20"
                        />
                        <div className="flex items-center gap-2">
                          <button
                            type="submit"
                            disabled={isSaving}
                            className="min-h-[42px] px-4 py-1.5 rounded-lg bg-teal-600 text-xs font-medium text-white hover:bg-teal-700 transition-colors disabled:opacity-60 whitespace-nowrap"
                          >
                            {isSaving ? 'Saving...' : 'Save'}
                          </button>
                          <button
                            type="button"
                            onClick={cancelRename}
                            disabled={isSaving}
                            className="min-h-[42px] px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap"
                          >
                            Cancel
                          </button>
                        </div>
                      </form>
                      {editingListError && (
                        <p role="alert" className="text-xs text-red-700 font-medium">
                          {editingListError}
                        </p>
                      )}
                    </div>
                  ) : (
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <button
                        type="button"
                        onClick={() => onSelectView({ type: 'list', listId: list.id })}
                        className="flex-1 text-left min-w-0 group focus-visible:outline-2 focus-visible:outline-teal-600 rounded"
                      >
                        <div className="flex items-center justify-between gap-3">
                          <p className="text-sm font-semibold text-slate-900 group-hover:text-teal-700 transition-colors truncate">
                            {list.name}
                          </p>
                          <span className="font-mono text-xs text-slate-500 tabular-nums shrink-0 sm:hidden">
                            {stats.completionRate}%
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500 mt-1 tabular-nums">
                          <span className={stats.open > 0 ? 'font-medium text-teal-700' : ''}>
                            {stats.open} open
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{stats.completed} completed</span>
                          {stats.total > 0 && (
                            <>
                              <span aria-hidden="true" className="hidden sm:inline">·</span>
                              <span className="hidden sm:inline">
                                {stats.completionRate}% done
                              </span>
                            </>
                          )}
                        </div>
                        <div
                          className="mt-2 h-1.5 w-full max-w-xs rounded-full bg-slate-100 overflow-hidden"
                          aria-hidden="true"
                        >
                          <div
                            className="h-full bg-teal-600 rounded-full transition-transform duration-300 origin-left"
                            style={{ transform: `scaleX(${stats.completionRate / 100})` }}
                          />
                        </div>
                      </button>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => onSelectView({ type: 'list', listId: list.id })}
                          className="min-h-[40px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700 hover:border-teal-600 hover:text-teal-700 focus-visible:outline-2 focus-visible:outline-teal-600 transition-colors whitespace-nowrap"
                        >
                          <span>Open</span>
                          <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => startRename(list)}
                          aria-label={`Rename list ${list.name}`}
                          className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center p-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-teal-600 transition-colors"
                        >
                          <Edit3 className="w-4 h-4" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onRequestDeleteList(list)}
                          aria-label={`Delete list ${list.name}`}
                          className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center p-2 rounded-lg text-slate-500 hover:text-red-600 hover:bg-red-50 focus-visible:outline-2 focus-visible:outline-red-600 transition-colors"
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
    </div>
  );
}
