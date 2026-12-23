import { useState } from 'react';
import { Check, Edit3, Loader2, RotateCcw, Trash2 } from 'lucide-react';
import { MAX_TASK_DESCRIPTION_LENGTH, type Task } from '../types/todo';
import { validateTaskDescription } from '../lib/authErrors';

interface TaskRowProps {
  task: Task;
  listName?: string;
  isToggling: boolean;
  onSelectList?: (listId: string) => void;
  onToggleComplete: (task: Task) => Promise<void>;
  onUpdateDescription: (taskId: string, description: string) => Promise<void>;
  onRequestDelete: (task: Task) => void;
}

export function TaskRow({
  task,
  listName,
  isToggling,
  onSelectList,
  onToggleComplete,
  onUpdateDescription,
  onRequestDelete,
}: TaskRowProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [draft, setDraft] = useState('');
  const [editError, setEditError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const startEdit = () => {
    setDraft(task.description);
    setEditError(null);
    setIsEditing(true);
  };

  const cancelEdit = () => {
    setIsEditing(false);
    setEditError(null);
  };

  const handleSave = async () => {
    setEditError(null);
    const err = validateTaskDescription(draft);
    if (err) {
      setEditError(err);
      return;
    }
    if (draft.trim() === task.description) {
      cancelEdit();
      return;
    }

    setIsSaving(true);
    try {
      await onUpdateDescription(task.id, draft);
      setIsEditing(false);
    } catch (error) {
      setEditError(
        error instanceof Error ? error.message : 'Unable to update task.',
      );
    } finally {
      setIsSaving(false);
    }
  };

  const remainingChars = MAX_TASK_DESCRIPTION_LENGTH - draft.length;
  const showCharCount = draft.length >= MAX_TASK_DESCRIPTION_LENGTH - 80;

  return (
    <li
      className={`px-4 sm:px-6 py-3.5 transition-colors ${
        task.completed ? 'bg-slate-50/90' : 'bg-white hover:bg-slate-50/60'
      }`}
    >
      {isEditing ? (
        <div className="space-y-2 py-1">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
            <label htmlFor={`edit-task-${task.id}`} className="sr-only">
              Edit task description
            </label>
            <input
              id={`edit-task-${task.id}`}
              type="text"
              autoFocus
              maxLength={MAX_TASK_DESCRIPTION_LENGTH}
              value={draft}
              onChange={(e) => {
                setDraft(e.target.value);
                if (editError) setEditError(null);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  void handleSave();
                } else if (e.key === 'Escape') {
                  cancelEdit();
                }
              }}
              className="flex-1 min-h-[44px] px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-sm text-slate-900 focus:border-teal-600 focus:outline-2 focus:outline-teal-600/20"
            />
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => void handleSave()}
                disabled={isSaving}
                className="min-h-[44px] px-4 py-2 rounded-lg bg-teal-600 text-xs font-medium text-white hover:bg-teal-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600 transition-colors disabled:opacity-60 whitespace-nowrap"
              >
                {isSaving ? 'Saving...' : 'Save'}
              </button>
              <button
                type="button"
                onClick={cancelEdit}
                disabled={isSaving}
                className="min-h-[44px] px-3.5 py-2 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-teal-600 transition-colors whitespace-nowrap"
              >
                Cancel
              </button>
            </div>
          </div>
          <div className="flex items-center justify-between gap-2">
            {editError ? (
              <p role="alert" className="text-xs text-red-700 font-medium">
                {editError}
              </p>
            ) : (
              <span className="text-xs text-slate-500">
                Press Enter to save or Escape to cancel
              </span>
            )}
            {showCharCount && (
              <span
                className={`font-mono text-xs tabular-nums ${
                  remainingChars <= 20 ? 'text-amber-700' : 'text-slate-500'
                }`}
              >
                {remainingChars} left
              </span>
            )}
          </div>
        </div>
      ) : (
        <div className="flex items-start sm:items-center justify-between gap-2 sm:gap-4">
          <div className="flex items-start gap-1.5 sm:gap-2 min-w-0 flex-1">
            {/* 44x44px touch target around the 22px checkbox */}
            <button
              type="button"
              onClick={() => void onToggleComplete(task)}
              disabled={isToggling}
              aria-label={
                task.completed
                  ? `Reopen task: ${task.description}`
                  : `Mark task completed: ${task.description}`
              }
              aria-pressed={task.completed}
              className="min-h-[44px] min-w-[44px] -ml-2 -my-1 flex items-center justify-center rounded-lg shrink-0 focus-visible:outline-2 focus-visible:outline-teal-600 disabled:opacity-60"
            >
              <span
                className={`w-[22px] h-[22px] rounded-md border flex items-center justify-center transition-colors ${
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
              </span>
            </button>

            <div className="min-w-0 flex-1 pt-2 sm:pt-0">
              <p
                className={`text-sm leading-relaxed break-words ${
                  task.completed
                    ? 'line-through text-slate-500'
                    : 'text-slate-900 font-medium'
                }`}
              >
                {task.description}
              </p>
              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500 mt-0.5">
                {listName && onSelectList && (
                  <>
                    <button
                      type="button"
                      onClick={() => onSelectList(task.listId)}
                      className="font-medium text-slate-600 hover:text-teal-700 hover:underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-teal-600 rounded truncate max-w-[180px]"
                    >
                      {listName}
                    </button>
                    <span aria-hidden="true">·</span>
                  </>
                )}
                <span>{task.completed ? 'Completed' : 'Open'}</span>
                {task.completed && task.completedAt ? (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">
                      Done {task.completedAt.toDate().toLocaleDateString()}
                    </span>
                  </>
                ) : task.createdAt ? (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">
                      Added {task.createdAt.toDate().toLocaleDateString()}
                    </span>
                  </>
                ) : null}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-0.5 sm:gap-1 shrink-0 pt-0.5 sm:pt-0">
            {task.completed && (
              <button
                type="button"
                onClick={() => void onToggleComplete(task)}
                disabled={isToggling}
                aria-label={`Reopen task ${task.description}`}
                className="min-h-[40px] inline-flex items-center gap-1.5 px-2.5 py-2 rounded-lg text-xs font-medium text-teal-700 hover:bg-teal-50 focus-visible:outline-2 focus-visible:outline-teal-600 transition-colors whitespace-nowrap"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span className="hidden md:inline">Reopen</span>
              </button>
            )}
            <button
              type="button"
              onClick={startEdit}
              aria-label={`Edit task ${task.description}`}
              className="min-h-[40px] min-w-[40px] md:min-w-0 inline-flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-lg text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-teal-600 transition-colors whitespace-nowrap"
            >
              <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden md:inline">Edit</span>
            </button>
            <button
              type="button"
              onClick={() => onRequestDelete(task)}
              aria-label={`Delete task ${task.description}`}
              className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center p-2 rounded-lg text-slate-500 hover:text-red-600 hover:bg-red-50 focus-visible:outline-2 focus-visible:outline-red-600 transition-colors"
            >
              <Trash2 className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}
    </li>
  );
}
