# CareTeam

CareTeam is a shared caregiving coordination app: a care circle keeps tasks, availability, notes and updates for the person they look after in one place. This repository is the **high-fidelity prototype with a working backend** for SFWRENG 4HC3 (Milestone 4), built from the M3 low-fidelity design (Idea 1: *CareTeam – Shared Caregiving Coordination Hub*) and the M3 evaluation findings.

| Home | Assign to… | Completed |
| --- | --- | --- |
| ![Home](docs/screenshots/m4-01-home.png) | ![Assign](docs/screenshots/m4-03-assign.png) | ![Completed](docs/screenshots/m4-08-completed.png) |

**Documentation for the report:** [what changed and why](docs/CHANGES.md) · [annotated interface](docs/INTERFACE.md) · [API](docs/API.md)

## Run it (about a minute)

Requires **Node 22.5 or newer**.

```bash
npm install
npm run dev                  # app on http://localhost:5173, API on :3001
```

Or as one process, the way it would be deployed:

```bash
npm run build && npm start   # app and API on http://localhost:3001
```

Data is stored in `data/careteam.db` (SQLite). Delete the file, or use **Your profile → Reset demo data**, to start over. `npm test` runs the 22 backend tests.

### No server? It still works

If the page cannot reach the API (for example on GitHub Pages or when you open the build from any static host), the app runs the **same domain code in the browser** and keeps data in `localStorage`. A note on the sign-in screen says which mode you are in. Add `?mode=local` to force it. In this mode there is one device, so there are no live updates between people, but every screen and flow works.

## Try it

Sign in with **Continue as Sarah / Ahmed / Emily** (password `careteam` if you type it).

1. As **Sarah**, open **Prescription pickup** (unassigned, due 5 PM) → **Assign to…**. Ahmed is first (free at 5 PM); open **See Ahmed's day**. Assign him.
2. In a second window sign in as **Ahmed**. The assignment arrives live (server mode). Open it → **Mark complete & add note**. The result reads **Done: Ahmed, 9:41 AM** with **Undo**.
3. As Sarah, try **I can't make it** on a task you own, then as Emily tap **I can cover**.
4. **Add a task**, choose a caregiver, edit **My availability** from the assign screen and watch it return you to the task.
5. **Robert's profile** → circle, invite code, **Edit**. **Care spaces** → create a space or join Lily's with code `LILY2026` (Emily is not in that space, so she never sees it).
6. **Add a task → Just me** for something private like “Take a walk”. Only you can see it.
7. In **Add a task**, open **Category → + New category…** and make your own (for example “Exercise”).
8. Give Ahmed a task at 3 PM, then try to assign him another at 3:30 PM: he shows as **Busy: …**. **Your profile → My availability** shows his tasks and what is left of his free time.
9. **Your profile** → text size, view as another caregiver, reset demo data.

**Accounts are saved.** Create an account and you can sign in again later with the same email and password. With the server, accounts live in `data/careteam.db`. In no-server mode they live in that browser's storage (so a different browser or device won't know them). Neither the new-day refresh nor **Reset demo data** removes accounts, the care spaces they created, or their personal tasks. Only the sample data is refreshed.

The demo clock uses the real date and starts at 9:41 AM, then runs in real time, so "today", "overdue" and "Yesterday" are always right. It resets when the date changes.

## How it is built

```
shared/   engine.js    domain rules (permissions, task status, commands, seed data), used by server and browser
          endpoints.js REST routes, defined once
          time.js      date and time helpers
server/   index.js     node:http API, scrypt passwords, bearer sessions, Server-Sent Events, serves dist/
          store.js     SQLite (node:sqlite) with a JSON-file fallback
src/      api/         http client and in-browser client behind one interface
          state/       store.jsx (app state, live sync, toasts), nav.jsx (stack navigator + history)
          screens/     one file per screen     components/  shared UI     styles/  design tokens
tests/    backend tests (node --test)
```

The server has no dependencies beyond Node itself, so there is nothing extra to install or configure. React and Vite are the only packages.

## Accessibility and usability

Details and screenshots are in [docs/INTERFACE.md](docs/INTERFACE.md). In short: one `h1` per screen with focus management, a skip link, native form controls, an error summary that moves focus, status shown with icon + word + colour, WCAG AA contrast, targets of 44 px or more, a text-size setting, a polite and an assertive live region, and reduced-motion support.

## Prototype limits

Push and email notifications are simulated (live in-app only), repeating tasks are stored but not expanded into future copies, there is no email verification or password reset, and the CareConnect (Idea 2) features are out of scope. [docs/CHANGES.md](docs/CHANGES.md) explains each of these decisions.
