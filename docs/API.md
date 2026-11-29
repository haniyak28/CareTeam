# CareTeam API

JSON over HTTP. All routes are defined once in [`shared/endpoints.js`](../shared/endpoints.js) and used by both the server and the browser client. The domain rules live in [`shared/engine.js`](../shared/engine.js), so the server and the in-browser fallback behave identically.

- **Auth:** `Authorization: Bearer <token>` (the live stream also accepts `?token=` because `EventSource` cannot set headers).
- **Errors:** `{ "error": { "code": "invalid", "message": "Each end time must be after its start time." } }` with the HTTP status noted below. Messages are written for end users.
- **Limits:** request bodies up to 100 KB. Ten failed sign-ins per client address and email in 15 minutes are throttled with `429`.
- **Access control:** every command checks that the caller is in the care circle of the task or dependent. Others get `403`/`404`, and state responses never include other circles' data.

## Session

| Method and path | Body | Result |
| --- | --- | --- |
| `GET /api/health` | | `{ ok, store, time }` |
| `POST /api/auth/register` | `{ name, email, password (≥ 8), inviteCode? }` | `{ token, state }`. A bad invite code fails before the account is created (`404`). |
| `POST /api/auth/login` | `{ email, password }` | `{ token, state }` (`401` on bad credentials) |
| `POST /api/auth/logout` | | `{ ok }` |
| `GET /api/state` | | The caller's snapshot (below) |
| `GET /api/stream?token=` | | Server-Sent Events. A `change` event means "fetch `/api/state` again". |
| `POST /api/demo/reset` | | Reseeds demo data (disabled with `DEMO=0`) |

## Snapshot

```json
{
  "clock": { "date": "2026-11-29", "minutes": 581, "serverMs": 1764... },
  "me": { "id": "u_sarah", "name": "Sarah Williams", "first": "Sarah", "email": "sarah@careteam.app", "phone": "…" },
  "users": [ /* people in the caller's circles */ ],
  "dependents": [ { "id": "d_robert", "name": "…", "members": [{ "userId": "…", "role": "Daughter" }], "contacts": [], "medications": [], "inviteCode": "ROBERT26" } ],
  "tasks": [ { "id": "t_rx", "state": "todo", "date": "2026-11-29", "time": "17:00", "by": true, "assigneeId": null, "coverRequest": null, "comments": [] } ],
  "updates": [], "notifications": [], "availability": { "u_ahmed": { "2026-11-29": [{ "from": "14:00", "to": "18:00" }] } }
}
```

`busy` lists, for each person in your circles, the time their open tasks take on each date: `{ "u_ahmed": { "2026-11-29": [{ "from": "15:00", "to": "16:00", "taskId": "t_…", "title": "Drive to clinic" }] } }`. `taskId` and `title` are `null` for tasks you cannot see (another person's private task, or a care space you are not in), so the time is shared but not the details. A caregiver's free time is `availability` minus `busy`.

Task status (overdue, cover needed, unassigned…) is **derived** from the clock and the fields above, never stored, so it cannot go stale.

## Commands

All return `{ data, state }`, where `state` is the caller's fresh snapshot. All require a token.

| Method and path | Body | Notes |
| --- | --- | --- |
| `PATCH /api/me` | `{ name?, phone? }` | |
| `POST /api/me/categories` | `{ name }` | Adds a personal task category (1–30 characters, up to 20, not a duplicate of a built-in or your own, case-insensitive: `409`). Listed in `me.categories`. |
| `POST /api/me/categories/remove` | `{ name }` | Tasks that already use it keep it. |
| `POST /api/dependents` | `{ name, relation?, age?, myRole? }` | Creates a care space and an invite code. Returns `{ id }`. |
| `POST /api/dependents/join` | `{ code, role? }` | `404` unknown code, `409` already a member |
| `PATCH /api/dependents/:id` | `{ name?, relation?, age?, nextAppointment?, instructions?, medications?[], contacts?[] }` | |
| `POST /api/tasks` | `{ dependentId, title, date, time, by, dueTime?, category?, repeat?, description?, instructions?, assigneeId? }` | Returns `{ id }`. Notifies the assignee, or the circle if there is no owner. |
| `POST /api/tasks` with `personal: true` | `{ title, date, time, by, category?, … }` (no `dependentId`) | A private task owned by the caller. Never appears in anyone else's snapshot (`404` for others), creates no updates or notifications, and rejects assign, claim, cover and comments (`400`). |
| `PATCH /api/tasks/:id` | any of the task fields above | Completed tasks must be reopened first (`409`) |
| `DELETE /api/tasks/:id` | | Notifies the assignee |
| `POST /api/tasks/:id/assign` | `{ assigneeId \| null }` | `null` unassigns. Clears a cover request and tells the requester who will cover. |
| `POST /api/tasks/:id/claim` | | Take an unassigned task, or cover a requested one. `409` if someone else owns it. |
| `POST /api/tasks/:id/cover` | `{ reason? }` | Only the assignee (`403`). Marks the task as needing cover and notifies the circle. |
| `DELETE /api/tasks/:id/cover` | | Only the requester |
| `POST /api/tasks/:id/complete` | `{ note?, share? }` | Returns `{ summary: "Done: Ahmed, 4:12 PM" }` |
| `POST /api/tasks/:id/undo-complete` | | Only the person who completed it (`403`) |
| `POST /api/tasks/:id/comments` | `{ text }` | |
| `POST /api/updates` | `{ dependentId, text, important? }` | `important` also notifies everyone |
| `PUT /api/availability/:date` | `{ windows: [{ from, to }] }` | Up to four, sorted, non-overlapping. `[]` means unavailable all day. |
| `POST /api/notifications/read` | `{ ids? }` | Omit `ids` to mark all read |

## Task times

`time` is the start time, or the single due-by time when `by` is `true`. To give **both** a start and a due-by time, send `by: false` with `time` (start) and `dueTime` (due). `dueTime` must be after `time` (`400`) and is ignored when `by` is `true`. A task is overdue once its `dueTime` (or `time` when there is none) has passed.

## Storage

SQLite (`node:sqlite`, Node 22.5+) in `data/careteam.db`, with one table per collection plus `kv`, `secrets` and `sessions`. If SQLite is unavailable the server falls back to a JSON file with the same interface. Passwords are stored as salted scrypt hashes. Session tokens are random 256-bit values (a prototype-level choice: they are stored as issued).

Run the tests with `npm test` (22 tests: domain rules, access control, auth, the live stream).
