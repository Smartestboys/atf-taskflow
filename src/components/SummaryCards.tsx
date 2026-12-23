import { CheckCircle2, CircleDot, FolderKanban, TrendingUp } from 'lucide-react';
import type { WorkspaceView } from '../types/todo';

interface SummaryCardsProps {
  totalLists: number;
  openTasks: number;
  completedTasks: number;
  onNavigate: (view: WorkspaceView) => void;
}

export function SummaryCards({
  totalLists,
  openTasks,
  completedTasks,
  onNavigate,
}: SummaryCardsProps) {
  const totalTasks = openTasks + completedTasks;
  const completionRate =
    totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

  return (
    <section aria-label="Workspace summary" className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
      <button
        type="button"
        onClick={() => onNavigate({ type: 'overview' })}
        className="text-left bg-white border border-slate-200 hover:border-slate-300 rounded-xl p-5 transition-colors focus-visible:outline-2 focus-visible:outline-teal-600"
      >
        <div className="flex items-center justify-between gap-2 mb-3">
          <span className="text-sm font-medium text-slate-600">Task Lists</span>
          <FolderKanban className="w-4 h-4 text-slate-500" aria-hidden="true" />
        </div>
        <p className="font-mono text-2xl font-semibold text-slate-900 tabular-nums">
          {totalLists}
        </p>
        <p className="text-xs text-slate-500 mt-1">
          {totalLists === 1 ? '1 active workspace' : `${totalLists} active workspaces`}
        </p>
      </button>

      <button
        type="button"
        onClick={() => onNavigate({ type: 'all-tasks', initialFilter: 'open' })}
        className="text-left bg-white border border-slate-200 hover:border-teal-500/60 rounded-xl p-5 transition-colors focus-visible:outline-2 focus-visible:outline-teal-600"
      >
        <div className="flex items-center justify-between gap-2 mb-3">
          <span className="text-sm font-medium text-slate-600">Open Tasks</span>
          <CircleDot className="w-4 h-4 text-teal-600" aria-hidden="true" />
        </div>
        <p className="font-mono text-2xl font-semibold text-slate-900 tabular-nums">
          {openTasks}
        </p>
        <p className="text-xs text-slate-500 mt-1">
          {openTasks === 0 ? 'All caught up' : 'View remaining items'}
        </p>
      </button>

      <button
        type="button"
        onClick={() => onNavigate({ type: 'all-tasks', initialFilter: 'completed' })}
        className="text-left bg-white border border-slate-200 hover:border-teal-500/60 rounded-xl p-5 transition-colors focus-visible:outline-2 focus-visible:outline-teal-600"
      >
        <div className="flex items-center justify-between gap-2 mb-3">
          <span className="text-sm font-medium text-slate-600">Completed Tasks</span>
          <CheckCircle2 className="w-4 h-4 text-teal-600" aria-hidden="true" />
        </div>
        <p className="font-mono text-2xl font-semibold text-slate-900 tabular-nums">
          {completedTasks}
        </p>
        <p className="text-xs text-slate-500 mt-1">
          {completedTasks === 0 ? 'None finished yet' : 'View finished items'}
        </p>
      </button>

      <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between gap-2 mb-3">
            <span className="text-sm font-medium text-slate-600">Overall Progress</span>
            <TrendingUp className="w-4 h-4 text-slate-500" aria-hidden="true" />
          </div>
          <div className="flex items-baseline justify-between gap-2">
            <p className="font-mono text-2xl font-semibold text-slate-900 tabular-nums">
              {completionRate}%
            </p>
            <span className="text-xs text-slate-500 tabular-nums">
              {totalTasks === 0 ? 'No tasks' : `${completedTasks} of ${totalTasks}`}
            </span>
          </div>
        </div>
        <div
          className="mt-3 h-1.5 w-full rounded-full bg-slate-100 overflow-hidden"
          role="progressbar"
          aria-valuenow={completionRate}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Overall task completion progress"
        >
          <div
            className="h-full bg-teal-600 rounded-full transition-transform duration-300 origin-left"
            style={{ transform: `scaleX(${completionRate / 100})` }}
          />
        </div>
      </div>
    </section>
  );
}
