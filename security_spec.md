# TOG Consult — Security Specification

## 1. Data Invariants
1. **Default Deny**: Every Firestore path outside explicit rules is denied (`allow read, write: if false`).
2. **Admin Identity**: An admin is authenticated via Google (`request.auth != null && request.auth.token.email_verified == true`) and either matches the bootstrapped owner email (`toguy.baringaye@gmail.com`) or exists in `/admins/{uid}`. Clients can never write to `/admins/{uid}`.
3. **Quote Requests PII Isolation (`/quoteRequests/{requestId}`)**:
   - Visitors (authenticated or anonymous) may only `create` a new quote request with `status == 'nouveau'`, `adminNotes == ''`, valid string bounds, at least one contact method (`email` or `phone`), and server timestamps (`request.time`).
   - Only verified admins may `get`, `list`, `update`, or `delete` quote requests.
   - Admins updating a quote request can only mutate `status`, `adminNotes`, and `updatedAt` (`request.time`). Original client submission fields and `createdAt` remain immutable.
4. **Blog Posts Integrity (`/blogPosts/{postId}`)**:
   - Public visitors may only `get` or `list` articles where `published == true` (drafts are strictly admin-only).
   - Only verified admins may `create`, `update`, or `delete` blog posts.
   - `authorId` must equal `request.auth.uid` on create and is immutable on update.
   - `createdAt` must equal `request.time` on create and is immutable on update.

## 2. Adversarial ("Dirty Dozen") Payloads Rejected
1. Unauthenticated `list` on `/quoteRequests` → `PERMISSION_DENIED` (PII protection).
2. Non-admin signed-in `get` on `/quoteRequests/{id}` → `PERMISSION_DENIED` (PII protection).
3. Spoofed admin email with `email_verified: false` reading `/quoteRequests` → `PERMISSION_DENIED`.
4. Public `create` on `/quoteRequests` with `status: 'traite'` → `PERMISSION_DENIED`.
5. Public `create` on `/quoteRequests` with shadow field `isPaid: true` → `PERMISSION_DENIED` (`hasOnly`).
6. Public `create` on `/quoteRequests` with empty `email` and empty `phone` → `PERMISSION_DENIED`.
7. Public `create` on `/quoteRequests` with client-forged `createdAt` timestamp → `PERMISSION_DENIED`.
8. Non-admin `create` on `/admins/{uid}` (self-privilege escalation) → `PERMISSION_DENIED`.
9. Unauthenticated `list` on `/blogPosts` without `published == true` constraint → `PERMISSION_DENIED`.
10. Non-admin `create` / `update` / `delete` on `/blogPosts/{id}` → `PERMISSION_DENIED`.
11. Admin `update` on `/blogPosts/{id}` attempting to mutate `authorId` or `createdAt` → `PERMISSION_DENIED`.
12. Any write with invalid ID poisoning (e.g. `1500`-char or special-char doc ID) → `PERMISSION_DENIED` (`isValidId`).
