export type PostStatus = 'PENDING' | 'PUBLISHED' | 'HIDDEN' | 'DELETED';

export type ReportTargetType = 'POST' | 'COMMENT';

export type ModerationAction = 'RESOLVE' | 'DISMISS' | 'DELETE_TARGET' | 'BAN_USER';

export interface CommunityTopic {
  id: number;
  title: string;
  slug: string;
  description: string | null;
  cover_image: string | null;
  post_count: number;
  created_by: number | null;
  created_at: string | null;
}

export interface CommunityComment {
  id: number;
  post_id: number;
  user_id: number;
  parent_comment_id: number | null;
  content: string;
  image_url: string[];
  photos: string[];
  status: string;
  created_at: string | null;
  user_name: string | null;
  user_avatar: string | null;
}

export interface PostStep {
  step?: number;
  text: string;
  image?: string | null;
}

export interface CommunityPost {
  id: number;
  topic_id: number;
  author_id: number;
  title: string;
  story: string | null;
  servings: number | null;
  cook_time: string | null;
  ingredients: string[];
  steps: PostStep[];
  status: PostStatus;
  reject_reason?: string | null;
  reviewed_at?: string | null;
  created_at: string | null;
  author_name: string | null;
  author_avatar: string | null;
  topic_title: string | null;
  comment_count?: number;
  cooksnap_count?: number;
  comments?: CommunityComment[];
}

export interface ListCommunityPostsParams {
  topic_id?: number;
  search?: string;
  exclude?: number | string;
  sort?: 'newest' | 'popular';
  limit?: number;
  page?: number;
}

export interface CommunityPostListResponse {
  status: 'success';
  data: CommunityPost[];
  total: number;
  page: number;
  per_page: number;
}

export interface CreateCommunityPostRequest {
  topic_id: number;
  title: string;
  story?: string;
  servings?: number;
  cook_time?: string;
  ingredients: string[];
  steps: { text: string; image?: string | null }[];
}

export interface CreateCommentRequest {
  post_id: number;
  parent_comment_id?: number | null;
  content: string;
  image_url?: string[];
}

export interface CreateTopicRequest {
  title: string;
  description?: string;
  cover_image?: string | null;
}

export interface ModerationReport {
  id: number;
  reporter_id: number;
  reporter_name: string | null;
  target_type: ReportTargetType;
  target_id: number;
  reason: string;
  description: string | null;
  status: 'PENDING' | 'RESOLVED' | 'DISMISSED';
  reviewed_by: number | null;
  created_at: string | null;
  target_title_preview: string | null;
  total_reports_for_target: number;
}

export interface CreateModerationReportRequest {
  target_type: ReportTargetType;
  target_id: number;
  reason: string;
  description?: string;
}
