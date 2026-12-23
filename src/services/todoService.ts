import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import {
  ID_PATTERN,
  MAX_LIST_NAME_LENGTH,
  MAX_TASK_DESCRIPTION_LENGTH,
  type Task,
  type TaskList,
} from '../types/todo';

function assertValidId(id: string, label: string) {
  if (!id || id.length > 128 || !ID_PATTERN.test(id)) {
    throw new Error(`Invalid ${label} identifier.`);
  }
}

function assertValidListName(rawName: string): string {
  const name = rawName.trim();
  if (!name) {
    throw new Error('List name cannot be empty.');
  }
  if (name.length > MAX_LIST_NAME_LENGTH) {
    throw new Error(`List name must be ${MAX_LIST_NAME_LENGTH} characters or fewer.`);
  }
  return name;
}

function assertValidTaskDescription(rawDescription: string): string {
  const description = rawDescription.trim();
  if (!description) {
    throw new Error('Task description cannot be empty.');
  }
  if (description.length > MAX_TASK_DESCRIPTION_LENGTH) {
    throw new Error(
      `Task description must be ${MAX_TASK_DESCRIPTION_LENGTH} characters or fewer.`,
    );
  }
  return description;
}

export function subscribeToUserLists(
  uid: string,
  onData: (lists: TaskList[]) => void,
  onError: (error: Error) => void,
): Unsubscribe {
  const path = 'lists';
  const q = query(
    collection(db, path),
    where('ownerId', '==', uid),
    limit(100),
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const items: TaskList[] = snapshot.docs.map((docSnap) => {
        const data = docSnap.data();
        return {
          id: docSnap.id,
          ownerId: String(data.ownerId ?? ''),
          name: String(data.name ?? ''),
          createdAt: data.createdAt ?? null,
          updatedAt: data.updatedAt ?? null,
        };
      });
      items.sort((a, b) => {
        const ta = a.createdAt?.toMillis() ?? Number.MAX_SAFE_INTEGER;
        const tb = b.createdAt?.toMillis() ?? Number.MAX_SAFE_INTEGER;
        return ta - tb;
      });
      onData(items);
    },
    (err) => {
      try {
        handleFirestoreError(err, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    },
  );
}

export function subscribeToUserTasks(
  uid: string,
  onData: (tasks: Task[]) => void,
  onError: (error: Error) => void,
): Unsubscribe {
  const path = 'tasks';
  const q = query(
    collection(db, path),
    where('ownerId', '==', uid),
    limit(500),
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const items: Task[] = snapshot.docs.map((docSnap) => {
        const data = docSnap.data();
        return {
          id: docSnap.id,
          ownerId: String(data.ownerId ?? ''),
          listId: String(data.listId ?? ''),
          description: String(data.description ?? ''),
          completed: Boolean(data.completed),
          completedAt: data.completedAt ?? null,
          createdAt: data.createdAt ?? null,
          updatedAt: data.updatedAt ?? null,
        };
      });
      items.sort((a, b) => {
        if (a.completed !== b.completed) {
          return a.completed ? 1 : -1;
        }
        const ta = a.createdAt?.toMillis() ?? Number.MAX_SAFE_INTEGER;
        const tb = b.createdAt?.toMillis() ?? Number.MAX_SAFE_INTEGER;
        return tb - ta;
      });
      onData(items);
    },
    (err) => {
      try {
        handleFirestoreError(err, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    },
  );
}

export async function createTaskList(uid: string, rawName: string): Promise<string> {
  assertValidId(uid, 'user');
  const name = assertValidListName(rawName);

  const ref = doc(collection(db, 'lists'));
  const path = `lists/${ref.id}`;
  try {
    await setDoc(ref, {
      ownerId: uid,
      name,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return ref.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function renameTaskList(listId: string, rawName: string): Promise<void> {
  assertValidId(listId, 'list');
  const name = assertValidListName(rawName);

  const path = `lists/${listId}`;
  try {
    await updateDoc(doc(db, 'lists', listId), {
      name,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteTaskListWithTasks(
  uid: string,
  listId: string,
): Promise<void> {
  assertValidId(uid, 'user');
  assertValidId(listId, 'list');

  const path = `lists/${listId}`;
  try {
    const tasksSnap = await getDocs(
      query(
        collection(db, 'tasks'),
        where('ownerId', '==', uid),
        limit(500),
      ),
    );

    const docsToDelete = tasksSnap.docs
      .filter((d) => d.data().listId === listId)
      .map((d) => d.ref);
    const BATCH_LIMIT = 450;

    for (let i = 0; i < docsToDelete.length; i += BATCH_LIMIT) {
      const chunk = docsToDelete.slice(i, i + BATCH_LIMIT);
      const batch = writeBatch(db);
      for (const taskRef of chunk) {
        batch.delete(taskRef);
      }
      if (i + BATCH_LIMIT >= docsToDelete.length) {
        batch.delete(doc(db, 'lists', listId));
      }
      await batch.commit();
    }

    if (docsToDelete.length === 0) {
      await deleteDoc(doc(db, 'lists', listId));
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function clearCompletedTasks(
  uid: string,
  taskIds: string[],
): Promise<number> {
  assertValidId(uid, 'user');
  if (taskIds.length === 0) return 0;

  for (const id of taskIds) {
    assertValidId(id, 'task');
  }

  const BATCH_LIMIT = 450;
  try {
    for (let i = 0; i < taskIds.length; i += BATCH_LIMIT) {
      const chunk = taskIds.slice(i, i + BATCH_LIMIT);
      const batch = writeBatch(db);
      for (const taskId of chunk) {
        batch.delete(doc(db, 'tasks', taskId));
      }
      await batch.commit();
    }
    return taskIds.length;
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, 'tasks');
  }
}

export async function createTask(
  uid: string,
  listId: string,
  rawDescription: string,
): Promise<string> {
  assertValidId(uid, 'user');
  assertValidId(listId, 'list');
  const description = assertValidTaskDescription(rawDescription);

  const ref = doc(collection(db, 'tasks'));
  const path = `tasks/${ref.id}`;
  try {
    await setDoc(ref, {
      ownerId: uid,
      listId,
      description,
      completed: false,
      completedAt: null,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return ref.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateTaskDescription(
  taskId: string,
  rawDescription: string,
): Promise<void> {
  assertValidId(taskId, 'task');
  const description = assertValidTaskDescription(rawDescription);

  const path = `tasks/${taskId}`;
  try {
    await updateDoc(doc(db, 'tasks', taskId), {
      description,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function toggleTaskCompletion(
  taskId: string,
  nextCompleted: boolean,
): Promise<void> {
  assertValidId(taskId, 'task');
  const path = `tasks/${taskId}`;
  try {
    await updateDoc(doc(db, 'tasks', taskId), {
      completed: nextCompleted,
      completedAt: nextCompleted ? serverTimestamp() : null,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteTask(taskId: string): Promise<void> {
  assertValidId(taskId, 'task');
  const path = `tasks/${taskId}`;
  try {
    await deleteDoc(doc(db, 'tasks', taskId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
