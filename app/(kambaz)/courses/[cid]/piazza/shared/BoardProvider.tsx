"use client";

import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { apiError, fetchRelated, saveRelated } from "../member-b/client";
import { createStore, useStore } from "zustand";
import type {
  PazzaAnswer,
  PazzaCourse,
  PazzaDiscussion,
  PazzaFolder,
  PazzaPost,
  PazzaReply,
  PazzaUser,
} from "./types";

interface Snapshot {
  revision: number;
  course: PazzaCourse;
  users: PazzaUser[];
  enrolledStudentCount: number;
  posts: PazzaPost[];
  answers: PazzaAnswer[];
  discussions: PazzaDiscussion[];
  replies: PazzaReply[];
  folders: PazzaFolder[];
}
type Resource = "posts" | "folders" | "answers" | "discussions" | "replies";
type Action = "add" | "edit" | "delete" | "open";
type Mutate = (
  resource: Resource,
  action: Action,
  id: string,
  data?: object,
) => Promise<boolean>;
type Save = <T extends { _id: string }>(
  resource: Resource,
  before: T[],
  after: T[],
) => Promise<boolean>;
const Context = createContext<{
  board: Snapshot;
  mutate: Mutate;
  saveRecords: Save;
} | null>(null);
export function useBoard() {
  const value = useContext(Context);
  if (!value) throw new Error("Pazza course data is unavailable");
  return value;
}

async function loadCourse(root: string, signal?: AbortSignal): Promise<Snapshot> {
  const response = await fetch(root, { credentials: "include", cache: "no-store", signal });
  if (!response.ok) throw new Error("Unable to load this course's discussions");
  const summary: Snapshot = await response.json();
  return { ...summary, ...await fetchRelated(root, summary.posts, signal) };
}

export function BoardProvider({
  courseId,
  children,
}: {
  courseId: string;
  children: ReactNode;
}) {
  const root =
    (process.env.NEXT_PUBLIC_HTTP_SERVER || "http://localhost:4000").replace(
      /\/$/,
      "",
    ) +
    "/api/courses/" +
    encodeURIComponent(courseId) +
    "/pazza";
  const [store] = useState(() =>
    createStore<{ board: Snapshot | null }>(() => ({ board: null })),
  );
  const board = useStore(store, (state) => state.board);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [busy, setBusy] = useState(false);
  const pending = useRef(false);
  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      setError("");
      const data = await loadCourse(root, controller.signal);
      if (!controller.signal.aborted) store.setState({ board: data });
    }
    load().catch((e: Error) => {
      if (!controller.signal.aborted) setError(e.message);
    });
    return () => controller.abort();
  }, [root, attempt, store]);

  const mutate: Mutate = async (resource, action, id, data = {}) => {
    if (!board || pending.current) return false;
    pending.current = true;
    setBusy(true);
    setError("");
    try {
      if (resource !== "posts") {
        if (action === "open") throw new Error("Only posts can be opened");
        await saveRelated(root, resource, action, id, data);
        try {
          store.setState({ board: await loadCourse(root) });
        } catch {
          store.setState({ board: null });
          setError("Your change was saved. Reload the course to see it.");
        }
        return true;
      }
      const record = action === "add" ? "" : "/" + encodeURIComponent(id);
      const suffix = action === "open" ? "/open" : "";
      const response = await fetch(root + "/board/posts" + record + suffix, {
        method:
          action === "delete" ? "DELETE" : action === "edit" ? "PATCH" : "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...data, _id: id, revision: board.revision }),
      });
      const result = await response.json();
      if (!response.ok) {
        if (response.status === 409) {
          const latest = await fetch(root, {
            credentials: "include",
            cache: "no-store",
          });
          if (latest.ok) store.setState({ board: await latest.json() });
        }
        throw new Error(result.message || "Unable to save this change");
      }
      store.setState({ board: result });
      return true;
    } catch (e) {
      setError(apiError(e));
      return false;
    } finally {
      pending.current = false;
      setBusy(false);
    }
  };
  const saveRecords: Save = async (resource, before, after) => {
    const previous = new Map(before.map((item) => [item._id, item]));
    const added = after.find((item) => !previous.has(item._id));
    if (added) return mutate(resource, "add", added._id, added);
    const remaining = new Set(after.map((item) => item._id));
    const removed = before
      .filter((item) => !remaining.has(item._id))
      .map((item) => item._id);
    if (removed.length)
      return mutate(resource, "delete", removed[0], { ids: removed });
    const edited = after.find((item) => item !== previous.get(item._id));
    return edited ? mutate(resource, "edit", edited._id, edited) : true;
  };
  return (
    <>
      {error && (
        <p role="alert" className="my-2 rounded bg-amber-50 p-3">
          {error}{" "}
          {!board && (
            <button
              className="underline"
              onClick={() => setAttempt((n) => n + 1)}
            >
              Retry
            </button>
          )}
        </p>
      )}
      {board ? (
        <Context.Provider value={{ board, mutate, saveRecords }}>
          <div aria-busy={busy} inert={busy}>
            {children}
          </div>
        </Context.Provider>
      ) : (
        !error && <p role="status">Loading course discussions…</p>
      )}
    </>
  );
}
