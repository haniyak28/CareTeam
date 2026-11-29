# M4: What changed since the low-fidelity prototype

This file maps each M3 evaluation finding (section 4.10 and the Version 2 low-fi) to what the high-fidelity prototype does about it. Anything we did **not** incorporate has a justification, as the M4 brief requires.

> Wording note: findings are paraphrased from our M3 report. Before submitting, copy the exact finding text and participant references from the M3 report into the "Finding" column so the table matches the report you hand in.

## Incorporated

| # | Finding (M3) | Change in the prototype | Where |
| --- | --- | --- | --- |
| 1 | Caregivers were unsure when a task was **due**. The time was buried in the card. | The time is the first thing on every task card, with a label that says **Due by** or **Starts**. The task page repeats it with the day. | `TaskCard.jsx`, `TaskDetails.jsx` |
| 2 | "Availability" screen did not say what the person was choosing. The screen name and button were vague. | The screen is called **Assign to…** (or **Reassign to…**), the button reads **Assign to Ahmed**, and a line explains **who will be notified**. | `Availability.jsx` |
| 3 | A free/busy label alone did not tell people **why** someone was free or busy. | Each person has **See their day**, a bar from 6 AM to 10 PM. Shaded is available. A black line marks the task time. The same information is written out in words. | `Availability.jsx`, `DayTimeline` in `ui.jsx` |
| 4 | Editing **My availability** from the assign screen dropped people back on the wrong screen. | Saving returns to the assign screen with the task and selection intact. | `MyAvailability.jsx` |
| 5 | My availability only allowed one window, and only today. | A **date picker** and up to four **From / To** windows per day, or "Unavailable all day". Overlaps and reversed times are rejected with a clear message. | `MyAvailability.jsx`, `shared/engine.js` |
| 6 | After assigning, people could not tell whether it worked. | The task shows **Assigned to Ahmed** immediately and a toast confirms it. The assignee gets a live notification. | `store.jsx`, server SSE |
| 7 | After completing a task, people could not tell who did it, or recover from a mis-tap. | Toast **Done: Ahmed, 4:12 PM** with **Undo** (12 s). The app then opens the completed task: who and when, the handoff note, **Undo**, **View shared update**, **Back to dashboard**. Only the person who completed it can undo. | `CompleteTask.jsx`, `TaskDetails.jsx` |
| 8 | The task list was one long list. | Tabs **To do / Done**, filter chips, and tasks grouped by day and sorted by time. | `Tasks.jsx` |
| 9 | "Care team notes" looked read-only and nobody knew who could add to them. | Replaced by **Comments** with an add-comment form. Commenting notifies the owner and earlier commenters. | `TaskDetails.jsx` |
| 10 | Nothing to do if the assigned person **cannot make it**. | **I can't make it** asks for cover with an optional reason. The task shows **Cover needed** on Home, Tasks and in notifications. Anyone else can tap **I can cover**. The requester can cancel. | `CoverRequest.jsx`, `Home.jsx`, `TaskDetails.jsx` |
| 11 | Unassigned tasks needed too many steps to claim. | **Take this task** on the Home card and task page. | `Home.jsx`, `TaskDetails.jsx` |
| 12 | Tasks could not be corrected. | **Edit task** reuses the add form. **Delete task** uses an inline confirmation that names the task and says it cannot be undone. | `AddTask.jsx`, `TaskDetails.jsx` |
| 13 | "Dependent profile" tab did not say whose profile it was. | The tab reads **Robert's profile** (or the selected person). The page shows the **care circle with roles**, an **invite code** with Copy, and **Edit** for contacts and medications. | `TabBar.jsx`, `Profile.jsx`, `EditDependent.jsx` |
| 14 | No way to add a second dependent or join someone's circle. | **Create a care space** and **Join with an invite code**, from Care spaces and from the sign-up form. A user with no space gets a clear starting screen. | `CreateSpace.jsx`, `JoinSpace.jsx`, `NoSpace.jsx` |
| 15 | Hard to know something changed while away. | A **bell with unread count** on Home and a **Notifications** list. Opening a task marks its notifications read. | `Home.jsx`, `Notifications.jsx` |
| 16 | The profile tab mixed personal and dependent details. | A separate **Your profile** screen: personal details, availability, notifications, text size, care spaces, sign out. | `Me.jsx` |
| 17 | A second dependent ("Maya") felt unrealistic for the story. | The second space is **Lily**. Emily is deliberately **not** in it, so access control can be seen working. | `shared/engine.js` |
| 18 | Not every task is about the dependent. Caregivers also have their own to-dos (a walk, their own groceries). | **Add a task → This task is for → Just me** makes a private task. Only you can see it, nobody is notified, and it appears on Home (**Just for you**), Tasks (**Just me** filter) and the Calendar. Assigning, cover and comments are hidden because they don't apply. | `AddTask.jsx`, `Home.jsx`, `Tasks.jsx`, `shared/engine.js` |
| 19 | The six fixed categories did not fit everything people do (exercise, self-care, paperwork). | **Category → + New category…** on the task form creates your own, selected straight away. **Your profile → Your task categories** lists and removes them. They are personal. Others still see the category on a shared task. | `AddTask.jsx`, `Me.jsx`, `shared/engine.js` |
| 20 | A single time could not say both when a task begins and when it must be finished. | **Time: Starts at / Due by / Both**. Choose one, or both for a window (for example 3:00 PM to 5:30 PM). The card shows the start and the due-by time. The task is only overdue after its due time. When assigning, a caregiver counts as free only if their availability covers the whole window. | `AddTask.jsx`, `TaskCard.jsx`, `Availability.jsx`, `shared/engine.js` |
| 21 | Availability was only what people typed. It ignored tasks they were already doing, so someone could be assigned two things at once. | A person's **free time = saved availability minus the time their tasks take**. A task with a start and a due time takes that span. A task with one time counts as about an hour (before a due-by time, after a start time). Clashes show as **Busy: task name, time**, on a striped bar. Finished tasks free the time again. People still **edit their own availability**, which is never overwritten. Other people's private ("Just me") tasks block time but are shown only as *Another commitment*. | `shared/engine.js`, `Availability.jsx`, `MyAvailability.jsx` |
| 22 | One progress bar could not show a caregiver's own share of the day. | The Home progress card has two bars: **Robert's team** (everyone's tasks today) and **Your tasks** (what is assigned to you for this dependent, plus your own *Just me* tasks, with a note such as "3 for Robert · 1 just for you"). Each bar is its own labelled progress bar for screen readers. | `Home.jsx` |

## Not incorporated (with reasons)

| Finding / idea | Decision | Justification |
| --- | --- | --- |
| **Hide or block caregivers who are not free** in the assign list. | Kept them **selectable**, moved to the bottom, dimmed, with a dashed border and a clear "Not free at 5:00 PM" badge and warning. | Availability is self-reported and plans change. Participants said they sometimes need to assign someone who *can* swap. Blocking would turn a hint into a rule. We reduced the risk by ordering (free first), warning in text before the action, and notifying the assignee. |
| **Group chat** for the care circle. | Deferred. Task **comments** and **important updates** cover coordination. | In M3 the need was to coordinate *about a task*, not general conversation. A chat would also add moderation, read state and push delivery, which are out of scope for the minimum functionality and would compete with the Updates feed. |
| **CareConnect (Idea 2)** features: searchable history, "Got it" read receipts. | Out of scope. | The team chose Idea 1 (CareTeam) in M3. Notifications with read state are the closest overlap. |
| **Real push notifications / email.** | Simulated. Notifications are stored and delivered live while the app is open (Server-Sent Events). | The brief says anything the user does not directly interact with can be mocked. Users see the notification arrive, which is what we evaluate. |
| **Recurring task generation.** | The repeat rule is stored and shown, but future copies are not created. | The evaluated tasks were one-off. Generating instances is back-end scheduling, not user experience. |
| **Real email verification and password reset.** | Not built. | Same reason. Passwords are hashed (scrypt) and sessions are token based, so sign-in is real. |

## Added because a real backend exists

- Accounts, sessions, permission checks (you only ever receive data for your own care circles) and validation on the server.
- Live updates between devices. Open Sarah and Ahmed in two windows and watch an assignment arrive.
- A date-aware demo clock, so "today", "overdue" and "Yesterday" are always correct when you open the prototype.
- An in-browser fallback so the static build works with no server (see the README).
