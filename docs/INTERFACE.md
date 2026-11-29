# Interface documentation (annotated)

Each screenshot below is the running prototype at phone width. Red numbers match the notes under it. "Why" ties the design to a user goal from M2/M3 and to an accessibility or usability principle.

Screens are listed in the order of the main user goals: **(1) see what needs doing today, (2) give a task an owner who has time, (3) finish a task and tell the team, (4) cope when plans change, (5) keep care information in one place.**

## 1. See what needs doing today

### Home
![Home](screenshots/m4-01-home.png)

1. **Bell with unread count.** The number is also in the accessible name ("Notifications, 3 unread"). Why: people returning to the app need to know what changed.
2. **Care space switcher.** Names who you are caring for. A full-width button, not a small dropdown.
3. **Progress.** One sentence ("2 of 6 tasks completed today"), a bar with `role="progressbar"`, and what is left. Why: a quick answer to "how are we doing?"
4. **Time first.** Each card leads with the time and whether it is **due by** or **starts**. Left border and badge (icon plus word) mark Overdue, Cover needed and Unassigned. Colour is never the only signal.
5. **Quick action on the card.** **Take this task** / **I can cover** save a trip to the task page.
6. **Tab bar.** The profile tab carries the person's name (**Robert's profile**).

### Tasks and Calendar
![Tasks](screenshots/m4-09-tasks.png) ![Calendar](screenshots/m4-10-calendar.png)

Tasks: 1 **To do / Done** tabs. 2 **Filter chips** with counts (`aria-pressed`). 3 **Day headings** so a long list can be scanned. 4 **Times on the left** in a consistent column.
Calendar: 1 **Week strip**; each day's accessible name includes the date and how many responsibilities it has. 2 **Legend** (dots differ in colour *and* position count, with text labels). 3 Tasks for the chosen day use the same card as everywhere else.

### Updates and notifications
![Updates](screenshots/m4-14-updates.png) ![Notifications](screenshots/m4-18-notifications.png)

Updates: 1 **Activity / Important** filter. 2 Each entry names the author, time and, where relevant, links to the task.
Notifications: 1 Unread items have a heavier border **and** a hidden "Unread." prefix for screen readers. Opening a task marks its notifications read.

## 2. Give a task an owner who has time

### Assign to…
![Assign](screenshots/m4-03-assign.png)

1. **Heading says what you are doing**: "Assign to…" (or "Reassign to…"). Focus lands here when the screen opens.
2. **Task time restated** so nobody has to remember it.
3. **Grouped by availability**: free, no information, not free. Free people are first.
4. **See their day.** An expandable bar from 6 AM to 10 PM. Shaded is available; the black line is the task time. A sentence explains it, and the same facts appear in the card text.
5. **Not free** people are dimmed with a dashed border but remain selectable (see the justification in [CHANGES.md](CHANGES.md)).
6. **My availability** is one tap away, and saving returns here.
7. **Plain-language consequence**: who will be notified, and a warning if the choice is outside their availability. This region is `aria-live`.

![Assigned](screenshots/m4-04-assigned-toast.png) ![Live notification](screenshots/m4-05-live-notification.png)

Immediate feedback on both sides: Sarah sees "Assigned to Ahmed. Ahmed will be notified." and Ahmed (in another window or device) sees the notification arrive, with a review link on Home.

### Add or edit a task and My availability
![Add task](screenshots/m4-12-add-task.png) ![My availability](screenshots/m4-13-my-availability.png)

Add task: 1 Labels above fields, errors in an **error summary** whose links move focus to the field. 2 **Due by / Starts at** is explicit. 3 "Assign to" opens the screen above and the choice comes back into the form.
My availability: 1 **Date picker.** 2 Summary of what others see. 3 Up to four **From / To** windows with add and remove.

## 3. Finish a task and tell the team

![Task](screenshots/m4-06-task-assigned.png) ![Complete](screenshots/m4-07-complete.png) ![Completed](screenshots/m4-08-completed.png)

Task details: 1 Status badge. 2 **Comments** replace read-only notes. 3 Actions are ordered by likelihood: complete first, then assign, cover, edit, and delete last with a confirmation.
Complete: 1 What you are completing and who you are. 2 **Handoff note** with an example. 3 Choice to **share with the circle**; the sentence below states exactly what will happen.
Completed: 1 The result card says **Done: Ahmed, 9:41 AM**. 2 The toast repeats it. 3 **Undo** is a real button, available for 12 seconds in the toast and later on the task page, only for the person who completed it.

## 4. Cope when plans change

![Cover](screenshots/m4-11-cover.png)

1. The task and time being given up. 2. An optional reason. 3. A clear statement that the task stays with you until someone else accepts. Others then see **Cover needed** on Home, Tasks and in notifications, with **I can cover**.

## 5. Keep care information in one place

![Profile](screenshots/m4-15-dependent-profile.png) ![Edit profile](screenshots/m4-16-edit-profile.png) ![Me](screenshots/m4-17-me.png)

Profile: 1 Tab named for the person. 2 **Care circle** with roles and call links. 3 **Invite code** with Copy; the code is spelled out for screen readers. 4 **Edit**.
Edit profile: 1 Repeating groups for medications and contacts, each with a labelled remove button.
Your profile: 1 Personal details. 2 **Text size** (Standard, Large, Extra large). 3 **Prototype tools**: view as another caregiver, reset demo data, and connection status.

## Accessibility summary

- One `h1` per screen; focus moves to it after every navigation, and the document title updates.
- Skip link, landmarks, native controls (radio groups work with arrow keys), visible focus ring.
- Errors: summary with `role="alert"`, per-field messages linked by `aria-describedby`, focus to the first error.
- Status uses icon + word + colour. Text and UI colours meet WCAG 2.2 AA (checked by script in development).
- Toasts are a persistent live region. Errors are assertive, confirmations are polite, and nothing disappears under 9 seconds.
- Targets of at least 44 px, rem-based sizing, optional larger text, reduced-motion respected.
