import axios from "axios";
import type { PazzaPost } from "./shared/types";

// The server supplies IDs, author IDs, timestamps, and read/view metadata.
export type PostDraft = Pick<
  PazzaPost,
  "type" | "audience" | "recipientIds" | "folderIds" | "summary" | "details"
>;

const http = axios.create({ withCredentials: true });
const server = process.env.NEXT_PUBLIC_HTTP_SERVER;

function postsUrl(courseId: string) {
  return `${server}/api/courses/${encodeURIComponent(courseId)}/pazza/posts`;
}

function postUrl(courseId: string, postId: string) {
  return `${postsUrl(courseId)}/${encodeURIComponent(postId)}`;
}

export async function fetchPostsForCourse(
  courseId: string,
): Promise<PazzaPost[]> {
  const { data } = await http.get<PazzaPost[]>(postsUrl(courseId));
  return data;
}

export async function fetchPostById(
  courseId: string,
  postId: string,
): Promise<PazzaPost> {
  const { data } = await http.get<PazzaPost>(postUrl(courseId, postId));
  return data;
}

export async function createPost(
  courseId: string,
  draft: PostDraft,
): Promise<PazzaPost> {
  const { data } = await http.post<PazzaPost>(postsUrl(courseId), draft);
  return data;
}

export async function updatePost(
  courseId: string,
  postId: string,
  draft: PostDraft,
): Promise<PazzaPost> {
  const { data } = await http.put<PazzaPost>(postUrl(courseId, postId), draft);
  return data;
}

export async function deletePost(
  courseId: string,
  postId: string,
): Promise<void> {
  await http.delete(postUrl(courseId, postId));
}

export async function openPost(
  courseId: string,
  postId: string,
): Promise<PazzaPost> {
  const { data } = await http.post<PazzaPost>(
    `${postUrl(courseId, postId)}/open`,
  );
  return data;
}
