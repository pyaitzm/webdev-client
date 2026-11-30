# Kambaz Pazza

Pazza is the course Q&A area in Kambaz. Students can ask questions, publish notes and start follow-up discussions on either kind of post. Instructors can answer questions, organize folders and see which questions still need a response.

## Team timeline

The six stages below follow the team's [fourteen-day plan](https://docs.google.com/document/d/1amUT-W6boaL-w5wE4zvr1-iEgrHLoxBR-tXsnKgIb4w/edit?usp=sharing). Dates are internal targets. Status reflects the shared client repository on November 29, 2026.

| Dates | Stage | Member A | Member B | Integration checkpoint |
| --- | --- | --- | --- | --- |
| Nov 21 · Day 1 | Alignment and setup | Agree on the course route, ownership and component interfaces with B. | Agree on IDs, types, sample records and branch workflow with A. | Complete. Both members can develop against the shared contracts. |
| Nov 22–24 · Days 2–4 | UI and navigation | Build the course shell, post list, composer, post view and statistics screen. | Build answer sections, follow-ups, nested replies and Manage Class/Folders. | Complete. A selected post opens B's discussion UI, and the navigation exposes folder management to instructors. |
| Nov 25–27 · Days 5–7 | Client-side functionality | Implement post creation, editing, deletion, visibility, search and statistics. | Implement answer, discussion, reply and folder operations in shared client state. | Integrated and tested on `pazza` at `e1281bf`. Post deletion cleans up B's records, and a folder in use by a live post is protected. |
| Nov 28–30 · Days 8–10 | Server and database | Connect posts and statistics to the API. Enforce post visibility and modification rules on the server. | Connect answers, discussions, replies and folders to their APIs. Enforce ownership and roles and persist records in MongoDB. | **Current stage.** Chapter 6 is on `a6` at `0fc1de6`. Its merge into `pazza` and end-to-end Pazza persistence are pending. |
| Dec 1–2 · Days 11–12 | Integration and deployment | Finish the landing page and verify deployed posts, navigation and statistics. | Coordinate client/API deployment and database connectivity, update the README and verify the deployed discussion and admin workflows. | Target: both members can sign in, make changes and retrieve them after refresh or a new login on the public site. |
| Dec 3–4 · Days 13–14 | Final verification | Verify post workflows, statistics and landing-page details. | Verify discussion moderation, folder permissions, documentation and delivery links. | Joint target: run the official checklist, fix critical defects and confirm the public repository, app and API URLs before submission. |

## Member B integration checklist for Nov 28–30

1. **Share the README and synchronize the baseline.** The client functionality is already on `pazza`; the revised README is on `member-b`. Include the README in the next team merge. Member A is bringing Chapter 6 into `pazza`. Once that commit is available, bring the integrated version into `member-b` and check sign-in, Dashboard → course → Piazza, and direct access to Manage Class as a student and an instructor.
2. **Agree on the API connection with A.** Confirm the shared server repository and branch, API base URL, session handling, and the course, post and user IDs both sides will send. Chapter 6's account client reads `NEXT_PUBLIC_HTTP_SERVER` and sends session credentials. Use the signed-in session on the server to authorize writes.
3. **Connect B's four record types.** Load and save answers and discussions for the selected course and post, replies for their discussion and parent reply, and folders for their course. Preserve answer authorship and kind, follow-up resolution and nested reply relationships. Restrict folder management to instructors and enforce author/instructor editing rules on the API. Report a failed save in the UI so the user can retry.
4. **Carry the existing cross-feature rules into persistence.** A's post view and statistics need current answers. The folder bar, composer and admin screen need the same folder IDs. Coordinate post deletion with A so it also deletes stored answers, discussions and replies. Deleting a discussion or reply must clear its descendants. Block a folder deletion if any post in that course still references it, including a private post.
5. **Verify the Day 10 checkpoint together.** As a student, create an answer, follow-up and nested reply. Refresh, then sign out and back in and retrieve them. As an instructor, moderate the thread and rename a folder. Check the post form, folder filter and response count. Verify an unauthorized edit is rejected by the API, a second course is unaffected, and deleted records stay deleted after refresh.

## Run the integrated client

Run `npm ci` and `npm run dev -- --webpack`, then open [Kambaz](http://localhost:3000). For the client milestone, credentials for Tony Stark (student) and Nick Fury (faculty) are in the [local account fixtures](app/%28kambaz%29/database/users.json). Sign in through **Account**, then choose **Dashboard → Rocket Propulsion → Piazza**. Guests can open the [sample course](http://localhost:3000/courses/RS101/piazza) to read class-wide posts.

## User guide

- **Find and answer a question.** As Tony, choose **hw1** and search for `first problem`. Open **Question about homework 1** to see Nick's instructor answer. Add a reply and return to **Q&A**. With the starting data, **Student Responses** stays at 0. Submit a student answer to the question and it rises to 1. **Unanswered Posts** stays at 0 because Nick had already answered it.
- **Publish and choose an audience.** Choose **New Post**, select **Question** or **Note**, pick at least one folder and enter a summary of up to 100 characters plus formatted details. Choose the whole class or specific recipients, then publish. For an example of a private post, Nick can open Bruce Wayne's **Office hours scheduling note** in **All Folders** because Bruce selected him as a recipient.
- **Follow up.** Both questions and notes support **Add Discussion**. Choose **Reply** beneath the comment you want to answer. The discussion author or an instructor can mark it resolved and reopen it.
- **Manage folders.** Faculty, TAs and administrators with course access can open **Manage Class** to add, rename or bulk-delete folders. If any selected folder is in use, edit the affected posts to move them before retrying the deletion.

## How the client works

The Next.js route `/courses/[cid]/piazza` takes the active course and user from Kambaz. `PazzaShell` filters by course and audience before passing records to the list and statistics. Two typed Zustand stores share posts and related records across screens. Components keep drafts and selections locally. Stable IDs preserve folder links after renaming and identify which replies to remove when a parent is deleted. Quill supplies the rich-text editors, and formatted posts and answers are sanitized for display. The integrated client milestone loads sample data on a full refresh.

Run `npm run build` and `npx tsc --noEmit` for build and type checks. Run `npx playwright install chromium` once and `npx playwright test` for the local suite. Set `TEST_PRODUCTION=1` to run the tests against a production build. The client suite covers role restrictions, course isolation and deletion cleanup. The Day 10 checkpoint above adds the API and database checks.
