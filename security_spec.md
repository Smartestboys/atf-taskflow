# Security Specification & Payload-First TDD

## 1. Data Invariants

1. **Authentication Boundary**: Unauthenticated requests (`request.auth == null`) are denied all read and write access across all collections.
2. **Strict Ownership (`ownerId`)**: Every `TaskList` (`/lists/{listId}`) and `Task` (`/tasks/{taskId}`) document MUST include `ownerId == request.auth.uid` on creation, and `ownerId` is immutable on updates.
3. **Referential Integrity**: A `Task` cannot be created unless its referenced `listId` exists in `/lists/{listId}` and belongs to the same authenticated `request.auth.uid`.
4. **Immutable Lineage**: `ownerId`, `createdAt`, and (for tasks) `listId` cannot be altered after creation.
5. **Server-Side Temporal Integrity**: `createdAt` and `updatedAt` (and `completedAt` on completion) MUST equal `request.time`. Client-forged timestamps are rejected.
6. **Strict Schema & Bounds**: Unknown/ghost fields are rejected via `hasAll` + `hasOnly` on creates and `affectedKeys().hasOnly(...)` on updates. All IDs match `^[a-zA-Z0-9_\-]+$` (`<= 128` chars), list names are `1..80` chars, and task descriptions are `1..500` chars.
7. **State Transition Integrity**: New tasks must start open (`completed: false`, `completedAt: null`). Completing sets `completed: true` and `completedAt == request.time`. Reopening sets `completed: false` and `completedAt: null`.
8. **Query Isolation**: `allow list` rules explicitly enforce `resource.data.ownerId == request.auth.uid` so cross-user scraping is rejected at the database layer.

## 2. The "Dirty Dozen" Attack Payloads

1. **Unauthenticated List Read**: Unauthenticated client attempts `getDoc` or `getDocs` on `/lists`. Expected: `PERMISSION_DENIED`.
2. **Cross-User List Read (IDOR)**: User B attempts `getDoc` on User A's `/lists/{listA}`. Expected: `PERMISSION_DENIED`.
3. **Cross-User List Query Scraping**: User B queries `/lists` without `where('ownerId', '==', userB.uid)` or with `where('ownerId', '==', userA.uid)`. Expected: `PERMISSION_DENIED`.
4. **Identity Spoofing on List Create**: User B creates `/lists/listX` with `{ ownerId: userA.uid, name: "Hijack", ... }`. Expected: `PERMISSION_DENIED`.
5. **Shadow / Ghost Field Injection**: User A creates `/lists/listY` with `{ ownerId: userA.uid, name: "Work", isAdmin: true, createdAt: serverTimestamp(), updatedAt: serverTimestamp() }`. Expected: `PERMISSION_DENIED`.
6. **Resource Exhaustion / ID Poisoning**: User A writes to `/lists/${"a".repeat(200)}` or sets `name` to `"x".repeat(81)` or `""`. Expected: `PERMISSION_DENIED`.
7. **Orphaned / Cross-User Task Attachment**: User B creates a task with `ownerId: userB.uid` and `listId: listOwnedByUserA`. Expected: `PERMISSION_DENIED`.
8. **Forged Timestamp Injection**: User A creates a task with `createdAt: new Date('2020-01-01')` instead of `serverTimestamp()`. Expected: `PERMISSION_DENIED`.
9. **Immutable Field Tampering on Update**: User A updates a task attempting to change `ownerId`, `listId`, or `createdAt`. Expected: `PERMISSION_DENIED`.
10. **Invalid Initial State on Task Create**: User A creates a task directly with `completed: true` and `completedAt: null`. Expected: `PERMISSION_DENIED`.
11. **Value Poisoning on Whitelisted Update Key**: User A updates a task's `description` to `""` or `"x".repeat(501)` or a number `12345`. Expected: `PERMISSION_DENIED`.
12. **Cross-User Update / Delete**: User B attempts to rename or delete User A's list or task. Expected: `PERMISSION_DENIED`.
