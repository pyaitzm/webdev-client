"use client";

import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { useParams } from "next/navigation";
import { useAccountContext } from "../../../account/AccountContext";
import { useCoursesStore } from "../../../store/coursesStore";
import {
  canModifyPost,
  canViewPost,
  usePazzaPostsStore,
} from "./store/postsStore";
import type { PazzaPost, PazzaUser } from "./shared/types";
import type { PostDraft } from "./client";
import type {
  AnswersProps,
  ClassAtAGlanceData,
  FollowUpDiscussionsProps,
} from "./shared/componentContracts";
import PazzaNavigationBar from "./PazzaNavigationBar";
import FolderFilters from "./FolderFilters";
import { useBoard } from "./shared/BoardProvider";
// Date labels depend on the browser timezone. Avoid hydration mismatches.
const PostListSidebar = dynamic(() => import("./PostListSidebar"), {
  ssr: false,
});
import NewPostForm from "./NewPostForm";
import PostView from "./PostView";
import ClassAtAGlance from "./ClassAtAGlance";
import * as coursesClient from "../../client";
import usersJson from "../../../database/users.json";
import enrollmentsJson from "../../../database/enrollments.json";

type Screen = "glance" | "new" | "post" | "edit";

export default function PazzaShell() {
  const { cid } = useParams<{ cid: string }>();
  const { currentUser } = useAccountContext();
  // Remount local UI selections when either the course or signed-in user changes.
  return (
    <CoursePazzaShell key={`${cid}:${currentUser?._id ?? "guest"}`} cid={cid} />
  );
}

function CoursePazzaShell({ cid }: { cid: string }) {
  const course = useCoursesStore((state) =>
    state.courses.find((item) => item._id === cid),
  );
  const { currentUser } = useAccountContext();
  const posts = usePazzaPostsStore((state) => state.posts);
  const loadPosts = usePazzaPostsStore((state) => state.loadPosts);
  const postsLoading = usePazzaPostsStore((state) => state.loading);
  const postsError = usePazzaPostsStore((state) => state.error);
  const addPost = usePazzaPostsStore((state) => state.addPost);
  const openPost = usePazzaPostsStore((state) => state.openPost);
  const updatePost = usePazzaPostsStore((state) => state.updatePost);
  const deletePost = usePazzaPostsStore((state) => state.deletePost);
  const { board, refresh: refreshRelated } = useBoard();
  const sharedFolders = board.folders;
  const sharedAnswers = board.answers;
  const sharedDiscussions = board.discussions;
  const sharedReplies = board.replies;
  const [screen, setScreen] = useState<Screen>("glance");
  const [restored, setRestored] = useState(false);
  const [postsLoaded, setPostsLoaded] = useState(false);
  const selectionKey = `pazza-selection:${cid}:${currentUser?._id ?? "guest"}`;
  const openingPost = useRef<string | null>(null);
  const [selectedPostId, setSelectedPostId] = useState<string | null>(null);
  const [selectedFolderId, setSelectedFolderId] = useState<string | null>(null);
  const [newPostFolderIds, setNewPostFolderIds] = useState<string[]>([]);
  const [serverUsers, setServerUsers] = useState<PazzaUser[]>([]);
  const [usersError, setUsersError] = useState("");
  useEffect(() => {
    let active = true;
    setPostsLoaded(false);
    void loadPosts(cid).then(() => {
      if (active) setPostsLoaded(true);
    });
    return () => {
      active = false;
    };
  }, [cid, currentUser?._id, loadPosts]);

  // Preserve UI selections for this course and user, without mixing accounts.
  useEffect(() => {
    setRestored(false);
    try {
      const saved = JSON.parse(localStorage.getItem(selectionKey) ?? "null");
      setSelectedFolderId(
        typeof saved?.folderId === "string" ? saved.folderId : null,
      );
      setSelectedPostId(
        typeof saved?.postId === "string" ? saved.postId : null,
      );
      setScreen(typeof saved?.postId === "string" ? "post" : "glance");
    } catch {
      setSelectedFolderId(null);
      setSelectedPostId(null);
      setScreen("glance");
    }
    setRestored(true);
  }, [selectionKey]);

  useEffect(() => {
    if (!restored) return;
    localStorage.setItem(
      selectionKey,
      JSON.stringify({
        folderId: selectedFolderId,
        postId: screen === "post" ? selectedPostId : null,
      }),
    );
  }, [selectionKey, restored, selectedFolderId, selectedPostId, screen]);

  useEffect(() => {
    let active = true;
    setServerUsers([]);
    setUsersError("");
    if (currentUser) {
      void coursesClient
        .findUsersForCourse(cid)
        .then((users) => {
          if (active) {
            setServerUsers(
              users.map((user) => ({
                _id: user._id,
                firstName: user.firstName,
                lastName: user.lastName,
                role: user.role as PazzaUser["role"],
              })),
            );
          }
        })
        .catch(() => {
          if (active) setUsersError("Unable to load enrolled users.");
        });
    }
    return () => {
      active = false;
    };
  }, [cid, currentUser]);

  // A reload may remove the selected post (e.g., after signing out or switching
  // to an account that cannot see a restricted post). Do not show stale details.
  useEffect(() => {
    if (
      !postsLoaded ||
      postsLoading ||
      postsError ||
      !restored ||
      !selectedPostId
    )
      return;
    if (
      posts.some(
        (post) =>
          post._id === selectedPostId &&
          canViewPost(
            post,
            currentUser
              ? {
                  _id: currentUser._id,
                  firstName: currentUser.firstName,
                  lastName: currentUser.lastName,
                  role: currentUser.role as PazzaUser["role"],
                }
              : null,
            cid,
          ),
      )
    )
      return;
    setSelectedPostId(null);
    setScreen("glance");
  }, [
    posts,
    postsLoaded,
    postsLoading,
    postsError,
    restored,
    selectedPostId,
    cid,
    currentUser,
  ]);

  if (!course) return <p>Course not found.</p>;

  // Use only public account fields in the Pazza interface.
  const pazzaUser: PazzaUser | null = currentUser
    ? {
        _id: currentUser._id,
        firstName: currentUser.firstName,
        lastName: currentUser.lastName,
        role: currentUser.role as PazzaUser["role"],
      }
    : null;
  const pazzaCourse = { _id: course._id, name: course.name };
  const folders = sharedFolders.filter((folder) => folder.courseId === cid);
  // Use enrolled users from MongoDB when signed in. For the existing
  // signed-out preview, retain only the original course fixtures.
  const guestIds = new Set(
    enrollmentsJson
      .filter((entry) => entry.course === cid)
      .map((entry) => entry.user),
  );
  const guestUsers: PazzaUser[] = usersJson
    .filter((user) => guestIds.has(user._id))
    .map((user) => ({
      _id: user._id,
      firstName: user.firstName,
      lastName: user.lastName,
      role: user.role as PazzaUser["role"],
    }));
  const courseUsers = currentUser ? serverUsers : guestUsers;
  const authorizedPosts = posts.filter((post) =>
    canViewPost(post, pazzaUser, cid),
  );
  const visiblePosts = authorizedPosts.filter(
    (post) =>
      selectedFolderId === null || post.folderIds.includes(selectedFolderId),
  );
  const visiblePostIds = new Set(authorizedPosts.map((post) => post._id));
  // Both the Post Screen and statistics use the same live answers.
  const courseAnswers = sharedAnswers.filter(
    (answer) => answer.courseId === cid && visiblePostIds.has(answer.postId),
  );
  const glanceData: ClassAtAGlanceData = {
    course: pazzaCourse,
    posts: authorizedPosts,
    answers: courseAnswers,
    enrolledStudentCount: board.enrolledStudentCount,
    currentUser: pazzaUser,
  };
  const selectedPost = authorizedPosts.find(
    (post) => post._id === selectedPostId,
  );
  const editingPost =
    screen === "edit" && selectedPost && canModifyPost(selectedPost, pazzaUser)
      ? selectedPost
      : null;
  const answersProps: AnswersProps | null = selectedPost
    ? {
        post: selectedPost,
        course: pazzaCourse,
        currentUser: pazzaUser,
        answers: courseAnswers.filter(
          (answer) => answer.postId === selectedPost._id,
        ),
      }
    : null;
  const discussionsProps: FollowUpDiscussionsProps | null = selectedPost
    ? {
        post: selectedPost,
        course: pazzaCourse,
        currentUser: pazzaUser,
        discussions: sharedDiscussions.filter(
          (discussion) =>
            discussion.courseId === cid &&
            discussion.postId === selectedPost._id,
        ),
        replies: sharedReplies.filter(
          (reply) =>
            reply.courseId === cid &&
            sharedDiscussions.some(
              (discussion) =>
                discussion._id === reply.discussionId &&
                discussion.postId === selectedPost._id,
            ),
        ),
      }
    : null;

  const showGlance = () => {
    setSelectedPostId(null);
    setScreen("glance");
  };

  return (
    <section
      id="wd-pazza"
      aria-label="Pazza questions and answers"
      className="min-w-0 border border-gray-200 bg-white"
    >
      <div className="sticky top-0 z-10 bg-white">
        <PazzaNavigationBar
          course={pazzaCourse}
          currentUser={pazzaUser}
          onShowQuestions={showGlance}
        />
        <FolderFilters
          folders={folders}
          selectedFolderId={selectedFolderId}
          onSelectFolder={(folderId) => {
            setSelectedFolderId(folderId);
            setSelectedPostId(null);
            setScreen("glance");
          }}
        />
      </div>
      <div className="flex min-h-[460px] flex-col md:flex-row">
        <PostListSidebar
          key={cid + ":" + (currentUser?._id ?? "guest")}
          storageKey={`pazza-sidebar:${cid}:${currentUser?._id ?? "guest"}`}
          posts={visiblePosts}
          users={courseUsers}
          selectedPostId={screen === "post" ? selectedPostId : null}
          onSelectPost={(postId) => {
            // Count only deliberate openings, never component rerenders.
            if (
              (screen === "post" && selectedPostId === postId) ||
              openingPost.current
            )
              return;
            openingPost.current = postId;
            void (async () => {
              try {
                if (!(await openPost(postId, cid, pazzaUser))) return;
                setSelectedPostId(postId);
                setScreen("post");
              } finally {
                openingPost.current = null;
              }
            })();
          }}
          onNewPost={() => {
            setNewPostFolderIds([]);
            setScreen("new");
          }}
        />
        <main className="min-w-0 flex-1 p-5">
          {usersError && (
            <p role="alert" className="mb-3 text-sm text-red-700">
              {usersError}
            </p>
          )}
          {postsError && (
            <p role="alert" className="mb-3 text-sm text-red-700">
              {postsError}
            </p>
          )}
          {postsLoading && (
            <p role="status" className="mb-3 text-sm text-gray-600">
              Loading posts...
            </p>
          )}
          {postsError && !postsLoading && (
            <button
              type="button"
              onClick={() => void loadPosts(cid)}
              className="mb-3 rounded border border-gray-300 px-3 py-1 text-sm hover:bg-gray-50"
            >
              Retry loading posts
            </button>
          )}
          {screen === "glance" && !postsLoading && !postsError && (
            <ClassAtAGlance {...glanceData} />
          )}
          {(screen === "new" || editingPost) && (
            <NewPostForm
              key={editingPost?._id ?? `new-${cid}`}
              initialPost={editingPost ?? undefined}
              folders={folders}
              users={courseUsers}
              courseId={cid}
              currentUser={pazzaUser}
              onUpdatePost={async (post: PazzaPost) => {
                if (!(await updatePost(post, pazzaUser))) return false;
                await refreshRelated();
                setSelectedFolderId(null);
                setSelectedPostId(post._id);
                setScreen("post");
                return true;
              }}
              onCreatePost={async (draft: PostDraft) => {
                const created = await addPost(cid, draft);
                if (!created) return false;
                await refreshRelated();
                // Creation succeeded; show the real server record even if /open fails.
                // The server, not the client form, assigns the post ID and metadata.
                await openPost(created._id, cid, pazzaUser);
                setSelectedFolderId(null);
                setSelectedPostId(created._id);
                setScreen("post");
                return true;
              }}
              selectedFolderIds={newPostFolderIds}
              onChange={setNewPostFolderIds}
              onCancel={() => {
                setNewPostFolderIds([]);
                if (editingPost) {
                  setScreen("post");
                } else {
                  showGlance();
                }
              }}
            />
          )}
          {screen === "post" &&
            selectedPost &&
            answersProps &&
            discussionsProps && (
              <PostView
                key={selectedPost._id}
                onEdit={() => {
                  if (!canModifyPost(selectedPost, pazzaUser)) return;
                  setNewPostFolderIds([...selectedPost.folderIds]);
                  setScreen("edit");
                }}
                onDelete={() => {
                  if (!canModifyPost(selectedPost, pazzaUser)) return;
                  if (
                    !window.confirm("Delete this post? This cannot be undone.")
                  )
                    return;
                  void (async () => {
                    if (!(await deletePost(selectedPost._id, pazzaUser)))
                      return;
                    // The server deleted related answers, discussions, and replies.
                    await refreshRelated();
                    setNewPostFolderIds([]);
                    showGlance();
                  })();
                }}
                answersProps={answersProps}
                discussionsProps={discussionsProps}
                folders={folders}
                users={courseUsers}
              />
            )}
        </main>
      </div>
    </section>
  );
}
