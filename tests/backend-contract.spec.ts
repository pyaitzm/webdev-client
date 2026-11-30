import { test, expect, type APIRequestContext, type APIResponse } from "@playwright/test";
import users from "../app/(kambaz)/database/users.json";

// Only the isolated local fixture may be mutated by these contract tests.
const host = "http://localhost:4048";
const root = host + "/api/courses/RS101/pazza";
const post = root + "/posts/fixture-post-1";

async function login(api: APIRequestContext, id: string) {
  const { username, password } = users.find(user => user._id === id)!;
  expect((await api.post(host + "/api/users/signin", { data: { username, password } })).ok()).toBe(true);
}
async function json(response: APIResponse, status: number) {
  expect(response.status(), await response.text()).toBe(status);
  return response.json();
}

test("answer routes return server-owned fields, preserve timestamps and enforce roles", async ({ request }) => {
  expect(Array.isArray(await json(await request.get(post + "/answers"), 200))).toBe(true);
  await json(await request.post(post + "/answers", { data: { content: "guest answer" } }), 401);
  await login(request, "123");
  const answer = await json(await request.post(post + "/answers", { data: {
    _id: "untrusted", authorId: "678", kind: "INSTRUCTOR", createdAt: "invalid", content: "<b>Original</b>",
  } }), 201);
  expect(answer._id).not.toBe("untrusted");
  expect(answer).toMatchObject({ authorId: "123", kind: "STUDENT", courseId: "RS101", postId: "fixture-post-1" });
  expect(new Date(answer.createdAt).toISOString()).toBe(answer.createdAt);
  const url = root + "/answers/" + answer._id;
  const edited = await json(await request.put(url, { data: { content: "<i>Edited</i>" } }), 200);
  expect(edited).toMatchObject({ _id: answer._id, content: "<i>Edited</i>", createdAt: answer.createdAt });
  expect(Date.parse(edited.updatedAt)).toBeGreaterThanOrEqual(Date.parse(answer.updatedAt));
  await login(request, "234");
  await json(await request.delete(url), 403);
  await login(request, "678");
  await json(await request.post(root + "/posts/fixture-post-2/answers", { data: { content: "A note" } }), 400);
  expect(await json(await request.delete(url), 200)).toEqual({ success: true });
});

test("private thread access, resolution and recursive reply deletion obey parent scope", async ({ request }) => {
  const privatePost = root + "/posts/fixture-post-2";
  await login(request, "234");
  const thread = await json(await request.post(privatePost + "/discussions", {
    data: { content: "Contract follow-up", resolved: true },
  }), 201);
  expect(thread.resolved).toBe(false);
  const url = root + "/discussions/" + thread._id;
  async function reply(id: string | null) {
    return json(await request.post(url + "/replies", { data: { content: "Reply", parentReplyId: id } }), 201);
  }
  const parent = await reply(null);
  const child = await reply(parent._id);
  await reply(child._id);
  const sibling = await reply(null);
  await json(await request.post(url + "/replies", { data: { content: "Wrong thread", parentReplyId: "fixture-reply-1" } }), 400);
  await login(request, "456"); // TA is enrolled but is not a recipient of this post.
  await json(await request.get(privatePost + "/discussions"), 404);
  await json(await request.get(url + "/replies"), 404);
  await json(await request.put(url, { data: { resolved: true } }), 404);
  await json(await request.delete(root + "/replies/" + parent._id), 404);
  await login(request, "234");
  const resolved = await json(await request.put(url, { data: { resolved: true } }), 200);
  expect(resolved).toMatchObject({ resolved: true, content: thread.content });
  const revised = await json(await request.put(url, { data: { content: "Revised" } }), 200);
  expect(revised.resolved).toBe(true);
  await json(await request.delete(root + "/replies/" + parent._id), 200);
  expect((await json(await request.get(url + "/replies"), 200)).map((r: { _id: string }) => r._id)).toEqual([sibling._id]);
  await json(await request.delete(url), 200);
  await json(await request.delete(root + "/replies/" + sibling._id), 404);
});

test("bulk folder deletion is all-or-nothing even when a private post is hidden", async ({ request }) => {
  await login(request, "123");
  await json(await request.post(root + "/folders", { data: { name: "Unauthorized" } }), 403);
  await login(request, "456");
  const folder = await json(await request.post(root + "/folders", { data: { name: "Contract folder" } }), 201);
  const privateFolder = "fixture-rs101-folder-9";
  const result = await json(await request.post(root + "/folders/delete", { data: { folderIds: [folder._id, privateFolder] } }), 409);
  expect(result).toEqual({ message: expect.any(String) });
  const all = await json(await request.get(root + "/folders"), 200);
  expect(all.map((r: { _id: string }) => r._id)).toEqual(expect.arrayContaining([folder._id, privateFolder]));
  expect(await json(await request.post(root + "/folders/delete", { data: { folderIds: [folder._id] } }), 200)).toEqual({ success: true });
});
