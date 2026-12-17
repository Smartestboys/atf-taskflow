import { useEffect, useMemo, useState } from 'react';
import { CheckSquare, Loader2, Menu } from 'lucide-react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { AuthPage, type AuthMode } from './components/AuthPage';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Sidebar } from './components/Sidebar';
import { TaskWorkspace } from './components/TaskWorkspace';
import { getFriendlyFirestoreError } from './lib/authErrors';
import {
  createTask,
  createTaskList,
  deleteTask,
  deleteTaskListWithTasks,
  renameTaskList,
  subscribeToUserLists,
  subscribeToUserTasks,
  toggleTaskCompletion,
  updateTaskDescription,
} from './services/todoService';
import type { Task, TaskList, WorkspaceView } from './types/todo';

function getInitialAuthMode(): AuthMode {
  if (typeof window !== 'undefined') {
    if (window.location.pathname === '/register') return 'register';
    if (window.location.pathname === '/forgot-password') return 'forgot';
  }
  return 'login';
}

function DashboardShell() {
  const { user, authReady, logout } = useAuth();
  const [authMode, setAuthMode] = useState<AuthMode>(getInitialAuthMode);

  const [lists, setLists] = useState<TaskList[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [listsLoaded, setListsLoaded] = useState(false);
  const [tasksLoaded, setTasksLoaded] = useState(false);
  const [syncError, setSyncError] = useState<string | null>(null);

  const [activeView, setActiveView] = useState<WorkspaceView>({ type: 'overview' });
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Sync URL cleanly for unauthenticated vs authenticated routes
  useEffect(() => {
    if (!authReady) return;
    if (!user) {
      const targetPath =
        authMode === 'register'
          ? '/register'
          : authMode === 'forgot'
            ? '/forgot-password'
            : '/login';
      if (window.location.pathname !== targetPath) {
        window.history.replaceState(null, '', targetPath);
      }
    } else if (
      window.location.pathname === '/login' ||
      window.location.pathname === '/register' ||
      window.location.pathname === '/forgot-password' ||
      window.location.pathname === '/'
    ) {
      window.history.replaceState(null, '', '/dashboard');
    }
  }, [authReady, user, authMode]);

  // Subscribe to Firestore collections only when auth is ready and user is signed in
  const uid = user?.uid ?? null;
  useEffect(() => {
    if (!authReady || !uid) {
      setLists([]);
      setTasks([]);
      setListsLoaded(false);
      setTasksLoaded(false);
      setSyncError(null);
      setActiveView({ type: 'overview' });
      return;
    }

    setListsLoaded(false);
    setTasksLoaded(false);
    setSyncError(null);

    const unsubLists = subscribeToUserLists(
      uid,
      (nextLists) => {
        setLists(nextLists);
        setListsLoaded(true);
      },
      (err) => {
        setSyncError(getFriendlyFirestoreError(err));
        setListsLoaded(true);
      },
    );

    const unsubTasks = subscribeToUserTasks(
      uid,
      (nextTasks) => {
        setTasks(nextTasks);
        setTasksLoaded(true);
      },
      (err) => {
        setSyncError(getFriendlyFirestoreError(err));
        setTasksLoaded(true);
      },
    );

    return () => {
      unsubLists();
      unsubTasks();
    };
  }, [authReady, uid]);

  // If the currently viewed list is deleted, fall back to Overview
  useEffect(() => {
    if (
      activeView.type === 'list' &&
      listsLoaded &&
      !lists.some((l) => l.id === activeView.listId)
    ) {
      setActiveView({ type: 'overview' });
    }
  }, [activeView, lists, listsLoaded]);

  const openCountByList = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const list of lists) {
      counts[list.id] = 0;
    }
    for (const task of tasks) {
      if (!task.completed) {
        counts[task.listId] = (counts[task.listId] ?? 0) + 1;
      }
    }
    return counts;
  }, [lists, tasks]);

  const handleCreateList = async (name: string) => {
    if (!uid) throw new Error('You must be signed in to create a list.');
    try {
      const newId = await createTaskList(uid, name);
      setActiveView({ type: 'list', listId: newId });
    } catch (err) {
      throw new Error(getFriendlyFirestoreError(err));
    }
  };

  const handleRenameList = async (listId: string, name: string) => {
    try {
      await renameTaskList(listId, name);
    } catch (err) {
      throw new Error(getFriendlyFirestoreError(err));
    }
  };

  const handleDeleteList = async (listId: string) => {
    if (!uid) throw new Error('You must be signed in to delete a list.');
    try {
      await deleteTaskListWithTasks(uid, listId);
      if (activeView.type === 'list' && activeView.listId === listId) {
        setActiveView({ type: 'overview' });
      }
    } catch (err) {
      throw new Error(getFriendlyFirestoreError(err));
    }
  };

  const handleCreateTask = async (listId: string, description: string) => {
    if (!uid) throw new Error('You must be signed in to add tasks.');
    try {
      await createTask(uid, listId, description);
    } catch (err) {
      throw new Error(getFriendlyFirestoreError(err));
    }
  };

  const handleUpdateTaskDescription = async (
    taskId: string,
    description: string,
  ) => {
    try {
      await updateTaskDescription(taskId, description);
    } catch (err) {
      throw new Error(getFriendlyFirestoreError(err));
    }
  };

  const handleToggleTaskCompletion = async (
    taskId: string,
    nextCompleted: boolean,
  ) => {
    try {
      await toggleTaskCompletion(taskId, nextCompleted);
    } catch (err) {
      throw new Error(getFriendlyFirestoreError(err));
    }
  };

  const handleDeleteTask = async (taskId: string) => {
    try {
      await deleteTask(taskId);
    } catch (err) {
      throw new Error(getFriendlyFirestoreError(err));
    }
  };

  if (!authReady) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-6">
        <div className="w-11 h-11 rounded-xl bg-slate-900 flex items-center justify-center mb-4">
          <CheckSquare className="w-5 h-5 text-teal-400" aria-hidden="true" />
        </div>
        <div className="flex items-center gap-2 text-sm font-medium text-slate-700">
          <Loader2 className="w-4 h-4 animate-spin text-teal-600" aria-hidden="true" />
          <span>Restoring your session...</span>
        </div>
      </div>
    );
  }

  if (!user) {
    return <AuthPage mode={authMode} onModeChange={setAuthMode} />;
  }

  const activeListName =
    activeView.type === 'list'
      ? lists.find((l) => l.id === activeView.listId)?.name ?? 'Task List'
      : 'Overview';

  return (
    <div className="min-h-screen bg-slate-50 flex">
      <Sidebar
        lists={lists}
        openCountByList={openCountByList}
        activeView={activeView}
        userEmail={user.email ?? 'Signed-in user'}
        userName={user.displayName}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        onSelectView={setActiveView}
        onCreateList={handleCreateList}
        onLogout={logout}
      />

      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Header */}
        <header className="sticky top-0 z-20 h-16 bg-white border-b border-slate-200 px-4 sm:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-teal-600"
            >
              <Menu className="w-5 h-5" aria-hidden="true" />
            </button>
            <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-sm min-w-0">
              <button
                type="button"
                onClick={() => setActiveView({ type: 'overview' })}
                className="text-slate-500 hover:text-slate-900 font-medium whitespace-nowrap transition-colors"
              >
                Workspace
              </button>
              <span className="text-slate-300" aria-hidden="true">
                /
              </span>
              <h1 className="font-display font-semibold text-slate-900 truncate">
                {activeListName}
              </h1>
            </nav>
          </div>

          <div className="text-xs text-slate-500 hidden sm:block truncate max-w-[240px]">
            {user.email}
          </div>
        </header>

        {/* Main Content Viewport */}
        <main className="flex-1 p-4 sm:p-8 max-w-6xl w-full mx-auto">
          {syncError && (
            <div
              role="alert"
              className="mb-6 p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-800"
            >
              {syncError}
            </div>
          )}

          <TaskWorkspace
            lists={lists}
            tasks={tasks}
            openCountByList={openCountByList}
            activeView={activeView}
            isLoadingData={!listsLoaded || !tasksLoaded}
            onSelectView={setActiveView}
            onCreateList={handleCreateList}
            onRenameList={handleRenameList}
            onDeleteList={handleDeleteList}
            onCreateTask={handleCreateTask}
            onUpdateTaskDescription={handleUpdateTaskDescription}
            onToggleTaskCompletion={handleToggleTaskCompletion}
            onDeleteTask={handleDeleteTask}
          />
        </main>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <DashboardShell />
      </AuthProvider>
    </ErrorBoundary>
  );
}
