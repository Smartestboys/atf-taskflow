import { readFileSync } from 'node:fs';
import { describe, it, before, after } from 'node:test';
import {
  initializeTestEnvironment,
  assertFails,
  assertSucceeds,
  type RulesTestEnvironment,
} from '@firebase/rules-unit-testing';
import {
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  collection,
  query,
  where,
  serverTimestamp,
  Timestamp,
} from 'firebase/firestore';

let testEnv: RulesTestEnvironment;

const ALICE_UID = 'user_alice_123';
const BOB_UID = 'user_bob_456';
const ALICE_LIST_ID = 'list_alice_001';
const ALICE_TASK_ID = 'task_alice_001';

describe('Firestore Security Rules — Dirty Dozen & Owner Isolation', () => {
  before(async () => {
    testEnv = await initializeTestEnvironment({
      projectId: 'atf-todo-rules-test',
      firestore: {
        rules: readFileSync('firestore.rules', 'utf8'),
      },
    });

    await testEnv.withSecurityRulesDisabled(async (context) => {
      const adminDb = context.firestore();
      await setDoc(doc(adminDb, 'lists', ALICE_LIST_ID), {
        ownerId: ALICE_UID,
        name: 'Alice Sprint',
        createdAt: Timestamp.now(),
        updatedAt: Timestamp.now(),
      });
      await setDoc(doc(adminDb, 'tasks', ALICE_TASK_ID), {
        ownerId: ALICE_UID,
        listId: ALICE_LIST_ID,
        description: 'Prepare project brief',
        completed: false,
        completedAt: null,
        createdAt: Timestamp.now(),
        updatedAt: Timestamp.now(),
      });
    });
  });

  after(async () => {
    await testEnv.cleanup();
  });

  it('1. Denies unauthenticated reads on lists and tasks', async () => {
    const anonDb = testEnv.unauthenticatedContext().firestore();
    await assertFails(getDoc(doc(anonDb, 'lists', ALICE_LIST_ID)));
    await assertFails(getDocs(collection(anonDb, 'lists')));
    await assertFails(getDoc(doc(anonDb, 'tasks', ALICE_TASK_ID)));
  });

  it('2. Denies cross-user single-document read (IDOR)', async () => {
    const bobDb = testEnv.authenticatedContext(BOB_UID).firestore();
    await assertFails(getDoc(doc(bobDb, 'lists', ALICE_LIST_ID)));
    await assertFails(getDoc(doc(bobDb, 'tasks', ALICE_TASK_ID)));
  });

  it('3. Denies cross-user or unfiltered list queries', async () => {
    const bobDb = testEnv.authenticatedContext(BOB_UID).firestore();
    await assertFails(getDocs(collection(bobDb, 'lists')));
    await assertFails(
      getDocs(query(collection(bobDb, 'tasks'), where('ownerId', '==', ALICE_UID))),
    );
    await assertSucceeds(
      getDocs(query(collection(bobDb, 'lists'), where('ownerId', '==', BOB_UID))),
    );
  });

  it('4. Denies identity spoofing on list creation', async () => {
    const bobDb = testEnv.authenticatedContext(BOB_UID).firestore();
    await assertFails(
      setDoc(doc(bobDb, 'lists', 'spoof_list'), {
        ownerId: ALICE_UID,
        name: 'Hijacked List',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      }),
    );
  });

  it('5. Denies shadow/ghost field injection', async () => {
    const aliceDb = testEnv.authenticatedContext(ALICE_UID).firestore();
    await assertFails(
      setDoc(doc(aliceDb, 'lists', 'ghost_list'), {
        ownerId: ALICE_UID,
        name: 'Valid Name',
        isAdmin: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      }),
    );
  });

  it('6. Denies ID poisoning and oversized list names', async () => {
    const aliceDb = testEnv.authenticatedContext(ALICE_UID).firestore();
    await assertFails(
      setDoc(doc(aliceDb, 'lists', 'a'.repeat(150)), {
        ownerId: ALICE_UID,
        name: 'Too Long ID',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      }),
    );
    await assertFails(
      setDoc(doc(aliceDb, 'lists', 'valid_id_len'), {
        ownerId: ALICE_UID,
        name: 'x'.repeat(81),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      }),
    );
  });

  it('7. Denies creating a task attached to another user list', async () => {
    const bobDb = testEnv.authenticatedContext(BOB_UID).firestore();
    await assertFails(
      setDoc(doc(bobDb, 'tasks', 'bob_cross_task'), {
        ownerId: BOB_UID,
        listId: ALICE_LIST_ID,
        description: 'Injected task',
        completed: false,
        completedAt: null,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      }),
    );
  });

  it('8. Denies forged client timestamps', async () => {
    const aliceDb = testEnv.authenticatedContext(ALICE_UID).firestore();
    await assertFails(
      setDoc(doc(aliceDb, 'lists', 'forged_ts_list'), {
        ownerId: ALICE_UID,
        name: 'Forged Time',
        createdAt: Timestamp.fromDate(new Date('2020-01-01T00:00:00Z')),
        updatedAt: serverTimestamp(),
      }),
    );
  });

  it('9. Denies tampering with immutable fields on update', async () => {
    const aliceDb = testEnv.authenticatedContext(ALICE_UID).firestore();
    await assertFails(
      updateDoc(doc(aliceDb, 'tasks', ALICE_TASK_ID), {
        ownerId: BOB_UID,
        updatedAt: serverTimestamp(),
      }),
    );
    await assertFails(
      updateDoc(doc(aliceDb, 'tasks', ALICE_TASK_ID), {
        listId: 'other_list',
        updatedAt: serverTimestamp(),
      }),
    );
  });

  it('10. Denies creating a task with invalid initial completion state', async () => {
    const aliceDb = testEnv.authenticatedContext(ALICE_UID).firestore();
    await assertFails(
      setDoc(doc(aliceDb, 'tasks', 'bad_init_task'), {
        ownerId: ALICE_UID,
        listId: ALICE_LIST_ID,
        description: 'Already done',
        completed: true,
        completedAt: null,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      }),
    );
  });

  it('11. Denies value poisoning on whitelisted update keys', async () => {
    const aliceDb = testEnv.authenticatedContext(ALICE_UID).firestore();
    await assertFails(
      updateDoc(doc(aliceDb, 'tasks', ALICE_TASK_ID), {
        description: '',
        updatedAt: serverTimestamp(),
      }),
    );
    await assertFails(
      updateDoc(doc(aliceDb, 'tasks', ALICE_TASK_ID), {
        description: 'x'.repeat(501),
        updatedAt: serverTimestamp(),
      }),
    );
  });

  it('12. Denies cross-user updates and deletes while allowing valid owner flow', async () => {
    const bobDb = testEnv.authenticatedContext(BOB_UID).firestore();
    const aliceDb = testEnv.authenticatedContext(ALICE_UID).firestore();

    await assertFails(
      updateDoc(doc(bobDb, 'lists', ALICE_LIST_ID), {
        name: 'Bob Renamed',
        updatedAt: serverTimestamp(),
      }),
    );
    await assertFails(deleteDoc(doc(bobDb, 'tasks', ALICE_TASK_ID)));

    await assertSucceeds(
      updateDoc(doc(aliceDb, 'tasks', ALICE_TASK_ID), {
        completed: true,
        completedAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      }),
    );
    await assertSucceeds(
      updateDoc(doc(aliceDb, 'tasks', ALICE_TASK_ID), {
        completed: false,
        completedAt: null,
        updatedAt: serverTimestamp(),
      }),
    );
  });
});
