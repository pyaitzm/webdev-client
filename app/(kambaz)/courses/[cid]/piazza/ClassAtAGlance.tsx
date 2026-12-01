"use client";

import type { ClassAtAGlanceData } from "./shared/componentContracts";
import { calculateClassStatistics } from "./classStatistics";

/** Course activity summary using posts and answers supplied by PazzaShell. */
export default function ClassAtAGlance({
  course,
  posts,
  answers,
  enrolledStudentCount,
  currentUser,
}: ClassAtAGlanceData) {
  const stats = calculateClassStatistics({
    course,
    posts,
    answers,
    enrolledStudentCount,
    currentUser,
  });

  const metrics = [
    { label: "Total Posts", value: stats.totalPosts },
    { label: "Unanswered Posts", value: stats.unansweredPosts },
    { label: "Instructor Responses", value: stats.instructorResponses },
    { label: "Student Responses", value: stats.studentResponses },
    { label: "Enrolled Students", value: stats.enrolledStudents },
  ];

  return (
    <section
      aria-labelledby="pazza-glance-title"
      className="max-w-4xl space-y-5"
    >
      <header className="border-b border-gray-200 pb-4">
        <h2
          id="pazza-glance-title"
          className="text-xl font-semibold text-gray-900"
        >
          Class at a Glance
        </h2>
        <p className="mt-1 text-sm text-gray-600">Activity in {course.name}</p>
      </header>

      <div
        className="rounded border border-gray-200 bg-gray-50 p-4"
        aria-label="Unread posts status"
      >
        <h3 className="text-sm font-semibold text-gray-700">Unread Posts</h3>
        {stats.unreadCount === null ? (
          <p className="mt-1 text-sm text-gray-600">
            Sign in to see your unread posts.
          </p>
        ) : (
          <p className="mt-1 text-lg font-semibold text-blue-900">
            {stats.unreadCount === 0
              ? "No unread posts"
              : `${stats.unreadCount} unread ${stats.unreadCount === 1 ? "post" : "posts"}`}
          </p>
        )}
      </div>

      <div
        className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3"
        aria-label="Course activity statistics"
      >
        {metrics.map(({ label, value }) => (
          <div
            key={label}
            className="rounded border border-gray-200 bg-white p-4"
          >
            <h3 className="text-sm font-medium text-gray-600">{label}</h3>
            <p className="mt-2 text-2xl font-semibold text-blue-900">{value}</p>
          </div>
        ))}
      </div>
      <p className="text-xs text-gray-500">
        Post and unread counts reflect loaded posts. Answer counts use the
        currently available answer records.
      </p>
    </section>
  );
}
