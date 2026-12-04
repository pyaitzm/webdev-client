// Run with node --test against the isolated tests/local-api.cjs fixture only.
const test = require("node:test");
const assert = require("node:assert/strict");
const users = require("../app/(kambaz)/database/users.json");
const api = "http://localhost:4048/api";
function send(path, method = "GET", data, cookie = "") {
  return fetch(api + path, {
    method,
    headers: { "Content-Type": "application/json", cookie },
    body: JSON.stringify(data),
  });
}
async function signIn(id) {
  const { username, password } = users.find((u) => u._id === id);
  const response = await send("/users/signin", "POST", { username, password });
  assert.equal(response.status, 200);
  return {
    cookie: response.headers.get("set-cookie").split(";")[0],
    user: await response.json(),
  };
}
test("login response omits the password", async () => {
  assert.equal("password" in (await signIn("123")).user, false);
});
for (const [path, method] of [
  ["/users/123", "PUT"],
  ["/users/qa-missing", "DELETE"],
  ["/users/123/courses/RS101", "POST"],
  ["/courses/RS101/users", "GET"],
  ["/courses", "POST"],
  ["/users", "POST"],
]) {
  test("guest blocked from " + method + " " + path, async () => {
    const response = await send(
      path,
      method,
      method === "GET" ? undefined : {},
    );
    assert.equal(response.status, 401);
  });
}
test("student cannot edit another profile or change another enrollment", async () => {
  const { cookie } = await signIn("123");
  assert.equal((await send("/users/234", "PUT", {}, cookie)).status, 403);
  assert.equal(
    (await send("/users/234/courses/RS101", "POST", {}, cookie)).status,
    403,
  );
});
test("profile updates cannot grant faculty privileges", async () => {
  const { cookie } = await signIn("123");
  const response = await send("/users/123", "PUT", { role: "FACULTY" }, cookie);
  assert.equal(response.status, 200);
  assert.equal((await response.json()).role, "STUDENT");
});

test("concurrent sessions keep their profiles separate after one signs out", async () => {
  const [a, b] = await Promise.all([signIn("123"), signIn("678")]);
  const profile = (cookie) => send("/users/profile", "GET", undefined, cookie);
  assert.equal((await (await profile(a.cookie)).json())._id, "123");
  assert.equal((await (await profile(b.cookie)).json())._id, "678");
  assert.equal(
    (await send("/users/signout", "POST", {}, a.cookie)).status,
    200,
  );
  assert.equal((await profile(a.cookie)).status, 401);
  assert.equal((await profile(b.cookie)).status, 200);
});
test("signup assigns a student role and allows a normal profile update", async () => {
  const response = await send("/users/signup", "POST", {
    username: "local-test-" + Date.now(),
    password: require("node:crypto").randomUUID(),
    role: "ADMIN",
  });
  assert.equal(response.status, 200);
  const cookie = response.headers.get("set-cookie").split(";")[0];
  const user = await response.json();
  assert.equal(user.role, "STUDENT");
  assert.equal("password" in user, false);
  const update = await send(
    "/users/" + user._id,
    "PUT",
    { firstName: "Local" },
    cookie,
  );
  assert.equal((await update.json()).firstName, "Local");
});
test("faculty course creation, student enrollment, removal and course deletion", async () => {
  const { cookie: faculty } = await signIn("678");
  const { cookie: student } = await signIn("123");
  const created = await send(
    "/users/current/courses",
    "POST",
    { name: "QA course" },
    faculty,
  );
  assert.equal(created.status, 200);
  const { _id: id } = await created.json();
  const course = "/courses/" + id;
  const enroll = "/users/current" + course;
  const board = () => send(course + "/pazza", "GET", undefined, student);
  assert.equal(
    (await send(course + "/pazza", "GET", undefined, faculty)).status,
    200,
  );
  assert.equal((await board()).status, 403);
  assert.equal((await send(enroll, "POST", {}, student)).status, 200);
  assert.equal((await board()).status, 200);
  assert.equal((await send(course, "DELETE", {}, student)).status, 403);
  assert.equal((await send(enroll, "DELETE", {}, student)).status, 200);
  assert.equal((await board()).status, 403);
  assert.equal((await send(course, "DELETE", {}, faculty)).status, 200);
});
