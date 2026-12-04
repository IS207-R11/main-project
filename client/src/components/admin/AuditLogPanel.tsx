'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { adminApi } from '@/api';
import type { AuditLogEntry } from '@/api/types';
import { Skeleton } from '@/components/ui/skeleton';
import { DataPagination } from '@/components/ui/data-pagination';

const ACTIONS = [
  'POST_SUBMITTED',
  'POST_APPROVED',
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

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <label className="text-xs font-semibold text-foreground flex items-center gap-2">
          Loại thao tác
          <select
            value={action}
            onChange={(e) => {
              setAction(e.target.value);
              setPage(1);
            }}
            className="h-9 rounded-xl border border-border bg-background px-3 text-xs"
          >
            <option value="">Tất cả</option>
            {ACTIONS.map((a) => (
              <option key={a} value={a}>
                {a}
              </option>
            ))}
          </select>
        </label>
        <span className="text-xs text-muted-foreground">{total.toLocaleString('vi-VN')} bản ghi</span>
      </div>

      {error && <div className="p-3 rounded-xl border border-destructive/40 text-xs text-destructive">{error}</div>}

      <div className="overflow-x-auto rounded-2xl border border-border bg-card">
        <table className="w-full text-xs">
          <thead className="bg-muted/60">
            <tr>
              <th className="text-left px-3 py-2 font-semibold">Thời gian</th>
              <th className="text-left px-3 py-2 font-semibold">Người thực hiện</th>
              <th className="text-left px-3 py-2 font-semibold">Thao tác</th>
              <th className="text-left px-3 py-2 font-semibold">Đối tượng</th>
              <th className="text-left px-3 py-2 font-semibold">Chi tiết</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              Array.from({ length: 5 }).map((_, i) => (
                <tr key={i}>
                  <td colSpan={5} className="px-3 py-2">
                    <Skeleton className="h-5 w-full" />
                  </td>
                </tr>
              ))
            ) : logs.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-3 py-8 text-center text-muted-foreground">
                  Chưa có bản ghi nào.
                </td>
              </tr>
            ) : (
              logs.map((log) => (
                <tr key={log.id} className="border-t border-border/60 align-top">
                  <td className="px-3 py-2 whitespace-nowrap">
                    {log.created_at ? new Date(log.created_at).toLocaleString('vi-VN') : ''}
                  </td>
                  <td className="px-3 py-2">{log.actor_name ?? 'Hệ thống'}</td>
                  <td className="px-3 py-2 font-mono text-[11px]">{log.action}</td>
                  <td className="px-3 py-2">
                    {log.target_type} #{log.target_id ?? '—'}
                  </td>
                  <td className="px-3 py-2 text-muted-foreground font-mono text-[11px] break-all">
                    {log.meta && Object.keys(log.meta).length > 0 ? JSON.stringify(log.meta) : ''}
                  </td>
                </tr>
              ))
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
