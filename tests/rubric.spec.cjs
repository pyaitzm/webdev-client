const { test, expect } = require("@playwright/test");
const users = require("../app/(kambaz)/database/users.json");
const btn = (p, name) =>
  p.getByRole("button", { name, exact: typeof name === "string" });
const ck = (p, name) => p.getByRole("checkbox", { name, exact: true });
const radio = (p, name) => p.getByRole("radio", { name, exact: true });
async function login(p, id = "123") {
  const u = users.find((x) => x._id === id);
  await p.goto("/account/signin");
  await p.locator("#wd-username").fill(u.username);
  await p.locator("#wd-password").fill(u.password);
  await p.locator("#wd-signin-btn").click();
  await expect(p).toHaveURL(/dashboard$/);
  await p.goto("/courses/RS101/piazza");
  await expect(btn(p, /Question about homework 1/)).toBeVisible();
  await expect(p.getByLabel("Current user")).toHaveText(
    u.firstName + " " + u.lastName,
  );
}
async function logout(p) {
  await p.locator("#wd-account-link").click();
  await p.locator("#wd-signout-btn").click();
  await expect(p).toHaveURL(/signin$/);
}
test("navigation, sidebar, required fields, defaults, cancel and summary length", async ({
  page: p,
}) => {
  await login(p);
  const nav = p.getByLabel("Pazza navigation");
  await expect(nav).toContainText("Pazza");
  await expect(nav.locator('[aria-current="page"]')).toContainText("Q&A");
  await expect(
    p.getByLabel("Course activity statistics").getByRole("heading"),
  ).toHaveCount(5);
  await expect(p.getByText(/unread post/i).first()).toBeVisible();
  await btn(p, "Collapse post list").click();
  await expect(btn(p, "New Post")).toHaveCount(0);
  await btn(p, "Expand post list").click();
  await btn(p, "New Post").click();
  await expect(radio(p, "Question")).toBeChecked();
  await expect(radio(p, "Entire Class")).toBeChecked();
  await btn(p, "Post My Question").click();
  for (const text of [
    "Select at least one folder.",
    "Enter a summary.",
    "Enter post details.",
  ])
    await expect(p.getByText(text, { exact: true })).toBeVisible();
  await radio(p, "Individual Students/Instructors").check();
  await expect(ck(p, "Instructors")).toBeVisible();
  await btn(p, "Post My Question").click();
  await expect(p.getByText("Select at least one recipient.")).toBeVisible();
  const field = p.locator("#pazza-post-summary");
  await field.fill("a".repeat(110));
  await expect(field).toHaveValue("a".repeat(100));
  await btn(p, "Cancel").click();
  await expect(
    p.getByRole("heading", { name: "Class at a Glance" }),
  ).toBeVisible();
});
test("public note, two folders, selection, accordion, search, visibility, edit controls and views", async ({
  page: p,
}) => {
  await login(p);
  await btn(p, "New Post").click();
  await radio(p, "Note").check();
  for (const n of ["exam", "project"]) await ck(p, n).check();
  const title = "Exam notes " + Date.now();
  await p.locator("#pazza-post-summary").fill(title);
  await p.locator(".ql-editor").fill("Semester recap");
  await btn(p, "Post My Note").click();
  const post = p.getByRole("article", { name: "Selected post" }),
    entry = btn(p, new RegExp(title));
  await expect(post).toContainText("Tony Stark");
  await expect(post).toContainText(/\d+ views?/);
  await expect(post.locator("#wd-pazza-answers")).toHaveCount(0);
  await expect(entry).toHaveAttribute("aria-current", "true");
  await expect(entry).toContainText("Student");
  await expect(entry).toContainText("Semester recap");
  await expect(
    p
      .locator('aside[aria-label="List of posts"] section button[aria-current]')
      .first(),
  ).toHaveText(new RegExp(title));
  await btn(p, /Today \(/).click();
  await expect(entry).toHaveCount(0);
  await btn(p, /Today \(/).click();
  const ff = p.getByLabel("Pazza folder filters");
  for (const n of ["exam", "project", "hw2"]) {
    await btn(ff, n).click();
    await expect(ff.locator("[aria-pressed=true]")).toHaveCount(1);
    await expect(entry).toHaveCount(n === "hw2" ? 0 : 1);
  }
  await btn(ff, "All Folders").click();
  await p.locator("#pazza-post-search").fill("semester recap");
  await expect(entry).toBeVisible();
  await expect(btn(p, /Question about homework 1/)).toHaveCount(0);
  await logout(p);
  await login(p, "234");
  await entry.click();
  await expect(post).toContainText("Semester recap");
  await expect(post.locator("header button")).toHaveCount(0);
  await expect(post).toContainText(/[1-9]\d* views?/);
});
test("student answer and nested replies survive sign-out and sign-in, then real post DELETE cleans MongoDB", async ({
  page: p,
}) => {
  await login(p);
  await btn(p, "New Post").click();
  await ck(p, "exam").check();
  const title = "Cascade QA " + Date.now();
  await p.locator("#pazza-post-summary").fill(title);
  await p.locator(".ql-editor").fill("Practice");
  await btn(p, "Post My Question").click();
  await expect(p.getByRole("heading", { name: title })).toBeVisible();
  await p
    .locator('[aria-label="Answer content"] .ql-editor')
    .fill("Answer persists");
  await btn(p, "Post Answer").click();
  await expect(p.locator("#wd-pazza-answers li")).toContainText([
    "Answer persists",
  ]);
  await p.getByLabel("Start a follow-up discussion").fill("Discuss this");
  await btn(p, "Add Discussion").click();
  const panel = p.locator("#wd-pazza-follow-ups");
  for (const [i, s] of [
    "First reply",
    "Second reply",
    "Third reply",
  ].entries()) {
    await btn(panel, "Reply").nth(i).click();
    await p.locator("#wd-new-reply").fill(s);
    await btn(panel, "Post Reply").click();
    await expect(panel).toContainText(s);
  }
  await logout(p);
  await login(p);
  await btn(p, new RegExp(title)).click();
  await expect(panel).toContainText("Third reply");
  await expect(p.locator("#wd-pazza-answers")).toContainText("Answer persists");
  test.skip(
    !process.env.PAZZA_QA_DIR,
    "Requires the isolated database fixture",
  );
  const { MongoClient } = require("mongodb");
  const uri = require("fs").readFileSync(
    require("path").join(process.env.PAZZA_QA_DIR, "qa-uri.txt"),
    "utf8",
  );
  expect(uri).toMatch(/^mongodb:\/\/127\.0\.0\.1:\d+\/pazza_test/);
  const dbClient = await new MongoClient(uri).connect();
  try {
    const db = dbClient.db();
    const item = await db.collection("pazza_posts").findOne({ summary: title });
    const thread = await db
      .collection("pazzaDiscussions")
      .findOne({ postId: item._id });
    const counts = async () => {
      const records = await Promise.all(
        ["pazza_posts", "pazzaAnswers", "pazzaDiscussions", "pazzaReplies"].map(
          (n, i) =>
            db
              .collection(n)
              .countDocuments(
                i === 3
                  ? { discussionId: thread._id }
                  : i
                    ? { postId: item._id }
                    : { _id: item._id },
              ),
        ),
      );
      console.log("Post, answer, discussion, replies", records);
      return records;
    };
    expect(await counts()).toEqual([1, 1, 1, 3]);
    await btn(p.locator("article header").first(), /Actions/).click();
    p.once("dialog", (d) => d.accept());
    await p.getByRole("menuitem", { name: "Delete" }).click();
    await expect(
      p.getByRole("heading", { name: "Class at a Glance" }),
    ).toBeVisible();
    expect(await counts()).toEqual([0, 0, 0, 0]);
    await expect(btn(p, /Question about homework 1/)).toBeVisible();
  } finally {
    await dbClient.close();
  }
});
test("folder survives refresh and a fresh instructor login", async ({
  page: p,
}) => {
  await login(p, "678");
  await p.getByRole("link", { name: "Manage Class" }).click();
  const name = "Review " + Date.now();
  await p.getByLabel("New folder name").fill(name);
  await btn(p, "Add Folder").click();
  await expect(ck(p, "Select " + name)).toBeVisible();
  await p.reload();
  await expect(ck(p, "Select " + name)).toBeVisible();
  await logout(p);
  await login(p, "678");
  await expect(btn(p.getByLabel("Pazza folder filters"), name)).toBeVisible();
});

test("instructor shortcut, sticky navigation, active tabs and return via a filter", async ({
  page: p,
}) => {
  await login(p, "678");
  const nav = p.getByLabel("Pazza navigation"),
    ff = p.getByLabel("Pazza folder filters");
  await btn(p, "New Post").click();
  await p.getByRole("link", { name: "Manage and reorder folders" }).click();
  await expect(nav.locator("[aria-current=page]")).toHaveText("Manage Class");
  const tab = p.getByRole("tab", { name: "Manage Folders" });
  await tab.click();
  await expect(tab).toHaveAttribute("aria-selected", "true");
  await expect(
    p.getByRole("tabpanel").getByLabel("New folder name"),
  ).toBeVisible();
  await expect(ff).toBeVisible();
  await expect(nav.locator("..")).toHaveCSS("position", "sticky");
  await btn(ff, "exam").click();
  await expect(btn(ff, "exam")).toHaveAttribute("aria-pressed", "true");
  await expect(nav.locator("[aria-current=page]")).toHaveText("Q&A");
  await nav.getByRole("link", { name: "Manage Class" }).click();
  await btn(nav, "Q&A").click();
  await expect(
    p.getByRole("heading", { name: "Class at a Glance" }),
  ).toBeVisible();
});
test("selection survives reload and login, remains private to the current account and avoids phantom views", async ({
  page: p,
}) => {
  await login(p, "678");
  const ff = p.getByLabel("Pazza folder filters");
  const first = ff.getByRole("button").nth(1);
  await first.click();
  const question = btn(p, /Question about homework 1/);
  await question.click();
  const post = p.getByRole("article", { name: "Selected post" });
  await expect(post).toBeVisible();
  const views = (await post.innerText()).match(/\d+ views?/)[0];
  await p.reload();
  await expect(first).toHaveAttribute("aria-pressed", "true");
  await expect(question).toHaveAttribute("aria-current", "true");
  await expect(post).toContainText(views);
  await logout(p);
  await login(p, "234");
  await expect(btn(ff, "All Folders")).toHaveAttribute("aria-pressed", "true");
  await expect(post).toHaveCount(0);
  await btn(p, "New Post").click();
  await expect(
    p.getByRole("link", { name: "Manage and reorder folders" }),
  ).toHaveCount(0);
  await logout(p);
  await login(p, "678");
  await expect(first).toHaveAttribute("aria-pressed", "true");
  await expect(question).toHaveAttribute("aria-current", "true");
  await expect(post).toContainText(views);
});
test("instructor can edit via the answer, discussion and reply dropdowns and cancel", async ({
  page: p,
}) => {
  await login(p, "678");
  await btn(p, /Question about homework 1/).click();
  const panel = p.locator("#wd-pazza-follow-ups");
  for (const [root, field] of [
    [p.locator("#wd-pazza-answers li").first(), "Edit answer"],
    [panel.locator("article").first(), "Edit follow-up discussion"],
    [
      panel
        .getByText("Let's compare our diagrams.", { exact: true })
        .locator(".."),
      "Edit reply",
    ],
  ]) {
    const toggle = btn(root, "Actions").first();
    await toggle.click();
    await expect(toggle).toHaveAttribute("aria-expanded", "true");
    await expect(btn(root, "Delete").first()).toBeVisible();
    await btn(toggle.locator("..").locator("span.absolute"), "Edit").click();
    await expect(p.getByLabel(field, { exact: true })).toBeVisible();
    await btn(p, "Cancel").first().click();
  }
});
test("collapsed sidebar and weekly groups survive a refresh", async ({
  page: p,
}) => {
  await login(p);
  const group = btn(p, /\d+\/\d+.*\d+\/\d+ \(/).first();
  await group.click();
  await expect(group).toHaveAttribute("aria-expanded", "false");
  await btn(p, "Collapse post list").click();
  await p.reload();
  await btn(p, "Expand post list").click();
  await expect(group).toHaveAttribute("aria-expanded", "false");
});

test("Yesterday and Last Week group the seeded question by local calendar date", async ({
  page: p,
}) => {
  await p.clock.setFixedTime(new Date(2026, 10, 22, 12));
  await login(p);
  await expect(btn(p, /Yesterday \(/)).toBeVisible();
  await p.clock.setFixedTime(new Date(2026, 10, 25, 12));
  await p.reload();
  await expect(btn(p, /Last Week \(/)).toBeVisible();
});
test("all six glance values agree with the visible course records", async ({
  page: p,
}) => {
  await login(p, "345");
  const response = await p.request.get(
    "http://localhost:4048/api/courses/RS101/pazza",
  );
  expect(response.ok()).toBeTruthy();
  const { posts, answers, users: roster } = await response.json();
  const questions = posts.filter((x) => x.type === "QUESTION");
  const unread = posts.filter((x) => !x.readByUserIds.includes("345")).length;
  const values = {
    "Total Posts": posts.length,
    "Unanswered Posts": questions.filter(
      (q) => !answers.some((a) => a.postId === q._id),
    ).length,
    "Student Responses": answers.filter((a) => a.kind === "STUDENT").length,
    "Instructor Responses": answers.filter((a) => a.kind === "INSTRUCTOR")
      .length,
    "Enrolled Students": roster.filter((u) => u.role === "STUDENT").length,
  };
  for (const [key, value] of Object.entries(values)) {
    await expect(
      p
        .getByRole("heading", { name: key, exact: true })
        .locator("..")
        .locator("p"),
    ).toHaveText(String(value));
  }
  await expect(p.getByLabel("Unread posts status").locator("p")).toHaveText(
    unread
      ? unread + " unread post" + (unread === 1 ? "" : "s")
      : "No unread posts",
  );
});
test("multiple named recipients see a private post while an unselected classmate cannot", async ({
  page: p,
}) => {
  await login(p);
  await btn(p, "New Post").click();
  await radio(p, "Individual Students/Instructors").check();
  const choices = p
    .locator("fieldset")
    .filter({ hasText: "Select recipients" })
    .getByRole("checkbox");
  await expect(choices).toHaveCount(7);
  await expect(choices.first()).toHaveAccessibleName("Instructors");
  for (const i of [1, 2])
    await expect(choices.nth(i)).toHaveAccessibleName(/FACULTY|TA/);
  await ck(p, "Instructors").check();
  for (const i of [1, 2]) await expect(choices.nth(i)).toBeChecked();
  await ck(p, "Instructors").uncheck();
  for (const name of [/Bruce Wayne/, /Steve Rogers/])
    await p.getByRole("checkbox", { name }).check();
  await ck(p, "project").check();
  const title = "Two recipients " + Date.now();
  await p.locator("#pazza-post-summary").fill(title);
  await p.locator(".ql-editor").fill("For the selected pair");
  await btn(p, "Post My Question").click();
  await expect(p.getByRole("heading", { name: title })).toBeVisible();
  for (const id of ["234", "345", "567"]) {
    await logout(p);
    await login(p, id);
    await expect(btn(p, new RegExp(title))).toHaveCount(id === "567" ? 0 : 1);
  }
});
