# Security Specification — ديوان السحاب (Cloud Library & Audio Publisher)

## 1. Data Invariants
1. **Default Deny**: Any unmatched path is strictly denied (`allow read, write: if false`).
2. **Public vs Private Isolation**: Friends and visitors may only read (`get`/`list`) documents in `/works` and `/shelves` where `resource.data.visibility == 'public'`. Private drafts are readable strictly by their `ownerId` or a verified admin.
3. **Zero PII Exposure**: No emails, phone numbers, or private addresses are stored in `/works`, `/shelves`, or `/libraryProfile`.
4. **Relational Integrity (Master Gate)**: A work in `/works/{workId}` cannot be created unless its referenced parent shelf `/shelves/$(incoming().shelfId)` exists in Firestore.
5. **Verified Identity & Anti-Spoofing**: Every write requires `request.auth != null && request.auth.token.email_verified == true`, and `incoming().ownerId == request.auth.uid` on create. Admin email checks strictly enforce `request.auth.token.email_verified == true`.
6. **Temporal Integrity & Immutability**: `createdAt` must equal `request.time` on create and remain immutable on update; `updatedAt` must equal `request.time` on every write; `ownerId` is immutable after creation.
7. **Strict Schema & Bounds**: Every string has explicit `.size()` bounds matching `firebase-blueprint.json`; `tags` is strictly bounded to `<= 8` items; all document IDs and reference IDs match `^[a-zA-Z0-9_\\-]+$` (`<= 128` chars); shadow fields are blocked via `hasAll` + `hasOnly` and `affectedKeys().hasOnly(...)`.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Shadow Field Injection on Create**: Creating a `/works/w1` document containing extra field `isAdmin: true` -> MUST be denied by `keys().hasOnly(...)`.
2. **Owner Spoofing on Create**: User A creating `/works/w2` with `ownerId: "userB"` -> MUST be denied by `incoming().ownerId == request.auth.uid`.
3. **Orphaned Work Creation**: Creating `/works/w3` referencing non-existent `shelfId: "ghost-shelf"` -> MUST be denied by `exists(/databases/$(database)/documents/shelves/ghost-shelf)`.
4. **Unverified Email Write**: Authenticated user with `email_verified: false` attempting to create a shelf -> MUST be denied by `isVerifiedUser()`.
5. **Admin Email Spoofing**: Attacker with `email: "sendiaye123@gmail.com"` and `email_verified: false` attempting to delete another user's work -> MUST be denied.
6. **ID Poisoning**: Attempting to create `/works/` with a 200-character or special-character document ID (`"../../evil"`) -> MUST be denied by `isValidId(workId)`.
7. **Denial-of-Wallet Oversized String**: Creating a work with `title` of 500 chars (> 160) or `description` of 5000 chars (> 1200) -> MUST be denied by `.size()` checks.
8. **Unbounded Tags Array**: Creating a work with 25 tags (> 8) or non-string tag elements -> MUST be denied by `isValidTags(data.tags)`.
9. **Client Timestamp Forgery**: Creating a work with backdated `createdAt` not equal to `request.time` -> MUST be denied by `incoming().createdAt == request.time`.
10. **Immutable Owner Tampering on Update**: Updating `/works/w1` to change `ownerId` or `createdAt` -> MUST be denied by `affectedKeys().hasOnly(...)` and immutability checks.
11. **Value Poisoning on Allowed Update Field**: Updating `title` to a number `12345` or empty string `""` -> MUST be denied because `isValidWork(incoming())` runs at the top of `allow update`.
12. **Private Draft Scraping via Unfiltered List**: Unauthenticated visitor querying `/works` without `where('visibility', '==', 'public')` -> MUST be denied because `allow list` checks `existing().visibility == 'public'`.
