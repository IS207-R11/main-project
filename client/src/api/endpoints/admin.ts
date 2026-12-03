import { apiClient } from '../client';
import type { MessageResponse, PaginatedResponse } from '../types/common';
import type {
  AdminStats,
  AuditLogEntry,
  CreateFeedbackRequest,
  FeedbackReport,
  FeedbackStatus,
  ListFeedbackParams,
} from '../types/admin';

type Params = Record<string, string | number | undefined>;

export const feedbackApi = {
  /** POST /feedback-reports — người dùng đã đăng nhập gửi góp ý/báo lỗi hệ thống. */
  create: (data: CreateFeedbackRequest) =>
    apiClient<{ message: string; data: FeedbackReport }>('/feedback-reports', { method: 'POST', body: data }),

  /** GET /feedback-reports (ADMIN, MODERATOR) */
  list: (params?: ListFeedbackParams) =>
    apiClient<PaginatedResponse<FeedbackReport>>('/feedback-reports', { params: params as Params }),

  /** PUT /feedback-reports/{id}/status (ADMIN) */
  changeStatus: (id: number, status: FeedbackStatus) =>
    apiClient<MessageResponse & { data: FeedbackReport }>(`/feedback-reports/${id}/status`, {
      method: 'PUT',
      body: { status },
    }),
};

export const adminApi = {
  /** GET /admin/stats (ADMIN, MODERATOR) */
  stats: (days = 14) => apiClient<{ status: 'success'; data: AdminStats }>('/admin/stats', { params: { days } }),

  /** GET /admin/audit-logs (ADMIN) */
  auditLogs: (params?: { action?: string; page?: number; pageSize?: number }) =>
    apiClient<PaginatedResponse<AuditLogEntry>>('/admin/audit-logs', { params: params as Params }),
};
