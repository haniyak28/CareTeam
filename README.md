# CareTeam

CareTeam is a shared caregiving coordination app that helps multiple caregivers manage responsibilities, assign tasks, coordinate schedules, and share important updates about dependents. It provides a centralized space to track tasks, monitor completion, and keep everyone informed.

This repository holds the **React prototype** built from the SFWRENG 4HC3 Milestone 3 low-fidelity design (Idea 1: *CareTeam – Shared Caregiving Coordination Hub*), with a focus on an accessible, usable interface.

| Home | Availability | Complete task |
| --- | --- | --- |
| ![Home](docs/screenshots/03-home-sarah.png) | ![Availability](docs/screenshots/05-availability.png) | ![Complete task](docs/screenshots/09-complete.png) |

## Run it

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # production build in dist/
npm run preview  # serve the production build
```

Requires Node 18+. The app is a phone-sized column; on large screens it is centred like a device.

## Try the storyboard flow

Everything runs on a fixed demo day (Tuesday 16 June 2026, 9:41 AM) so the seed data always makes sense. No backend: state lives in memory and resets on reload.

1. **Sign in.** Any email and password works. An email containing `ahmed` or `emily` signs you in as them.
2. **Home** shows today’s progress (2 of 6), the unassigned *Prescription pickup* under **Needs attention**, and **Up next**.
3. Open *Prescription pickup* → **Assign to a caregiver**. **Caregiver availability** shows who is free at 5:00 PM and pre-selects Ahmed → **Continue with Ahmed**.
4. **Profile → View the app as → Ahmed.** Home now shows “Sarah assigned you a task” → **Review instructions** → **Mark complete & add note** → **Complete & share note**.
5. Progress moves to 3 of 6 and the completion and handoff note appear under **Updates**.
6. Also try: **Calendar** (week view, day tasks), **Tasks** filters (All / My tasks / Unassigned / Completed / Overdue), **Add a task**, **My availability**, **Share an update** (with *Important*), **Dependent profile**, and switching dependents.

Use **Profile → Reset demo data** to start over.

## Screens (from the low-fi prototype, 1–20)

| Prototype screen | Where |
| --- | --- |
| 1 Welcome, 2 Sign in | `Welcome.jsx`, `SignIn.jsx` (also *Create account*) |
| 3, 9, 12, 15 Home variants | `Home.jsx` (adapts to the signed-in caregiver and today’s state) |
| 4 Your dependents | `Dependents.jsx` |
| 5 Shared calendar | `Calendar.jsx` |
| 6 Add a task | `AddTask.jsx` |
| 7 Caregiver availability, 8 My availability | `Availability.jsx`, `MyAvailability.jsx` |
| 10, 13 Task details | `TaskDetails.jsx` |
| 11, 14 Complete task | `CompleteTask.jsx` |
| 16–18 Care tasks (All, My Tasks, Unassigned) | `Tasks.jsx` |
| 19 Care updates | `Updates.jsx`, `ShareUpdate.jsx` |
| 20 Dependent profile | `Profile.jsx` |

## Accessibility and usability

- **Semantics and keyboard.** Landmarks (`main`, `nav`), one `h1` per screen, a skip link, native form controls and radio groups (arrow keys work), `aria-pressed` filters, `aria-current` on the active tab, and a labelled progress bar.
- **Focus management.** After every navigation, focus moves to the new screen’s heading and the document title updates. Browser Back mirrors the in-app Back button.
- **Forms.** Visible labels and hints, inline errors linked with `aria-describedby`, an error summary (`role="alert"`) whose links move focus to the field, and focus on the first error.
- **Status is never colour alone.** Badges pair an icon and a word (Completed, Overdue, Unassigned…); calendar dots differ in shape and have a text legend.
- **Contrast.** Text and UI colours meet WCAG 2.2 AA (most exceed AAA); input borders are ≥ 3:1; a 3 px high-contrast focus ring is always visible.
- **Touch and zoom.** Targets are at least 44–48 px, sizes use `rem`, zoom is never disabled, and **Profile → Text size** offers Standard / Large / Extra large.
- **Feedback.** Confirmations appear in a polite live region and as a dismissible banner that does not cover controls. Motion respects `prefers-reduced-motion`.
- **Plain language** for status and actions, and one clear primary action per screen, which suits less tech-comfortable caregivers (UR7).

## Project structure

```
src/
  App.jsx            screen routing, focus management
  state/             store.jsx (reducer + context), nav.jsx (stack navigator + history)
  data/seed.js       demo caregivers, dependents, tasks, updates
  lib/               time helpers, selectors
  components/        ui primitives, TaskCard, TabBar, Toast, Page…
  screens/           one file per screen
  styles/index.css   design tokens and styles
```

## Prototype limits

Not implemented: real authentication or persistence, push notifications, recurring-task generation (the Repeat setting is stored and shown only), and the CareConnect (Idea 2) features such as searchable history and “Got it” read receipts.
