"use client";

import { create } from "zustand";
import * as postsClient from "../client";
import type { PazzaPost, PazzaUser } from "../shared/types";

const isInstructor = (role: PazzaUser["role"]) =>
  role === "FACULTY" || role === "TA" || role === "ADMIN";

/** UI permissions; Express independently checks all requests. */
export function canModifyPost(
  post: PazzaPost,
  user: PazzaUser | null,
): boolean {
  return Boolean(
    user && (post.authorId === user._id || isInstructor(user.role)),
  );
}

export function canViewPost(
  post: PazzaPost,
  user: PazzaUser | null,
  courseId: string,
): boolean {
  return (
    post.courseId === courseId &&
    (post.audience === "ENTIRE_CLASS" ||
      (user !== null &&
        (post.authorId === user._id || post.recipientIds.includes(user._id))))
  );
}

type PostsStore = {
  posts: PazzaPost[];
  loading: boolean;
  error: string;
  loadPosts: (courseId: string) => Promise<void>;
  addPost: (
    courseId: string,
    draft: postsClient.PostDraft,
  ) => Promise<PazzaPost | null>;
  openPost: (
    postId: string,
    courseId: string,
    viewer: PazzaUser | null,
  ) => Promise<boolean>;
  updatePost: (post: PazzaPost, actor: PazzaUser | null) => Promise<boolean>;
  deletePost: (postId: string, actor: PazzaUser | null) => Promise<boolean>;
};

function message(error: unknown): string {
  // Axios supplies the server's { message } response for denied/invalid requests.
  if (error && typeof error === "object" && "response" in error) {
    const response = (error as { response?: { data?: { message?: string } } })
      .response;
    if (typeof response?.data?.message === "string")
      return response.data.message;
  }
  return "Unable to contact the Pazza server. Please try again.";
}

const editable = (post: PazzaPost): postsClient.PostDraft => ({
  type: post.type,
  audience: post.audience,
  recipientIds: post.recipientIds,
  folderIds: post.folderIds,
  summary: post.summary,
  details: post.details,
});

/** MongoDB is authoritative; update Zustand only after a successful API response. */
let latestLoad = 0;

export const usePazzaPostsStore = create<PostsStore>((set, get) => ({
  posts: [],
  loading: false,
  error: "",

  loadPosts: async (courseId) => {
    const loadId = ++latestLoad;
    // Do not display data fetched for the previous user while a new session loads.
    set((state) => ({
      loading: true,
      error: "",
      posts: state.posts.filter((post) => post.courseId !== courseId),
    }));
    try {
      const posts = await postsClient.fetchPostsForCourse(courseId);
      if (loadId !== latestLoad) return;
      set((state) => ({
        posts: [
          ...state.posts.filter((post) => post.courseId !== courseId),
          ...posts,
        ],
        loading: false,
      }));
    } catch (error) {
      if (loadId === latestLoad) set({ loading: false, error: message(error) });
    }
  },

  addPost: async (courseId, draft) => {
    set({ error: "" });
    try {
      const created = await postsClient.createPost(courseId, draft);
      set((state) => ({ posts: [...state.posts, created] }));
      return created;
    } catch (error) {
      set({ error: message(error) });
      return null;
    }
  },

  openPost: async (postId, courseId, viewer) => {
    const post = get().posts.find((item) => item._id === postId);
    if (!post || !canViewPost(post, viewer, courseId)) return false;
    set({ error: "" });
    try {
      const opened = await postsClient.openPost(courseId, postId);
      set((state) => ({
        posts: state.posts.map((item) => (item._id === postId ? opened : item)),
      }));
      return true;
    } catch (error) {
      set({ error: message(error) });
      return false;
    }
  },

  updatePost: async (edited, actor) => {
    const original = get().posts.find((post) => post._id === edited._id);
    if (!original || !canModifyPost(original, actor)) return false;
    set({ error: "" });
    try {
      const updated = await postsClient.updatePost(
        original.courseId,
        original._id,
        editable(edited),
      );
      set((state) => ({
        posts: state.posts.map((post) =>
          post._id === updated._id ? updated : post,
        ),
      }));
      return true;
    } catch (error) {
      set({ error: message(error) });
      return false;
    }
  },

  deletePost: async (postId, actor) => {
    const original = get().posts.find((post) => post._id === postId);
    if (!original || !canModifyPost(original, actor)) return false;
    set({ error: "" });
    try {
      await postsClient.deletePost(original.courseId, postId);
      set((state) => ({
        posts: state.posts.filter((post) => post._id !== postId),
      }));
      return true;
    } catch (error) {
      set({ error: message(error) });
      return false;
    }
  },
}));
