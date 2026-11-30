"use client";

import { ReactNode, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { FaAlignJustify } from "react-icons/fa6";
import CourseNavigation from "./Navigation";
import Breadcrumb from "./Breadcrumb";
import { useCoursesStore, type Course } from "../../store/coursesStore";
import * as client from "../client";
import { useAccountContext } from "../../account/AccountContext";

export default function CoursesLayout({
  children,
}: Readonly<{
  children: ReactNode;
}>) {
  const { cid } = useParams();
  const courseId = typeof cid === "string" ? cid : "";
  const [course, setCourse] = useState<Course | undefined>();
  const [pending, setPending] = useState(true);
  const [error, setError] = useState("");
  const [showCourseNav, setShowCourseNav] = useState(true);
  const { currentUser } = useAccountContext();
  const router = useRouter();
  const setCourses = useCoursesStore((state) => state.setCourses);
  // Signed-out visitors retain A04 access; signed-in users need enrollment.
  useEffect(() => {
    let active = true;
    setPending(true);
    setError("");
    setCourse(undefined);
    const load = async () => {
      try {
        const courses = currentUser
          ? await client.findMyCourses()
          : await client.fetchAllCourses();
        if (!active) return;
        const found = courses.find((c) => c._id === courseId);
        if (!found) router.replace("/dashboard");
        else {
          setCourse(found);
          // Keep the shared course store ready for direct Pazza URLs.
          const previous = useCoursesStore.getState().courses;
          setCourses([...previous.filter((item) => item._id !== found._id), found]);
        }
      } catch {
        if (active) setError("Unable to load course");
      } finally {
        if (active) setPending(false);
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, [courseId, currentUser, router, setCourses]);

  if (pending) return null;
  if (error) return <p role="alert">{error}</p>;
  if (!course) return null;

  return (
    <div id="wd-courses">
      <h2 className="text-2xl font-semibold text-red-600">
        <FaAlignJustify
          className="me-4 mb-1 inline cursor-pointer text-xl"
          onClick={() => setShowCourseNav(!showCourseNav)}
          title="Toggle course navigation"
        />
        <Breadcrumb course={course} />
      </h2>
      <hr className="my-3" />
      <div className="flex gap-4">
        {showCourseNav ? (
          <div className="hidden w-[140px] shrink-0 md:block">
            <CourseNavigation cid={courseId} />
          </div>
        ) : null}
        <div className="min-w-0 flex-1">{children}</div>
      </div>
    </div>
  );
}
