"use client";

import { useEffect, useMemo, useState } from "react";
import type { AnswersProps } from "../shared/componentContracts";
import type { AnswerKind, PazzaAnswer, PazzaUser } from "../shared/types";
import AnswerRichTextEditor, { isRichTextBlank } from "./AnswerRichTextEditor";
import { useBoard } from "../shared/BoardProvider";
import { sanitizePostDetails } from "../shared/sanitizeRichText";

const displayName = (userId: string, users: PazzaUser[]) => {
  const user = users.find((candidate) => candidate._id === userId);
  return user ? `${user.firstName} ${user.lastName}` : "Unknown user";
};

const isInstructor = (user: PazzaUser | null) =>
  user?.role === "FACULTY" || user?.role === "TA" || user?.role === "ADMIN";

type Props = AnswersProps & { users?: PazzaUser[] };

/** Render sanitized rich text after hydration; never insert raw answer HTML. */
function SafeAnswerContent({ content }: { content: string }) {
  const [rendered, setRendered] = useState({ source: "", html: "" });
  useEffect(() => {
    setRendered({ source: content, html: sanitizePostDetails(content) });
  }, [content]);
  return rendered.source === content ? (
    <div
      className="mt-1 max-w-none text-slate-700"
      dangerouslySetInnerHTML={{ __html: rendered.html }}
    />
  ) : (
    <div className="mt-1 text-slate-700">Loading formatted answer…</div>
  );
}

export default function AnswersSection({
  post,
  course,
  currentUser,
  answers: items,
  users = [],
  onAnswersChanged,
}: Props) {
  const { saveRecords } = useBoard();
  const [draft, setDraft] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingContent, setEditingContent] = useState("");

  // A selected post can change without this component being remounted.
  useEffect(() => {
    setDraft("");
    setEditingId(null);
  }, [course._id, post._id, currentUser?._id]);

  const grouped = useMemo(
    () => ({
      instructor: items.filter((answer) => answer.kind === "INSTRUCTOR"),
      student: items.filter((answer) => answer.kind === "STUDENT"),
    }),
    [items],
  );

  const canSubmit = Boolean(
    currentUser && post.type === "QUESTION" && items.length === 0,
  );
  const saveItems = async (next: PazzaAnswer[]) => {
    const saved = await saveRecords("answers", items, next);
    if (saved) onAnswersChanged?.();
    return saved;
  };

  const addAnswer = async () => {
    if (
      post.type !== "QUESTION" ||
      items.length > 0 ||
      isRichTextBlank(draft) ||
      !currentUser
    )
      return;
    const now = new Date().toISOString();
    if (
      !(await saveItems([
        ...items,
        {
          _id: `answer-${crypto.randomUUID()}`,
          courseId: course._id,
          postId: post._id,
          authorId: currentUser._id,
          kind: isInstructor(currentUser) ? "INSTRUCTOR" : "STUDENT",
          content: draft,
          createdAt: now,
          updatedAt: now,
        },
      ]))
    )
      return;
    setDraft("");
  };

  const canManage = (answer: PazzaAnswer) =>
    currentUser &&
    (isInstructor(currentUser) ||
      (answer.kind === "STUDENT" && answer.authorId === currentUser._id));

  const renderGroup = (
    title: string,
    kind: AnswerKind,
    group: PazzaAnswer[],
  ) => (
    <section className="rounded border border-slate-200 bg-white p-4 shadow-sm">
      <h3 className="mb-3 text-lg font-semibold text-slate-800">{title}</h3>
      {group.length === 0 ? (
        <p className="text-sm text-slate-500">
          No {kind.toLowerCase()} answers yet.
        </p>
      ) : (
        <ul className="space-y-3">
          {group.map((answer) => (
            <li
              key={answer._id}
              className="border-t border-slate-100 pt-3 first:border-0 first:pt-0"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                <span className="font-medium text-slate-800">
                  {displayName(answer.authorId, users)}
                </span>
                <time className="text-slate-500">
                  {new Date(answer.createdAt).toLocaleString()}
                </time>
              </div>
              {editingId === answer._id && canManage(answer) ? (
                <div className="mt-2 space-y-2">
                  <AnswerRichTextEditor
                    label="Edit answer"
                    value={editingContent}
                    onChange={setEditingContent}
                  />
                  <button
                    type="button"
                    className="rounded bg-red-700 px-3 py-1 text-sm font-medium text-white"
                    onClick={async () => {
                      const content = editingContent;
                      if (isRichTextBlank(content)) return;
                      if (
                        !(await saveItems(
                          items.map((item) =>
                            item._id === answer._id
                              ? {
                                  ...item,
                                  content,
                                  updatedAt: new Date().toISOString(),
                                }
                              : item,
                          ),
                        ))
                      )
                        return;
                      setEditingId(null);
                    }}
                  >
                    Save
                  </button>
                  <button
                    type="button"
                    className="ms-2 text-sm text-slate-600 underline"
                    onClick={() => setEditingId(null)}
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <SafeAnswerContent content={answer.content} />
              )}
              {canManage(answer) && editingId !== answer._id ? (
                <div className="mt-2 flex gap-3 text-sm">
                  <button
                    type="button"
                    className="text-red-700 underline"
                    onClick={() => {
                      setEditingId(answer._id);
                      setEditingContent(answer.content);
                    }}
                  >
                    Edit
                  </button>
                  <details className="relative">
                    <summary className="cursor-pointer text-red-700 underline">
                      Actions
                    </summary>
                    <div className="absolute left-0 z-20 min-w-24 rounded border border-slate-200 bg-white p-2 shadow">
                      <button
                        type="button"
                        className="block text-red-700 underline"
                        onClick={() => {
                          setEditingId(answer._id);
                          setEditingContent(answer.content);
                        }}
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        className="mt-2 block text-red-700 underline"
                        onClick={() =>
                          void saveItems(
                            items.filter((item) => item._id !== answer._id),
                          )
                        }
                      >
                        Delete
                      </button>
                    </div>
                  </details>
                </div>
              ) : null}
            </li>
          ))}
        </ul>
      )}
    </section>
  );

  if (post.type !== "QUESTION") return null;
  return (
    <div id="wd-pazza-answers" className="space-y-4">
      {renderGroup("Instructor Answers", "INSTRUCTOR", grouped.instructor)}
      {renderGroup("Student Answers", "STUDENT", grouped.student)}
      {canSubmit ? (
        <section className="rounded border border-slate-200 bg-white p-4 shadow-sm">
          <h3 className="font-semibold text-slate-800">Submit an answer</h3>
          <AnswerRichTextEditor
            label="Answer content"
            value={draft}
            onChange={setDraft}
          />
          <button
            type="button"
            className="mt-2 rounded bg-red-700 px-4 py-2 font-medium text-white disabled:cursor-not-allowed disabled:bg-slate-400"
            disabled={Boolean(isRichTextBlank(draft))}
            onClick={addAnswer}
          >
            Post Answer
          </button>
        </section>
      ) : !currentUser ? (
        <p className="rounded bg-slate-100 p-3 text-sm text-slate-600">
          Sign in to submit an answer.
        </p>
      ) : null}
    </div>
  );
}
