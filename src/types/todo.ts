import type { Timestamp } from 'firebase/firestore';

// Validation constants synchronized verbatim with firebase-blueprint.json & firestore.rules
export const MAX_LIST_NAME_LENGTH = 80;
export const MAX_TASK_DESCRIPTION_LENGTH = 500;
export const ID_PATTERN = /^[a-zA-Z0-9_-]+$/;

export interface TaskList {
  id: string;
  ownerId: string;
  name: string;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export interface Task {
  id: string;
  ownerId: string;
  listId: string;
  description: string;
  completed: boolean;
  completedAt: Timestamp | null;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export interface ListTaskStats {
  open: number;
  completed: number;
  total: number;
  completionRate: number;
}

export type TaskStatusFilter = 'all' | 'open' | 'completed';

export type TaskSortOption = 'open-first' | 'newest' | 'oldest' | 'alpha';

export type WorkspaceView =
  | { type: 'overview' }
  | { type: 'all-tasks'; initialFilter?: TaskStatusFilter }
  | { type: 'list'; listId: string };
