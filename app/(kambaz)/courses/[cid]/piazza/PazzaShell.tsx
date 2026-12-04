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
import {
  readPreference,
  savePreference,
  selectionKey,
} from "./shared/preferences";
import FolderFilters from "./FolderFilters";
import { useBoard } from "./shared/BoardProvider";
// Date labels depend on the browser timezone. Avoid hydration mismatches.
const PostListSidebar = dynamic(() => import("./PostListSidebar"), {
  ssr: false,
});
import NewPostForm from "./NewPostForm";
import PostView from "./PostView";
import ClassAtAGlance from "./ClassAtAGlance";

type Screen = "glance" | "new" | "post" | "edit";

export default function PazzaShell() {
  const { cid } = useParams<{ cid: string }>();
  // Remount course-specific UI state when navigating between courses.
  return <CoursePazzaShell key={cid} cid={cid} />;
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
  const prefKey = selectionKey(cid, currentUser?._id);
  // BoardProvider mounts the shell after obtaining a fresh, scoped server snapshot.
  const [initial] = useState(() => {
    const saved = readPreference<{ folder?: string; post?: string }>(
      prefKey,
      {},
    );
    const folder = sharedFolders.find(
      (f) => f.courseId === cid && f._id === saved.folder,
    );
    const post = board.posts.find(
      (item) =>
        item.courseId === cid &&
        item._id === saved.post &&
        (!folder || item.folderIds.includes(folder._id)),
    );
    return { folder: folder?._id ?? null, post: post?._id ?? null };
  });
  const [screen, setScreen] = useState<Screen>(
    initial.post ? "post" : "glance",
  );
  const openingPost = useRef<string | null>(null);
  const [selectedPostId, setSelectedPostId] = useState(initial.post);
  const [selectedFolderId, setSelectedFolderId] = useState(initial.folder);
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    if (screen === "glance" || screen === "post")
      savePreference(prefKey, {
        folder: selectedFolderId,
        post: selectedPostId,
      });
  }, [prefKey, screen, selectedFolderId, selectedPostId]);
  const [newPostFolderIds, setNewPostFolderIds] = useState<string[]>([]);
  useEffect(() => {
    let active = true;
    void loadPosts(cid).then(() => {
      if (active) setLoaded(true);
    });
    return () => {
      active = false;
    };
  }, [cid, currentUser?._id, loadPosts]);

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
  // The board already supplies the roster scoped to this account and course.
  const courseUsers = board.users;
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
    (post) => loaded && post._id === selectedPostId,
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
          key={cid}
          preferenceKey={prefKey ? prefKey + ":sidebar" : null}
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
          {(screen === "glance" ||
            (screen === "post" && loaded && !selectedPost)) &&
            !postsLoading &&
            !postsError && <ClassAtAGlance {...glanceData} />}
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
