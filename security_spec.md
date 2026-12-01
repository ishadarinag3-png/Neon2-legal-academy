# Legal Academy — Stage 2B Firestore Security Specification

## 1. Data Invariants

1. **Zero Self-Promotion:** No client (signed-out, signed-in learner, or Owner via client SDK) may create, update, or delete any document in `/owners/{ownerId}`. Owner grants are created exclusively out-of-band in the Firebase Console.
2. **PII Isolation on Owners:** Signed-in users may only `get` their own `/owners/{request.auth.uid}` document to check whether they hold Owner privileges. Listing `/owners` or reading another UID's document is denied.
3. **Public Site Settings Read (Single Doc Only):** Anyone (signed-out or signed-in) may `get` `/settings/site` so the public homepage renders the saved Site Name, Homepage Heading, and Homepage Introduction (falling back to defaults for any unsaved field). Listing `/settings` or reading any other `settingId` is denied.
4. **Verified Owner Writes Only:** Only a signed-in user with `request.auth.token.email_verified == true` AND an existing `/owners/$(request.auth.uid)` document where `data.role == 'owner'` may `create` or `update` `/settings/site`.
5. **Strict Schema, Site Name Preservation & Temporal Integrity:** `/settings/site` writes must always retain `siteName` (2–80 chars, single-line trimmed), `updatedAt == request.time`, and `updatedBy == request.auth.uid`, and may only include optional `homepageHeading` (5–160 chars, single-line trimmed) and `homepageIntro` (10–600 chars, trimmed plain text). No shadow fields or deletions are allowed.

## 2. The "Dirty Dozen" Adversarial Payloads

| # | Attack Vector | Actor | Target | Payload / Action | Expected |
|---|---|---|---|---|---|
| 1 | Unauthenticated write | Signed-out visitor | `set /settings/site` | `{ siteName: "Hacked", homepageHeading: "Fake Heading", homepageIntro: "Fake intro text", updatedAt: serverTime, updatedBy: "anon" }` | `PERMISSION_DENIED` |
| 2 | Non-owner signed-in write | Signed-in learner (`uid_learner`) | `update /settings/site` | `{ siteName: "Legal Academy", homepageHeading: "Learner Edit", homepageIntro: "Learner intro text here", updatedAt: serverTime, updatedBy: "uid_learner" }` | `PERMISSION_DENIED` |
| 3 | Self-assign Owner role | Signed-in learner (`uid_learner`) | `set /owners/uid_learner` | `{ role: "owner", email: "learner@example.com" }` | `PERMISSION_DENIED` |
| 4 | Owner self-modify role doc | Verified Owner (`uid_owner`) | `update /owners/uid_owner` | `{ role: "owner", email: "other@example.com" }` | `PERMISSION_DENIED` |
| 5 | Cross-user Owner PII read | Signed-in learner (`uid_learner`) | `get /owners/uid_owner` | Read another user's owner doc | `PERMISSION_DENIED` |
| 6 | Owner directory scraping | Verified Owner (`uid_owner`) | `list /owners` | Query collection `/owners` | `PERMISSION_DENIED` |
| 7 | Unverified email spoofing | User (`uid_owner`, `email_verified: false`) | `update /settings/site` | Valid settings payload with unverified email | `PERMISSION_DENIED` |
| 8 | Shadow field injection | Verified Owner (`uid_owner`) | `update /settings/site` | Valid fields + `homepageHtml: "<script>alert(1)</script>"` | `PERMISSION_DENIED` |
| 9 | Identity spoofing (`updatedBy`) | Verified Owner (`uid_owner`) | `update /settings/site` | Valid fields with `updatedBy: "someone_else"` | `PERMISSION_DENIED` |
| 10 | Client-forged timestamp | Verified Owner (`uid_owner`) | `update /settings/site` | Valid fields with `updatedAt: "2020-01-01T00:00:00Z"` | `PERMISSION_DENIED` |
| 11 | Value / resource poisoning | Verified Owner (`uid_owner`) | `update /settings/site` | Oversized `homepageHeading` (>160 chars) or `homepageIntro` (>600 chars) or dropped `siteName` | `PERMISSION_DENIED` |
| 12 | Arbitrary settings doc / delete | Verified Owner (`uid_owner`) | `create /settings/billing` & `delete /settings/site` | Unauthorized doc ID or destructive delete | `PERMISSION_DENIED` |
