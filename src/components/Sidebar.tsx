import React, { useState } from 'react';
import {
  CheckSquare,
  FolderKanban,
  LayoutDashboard,
  LogOut,
  Plus,
  X,
} from 'lucide-react';
import {
  MAX_LIST_NAME_LENGTH,
  type TaskList,
  type WorkspaceView,
} from '../types/todo';
import { validateListName } from '../lib/authErrors';

interface SidebarProps {
  lists: TaskList[];
  openCountByList: Record<string, number>;
  activeView: WorkspaceView;
  userEmail: string;
  userName?: string | null;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  onSelectView: (view: WorkspaceView) => void;
  onCreateList: (name: string) => Promise<void>;
  onLogout: () => Promise<void>;
}

export function Sidebar({
  lists,
  openCountByList,
  activeView,
  userEmail,
  userName,
  mobileOpen,
  onCloseMobile,
  onSelectView,
  onCreateList,
  onLogout,
}: SidebarProps) {
  const [isCreating, setIsCreating] = useState(false);
  const [newListName, setNewListName] = useState('');
  const [createError, setCreateError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const handleCreateSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setCreateError(null);

    const validationError = validateListName(newListName);
    if (validationError) {
      setCreateError(validationError);
      return;
    }

    setIsSubmitting(true);
    try {
      await onCreateList(newListName);
      setNewListName('');
      setIsCreating(false);
    } catch (err) {
      setCreateError(
        err instanceof Error ? err.message : 'Unable to create list.',
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleLogoutClick = async () => {
    setIsLoggingOut(true);
    try {
      await onLogout();
    } finally {
      setIsLoggingOut(false);
    }
  };

  const sidebarContent = (
    <div className="flex flex-col h-full bg-slate-900 text-slate-100 w-[272px] shrink-0">
      {/* Brand Header */}
      <div className="flex items-center justify-between gap-3 px-5 h-16 border-b border-slate-800 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-lg bg-teal-600 flex items-center justify-center shrink-0">
            <CheckSquare className="w-4 h-4 text-white" aria-hidden="true" />
          </div>
          <span className="font-display text-base font-bold tracking-tight text-white truncate">
            ATF TaskFlow
          </span>
        </div>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close navigation menu"
          className="lg:hidden p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 focus-visible:outline-2 focus-visible:outline-teal-500"
        >
          <X className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>

      {/* Primary Navigation */}
      <nav aria-label="Workspace navigation" className="flex-1 overflow-y-auto px-3 py-5 space-y-6">
        <div>
          <button
            type="button"
            onClick={() => {
              onSelectView({ type: 'overview' });
              onCloseMobile();
            }}
            className={`w-full min-h-[42px] flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
              activeView.type === 'overview'
                ? 'bg-teal-600 text-white'
                : 'text-slate-300 hover:bg-slate-800 hover:text-white'
            }`}
          >
            <LayoutDashboard className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Dashboard</span>
          </button>
        </div>

        {/* Lists Section */}
        <div>
          <div className="flex items-center justify-between px-3 mb-2">
            <h2 className="text-xs font-semibold text-slate-400 tracking-wide">
              Task Lists
            </h2>
            <button
              type="button"
              onClick={() => {
                setIsCreating((prev) => !prev);
                setCreateError(null);
              }}
              aria-label="Create a new task list"
              className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-xs font-medium text-teal-400 hover:text-teal-300 hover:bg-slate-800 focus-visible:outline-2 focus-visible:outline-teal-500 transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>New list</span>
            </button>
          </div>

          {isCreating && (
            <form
              onSubmit={handleCreateSubmit}
              className="mb-3 p-3 rounded-lg bg-slate-800/80 border border-slate-700 space-y-2.5"
            >
              <label htmlFor="sidebar-new-list-name" className="sr-only">
                New list name
              </label>
              <input
                id="sidebar-new-list-name"
                type="text"
                autoFocus
                maxLength={MAX_LIST_NAME_LENGTH}
                value={newListName}
                onChange={(e) => setNewListName(e.target.value)}
                placeholder="e.g. Sprint Backlog"
                className="w-full min-h-[38px] px-3 py-1.5 rounded-md bg-slate-900 border border-slate-700 text-sm text-white placeholder:text-slate-500 focus:border-teal-500 focus:outline-none"
              />
              {createError && (
                <p role="alert" className="text-xs text-red-400">
                  {createError}
                </p>
              )}
              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setIsCreating(false);
                    setNewListName('');
                    setCreateError(null);
                  }}
                  disabled={isSubmitting}
                  className="px-2.5 py-1.5 rounded-md text-xs font-medium text-slate-300 hover:text-white hover:bg-slate-700 transition-colors whitespace-nowrap"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-3 py-1.5 rounded-md bg-teal-600 text-xs font-medium text-white hover:bg-teal-500 transition-colors disabled:opacity-60 whitespace-nowrap"
                >
                  {isSubmitting ? 'Creating...' : 'Create'}
                </button>
              </div>
            </form>
          )}

          {lists.length === 0 ? (
            <p className="px-3 py-3 text-xs text-slate-400 leading-relaxed">
              No lists yet. Create a list to start adding tasks.
            </p>
          ) : (
            <ul className="space-y-1" role="list">
              {lists.map((list) => {
                const isActive =
                  activeView.type === 'list' && activeView.listId === list.id;
                const openCount = openCountByList[list.id] ?? 0;

                return (
                  <li key={list.id}>
                    <button
                      type="button"
                      onClick={() => {
                        onSelectView({ type: 'list', listId: list.id });
                        onCloseMobile();
                      }}
                      className={`w-full min-h-[42px] flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-sm transition-colors ${
                        isActive
                          ? 'bg-teal-600 text-white font-medium'
                          : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                      }`}
                    >
                      <span className="flex items-center gap-2.5 min-w-0">
                        <FolderKanban
                          className={`w-4 h-4 shrink-0 ${
                            isActive ? 'text-white' : 'text-slate-400'
                          }`}
                          aria-hidden="true"
                        />
                        <span className="truncate">{list.name}</span>
                      </span>
                      <span
                        aria-label={`${openCount} open tasks`}
                        className={`font-mono text-xs tabular-nums shrink-0 ${
                          isActive ? 'text-teal-100' : 'text-slate-400'
                        }`}
                      >
                        {openCount}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </nav>

      {/* Account Footer */}
      <div className="p-4 border-t border-slate-800 shrink-0 space-y-3">
        <div className="px-1 min-w-0">
          {userName && (
            <p className="text-sm font-medium text-white truncate">{userName}</p>
          )}
          <p className="text-xs text-slate-400 truncate" title={userEmail}>
            {userEmail}
          </p>
        </div>
        <button
          type="button"
          onClick={handleLogoutClick}
          disabled={isLoggingOut}
          className="w-full min-h-[40px] flex items-center justify-center gap-2 px-3 py-2 rounded-lg border border-slate-700 bg-slate-800/60 text-sm font-medium text-slate-200 hover:bg-slate-800 hover:text-white focus-visible:outline-2 focus-visible:outline-teal-500 transition-colors disabled:opacity-60 whitespace-nowrap"
        >
          <LogOut className="w-4 h-4" aria-hidden="true" />
          <span>{isLoggingOut ? 'Signing out...' : 'Sign out'}</span>
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop persistent sidebar */}
      <aside className="hidden lg:block h-screen sticky top-0 border-r border-slate-800">
        {sidebarContent}
      </aside>

      {/* Mobile slide-over drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/60"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-50 h-full shadow-xl">{sidebarContent}</div>
        </div>
      )}
    </>
  );
}
