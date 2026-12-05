'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faRotate, faTable, faChartLine } from '@fortawesome/free-solid-svg-icons';
import { adminApi } from '@/api';
import type { AdminStats } from '@/api/types';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';

/**
 * Màu chuỗi theo thứ tự cố định (đã kiểm tra CVD bằng validator của dataviz skill):
 * light: #257de0 / #f47230 / #00b894 — dark: #338ced / #e76624 / #00a888.
 * Contrast < 3:1 ở nền sáng ⇒ luôn có legend + chế độ xem bảng.
 */
const SERIES = [
  { key: 'posts_submitted', label: 'Bài gửi mới', cssVar: '--series-1' },
  { key: 'reports', label: 'Báo cáo vi phạm', cssVar: '--series-2' },
  { key: 'approved', label: 'Bài được duyệt', cssVar: '--series-3' },
] as const;

const STATUS_LABEL: Record<string, string> = {
  PENDING: 'Chờ duyệt',
  PUBLISHED: 'Đã đăng',
  HIDDEN: 'Tạm ẩn',
  DELETED: 'Từ chối / xóa',
};

const RANGE_OPTIONS = [7, 14, 30, 90];

const formatDay = (iso: string) => {
  const [, m, d] = iso.split('-');
  return `${d}/${m}`;
};

const StatTile: React.FC<{ label: string; value: number; hint?: string; href?: string; accent?: string }> = ({
  label,
  value,
  hint,
  href,
  accent = 'border-t-border',
}) => {
  const body = (
    <div className={`p-3.5 sm:p-4 rounded-xl bg-card border border-border border-t-2 ${accent} h-full hover:border-foreground/25 transition-colors`}>
      <div className="text-xs font-medium text-muted-foreground">{label}</div>
      <div className="font-heading text-xl sm:text-2xl font-semibold text-foreground mt-1.5 tabular-nums">
        {value.toLocaleString('vi-VN')}
      </div>
      {hint && <div className="text-[11px] text-muted-foreground mt-1">{hint}</div>}
    </div>
  );
  return href ? <Link href={href}>{body}</Link> : body;
};

const ChartTooltip: React.FC<{
  active?: boolean;
  label?: string;
  payload?: { dataKey: string; value: number; color: string; name: string }[];
}> = ({ active, label, payload }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl border border-border bg-popover px-3 py-2 text-xs shadow-lg">
      <div className="font-bold text-foreground mb-1">{label ? formatDay(label) : ''}</div>
      {payload.map((p) => (
        <div key={p.dataKey} className="flex items-center gap-2 text-foreground">
          <span className="inline-block size-2 rounded-full" style={{ background: p.color }} />
          <span className="text-muted-foreground">{p.name}</span>
          <span className="ml-auto font-semibold tabular-nums">{p.value}</span>
        </div>
      ))}
    </div>
  );
};

/** Dashboard tổng quan cho ADMIN/MODERATOR (dữ liệu từ GET /admin/stats). */
export const AdminDashboard: React.FC = () => {
  const [days, setDays] = useState(14);
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showTable, setShowTable] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await adminApi.stats(days);
      setStats(res.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không tải được số liệu.');
    } finally {
      setLoading(false);
    }
  }, [days]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div
      className="space-y-6 [--series-1:#257de0] [--series-2:#f47230] [--series-3:#00b894] dark:[--series-1:#338ced] dark:[--series-2:#e76624] dark:[--series-3:#00a888]"
    >
      {/* Bộ lọc: một hàng phía trên biểu đồ */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 rounded-xl bg-muted/60 border border-border overflow-x-auto no-scrollbar max-w-full" role="group" aria-label="Khoảng thời gian">
          {RANGE_OPTIONS.map((d) => (
            <button
              key={d}
              onClick={() => setDays(d)}
              aria-pressed={days === d}
              className={`px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer whitespace-nowrap shrink-0 ${
                days === d ? 'bg-card text-foreground shadow-xs' : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              {d} ngày
            </button>
          ))}
        </div>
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

      {error && (
        <div className="p-4 rounded-2xl border border-destructive/40 bg-destructive/5 text-xs text-destructive">{error}</div>
      )}

      {loading && !stats ? (
        <div className="space-y-4">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {Array.from({ length: 8 }).map((_, i) => (
              <Skeleton key={i} className="h-24 rounded-2xl" />
            ))}
          </div>
          <Skeleton className="h-72 rounded-2xl" />
        </div>
      ) : stats ? (
        <>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5">
            <StatTile label="Bài chờ duyệt" value={stats.totals.pending_posts} hint="Cần kiểm duyệt" accent="border-t-amber-500" />
            <StatTile label="Báo cáo chờ xử lý" value={stats.totals.pending_reports} hint="Hàng đợi vi phạm" accent="border-t-rose-500" />
            <StatTile label="Góp ý chờ xử lý" value={stats.totals.pending_feedback} accent="border-t-orange-500" />
            <StatTile label="Bữa ăn được ghi" value={stats.totals.eaten_logs} hint={`${days} ngày qua`} accent="border-t-emerald-500" />
            <StatTile label="Người dùng" value={stats.totals.users} hint={`+${stats.totals.new_users} trong ${days} ngày`} accent="border-t-sky-500" />
            <StatTile label="Tài khoản bị khóa" value={stats.totals.banned_users} accent="border-t-destructive" />
            <StatTile label="Món chuẩn vị" value={stats.totals.system_dishes} accent="border-t-primary" />
            <StatTile
              label="Bài đã đăng"
              value={stats.posts_by_status.find((s) => s.status === 'PUBLISHED')?.total ?? 0}
              accent="border-t-teal-500"
            />
          </div>

          {/* Hoạt động kiểm duyệt theo ngày */}
          <section className="p-4 sm:p-5 rounded-xl bg-card border border-border space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2.5">
              <div>
                <h3 className="font-heading text-base font-semibold text-foreground">Hoạt động cộng đồng theo ngày</h3>
                <p className="text-[11px] text-muted-foreground">{days} ngày gần nhất</p>
              </div>
              <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
                <ul className="flex flex-wrap items-center gap-3 text-[11px] text-muted-foreground" aria-label="Chú thích">
                  {SERIES.map((s) => (
                    <li key={s.key} className="flex items-center gap-1.5">
                      <span className="inline-block w-3 h-0.5 rounded-full" style={{ background: `var(${s.cssVar})` }} />
                      {s.label}
                    </li>
                  ))}
                </ul>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setShowTable((v) => !v)}
                  className="h-7 text-[11px] gap-1"
                  aria-pressed={showTable}
                >
                  <FontAwesomeIcon icon={showTable ? faChartLine : faTable} />
                  {showTable ? 'Biểu đồ' : 'Bảng số liệu'}
                </Button>
              </div>
            </div>

            {showTable ? (
              <div className="max-h-72 overflow-auto rounded-xl border border-border">
                <table className="w-full min-w-[540px] text-xs">
                  <thead className="bg-muted/60 sticky top-0">
                    <tr>
                      <th className="text-left px-3 py-2 font-semibold whitespace-nowrap">Ngày</th>
                      {SERIES.map((s) => (
                        <th key={s.key} className="text-right px-3 py-2 font-semibold whitespace-nowrap">{s.label}</th>
                      ))}
                      <th className="text-right px-3 py-2 font-semibold whitespace-nowrap">Bị từ chối</th>
                      <th className="text-right px-3 py-2 font-semibold whitespace-nowrap">Người dùng mới</th>
                    </tr>
                  </thead>
                  <tbody>
                    {stats.daily.map((row) => (
                      <tr key={row.date} className="border-t border-border/60">
                        <td className="px-3 py-1.5">{formatDay(row.date)}</td>
                        {SERIES.map((s) => (
                          <td key={s.key} className="px-3 py-1.5 text-right tabular-nums">{row[s.key]}</td>
                        ))}
                        <td className="px-3 py-1.5 text-right tabular-nums">{row.rejected}</td>
                        <td className="px-3 py-1.5 text-right tabular-nums">{row.new_users}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={stats.daily} margin={{ top: 8, right: 12, bottom: 0, left: -16 }}>
                    <CartesianGrid vertical={false} stroke="var(--border)" strokeOpacity={0.6} />
                    <XAxis
                      dataKey="date"
                      tickFormatter={formatDay}
                      tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }}
                      tickLine={false}
                      axisLine={{ stroke: 'var(--border)' }}
                      minTickGap={16}
                    />
                    <YAxis
                      allowDecimals={false}
                      tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }}
                      tickLine={false}
                      axisLine={false}
                    />
                    <Tooltip content={<ChartTooltip />} cursor={{ stroke: 'var(--muted-foreground)', strokeDasharray: '3 3' }} />
                    {SERIES.map((s) => (
                      <Line
                        key={s.key}
                        type="monotone"
                        dataKey={s.key}
                        name={s.label}
                        stroke={`var(${s.cssVar})`}
                        strokeWidth={2}
                        dot={false}
                        activeDot={{ r: 4, strokeWidth: 2, stroke: 'var(--card)' }}
                      />
                    ))}
                  </LineChart>
                </ResponsiveContainer>
              </div>
            )}
          </section>

          <div className="grid md:grid-cols-2 gap-4">
            {/* Một chuỗi ⇒ một màu, không cần legend */}
            <section className="p-4 sm:p-5 rounded-xl bg-card border border-border space-y-3">
              <h3 className="font-heading text-base font-semibold text-foreground">Bài viết theo trạng thái</h3>
              <div className="h-52">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={stats.posts_by_status.map((s) => ({ ...s, label: STATUS_LABEL[s.status] ?? s.status }))}
                    margin={{ top: 16, right: 8, bottom: 0, left: -16 }}
                  >
                    <CartesianGrid vertical={false} stroke="var(--border)" strokeOpacity={0.6} />
                    <XAxis dataKey="label" tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }} tickLine={false} axisLine={{ stroke: 'var(--border)' }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }} tickLine={false} axisLine={false} />
                    <Tooltip
                      cursor={{ fill: 'var(--muted)', opacity: 0.4 }}
                      contentStyle={{ borderRadius: 12, fontSize: 12, background: 'var(--popover)', border: '1px solid var(--border)' }}
                      formatter={(value) => [value, 'Số bài']}
                    />
                    <Bar dataKey="total" fill="var(--series-1)" radius={[4, 4, 0, 0]} maxBarSize={36} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </section>

            <section className="p-4 sm:p-5 rounded-xl bg-card border border-border space-y-3">
              <h3 className="font-heading text-base font-semibold text-foreground">Lý do bị báo cáo nhiều nhất</h3>
              {stats.reports_by_reason.length === 0 ? (
                <p className="text-xs text-muted-foreground">Chưa có báo cáo vi phạm nào.</p>
              ) : (
                <ul className="space-y-2">
                  {stats.reports_by_reason.map((r) => {
                    const max = stats.reports_by_reason[0]?.total || 1;
                    return (
                      <li key={r.reason} className="space-y-1">
                        <div className="flex justify-between text-xs">
                          <span className="text-foreground">{r.reason}</span>
                          <span className="font-semibold tabular-nums text-foreground">{r.total}</span>
                        </div>
                        <div className="h-1.5 rounded-full bg-muted">
                          <div className="h-1.5 rounded-full" style={{ width: `${(r.total / max) * 100}%`, background: 'var(--series-1)' }} />
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>
          </div>

          <div className="grid md:grid-cols-2 gap-4">
            <section className="p-4 sm:p-5 rounded-xl bg-card border border-border space-y-3">
              <h3 className="font-heading text-base font-semibold text-foreground">Món được yêu thích nhất</h3>
              <ol className="space-y-2">
                {stats.top_dishes.map((d, i) => (
                  <li key={d.id} className="flex items-center gap-3 text-xs">
                    <span className="size-6 rounded-lg bg-muted flex items-center justify-center font-bold">{i + 1}</span>
                    <Link href={`/mon-an/${d.slug}`} className="flex-1 font-semibold text-foreground hover:text-primary truncate">
                      {d.title}
                    </Link>
                    <span className="tabular-nums text-muted-foreground">{d.favourite_count} lượt thích</span>
                  </li>
                ))}
              </ol>
            </section>

            <section className="p-4 sm:p-5 rounded-xl bg-card border border-border space-y-3">
              <h3 className="font-heading text-base font-semibold text-foreground">Thao tác quản trị gần đây</h3>
              {stats.recent_actions.length === 0 ? (
                <p className="text-xs text-muted-foreground">Chưa có thao tác nào được ghi nhận.</p>
              ) : (
                <ul className="space-y-2 text-xs">
                  {stats.recent_actions.map((a) => (
                    <li key={a.id} className="flex flex-wrap gap-x-2 border-b border-border/50 pb-1.5 last:border-0">
                      <span className="font-semibold text-foreground">{a.actor_name ?? 'Hệ thống'}</span>
                      <span className="text-muted-foreground">{a.action}</span>
                      <span className="text-muted-foreground">
                        {a.target_type} #{a.target_id}
                      </span>
                      <span className="ml-auto text-muted-foreground">
                        {a.created_at ? new Date(a.created_at).toLocaleString('vi-VN') : ''}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        </>
      ) : null}
    </div>
  );
};
