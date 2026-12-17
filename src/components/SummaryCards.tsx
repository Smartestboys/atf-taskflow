import { CheckCircle2, CircleDot, FolderKanban, TrendingUp } from 'lucide-react';

interface SummaryCardsProps {
  totalLists: number;
  openTasks: number;
  completedTasks: number;
}

export function SummaryCards({
  totalLists,
  openTasks,
  completedTasks,
}: SummaryCardsProps) {
  const totalTasks = openTasks + completedTasks;
  const completionRate =
    totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

  return (
    <section aria-label="Workspace summary" className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
      <div className="bg-white border border-slate-200 rounded-xl p-5">
        <div className="flex items-center justify-between gap-2 mb-3">
          <span className="text-sm font-medium text-slate-600">Task Lists</span>
          <FolderKanban className="w-4 h-4 text-slate-500" aria-hidden="true" />
        </div>
        <p className="font-mono text-2xl font-semibold text-slate-900 tabular-nums">
          {totalLists}
        </p>
        <p className="text-xs text-slate-500 mt-1">Active workspaces</p>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-5">
        <div className="flex items-center justify-between gap-2 mb-3">
          <span className="text-sm font-medium text-slate-600">Open Tasks</span>
          <CircleDot className="w-4 h-4 text-teal-600" aria-hidden="true" />
        </div>
        <p className="font-mono text-2xl font-semibold text-slate-900 tabular-nums">
          {openTasks}
        </p>
        <p className="text-xs text-slate-500 mt-1">Remaining to complete</p>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-5">
        <div className="flex items-center justify-between gap-2 mb-3">
          <span className="text-sm font-medium text-slate-600">Completed Tasks</span>
          <CheckCircle2 className="w-4 h-4 text-teal-600" aria-hidden="true" />
        </div>
        <p className="font-mono text-2xl font-semibold text-slate-900 tabular-nums">
          {completedTasks}
        </p>
        <p className="text-xs text-slate-500 mt-1">Finished items</p>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-5">
        <div className="flex items-center justify-between gap-2 mb-3">
          <span className="text-sm font-medium text-slate-600">Completion Rate</span>
          <TrendingUp className="w-4 h-4 text-slate-500" aria-hidden="true" />
        </div>
        <p className="font-mono text-2xl font-semibold text-slate-900 tabular-nums">
          {completionRate}%
        </p>
        <p className="text-xs text-slate-500 mt-1">
          {totalTasks === 0 ? 'No tasks logged yet' : `${completedTasks} of ${totalTasks} done`}
        </p>
      </div>
    </section>
  );
}
