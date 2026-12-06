'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { toast } from '@/components/ui/toast';
import { RoleGuard } from '@/components/guards/RoleGuard';
import { useAuth } from '@/context/AuthContext';
import { useConfirm } from '@/context/ConfirmContext';
import { usersApi, feedbackApi, authApi } from '@/api';
import type { User, UserRole, UserStatus, FeedbackReport, FeedbackStatus } from '@/api/types';
import { validatePassword } from '@/lib/validation';
import { PasswordInput } from '@/components/ui/password-input';
import { formatApiError } from '@/lib/errorMapping';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Tabs, TabsContent } from '@/components/ui/tabs';
import { UnderlineTabs } from '@/components/ui/UnderlineTabs';
import { Spinner } from '@/components/ui/spinner';
import { Skeleton } from '@/components/ui/skeleton';
import { Image } from '@/components/ui/image';
import { DataPagination } from '@/components/ui/data-pagination';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faShieldHalved,
  faChartLine,
  faClockRotateLeft,
  faUtensils,
  faUsers,
  faFlag,
  faCheck,
  faBan,
  faTrashCan,
  faMagnifyingGlass,
  faCircleCheck,
  faPlus,
  faPencil,
  faKey,
  faRotate,
} from '@fortawesome/free-solid-svg-icons';
import { SystemDishesManager } from '@/components/admin/SystemDishesManager';
import { ModerationManager } from '@/components/admin/ModerationManager';
import { AdminDashboard } from '@/components/admin/AdminDashboard';
import { AuditLogPanel } from '@/components/admin/AuditLogPanel';

type AdminTab = 'dashboard' | 'system_dishes' | 'moderation' | 'users' | 'reports' | 'audit';

export default function AdminPage() {
  const { user, isAdmin } = useAuth();
  const { confirm } = useConfirm();
  const [activeTab, setActiveTab] = useState<AdminTab>('dashboard');

  // =================== USERS STATE ===================
  const [users, setUsers] = useState<User[]>([]);
  const [usersLoading, setUsersLoading] = useState(false);
  const [actionUserId, setActionUserId] = useState<number | null>(null);
  const [usersSearch, setUsersSearch] = useState('');
  const [usersPage, setUsersPage] = useState(1);
  const [usersPageSize] = useState(15);
  const [usersTotal, setUsersTotal] = useState(0);
  const [passwordModalUser, setPasswordModalUser] = useState<User | null>(null);
  const [newPasswordInput, setNewPasswordInput] = useState('');
  const [passwordSaving, setPasswordSaving] = useState(false);

  // =================== REPORTS STATE ===================
  const [reports, setReports] = useState<FeedbackReport[]>([]);
  const [reportsLoading, setReportsLoading] = useState(false);
  const [actionReportId, setActionReportId] = useState<number | null>(null);
  const [reportsSearch, setReportsSearch] = useState('');
  const [reportsStatus, setReportsStatus] = useState<string>('all');
  const [reportsPage, setReportsPage] = useState(1);
  const [reportsPageSize] = useState(10);
  const [reportsTotal, setReportsTotal] = useState(0);

  // LOAD USERS
  const loadUsers = useCallback(async () => {
    try {
      setUsersLoading(true);
      const res = await usersApi.list({
        page: usersPage,
        pageSize: usersPageSize,
        search: usersSearch.trim() || undefined,
      });
      if (res && res.data) {
        setUsers(res.data);
        setUsersTotal(res.total_records ?? res.data.length);
      }
    } catch (e) {
      console.error('Failed to load users for admin:', e);
    } finally {
      setUsersLoading(false);
    }
  }, [usersPage, usersPageSize, usersSearch]);

  // LOAD REPORTS
  const loadReports = useCallback(async () => {
    try {
      setReportsLoading(true);
      const res = await feedbackApi.list({
        page: reportsPage,
        pageSize: reportsPageSize,
        search: reportsSearch.trim() || undefined,
        status: reportsStatus === 'all' ? undefined : (reportsStatus as FeedbackStatus),
      });
      if (res && res.data) {
        setReports(res.data);
        setReportsTotal(res.total_records ?? res.data.length);
      }
    } catch (e) {
      console.error('Failed to load reports for admin:', e);
    } finally {
      setReportsLoading(false);
    }
  }, [reportsPage, reportsPageSize, reportsSearch, reportsStatus]);

  useEffect(() => {
    if (activeTab === 'users') loadUsers();
    else if (activeTab === 'reports') loadReports();
  }, [activeTab, loadUsers, loadReports]);

  // User handlers
  const handleUserRoleChange = async (userId: number, newRole: UserRole) => {
    const ok = await confirm({ title: 'Đổi quyền người dùng', description: `Xác nhận đổi vai trò của người dùng này thành ${newRole}?`, confirmText: 'Đổi vai trò', variant: 'default' }); if (!ok) return;
    setActionUserId(userId);
    try {
      await usersApi.changeRole(userId, { role: newRole });
      setUsers((prev) =>
        prev.map((u) => (u.user_id === userId ? { ...u, role: newRole } : u))
      );
      toast.success(`Đã đổi vai trò người dùng thành ${newRole}!`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Lỗi khi đổi quyền người dùng');
    } finally {
      setActionUserId(null);
    }
  };

  const handleUserStatusChange = async (userId: number, newStatus: UserStatus) => {
    setActionUserId(userId);
    try {
      await usersApi.changeStatus(userId, { status: newStatus });
      setUsers((prev) =>
        prev.map((u) => (u.user_id === userId ? { ...u, status: newStatus } : u))
      );
      toast.success(
        newStatus === 'ACTIVE'
          ? 'Đã mở khóa tài khoản người dùng!'
          : 'Đã khóa tài khoản người dùng!'
      );
    } catch (err) {
      console.error('Failed to change user status:', err);
      toast.error('Lỗi khi đổi trạng thái người dùng');
    } finally {
      setActionUserId(null);
    }
  };

  const handleAdminResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!passwordModalUser || !newPasswordInput.trim()) return;
    const pwdErr = validatePassword(newPasswordInput.trim());
    if (pwdErr) {
      toast.error(pwdErr);
      return;
    }
    const targetUserId = passwordModalUser.user_id;
    setActionUserId(targetUserId);
    try {
      setPasswordSaving(true);
      await authApi.changePassword(targetUserId, {
        newPassword: newPasswordInput.trim(),
      });
      toast.success(`Đã đặt lại mật khẩu thành công cho ${passwordModalUser.username}!`);
      setPasswordModalUser(null);
      setNewPasswordInput('');
    } catch (err) {
      toast.error(formatApiError(err, 'Đổi mật khẩu người dùng'));
    } finally {
      setPasswordSaving(false);
      setActionUserId(null);
    }
  };

  const handleUserDelete = async (userId: number) => {
    const ok = await confirm({ title: 'Xóa tài khoản người dùng', description: 'Bạn có chắc chắn muốn xóa tài khoản này? Hành động không thể hoàn tác!', confirmText: 'Xóa tài khoản', variant: 'destructive' }); if (!ok) return;
    setActionUserId(userId);
    try {
      await usersApi.delete(userId);
      setUsers((prev) => prev.filter((u) => u.user_id !== userId));
      toast.success('Đã xóa người dùng thành công!');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Không thể xóa người dùng');
    } finally {
      setActionUserId(null);
    }
  };

  // Report handlers
  const handleReportStatusChange = async (reportId: number, newStatus: FeedbackStatus) => {
    setActionReportId(reportId);
    try {
      await feedbackApi.changeStatus(reportId, newStatus);
      setReports((prev) =>
        prev.map((r) => (r.report_id === reportId ? { ...r, status: newStatus } : r))
      );
      toast.success('Đã cập nhật trạng thái báo cáo!');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Lỗi cập nhật báo cáo');
    } finally {
      setActionReportId(null);
    }
  };

  return (
    <RoleGuard allowedRoles={['ADMIN', 'MODERATOR']}>
      <div className="min-h-[calc(100vh-4rem)] py-7 sm:py-10 px-4 sm:px-6">
        <div className="container mx-auto max-w-6xl space-y-6 sm:space-y-8">
          {/* Header */}
          <header className="flex flex-col sm:flex-row items-start sm:items-end justify-between gap-4 pb-5 sm:pb-6 border-b border-border">
            <div className="space-y-1.5">
              <p className="text-xs font-semibold text-primary">Quản trị hệ thống · Vai trò {user?.role}</p>
              <h1 className="font-heading text-2xl sm:text-4xl font-semibold text-foreground tracking-tight">
                Cổng quản trị <span className="text-primary">Ăn gì?</span>
              </h1>
              <p className="text-sm text-muted-foreground">
                Quản lý cộng đồng, kho món ăn chuẩn vị, người dùng và phản ánh từ thành viên.
              </p>
            </div>
          </header>

          {/* Navigation Tabs */}
          <Tabs value={activeTab} onValueChange={(val) => setActiveTab(val as AdminTab)} className="space-y-6">
            <UnderlineTabs
              layoutId="admin-tab-indicator"
              align="center"
              className="w-full"
              tabs={[
                { value: 'dashboard', label: 'Tổng Quan', icon: <FontAwesomeIcon icon={faChartLine} /> },
                { value: 'moderation', label: 'Quản Lý Cộng Đồng', icon: <FontAwesomeIcon icon={faShieldHalved} /> },
                ...(isAdmin
                  ? [{ value: 'system_dishes', label: 'Món Chuẩn Vị', icon: <FontAwesomeIcon icon={faUtensils} /> }]
                  : []),
                { value: 'users', label: 'Người Dùng', icon: <FontAwesomeIcon icon={faUsers} /> },
                { value: 'reports', label: 'Góp Ý & Báo Lỗi', icon: <FontAwesomeIcon icon={faFlag} /> },
                ...(isAdmin
                  ? [{ value: 'audit', label: 'Nhật Ký Kiểm Toán', icon: <FontAwesomeIcon icon={faClockRotateLeft} /> }]
                  : []),
              ]}
              activeTab={activeTab}
              onChange={(val) => setActiveTab(val as AdminTab)}
            />

            <TabsContent value="dashboard" className="space-y-4">
              <AdminDashboard />
            </TabsContent>

            {isAdmin && (
              <TabsContent value="audit" className="space-y-4">
                <AuditLogPanel />
              </TabsContent>
            )}

            {/* TAB: SYSTEM DISHES (MON NGON CHUAN VI) */}
            <TabsContent value="system_dishes" className="space-y-4">
              <SystemDishesManager />
            </TabsContent>

            {/* TAB: MODERATION QUEUE (COOKPAD UGC) */}
            <TabsContent value="moderation" className="space-y-4">
              <ModerationManager />
            </TabsContent>

            <TabsContent value="users" className="space-y-4">
              {/* Unified Editorial Toolbar */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-card p-3 sm:p-3.5 rounded-xl border border-border">
                <div className="relative w-full sm:max-w-sm">
                  <FontAwesomeIcon
                    icon={faMagnifyingGlass}
                    className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground text-xs"
                  />
                  <Input
                    type="text"
                    placeholder="Tìm theo tên tài khoản, email..."
                    value={usersSearch}
                    onChange={(e) => {
                      setUsersSearch(e.target.value);
                      setUsersPage(1);
                    }}
                    className="pl-9 h-9 text-xs sm:text-sm"
                  />
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-3">
                  <span className="text-xs text-muted-foreground tabular-nums">
                    <strong className="text-foreground font-semibold">{usersTotal.toLocaleString('vi-VN')}</strong> tài khoản
                  </span>
                  <Button
                    onClick={loadUsers}
                    disabled={usersLoading}
                    variant="outline"
                    size="icon"
                    title="Làm mới"
                    aria-label="Làm mới"
                    className="size-9 rounded-lg border-border shrink-0 cursor-pointer"
                  >
                    <FontAwesomeIcon icon={faRotate} className={`text-xs ${usersLoading ? 'animate-spin' : ''}`} />
                  </Button>
                </div>
              </div>

              {usersLoading ? (
                <div className="border border-border rounded-xl overflow-hidden bg-card">
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[680px] text-left text-xs">
                      <thead className="bg-muted/40 text-muted-foreground font-semibold border-b border-border text-[11px] uppercase tracking-wider">
                        <tr>
                          <th className="py-3 px-4">Tài khoản</th>
                          <th className="py-3 px-4">Email & Ngày tham gia</th>
                          <th className="py-3 px-4">Vai trò</th>
                          <th className="py-3 px-4">Trạng thái</th>
                          <th className="py-3 px-4 text-right whitespace-nowrap min-w-[140px]">Thao tác</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border/70">
                        {Array.from({ length: 6 }).map((_, idx) => (
                          <tr key={idx}>
                            <td className="py-3 px-4">
                              <div className="flex items-center gap-3">
                                <Skeleton className="size-8 rounded-lg shrink-0" />
                                <div className="space-y-1.5">
                                  <Skeleton className="h-3.5 w-28" />
                                  <Skeleton className="h-3 w-12" />
                                </div>
                              </div>
                            </td>
                            <td className="py-3 px-4 space-y-1.5">
                              <Skeleton className="h-3.5 w-40" />
                              <Skeleton className="h-3 w-28" />
                            </td>
                            <td className="py-3 px-4"><Skeleton className="h-8 w-24 rounded-lg" /></td>
                            <td className="py-3 px-4"><Skeleton className="h-4 w-24 rounded" /></td>
                            <td className="py-3 px-4 text-right whitespace-nowrap"><Skeleton className="h-8 w-24 ml-auto rounded-lg" /></td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              ) : (
                <div className="border border-border rounded-xl overflow-hidden bg-card">
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[680px] text-left text-xs">
                      <thead className="bg-muted/40 text-muted-foreground font-semibold border-b border-border text-[11px] uppercase tracking-wider">
                        <tr>
                          <th className="py-3 px-4">Tài khoản</th>
                          <th className="py-3 px-4">Email & Ngày tham gia</th>
                          <th className="py-3 px-4">Vai trò</th>
                          <th className="py-3 px-4">Trạng thái</th>
                          <th className="py-3 px-4 text-right whitespace-nowrap min-w-[140px]">Thao tác</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border/70">
                        {users.map((u) => {
                          if (actionUserId === u.user_id) {
                            return (
                              <tr key={u.user_id} className="bg-muted/20">
                                <td className="py-3 px-4"><Skeleton className="h-8 w-36" /></td>
                                <td className="py-3 px-4"><Skeleton className="h-8 w-44" /></td>
                                <td className="py-3 px-4"><Skeleton className="h-8 w-24 rounded-lg" /></td>
                                <td className="py-3 px-4"><Skeleton className="h-4 w-24 rounded" /></td>
                                <td className="py-3 px-4 text-right whitespace-nowrap"><Skeleton className="h-8 w-24 ml-auto rounded-lg" /></td>
                              </tr>
                            );
                          }

                          const statusMeta =
                            u.status === 'ACTIVE'
                              ? { label: 'Đang hoạt động', dot: 'bg-emerald-500', text: 'text-emerald-600 dark:text-emerald-400' }
                              : u.status === 'DISABLED'
                              ? { label: 'Đã khóa', dot: 'bg-amber-500', text: 'text-amber-600 dark:text-amber-400' }
                              : { label: 'Bị cấm', dot: 'bg-destructive', text: 'text-destructive' };

                          const initial = (u.username || 'U').charAt(0).toUpperCase();

                          return (
                            <tr key={u.user_id} className="hover:bg-muted/30 transition-colors">
                              <td className="py-3 px-4">
                                <div className="flex items-center gap-3">
                                  <span className="size-8 rounded-lg bg-primary/10 border border-primary/20 text-primary font-semibold text-xs flex items-center justify-center shrink-0">
                                    {initial}
                                  </span>
                                  <div className="min-w-0">
                                    <div className="font-semibold text-sm text-foreground leading-snug truncate max-w-[180px]">
                                      {u.username}
                                    </div>
                                    <div className="text-[11px] font-mono text-muted-foreground tabular-nums">
                                      #{u.user_id}
                                    </div>
                                  </div>
                                </div>
                              </td>
                              <td className="py-3 px-4">
                                <div className="text-foreground/90 font-medium">{u.email || '—'}</div>
                                <div className="text-[11px] text-muted-foreground tabular-nums mt-0.5">
                                  Tham gia {u.created_at ? new Date(u.created_at).toLocaleDateString('vi-VN') : '—'}
                                </div>
                              </td>
                              <td className="py-3 px-4">
                                {isAdmin ? (
                                  <Select
                                    value={u.role}
                                    onValueChange={(val) => {
                                      if (val) handleUserRoleChange(u.user_id, val as UserRole);
                                    }}
                                  >
                                    <SelectTrigger size="sm" className="h-8.5 w-32 rounded-lg bg-background border-input text-xs font-semibold">
                                      <SelectValue>{u.role}</SelectValue>
                                    </SelectTrigger>
                                    <SelectContent alignItemWithTrigger={false}>
                                      <SelectItem value="USER">USER</SelectItem>
                                      <SelectItem value="MODERATOR">MODERATOR</SelectItem>
                                      <SelectItem value="ADMIN">ADMIN</SelectItem>
                                    </SelectContent>
                                  </Select>
                                ) : (
                                  <span className="inline-flex items-center px-2.5 py-1 rounded-md bg-muted border border-border text-[11px] font-semibold text-foreground">
                                    {u.role}
                                  </span>
                                )}
                              </td>
                              <td className="py-3 px-4 whitespace-nowrap">
                                <span className={`inline-flex items-center gap-2 text-xs font-medium ${statusMeta.text}`}>
                                  <span className={`size-2 rounded-full shrink-0 ${statusMeta.dot}`} />
                                  <span>{statusMeta.label}</span>
                                </span>
                              </td>
                              <td className="py-3 px-4 text-right whitespace-nowrap">
                                <div className="flex items-center justify-end gap-1.5 flex-nowrap">
                                  {isAdmin && (u.status === 'ACTIVE' ? (
                                    <Button
                                      size="sm"
                                      variant="outline"
                                      onClick={() => handleUserStatusChange(u.user_id, 'DISABLED')}
                                      className="h-8 px-2.5 text-xs font-medium text-muted-foreground hover:text-destructive hover:border-destructive/40 hover:bg-destructive/5 rounded-lg shrink-0 cursor-pointer"
                                    >
                                      <FontAwesomeIcon icon={faBan} className="mr-1.5 text-[11px]" />
                                      Khóa
                                    </Button>
                                  ) : (
                                    <Button
                                      size="sm"
                                      variant="outline"
                                      onClick={() => handleUserStatusChange(u.user_id, 'ACTIVE')}
                                      className="h-8 px-2.5 text-xs font-medium text-emerald-600 dark:text-emerald-400 border-emerald-500/30 hover:bg-emerald-500/10 rounded-lg shrink-0 cursor-pointer"
                                    >
                                      <FontAwesomeIcon icon={faCheck} className="mr-1.5 text-[11px]" />
                                      Mở khóa
                                    </Button>
                                  ))}
                                  {isAdmin && (
                                    <Button
                                      size="icon-sm"
                                      variant="ghost"
                                      onClick={() => handleUserDelete(u.user_id)}
                                      className="size-8 rounded-lg text-muted-foreground hover:text-destructive hover:bg-destructive/10 shrink-0 cursor-pointer"
                                      title="Xóa tài khoản"
                                      aria-label="Xóa tài khoản"
                                    >
                                      <FontAwesomeIcon icon={faTrashCan} className="text-xs" />
                                    </Button>
                                  )}
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              <DataPagination
                currentPage={usersPage}
                totalRecords={usersTotal}
                pageSize={usersPageSize}
                onPageChange={setUsersPage}
                isLoading={usersLoading}
              />
            </TabsContent>

            {/* TAB 3: REPORT MANAGEMENT */}
            <TabsContent value="reports" className="space-y-4">
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-card p-3 sm:p-3.5 rounded-xl border border-border">
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 w-full sm:w-auto flex-1">
                  <div className="relative w-full sm:max-w-xs">
                    <FontAwesomeIcon
                      icon={faMagnifyingGlass}
                      className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground text-xs"
                    />
                    <Input
                      type="text"
                      placeholder="Tìm theo tiêu đề, nội dung báo cáo..."
                      value={reportsSearch}
                      onChange={(e) => {
                        setReportsSearch(e.target.value);
                        setReportsPage(1);
                      }}
                      className="pl-9 h-9 text-xs sm:text-sm"
                    />
                  </div>

                  {/* Status Filter for Reports */}
                  <Select
                    value={reportsStatus}
                    onValueChange={(val) => {
                      if (!val) return;
                      setReportsStatus(val);
                      setReportsPage(1);
                    }}
                  >
                    <SelectTrigger className="w-full sm:w-48 h-9 rounded-lg bg-background border-input text-xs sm:text-sm font-medium">
                      <SelectValue placeholder="Trạng thái">
                        {reportsStatus === 'all'
                          ? 'Tất cả'
                          : reportsStatus === 'PENDING'
                          ? 'Chờ xử lý'
                          : reportsStatus === 'RESOLVED'
                          ? 'Đã giải quyết'
                          : 'Trạng thái'}
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent alignItemWithTrigger={false}>
                      <SelectItem value="all">Tất cả</SelectItem>
                      <SelectItem value="PENDING">Chờ xử lý</SelectItem>
                      <SelectItem value="RESOLVED">Đã giải quyết</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                  <span className="text-xs text-muted-foreground tabular-nums">
                    <strong className="text-foreground font-semibold">{reportsTotal.toLocaleString('vi-VN')}</strong> phản ánh
                  </span>
                  <Button
                    onClick={loadReports}
                    disabled={reportsLoading}
                    variant="outline"
                    size="icon"
                    title="Làm mới"
                    aria-label="Làm mới"
                    className="size-9 rounded-lg border-border shrink-0 cursor-pointer"
                  >
                    <FontAwesomeIcon icon={faRotate} className={`text-xs ${reportsLoading ? 'animate-spin' : ''}`} />
                  </Button>
                </div>
              </div>

              {reportsLoading ? (
                <div className="space-y-3">
                  {Array.from({ length: 4 }).map((_, idx) => (
                    <div
                      key={idx}
                      className="p-4 rounded-2xl bg-card border border-border shadow-xs space-y-3"
                    >
                      <div className="flex items-center gap-2">
                        <Skeleton className="h-5 w-16 rounded-full" />
                        <Skeleton className="h-5 w-20 rounded-full" />
                        <Skeleton className="h-4 w-40" />
                      </div>
                      <Skeleton className="h-5 w-1/3" />
                      <Skeleton className="h-4 w-full" />
                      <Skeleton className="h-4 w-3/4" />
                    </div>
                  ))}
                </div>
              ) : reports.length === 0 ? (
                <div className="text-center py-16 p-8 rounded-2xl bg-card border border-border text-muted-foreground text-xs">
                  Hiện chưa có báo cáo sự cố hoặc góp ý nào từ người dùng.
                </div>
              ) : (
                <div className="space-y-3">
                  {reports.map((report) => {
                    if (actionReportId === report.report_id) {
                      return (
                        <div
                          key={report.report_id}
                          className="p-4 rounded-2xl bg-card border border-border shadow-xs space-y-3 bg-muted/20"
                        >
                          <div className="flex items-center gap-2">
                            <Skeleton className="h-5 w-16 rounded-full" />
                            <Skeleton className="h-5 w-20 rounded-full" />
                            <Skeleton className="h-4 w-40" />
                          </div>
                          <Skeleton className="h-5 w-1/3" />
                          <Skeleton className="h-4 w-full" />
                        </div>
                      );
                    }

                    return (
                      <article
                        key={report.report_id}
                        className="p-4 sm:p-5 rounded-xl bg-card border border-border hover:border-foreground/20 transition-colors flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
                      >
                        <div className="space-y-1.5 max-w-2xl min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs tabular-nums">
                            <span
                              className={`font-semibold ${
                                report.type === 'ERROR'
                                  ? 'text-destructive'
                                  : 'text-primary'
                              }`}
                            >
                              {report.type === 'ERROR' ? 'Báo lỗi' : 'Góp ý'}
                            </span>
                            <span className="text-border">·</span>
                            <span
                              className={`inline-flex items-center gap-1.5 font-medium ${
                                report.status === 'RESOLVED'
                                  ? 'text-emerald-600 dark:text-emerald-400'
                                  : 'text-amber-600 dark:text-amber-400'
                              }`}
                            >
                              <span
                                className={`size-2 rounded-full ${
                                  report.status === 'RESOLVED' ? 'bg-emerald-500' : 'bg-amber-500'
                                }`}
                              />
                              <span>{report.status === 'RESOLVED' ? 'Đã giải quyết' : 'Chờ xử lý'}</span>
                            </span>
                            <span className="text-border">·</span>
                            <span className="text-muted-foreground">
                              {report.author?.username || 'Ẩn danh'} · {report.created_at || 'Mới đây'}
                            </span>
                          </div>
                          {report.title && (
                            <h4 className="font-heading font-semibold text-base text-foreground leading-snug">
                              {report.title}
                            </h4>
                          )}
                          <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                            {report.content}
                          </p>
                        </div>

                        {isAdmin && (
                          <div className="shrink-0 self-end sm:self-center">
                            {report.status !== 'RESOLVED' ? (
                              <Button
                                size="sm"
                                onClick={() => handleReportStatusChange(report.report_id, 'RESOLVED')}
                                className="h-8 px-3 rounded-lg font-semibold text-xs gap-1.5 cursor-pointer"
                              >
                                <FontAwesomeIcon icon={faCircleCheck} className="text-[11px]" />
                                <span>Đã giải quyết</span>
                              </Button>
                            ) : (
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => handleReportStatusChange(report.report_id, 'PENDING')}
                                className="h-8 px-3 rounded-lg text-xs text-muted-foreground cursor-pointer"
                              >
                                Mở lại
                              </Button>
                            )}
                          </div>
                        )}
                      </article>
                    );
                })}
              </div>
            )}

            <DataPagination
              currentPage={reportsPage}
              totalRecords={reportsTotal}
              pageSize={reportsPageSize}
              onPageChange={setReportsPage}
              isLoading={reportsLoading}
            />
          </TabsContent>
        </Tabs>
      </div>

        {/* ADMIN RESET PASSWORD MODAL */}
        <Dialog
          open={Boolean(passwordModalUser)}
          onOpenChange={(open) => !open && setPasswordModalUser(null)}
        >
          <DialogContent>
            <DialogHeader>
              <DialogTitle className="text-base font-bold">
                Đặt Lại Mật Khẩu ({passwordModalUser?.username})
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground">
                Nhập mật khẩu mới cho tài khoản người dùng này.
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleAdminResetPassword} className="space-y-3">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-foreground">Mật khẩu mới *</label>
                <PasswordInput
                  placeholder="Tối thiểu 8 ký tự..."
                  value={newPasswordInput}
                  onChange={(e) => setNewPasswordInput(e.target.value)}
                  required
                />
                <p className="text-[10px] text-muted-foreground">
                  Tối thiểu 8 ký tự, gồm chữ hoa, chữ thường, số và ký tự đặc biệt.
                </p>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setPasswordModalUser(null)}
                >
                  Hủy
                </Button>
                <Button type="submit" size="sm" disabled={passwordSaving} className="font-bold">
                  {passwordSaving ? <Spinner /> : 'Xác Nhận Đổi'}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>
    </RoleGuard>
  );
}
