// Run from the client checkout: node tests/local-api.cjs ../webdev-server
const { MongoMemoryReplSet } = require("mongodb-memory-server-core");
const { randomBytes } = require("node:crypto");
const { spawn, spawnSync } = require("node:child_process");
const { createRequire } = require("node:module");
const path = require("node:path");
const clientData = path.resolve(__dirname, "../app/(kambaz)");
const serverDir = path.resolve(process.argv[2] || "../webdev-server");
const serverRequire = createRequire(path.join(serverDir, "package.json"));
const mongoose = serverRequire("mongoose");

async function main() {
  const mongo = await MongoMemoryReplSet.create({
    replSet: { count: 1, ip: "127.0.0.1", storageEngine: "wiredTiger" },
  });
  let api;
  try {
    const uri = mongo.getUri("pazza_test");
    if (process.argv.includes("--check-database")) {
      const check = spawnSync(
        process.execPath,
        [
          "--import",
          "tsx",
          "--test",
          "Kambaz/Pazza/cleanup.integration.test.ts",
        ],
        {
          cwd: serverDir,
          stdio: "inherit",
          env: { ...process.env, PAZZA_TEST_DB: uri },
        },
      );
      if (check.error) throw check.error;
      process.exitCode = check.status ?? 1;
      return;
    }
    await mongoose.connect(uri);
    const db = mongoose.connection.db;
    for (const name of ["users", "courses", "enrollments"]) {
      const records = require(
        path.join(clientData, "database", name + ".json"),
      );
      await db
        .collection(name)
        .insertMany(
          records.map((record) =>
            name === "enrollments" ? { status: "ENROLLED", ...record } : record,
          ),
        );
    }
    const fixture = require(
      path.join(clientData, "courses/[cid]/piazza/shared/mockData.ts"),
    );
    for (const course of fixture.mockPazzaCourses) {
      const board = { _id: course._id, revision: 0 };
      for (const name of [
        "Posts",
        "Answers",
        "Discussions",
        "Replies",
        "Folders",
      ]) {
        board[name.toLowerCase()] = fixture["mockPazza" + name].filter(
          (record) => record.courseId === course._id,
        );
      }
      await db.collection("pazzaBoards").insertOne(board);
    }
    await mongoose.disconnect();
    const port = process.env.TEST_PRODUCTION === "1" ? 3038 : 3037;
    api = spawn(process.execPath, ["--import", "tsx", "index.ts"], {
      cwd: serverDir,
      stdio: "inherit",
      env: {
        ...process.env,
        PORT: "4048",
        SERVER_ENV: "development",
        CLIENT_URL: "http://localhost:" + port,
        DATABASE_CONNECTION_STRING: uri,
        SESSION_SECRET: randomBytes(32).toString("hex"),
      },
    });
    for (const signal of ["SIGINT", "SIGTERM"])
      process.once(signal, () => api.kill());
    // Optional control directory for a local, isolated browser test run.
    if (process.env.PAZZA_QA_DIR) {
      const fs = require("node:fs");
      const directory = process.env.PAZZA_QA_DIR;
      fs.writeFileSync(path.join(directory, "qa-uri.txt"), uri);
      const timer = setInterval(() => {
        if (fs.existsSync(path.join(directory, "stop"))) api.kill();
      }, 500);
      api.once("exit", () => clearInterval(timer));
    }
    console.log("Serving isolated test data on http://localhost:4048");
    process.exitCode = await new Promise((resolve, reject) => {
      api.once("error", reject);
      api.once("exit", (code) => resolve(code ?? 0));
    });
  } finally {
    await mongoose.disconnect();
    await mongo.stop();
  }
}
main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
