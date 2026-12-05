'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faRotate } from '@fortawesome/free-solid-svg-icons';
import { adminApi } from '@/api';
import type { AuditLogEntry } from '@/api/types';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { DataPagination } from '@/components/ui/data-pagination';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

const ACTION_META: Record<string, { label: string; dot: string; text: string }> = {
  POST_SUBMITTED: { label: 'Đăng bài mới', dot: 'bg-sky-500', text: 'text-sky-600 dark:text-sky-400' },
  POST_PUBLISHED: { label: 'Công khai bài viết', dot: 'bg-emerald-500', text: 'text-emerald-600 dark:text-emerald-400' },
  POST_APPROVED: { label: 'Duyệt bài viết', dot: 'bg-emerald-500', text: 'text-emerald-600 dark:text-emerald-400' },
  POST_UPDATED: { label: 'Chỉnh sửa bài viết', dot: 'bg-sky-500', text: 'text-sky-600 dark:text-sky-400' },
  POST_HIDDEN: { label: 'Tạm ẩn bài viết', dot: 'bg-amber-500', text: 'text-amber-600 dark:text-amber-400' },
  POST_AUTO_HIDDEN: { label: 'Tự động ẩn bài viết', dot: 'bg-amber-500', text: 'text-amber-600 dark:text-amber-400' },
  POST_REJECTED: { label: 'Từ chối bài viết', dot: 'bg-rose-500', text: 'text-rose-600 dark:text-rose-400' },
  POST_DELETED: { label: 'Xóa bài viết', dot: 'bg-destructive', text: 'text-destructive' },
  REPORT_RESOLVE: { label: 'Giải quyết báo cáo', dot: 'bg-emerald-500', text: 'text-emerald-600 dark:text-emerald-400' },
  REPORT_DISMISS: { label: 'Bỏ qua báo cáo', dot: 'bg-muted-foreground', text: 'text-muted-foreground' },
  REPORT_DELETE_TARGET: { label: 'Xóa nội dung vi phạm', dot: 'bg-destructive', text: 'text-destructive' },
  REPORT_BAN_USER: { label: 'Khóa tài khoản vi phạm', dot: 'bg-destructive', text: 'text-destructive' },
  USER_BANNED: { label: 'Khóa tài khoản', dot: 'bg-destructive', text: 'text-destructive' },
  USER_ROLE_CHANGED: { label: 'Đổi vai trò', dot: 'bg-amber-500', text: 'text-amber-600 dark:text-amber-400' },
  USER_STATUS_CHANGED: { label: 'Đổi trạng thái tài khoản', dot: 'bg-amber-500', text: 'text-amber-600 dark:text-amber-400' },
  USER_PASSWORD_RESET: { label: 'Đặt lại mật khẩu', dot: 'bg-amber-500', text: 'text-amber-600 dark:text-amber-400' },
  USER_DELETED: { label: 'Xóa tài khoản', dot: 'bg-destructive', text: 'text-destructive' },
  SYSTEM_DISH_CREATED: { label: 'Thêm món chuẩn vị', dot: 'bg-emerald-500', text: 'text-emerald-600 dark:text-emerald-400' },
  SYSTEM_DISH_DELETED: { label: 'Xóa món chuẩn vị', dot: 'bg-destructive', text: 'text-destructive' },
  FEEDBACK_STATUS_CHANGED: { label: 'Cập nhật góp ý', dot: 'bg-sky-500', text: 'text-sky-600 dark:text-sky-400' },
};

const ACTIONS = [
  'POST_SUBMITTED',
  'POST_PUBLISHED',
  'POST_APPROVED',
  'POST_HIDDEN',
  'POST_REJECTED',
  'POST_DELETED',
  'POST_AUTO_HIDDEN',
  'REPORT_RESOLVE',
  'REPORT_DISMISS',
  'REPORT_DELETE_TARGET',
  'REPORT_BAN_USER',
  'USER_BANNED',
  'USER_ROLE_CHANGED',
  'USER_STATUS_CHANGED',
  'USER_PASSWORD_RESET',
  'USER_DELETED',
  'SYSTEM_DISH_CREATED',
  'SYSTEM_DISH_DELETED',
  'FEEDBACK_STATUS_CHANGED',
];

const TARGET_LABEL: Record<string, string> = {
  COMMUNITY_POST: 'Bài viết',
  POST: 'Bài viết',
  COMMENT: 'Bình luận',
  USER: 'Tài khoản',
  SYSTEM_DISH: 'Món chuẩn vị',
  REPORT: 'Báo cáo',
  FEEDBACK: 'Góp ý',
};

const STATUS_VI: Record<string, string> = {
  PENDING: 'Chờ duyệt',
  PUBLISHED: 'Đang hiển thị',
  HIDDEN: 'Đang ẩn',
  DELETED: 'Đã xóa',
  ACTIVE: 'Hoạt động',
  DISABLED: 'Đã khóa',
  BANNED: 'Bị cấm',
  RESOLVED: 'Đã giải quyết',
};

function formatMetaChips(meta: Record<string, unknown> | null | undefined): string[] {
  if (!meta || Object.keys(meta).length === 0) return [];
  const parts: string[] = [];

  if (typeof meta.title === 'string' && meta.title.trim()) {
    parts.push(`“${meta.title.trim()}”`);
  }
  if (typeof meta.from === 'string' && typeof meta.to === 'string') {
    parts.push(`${STATUS_VI[meta.from] ?? meta.from} → ${STATUS_VI[meta.to] ?? meta.to}`);
  } else if (typeof meta.from === 'string') {
    parts.push(`Từ: ${STATUS_VI[meta.from] ?? meta.from}`);
  } else if (typeof meta.to === 'string') {
    parts.push(`Sang: ${STATUS_VI[meta.to] ?? meta.to}`);
  }
  if (meta.permanent === true) {
    parts.push('Xóa vĩnh viễn');
  }
  if (typeof meta.reason === 'string' && meta.reason.trim()) {
    parts.push(`Lý do: ${meta.reason.trim()}`);
  }
  if (typeof meta.role === 'string') {
    parts.push(`Vai trò: ${meta.role}`);
  }

  if (parts.length > 0) return parts;

  return Object.entries(meta)
    .filter(([, v]) => v !== null && v !== undefined && v !== '')
    .slice(0, 3)
    .map(([k, v]) => `${k}: ${typeof v === 'object' ? JSON.stringify(v) : String(v)}`);
}

const PAGE_SIZE = 20;

/** Nhật ký kiểm toán (ADMIN): ai đã làm gì, với đối tượng nào, khi nào. */
export const AuditLogPanel: React.FC = () => {
  const [logs, setLogs] = useState<AuditLogEntry[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [action, setAction] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await adminApi.auditLogs({ action: action || undefined, page, pageSize: PAGE_SIZE });
      setLogs(res.data);
      setTotal(res.total_records);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không tải được nhật ký.');
    } finally {
      setLoading(false);
    }
  }, [action, page]);

  useEffect(() => {
    load();
  }, [load]);

  const selectedActionLabel = action ? ACTION_META[action]?.label ?? action : 'Tất cả thao tác';

  return (
    <div className="space-y-4">
      {/* Unified Editorial Toolbar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-card p-3 sm:p-3.5 rounded-xl border border-border">
        <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3 w-full sm:w-auto">
          <span className="text-xs font-semibold text-muted-foreground shrink-0">Loại thao tác</span>
          <Select
            value={action || '__all__'}
            onValueChange={(val) => {
              if (!val) return;
              setAction(val === '__all__' ? '' : val);
              setPage(1);
            }}
          >
            <SelectTrigger className="w-full sm:w-64 h-9 rounded-lg bg-background border-input text-xs sm:text-sm font-medium">
              <SelectValue placeholder="Tất cả thao tác">
                {selectedActionLabel}
              </SelectValue>
            </SelectTrigger>
            <SelectContent alignItemWithTrigger={false}>
              <SelectItem value="__all__">Tất cả thao tác</SelectItem>
              {ACTIONS.map((a) => (
                <SelectItem key={a} value={a}>
                  {ACTION_META[a]?.label ?? a}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
          <span className="text-xs text-muted-foreground tabular-nums">
            <strong className="text-foreground font-semibold">{total.toLocaleString('vi-VN')}</strong> bản ghi
          </span>
          <Button
            type="button"
            variant="outline"
            size="icon"
            onClick={load}
            disabled={loading}
            title="Làm mới"
            aria-label="Làm mới"
            className="size-9 rounded-lg border-border shrink-0 cursor-pointer"
          >
            <FontAwesomeIcon icon={faRotate} className={`text-xs ${loading ? 'animate-spin' : ''}`} />
          </Button>
        </div>
      </div>

      {error && (
        <div className="p-3.5 rounded-xl border border-destructive/40 bg-destructive/5 text-xs text-destructive">
          {error}
        </div>
      )}

      {/* Editorial Audit Table */}
      <div className="overflow-x-auto rounded-xl border border-border bg-card">
        <table className="w-full min-w-[680px] text-left text-xs">
          <thead className="bg-muted/40 text-muted-foreground font-semibold border-b border-border text-[11px] uppercase tracking-wider">
            <tr>
              <th className="py-3 px-4 whitespace-nowrap">Thời gian</th>
              <th className="py-3 px-4 whitespace-nowrap">Người thực hiện</th>
              <th className="py-3 px-4 whitespace-nowrap">Thao tác</th>
              <th className="py-3 px-4 whitespace-nowrap">Đối tượng</th>
              <th className="py-3 px-4">Chi tiết</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/70">
            {loading ? (
              Array.from({ length: 6 }).map((_, i) => (
                <tr key={i}>
                  <td className="py-3 px-4"><Skeleton className="h-4 w-28" /></td>
                  <td className="py-3 px-4"><Skeleton className="h-4 w-24" /></td>
                  <td className="py-3 px-4"><Skeleton className="h-4 w-32" /></td>
                  <td className="py-3 px-4"><Skeleton className="h-4 w-24" /></td>
                  <td className="py-3 px-4"><Skeleton className="h-4 w-44" /></td>
                </tr>
              ))
            ) : logs.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-12 text-center text-muted-foreground">
                  Chưa có bản ghi nhật ký nào phù hợp.
                </td>
              </tr>
            ) : (
              logs.map((log) => {
                const actionMeta = ACTION_META[log.action] ?? {
                  label: log.action,
                  dot: 'bg-muted-foreground',
                  text: 'text-foreground',
                };
                const targetName = TARGET_LABEL[log.target_type] ?? log.target_type;
                const actorName = log.actor_name ?? 'Hệ thống';
                const chips = formatMetaChips(log.meta as Record<string, unknown> | null | undefined);

                return (
                  <tr key={log.id} className="hover:bg-muted/30 transition-colors">
                    <td className="py-3 px-4 whitespace-nowrap text-muted-foreground tabular-nums">
                      {log.created_at ? new Date(log.created_at).toLocaleString('vi-VN') : '—'}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <div className="inline-flex items-center gap-2">
                        <span className="size-6 rounded-md bg-muted border border-border text-foreground text-[11px] font-semibold inline-flex items-center justify-center shrink-0">
                          {actorName.charAt(0).toUpperCase()}
                        </span>
                        <span className="font-medium text-foreground">{actorName}</span>
                      </div>
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span className={`inline-flex items-center gap-2 font-medium ${actionMeta.text}`}>
                        <span className={`size-2 rounded-full shrink-0 ${actionMeta.dot}`} />
                        <span>{actionMeta.label}</span>
                      </span>
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap font-medium text-foreground tabular-nums">
                      {targetName}{' '}
                      <span className="text-muted-foreground font-mono text-[11px]">
                        #{log.target_id ?? '—'}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-muted-foreground">
                      {chips.length > 0 ? (
                        <div className="flex flex-wrap items-center gap-1.5">
                          {chips.map((item, idx) => (
                            <span
                              key={idx}
                              className="inline-flex items-center px-2 py-0.5 rounded-md bg-muted/70 border border-border/70 text-[11px] text-foreground/85"
                            >
                              {item}
                            </span>
                          ))}
                        </div>
                      ) : (
                        <span className="text-muted-foreground/50">—</span>
                      )}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {total > PAGE_SIZE && (
        <DataPagination currentPage={page} pageSize={PAGE_SIZE} totalRecords={total} onPageChange={setPage} />
      )}
    </div>
  );
};
