# Kambaz Pazza

Pazza gives each Kambaz course a place to ask questions, share notes and discuss answers. The [project landing page](https://webdev-client-git-member-b-pyait-myat.vercel.app/pazza) opens the team’s Vercel preview. The team is Pyait (Ryan) Myat and Minjing Liu, CS5610 Web Development, Section 02.

## User guide

1. Open **Kambaz**, sign in, select an enrolled course on the Dashboard and choose **Piazza**. The initial **Class at a Glance** shows visible posts, unread items, unanswered questions, response counts and enrolled students. A guest who opens a course board directly can read class-wide posts.
2. Search the sidebar or select a folder. Open **New Post**, choose **Question** or **Note**, select folders, enter a summary and formatted details, and choose the whole class or individual recipients. A private post is visible to its author and recipients. The author or an instructor with access can edit or delete it.
3. Open a question and use **Post Answer** to publish a formatted answer. Student and instructor answers appear separately. Notes and questions both support follow-up discussions. Choose **Reply** on the exact comment you want to answer. Authors and course instructors can moderate contributions and resolve or reopen discussions.
4. Faculty, TAs and administrators enrolled in the course can open **Manage Class**. Add or rename a folder, or select several for deletion. Renaming preserves existing post links. If any selected folder contains a post, move those posts first. This check covers private posts too.

## Architecture and design

The Next.js client uses React, Tailwind, Quill and a course-scoped Zustand store. Kambaz's account session identifies the viewer. Opening a board loads `GET /api/courses/:courseId/pazza`. The Express service uses the session and MongoDB enrollment records to determine what the viewer can read or change. Responses supply only the authorized course data used by the sidebar, selected post, folder bar and statistics. The store is recreated when the course or account changes.

Each course has a MongoDB board with folders, posts, answers, follow-ups, replies and a revision number. Stable IDs keep folder references and nested discussions intact when names or text change. Each write checks the revision. A conflicting save reloads the latest board and lets the user retry. A successful post or thread deletion removes its descendants in the same database write. This single-document design keeps course-scale operations atomic and is subject to MongoDB's per-document size limit. The UI sanitizes rich text before rendering it.

## Run locally

Use Node.js 24 and the matching client and [server repository](https://github.com/pyaitzm/webdev-server). The server changes for this client can be applied to server commit `00361bb` with the [backend integration patch](integration/0001-Persist-course-Q-A-and-enforce-discussion-and-folder.patch). In a clean server branch based on that commit, run `git am <path-to-patch>`. Skip this step if the Pazza routes are already present.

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

## Integration and release

The Nov 21–27 milestones established the shared contracts, built the screens and integrated the client workflows. The Nov 28–30 work connects those workflows to Chapter 6 sessions and MongoDB. The Dec 1–2 handoff uses the following deployment sequence. The Dec 3–4 acceptance run uses the public site.

1. Apply the server patch or merge its equivalent into the team's designated server branch. Use the included Render Blueprint or configure the Node service with build command `npm ci` and start command `npm start`. Set `DATABASE_CONNECTION_STRING` for the team's course database, `SESSION_SECRET`, `SERVER_ENV=production` and `CLIENT_URL` to the exact public client origin. The Render Blueprint generates the session secret. Set the deployment branch to the branch containing the routes.
2. Deploy the matching client branch on Vercel. Set `NEXT_PUBLIC_HTTP_SERVER` to the team's HTTPS API origin for that deployment environment and rebuild. Verify the API health endpoint. Open the project at `/pazza` in a signed-out window.
3. Sign in with an enrolled student, create a question, answer and nested reply, then refresh and sign back in. As a different student verify the private audience and edit restrictions. As faculty moderate a contribution, rename a folder and verify the change on the post form. Confirm statistics and deletion results after reload.
4. Record the tested client landing URL, API URL and both deployed commits. Use the same release for the final demonstration and the [course project checklist](https://kambaz.dev/project/pazza). On November 29 the production build, both TypeScript checks, eight browser scenarios, two client store tests and two server tests passed locally with an isolated MongoDB. The team's existing Chapter 6 Render deployment returned HTTP 404 for the new health route. The public member-b landing page returned HTTP 200, with both team members, Section 02 and the Kambaz sign-in link. The preview's Labs page had no API URL configured. Set `NEXT_PUBLIC_HTTP_SERVER` for this preview after deploying the Pazza API, rebuild it and complete the public-site acceptance run.
