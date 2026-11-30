# Kambaz Pazza

Pazza gives each Kambaz course a place to ask questions, share notes and follow up on answers. A student can find a homework question by folder, read the instructor's answer and ask for clarification in the same thread. Instructors can organize the folders and see which questions still need an answer.

## Try it locally

Run `npm ci` and `npm run dev -- --webpack`, then open [Kambaz](http://localhost:3000). To explore a sample discussion immediately, open [Rocket Propulsion Q&A](http://localhost:3000/courses/RS101/piazza) and select **Question about homework 1**.

For a signed-in walkthrough, choose **Account**, sign in with a local fixture account, then open **Dashboard → Rocket Propulsion → Piazza**. Tony Stark is a student in this course and Nick Fury is a faculty member. Their demo usernames and passwords are in the [local account fixtures](app/%28kambaz%29/database/users.json).

## User guide

1. **Find a post.** Open **Piazza** in a course. Choose a folder or search the list, then select a post. **Q&A** takes you back to **Class at a Glance**, where you can see unanswered questions and student and instructor response counts.
2. **Publish a question or note.** Sign in, choose **New Post**, pick a post type and audience, select at least one folder, and enter a summary of up to 100 characters plus formatted details. For a private post, select its recipients. Choose **Post Question** or **Post Note**. Authors and instructors can edit or delete posts they can open.
3. **Answer or follow up.** Questions have separate **Student Answers** and **Instructor Answers**. Write in the rich-text editor and choose **Post Answer**. For a clarification on either a question or a note, choose **Add Discussion**. Use **Reply** beneath the specific discussion or reply you want to respond to. The discussion author or an instructor can mark it resolved and reopen it later.
4. **Manage folders.** Faculty, TAs and administrators can open **Manage Class** in a course they can access. Add a folder, edit its name, or select several folders for deletion. If any selected folder is in use, the entire deletion is blocked. Edit the affected posts to assign them to other folders, then retry. Changes appear in both the folder bar and the post form.

### Walk through a homework question

1. Sign in as Tony Stark and open **Rocket Propulsion → Piazza**. Choose **hw1**, then enter `first problem` in **Search posts**. The list finds **Question about homework 1** because the phrase appears in its details. Open it to see Nick Fury's instructor answer and the follow-up thread.
2. Add a reply beneath a comment, then return to **Q&A**. With the starting data, **Instructor Responses** still shows 1 and **Student Responses** shows 0. These counters count answers to questions. A reply belongs to a discussion.
3. Reopen the question, write a student answer, and choose **Post Answer**. Back in **Q&A**, **Student Responses** now shows 1. **Unanswered Posts** stays at 0 because Nick had already answered the question.

To see how the audience affects the same course, sign in as Nick Fury, open **Rocket Propulsion → Piazza** and choose **All Folders**. Nick can open **Office hours scheduling note** because its author, Bruce Wayne, selected him as a recipient. Tony sees only the homework question in the starting data. Opening the note marks it as read for Nick and leaves other users' unread counts unchanged.

## Architecture and design decisions

- **Course and audience determine visibility.** The Next.js route `/courses/[cid]/piazza` gets the course, account and enrollments from Kambaz. `PazzaShell` selects posts for the current course and viewer before passing data to the list and statistics. A private post appears for its author and selected recipients. Guests can browse class-wide posts.
- **Screens share records.** Two typed Zustand stores hold posts and their related data. The post view and statistics read the same answers, and the folder bar and composer read the same folders. React components hold drafts and selections locally. This client version starts with sample data on a full page load. Navigate within the app to keep edits during a walkthrough.
- **Relationships use IDs.** Renaming a folder preserves its links to posts. Deleting a post clears its answers, discussions and replies. Deleting a reply clears its descendants while preserving sibling conversations. Rich-text posts and answers use Quill and are sanitized for display.

## Verify the project

Run `npm run build` and `npx tsc --noEmit` to check the production build and types. For functional tests, run `npx playwright install chromium` once, then `npx playwright test`. To test the production build, set `TEST_PRODUCTION=1` before running Playwright. The suite uses local fixture accounts and checks answers, discussions, role restrictions, folder updates, course isolation and deletion cleanup.
