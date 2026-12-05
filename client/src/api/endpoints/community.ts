import { apiClient } from '../client';
import type {
  CommunityComment,
  CommunityPost,
  CommunityPostListResponse,
  CommunityTopic,
  CreateCommentRequest,
  CreateCommunityPostRequest,
  CreateModerationReportRequest,
  CreateTopicRequest,
  ListCommunityPostsParams,
  ModerationAction,
  ModerationReport,
  PostStatus,
} from '../types/community';

type Params = Record<string, string | number | undefined>;

export const communityApi = {
  /** GET /community/topics */
  listTopics: (search?: string) =>
    apiClient<{ status: 'success'; data: CommunityTopic[] }>('/community/topics', { params: { search } }),

  /** POST /community/topics — 409 kèm `suggested_topic` nếu đã có chủ đề trùng tên. */
  createTopic: (data: CreateTopicRequest) =>
    apiClient<{ status: 'success'; data: CommunityTopic }>('/community/topics', { method: 'POST', body: data }),

  /** GET /community/posts — chỉ bài PUBLISHED. */
  listPosts: (params?: ListCommunityPostsParams) =>
    apiClient<CommunityPostListResponse>('/community/posts', { params: params as Params }),

  /** GET /community/posts/{id} — bài chưa duyệt chỉ tác giả/kiểm duyệt viên xem được. */
  getPost: (id: number | string) => apiClient<{ status: 'success'; data: CommunityPost }>(`/community/posts/${id}`),

  /** POST /community/posts — bài mới luôn ở trạng thái PENDING chờ duyệt. */
  createPost: (data: CreateCommunityPostRequest) =>
    apiClient<{ status: 'success'; message: string; data: CommunityPost }>('/community/posts', { method: 'POST', body: data }),

  /** DELETE /community/posts/{id} — tác giả hoặc kiểm duyệt viên. */
  deletePost: (id: number) =>
    apiClient<{ status: 'success'; message: string }>(`/community/posts/${id}`, { method: 'DELETE' }),

  /** POST /community/comments */
  createComment: (data: CreateCommentRequest) =>
    apiClient<{ status: 'success'; data: CommunityComment }>('/community/comments', { method: 'POST', body: data }),
};

export const moderationApi = {
  /** POST /moderation/reports — người dùng báo cáo vi phạm. */
  report: (data: CreateModerationReportRequest) =>
    apiClient<{ status: 'success'; message: string; report_id: number; auto_hidden: boolean }>('/moderation/reports', {
      method: 'POST',
      body: data,
    }),

  /** GET /moderation/reports (ADMIN, MODERATOR) */
  queue: (status: ModerationReport['status'] = 'PENDING') =>
    apiClient<{ status: 'success'; data: ModerationReport[] }>('/moderation/reports', { params: { status } }),

  /** POST /moderation/reports/{id}/resolve (BAN_USER chỉ ADMIN) */
  resolve: (reportId: number, action: ModerationAction) =>
    apiClient<{ status: 'success'; message: string; data: ModerationReport }>(`/moderation/reports/${reportId}/resolve`, {
      method: 'POST',
      body: { action },
    }),

  /** GET /moderation/posts?status=&search= (ADMIN, MODERATOR) */
  posts: (status: PostStatus | 'ALL' = 'PENDING', page = 1, perPage = 50, search?: string) =>
    apiClient<{ status: 'success'; data: CommunityPost[]; total: number }>('/moderation/posts', {
      params: { status, page, per_page: perPage, search: search || undefined },
    }),

  /** PUT /moderation/posts/{id} (ADMIN, MODERATOR) */
  updatePost: (
    postId: number,
    data: { title: string; topic_id?: number; story?: string | null; servings?: number; cook_time?: string | null }
  ) =>
    apiClient<{ status: 'success'; message: string; data: CommunityPost }>(`/moderation/posts/${postId}`, {
      method: 'PUT',
      body: data,
    }),

  /** POST /moderation/posts/{id}/hide (ADMIN, MODERATOR) */
  hidePost: (postId: number) =>
    apiClient<{ status: 'success'; message: string; data: CommunityPost }>(`/moderation/posts/${postId}/hide`, {
      method: 'POST',
    }),

  /** POST /moderation/posts/{id}/approve */
  approve: (postId: number) =>
    apiClient<{ status: 'success'; message: string; data: CommunityPost }>(`/moderation/posts/${postId}/approve`, {
      method: 'POST',
    }),

  /** POST /moderation/posts/{id}/reject */
  reject: (postId: number, reason?: string) =>
    apiClient<{ status: 'success'; message: string; data: CommunityPost }>(`/moderation/posts/${postId}/reject`, {
      method: 'POST',
      body: { reason },
    }),
};
