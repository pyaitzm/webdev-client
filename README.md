# Kambaz Pazza

Pazza gives each Kambaz course a place to ask questions, share notes and discuss answers. The [project landing page](https://webdev-client-git-member-b-pyait-myat.vercel.app/pazza) opens the team’s Vercel preview. The team is Pyait (Ryan) Myat and Minjing Liu, CS5610 Web Development, Section 02.

## User guide

1. Open **Kambaz**, sign in, select an enrolled course on the Dashboard and choose **Piazza**. The initial **Class at a Glance** shows visible posts, unread items, unanswered questions, response counts and enrolled students. A guest who opens a course board directly can read class-wide posts.
2. Search the sidebar or select a folder. Open **New Post**, choose **Question** or **Note**, select folders, enter a summary and formatted details, and choose the whole class or individual recipients. A private post is visible to its author and recipients. The author or an instructor with access can edit or delete it.
3. Open a question and use **Post Answer** to publish a formatted answer. Student and instructor answers appear separately. Notes and questions both support follow-up discussions. Choose **Reply** on the exact comment you want to answer. Authors and course instructors can moderate contributions and resolve or reopen discussions.
4. Faculty, TAs and administrators enrolled in the course can open **Manage Class**. Add or rename a folder, or select several for deletion. Renaming preserves existing post links. If any selected folder contains a post, move those posts first. This check covers private posts too.

## Architecture and design

The Next.js client uses React, Tailwind, Quill and a course-scoped Zustand store. Kambaz's account session identifies the viewer. The board loads the course summary and uses credentialed Axios requests for folders, answers, follow-ups and replies. Students and instructors see the same saved records after refreshing. The shared course store supplies the folder filters and the answers used by Class at a Glance.

Each resource has its own MongoDB collection. The API checks the session, enrollment and parent post visibility before reading or changing related records. Folder deletion checks all persisted posts in that course. A MongoDB transaction keeps nested deletes atomic. A one-time initializer imports earlier course boards and creates default folders for new courses. The UI sanitizes rich text before rendering it.

## Run locally

Use Node.js 24 and the `member-b` branches of both the client and the [server repository](https://github.com/pyaitzm/webdev-server/tree/member-b). Use a MongoDB replica set for transactions. The test launcher starts a disposable single-node replica set.

- **API.** In the server checkout, run `npm ci`. Copy `.env.example` to `.env`, set the MongoDB connection and a session secret, and use `SERVER_ENV=development` and `CLIENT_URL=http://localhost:3000`. Run `npm start`. An existing Kambaz database supplies users, courses and enrollments. Each new board starts with 11 folders. `GET /api/pazza/health` checks database connectivity.
- **Client.** In the client checkout, run `npm ci`, set `NEXT_PUBLIC_HTTP_SERVER=http://localhost:4000` in `.env.local`, run `npm run dev -- --webpack`, and open [the local project page](http://localhost:3000/pazza).
- **Demo.** In the isolated test environment below, the seeded Rocket Propulsion course contains a class question and a private note. Use the test accounts for Tony Stark (student) and Nick Fury (faculty) from the [fixture](app/%28kambaz%29/database/users.json). Show a student answer, a nested reply, a refresh, the updated response count, then faculty moderation and folder management.

## Reproduce the browser tests

Run `npm ci` in both checkouts and `npx playwright install chromium` in the client. From the client, run the following in two PowerShell terminals. Adjust the server path to your checkout.

```powershell
# Terminal 1 — a fresh temporary MongoDB and the real Express service on port 4048
$env:TEST_PRODUCTION = "1"
node tests/local-api.cjs ../webdev-server
```

```powershell
# Terminal 2 — build the client, type-check, then run against that build on port 3038
$env:TEST_PRODUCTION = "1"
$env:NEXT_PUBLIC_HTTP_SERVER = "http://localhost:4048"
npm run build
npx tsc --noEmit
npx playwright test --workers=1
```

The first test run downloads a MongoDB binary. To use installed Microsoft Edge, set `PLAYWRIGHT_CHANNEL=msedge`. Stop and restart the fixture launcher for a fresh suite. From the server checkout run `npx tsc --noEmit` and `node --import tsx --test Kambaz/Pazza/board.test.ts` for permission and cascade tests.

To check rollback, repeated cleanup, and preservation of unrelated records directly in MongoDB, run `node tests/local-api.cjs ../webdev-server --check-database` in the client checkout.

## Member B integration handoff

- **Post deletion.** In the server's `Kambaz/Pazza/Posts/` module, import `{ removePostData }` from `../cleanup`. Call `await removePostData(courseId, postId)` after an authorized deletion. To commit the post and all its related records together, run the deletion inside `withCourse(courseId, true, async session => ...)` from `../storage` and pass that session as the helper's third argument. Repeated cleanup is safe.
- **Posts and folders.** Use the `pazzaPosts` collection and the same course write transaction when assigning folders. The folder DAO and route check every persisted post, including private posts, before deleting a batch. Confirm the collection and transaction with Member A during integration. The current Member B shell uses the existing post workflow at `/board/posts` under the course's Pazza API prefix. Member A owns the agreed `/posts` endpoints.
- **Answers and statistics.** The credentialed resource clients live in `piazza/member-b/client.ts`. The existing `BoardProvider` refreshes shared answers and folders after a successful write. The server returns full records with server-assigned IDs and ISO timestamps. Failed writes leave the displayed records intact.
- **Changed files.** Server registration is in `index.ts` and `Kambaz/Pazza/routes.ts`. Each of `Folders/`, `Answers/`, `Discussions/` and `Replies/` contains its schema, model, DAO and routes. Shared access checks, persistence and post cleanup are in `http.ts`, `storage.ts` and `cleanup.ts`. On the client the integration changes are in `member-b/client.ts` and `shared/BoardProvider.tsx`. The MongoDB fixture and HTTP contract tests are in `tests/local-api.cjs` and `tests/backend-contract.spec.ts`.
- **Verified on the paired Member B branches.** Both TypeScript checks and the client production build passed. Eight browser scenarios, two store tests, three HTTP contract tests, two server policy tests and one direct database test passed. The database test checks actual descendant removal, rollback, isolation, idempotency and default-folder initialization. The remaining joint check is to run the same suite with Member A's Posts DAO and endpoints.

## Integration and release

The Nov 21–27 milestones established the shared contracts, built the screens and integrated the client workflows. The Nov 28–30 work connects those workflows to Chapter 6 sessions and MongoDB. The Dec 1–2 handoff uses the following deployment sequence. The Dec 3–4 acceptance run uses the public site.

1. After the paired integration checks, merge the approved changes into the team's server branch. For the release, configure the Node service with build command `npm ci`, start command `npm start`, a replica-set connection for the project database, a private session secret, `SERVER_ENV=production` and the exact client origin in `CLIENT_URL`.
2. Deploy the matching client branch on Vercel. Set `NEXT_PUBLIC_HTTP_SERVER` to the team's HTTPS API origin for that deployment environment and rebuild. Verify the API health endpoint. Open the project at `/pazza` in a signed-out window.
3. Sign in with an enrolled student, create a question, answer and nested reply, then refresh and sign back in. As a different student verify the private audience and edit restrictions. As faculty moderate a contribution, rename a folder and verify the change on the post form. Confirm statistics and deletion results after reload.
4. Record the tested client landing URL, API URL and both deployed commits. Use the same release for the final demonstration and the [course project checklist](https://kambaz.dev/project/pazza). On November 29 the production build, both TypeScript checks, eight browser scenarios, two client store tests and two server tests passed locally with an isolated MongoDB. The team's existing Chapter 6 Render deployment returned HTTP 404 for the new health route. The public member-b landing page returned HTTP 200, with both team members, Section 02 and the Kambaz sign-in link. The preview's Labs page had no API URL configured. Set `NEXT_PUBLIC_HTTP_SERVER` for this preview after deploying the Pazza API, rebuild it and complete the public-site acceptance run.
