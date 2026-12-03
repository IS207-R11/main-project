import type { PostStatus } from './community';

export type FeedbackType = 'COMMENT' | 'ERROR';
export type FeedbackStatus = 'PENDING' | 'RESOLVED';

export interface FeedbackReport {
  report_id: number;
  id: number;
  type: FeedbackType;
  status: FeedbackStatus;
  title: string | null;
  content: string;
  author: { user_id: number; username: string } | null;
  resolved_by: { user_id: number; username: string } | null;
  resolved_at: string | null;
  created_at: string | null;
  updated_at: string | null;
}

export interface CreateFeedbackRequest {
  type?: FeedbackType;
  title?: string;
  content: string;
}

export interface ListFeedbackParams {
  page?: number;
  pageSize?: number;
  status?: FeedbackStatus;
  type?: FeedbackType;
  search?: string;
}

export interface AuditLogEntry {
  id: number;
  actor_id: number | null;
  actor_name: string | null;
  action: string;
  target_type: string;
  target_id: number | null;
  meta: Record<string, unknown> | null;
  created_at: string | null;
}

export interface DailyStat {
  date: string;
  posts_submitted: number;
  reports: number;
  approved: number;
  rejected: number;
  new_users: number;
}

export interface AdminStats {
  totals: {
    users: number;
    new_users: number;
    banned_users: number;
    system_dishes: number;
    eaten_logs: number;
    pending_posts: number;
    pending_reports: number;
    pending_feedback: number;
  };
  posts_by_status: { status: PostStatus; total: number }[];
  reports_by_reason: { reason: string; total: number }[];
  daily: DailyStat[];
  top_dishes: { id: number; title: string; slug: string; favourite_count: number }[];
  recent_actions: AuditLogEntry[];
}
