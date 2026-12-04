"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import FolderFilters from "../FolderFilters";
import PazzaNavigationBar from "../PazzaNavigationBar";
import {
  readPreference,
  savePreference,
  selectionKey,
} from "../shared/preferences";
import type { PazzaCourse, PazzaFolder, PazzaUser } from "../shared/types";
import ManageFolders from "./ManageFolders";

type Props = {
  course: PazzaCourse;
  currentUser: PazzaUser | null;
  folders: PazzaFolder[];
  onFoldersChanged?: () => void;
};

/** Member B's route body. Member A links this screen from the Pazza navigation. */
export default function ManageClass(props: Props) {
  const router = useRouter();
  const key = selectionKey(props.course._id, props.currentUser?._id);
  const [saved] = useState(() => readPreference<{ folder?: string }>(key, {}));
  const selected = props.folders.find((item) => item._id === saved.folder);
  const showQuestions = () =>
    router.push(`/courses/${props.course._id}/piazza`);
  const instructor = ["FACULTY", "TA", "ADMIN"].includes(
    props.currentUser?.role ?? "",
  );
  return (
    <section className="min-w-0 border border-gray-200 bg-white">
      <div className="sticky top-0 z-10 bg-white">
        <PazzaNavigationBar
          managing
          course={props.course}
          currentUser={props.currentUser}
          onShowQuestions={showQuestions}
        />
        <FolderFilters
          folders={props.folders}
          selectedFolderId={selected?._id ?? null}
          onSelectFolder={(folder) => {
            savePreference(key, { folder, post: null });
            showQuestions();
          }}
        />
      </div>
      <main id="wd-pazza-manage-class" className="mx-auto max-w-4xl space-y-5">
        <header className="px-4 pt-4">
          <p className="text-sm font-medium text-red-700">
            Pazza · {props.course.name}
          </p>
          <h1 className="text-2xl font-semibold">Manage Class</h1>
        </header>
        {instructor ? (
          <>
            <div
              role="tablist"
              aria-label="Class settings"
              className="border-b px-4"
            >
              <a
                role="tab"
                aria-selected="true"
                aria-controls="folder-panel"
                id="folders-tab"
                href="#folder-panel"
                className="inline-block border-b-2 border-blue-800 p-2 font-semibold"
              >
                Manage Folders
              </a>
            </div>
            <div
              role="tabpanel"
              id="folder-panel"
              aria-labelledby="folders-tab"
            >
              <ManageFolders {...props} />
            </div>
          </>
        ) : (
          <section className="rounded border border-amber-200 bg-amber-50 p-4">
            <h2 className="font-semibold text-amber-900">
              Instructor access required
            </h2>
            <p className="mt-1 text-sm text-amber-900">
              Students cannot access class-administration operations.
            </p>
          </section>
        )}
      </main>
    </section>
  );
}
