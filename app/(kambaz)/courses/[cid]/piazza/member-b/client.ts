import axios from "axios";
import type { PazzaAnswer, PazzaDiscussion, PazzaFolder, PazzaPost, PazzaReply } from "../shared/types";

const http = axios.create({ withCredentials: true });
const key = encodeURIComponent;
export type RelatedResource = "folders" | "answers" | "discussions" | "replies";
type Draft = Partial<Pick<PazzaFolder, "name"> & Pick<PazzaAnswer, "postId" | "content"> &
  Pick<PazzaDiscussion, "resolved"> & Pick<PazzaReply, "discussionId" | "parentReplyId">> & { ids?: string[] };

export function courseApi(root: string) {
  function list<T>(path: string, signal?: AbortSignal) {
    return http.get<T[]>(root + path, { signal }).then(r => r.data);
  }
  return {
    folders: (signal?: AbortSignal) => list<PazzaFolder>("/folders", signal),
    answers: (pid: string, signal?: AbortSignal) => list<PazzaAnswer>("/posts/" + key(pid) + "/answers", signal),
    discussions: (pid: string, signal?: AbortSignal) => list<PazzaDiscussion>("/posts/" + key(pid) + "/discussions", signal),
    replies: (did: string, signal?: AbortSignal) => list<PazzaReply>("/discussions/" + key(did) + "/replies", signal),
    createFolder: (name: string) => http.post<PazzaFolder>(root + "/folders", { name }),
    renameFolder: (id: string, name: string) => http.put<PazzaFolder>(root + "/folders/" + key(id), { name }),
    deleteFolders: (folderIds: string[]) => http.post<{success: true}>(root + "/folders/delete", { folderIds }),
    createAnswer: (pid: string, content: string) => http.post<PazzaAnswer>(root + "/posts/" + key(pid) + "/answers", { content }),
    createDiscussion: (pid: string, content: string) => http.post<PazzaDiscussion>(root + "/posts/" + key(pid) + "/discussions", { content }),
    createReply: (did: string, content: string, parentReplyId: string | null) =>
      http.post<PazzaReply>(root + "/discussions/" + key(did) + "/replies", { content, parentReplyId }),
    updateAnswer: (id: string, content: string) => http.put<PazzaAnswer>(root + "/answers/" + key(id), { content }),
    updateDiscussion: (id: string, content: string, resolved?: boolean) =>
      http.put<PazzaDiscussion>(root + "/discussions/" + key(id), { content, resolved }),
    updateReply: (id: string, content: string) => http.put<PazzaReply>(root + "/replies/" + key(id), { content }),
    remove: (resource: Exclude<RelatedResource, "folders">, id: string) =>
      http.delete<{success: true}>(root + "/" + resource + "/" + key(id)),
  };
}

export async function saveRelated(root: string, resource: RelatedResource, action: "add" | "edit" | "delete",
  id: string, draft: Draft) {
  const api = courseApi(root);
  if (action === "delete") return resource === "folders" ? api.deleteFolders(draft.ids ?? [id]) : api.remove(resource, id);
  switch (resource) {
    case "folders": return action === "add" ? api.createFolder(draft.name!) : api.renameFolder(id, draft.name!);
    case "answers": return action === "add" ? api.createAnswer(draft.postId!, draft.content!) : api.updateAnswer(id, draft.content!);
    case "discussions": return action === "add" ? api.createDiscussion(draft.postId!, draft.content!) : api.updateDiscussion(id, draft.content!, draft.resolved);
    case "replies": return action === "add" ? api.createReply(draft.discussionId!, draft.content!, draft.parentReplyId ?? null) : api.updateReply(id, draft.content!);
  }
}

export async function fetchRelated(root: string, posts: PazzaPost[], signal?: AbortSignal) {
  const api = courseApi(root);
  const [folders, answers, threads] = await Promise.all([
    api.folders(signal),
    Promise.all(posts.filter(p => p.type === "QUESTION").map(p => api.answers(p._id, signal))),
    Promise.all(posts.map(p => api.discussions(p._id, signal))),
  ]);
  const discussions = threads.flat();
  const replies = await Promise.all(discussions.map(d => api.replies(d._id, signal)));
  return { folders, answers: answers.flat(), discussions, replies: replies.flat() };
}

export function apiError(error: unknown) {
  if (axios.isAxiosError(error) && typeof error.response?.data?.message === "string") return error.response.data.message;
  return error instanceof Error ? error.message : "Unable to contact the course server";
}
