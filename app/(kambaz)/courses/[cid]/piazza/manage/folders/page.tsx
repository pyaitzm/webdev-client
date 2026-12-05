"use client";

import { useParams, useRouter } from "next/navigation";
import { useAccountContext } from "../../../../../account/AccountContext";
import ManageClass from "../../member-b/ManageClass";
import PazzaNavigationBar from "../../PazzaNavigationBar";
import { useBoard } from "../../shared/BoardProvider";
import type { PazzaUser } from "../../shared/types";

/** Use the existing Kambaz account, without exposing its password to Pazza. */
function toPazzaUser(
  user: ReturnType<typeof useAccountContext>["currentUser"],
): PazzaUser | null {
  if (!user) return null;
  return {
    _id: user._id,
    firstName: user.firstName,
    lastName: user.lastName,
    role: user.role as PazzaUser["role"],
  };
}

/** Manage folders for the currently enrolled instructor. */
export default function ManageFoldersPage() {
  const params = useParams();
  const router = useRouter();
  const courseId = typeof params.cid === "string" ? params.cid : "";
  const { currentUser } = useAccountContext();
  const {
    board: { course, folders },
  } = useBoard();
  const user = toPazzaUser(currentUser);

  if (!course) {
    return (
      <p className="rounded bg-amber-50 p-4 text-amber-900">
        Course not found.
      </p>
    );
  }

  if (!user || !["FACULTY", "TA", "ADMIN"].includes(user.role)) {
    return (
      <main className="rounded border border-amber-200 bg-amber-50 p-5">
        <h1 className="text-xl font-semibold text-amber-950">
          Instructor access required
        </h1>
        <p className="mt-2 text-amber-900">
          You do not have permission to manage folders for this course.
        </p>
      </main>
    );
  }

  return (
    <section className="min-w-0 border border-gray-200 bg-white">
      <div className="sticky top-0 z-10">
        <PazzaNavigationBar
          course={{ _id: course._id, name: course.name }}
          currentUser={user}
          activeTab="manage"
          onShowQuestions={() => router.push(`/courses/${courseId}/piazza`)}
        />
      </div>
      <ManageClass
        key={courseId}
        course={{ _id: course._id, name: course.name }}
        currentUser={user}
        folders={folders.filter((folder) => folder.courseId === courseId)}
      />
    </section>
  );
}
