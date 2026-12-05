'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { toast } from '@/components/ui/toast';
import { useAuth } from '@/context/AuthContext';
import { usersApi, authApi, meApi, uploadApi } from '@/api';
import imageCompression from 'browser-image-compression';
import type { ProfilePost } from '@/api/types';
import { validatePassword } from '@/lib/validation';
import { PasswordInput } from '@/components/ui/password-input';
import { formatApiError } from '@/lib/errorMapping';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent } from '@/components/ui/tabs';
import { UnderlineTabs } from '@/components/ui/UnderlineTabs';
import { Badge } from '@/components/ui/badge';
import { Spinner } from '@/components/ui/spinner';
import { Skeleton } from '@/components/ui/skeleton';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faUser,
  faLock,
  faArrowRightToBracket,
  faTrashCan,
  faShieldHeart,
  faBookOpen,
  faPenToSquare,
  faCamera,
  faSpinner,
  faXmark,
} from '@fortawesome/free-solid-svg-icons';
import { AllergyProfileTab } from '@/components/profile/AllergyProfileTab';

type ProfileTab = 'profile' | 'allergies' | 'posts' | 'security';

const POST_STATUS_LABEL: Record<ProfilePost['status'], { label: string; className: string }> = {
  PENDING: { label: 'Chờ duyệt', className: 'bg-amber-500/15 text-amber-700 dark:text-amber-300' },
  PUBLISHED: { label: 'Đã đăng', className: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300' },
  HIDDEN: { label: 'Tạm ẩn', className: 'bg-slate-500/15 text-slate-700 dark:text-slate-300' },
  DELETED: { label: 'Bị từ chối / đã xóa', className: 'bg-rose-500/15 text-rose-700 dark:text-rose-300' },
};

export default function ProfilePage() {
  const { user, isAuthenticated, isLoading: authLoading, openAuthModal, refreshUser, logout } = useAuth();

  const [activeTab, setActiveTab] = useState<ProfileTab>('profile');

  // Thông tin cá nhân
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [profileSaving, setProfileSaving] = useState(false);

  // Bài viết cộng đồng của tôi
  const [posts, setPosts] = useState<ProfilePost[]>([]);
  const [postsLoading, setPostsLoading] = useState(false);

  // Bảo mật
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [secSaving, setSecSaving] = useState(false);

  useEffect(() => {
    if (user) {
      setDisplayName(user.display_name || user.username || '');
      setEmail(user.email || '');
      setAvatarUrl(user.avatar_url || '');
    }
  }, [user]);

  const loadPosts = useCallback(async () => {
    try {
      setPostsLoading(true);
      const res = await meApi.profile();
      setPosts(res.data.posts);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Không tải được bài viết của bạn');
    } finally {
      setPostsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isAuthenticated && activeTab === 'posts') {
      loadPosts();
    }
  }, [isAuthenticated, activeTab, loadPosts]);

  if (authLoading) {
    return (
      <div className="min-h-[calc(100vh-4rem)] py-10 px-4 sm:px-6">
        <div className="container mx-auto max-w-3xl space-y-8">
          <Skeleton className="h-28 w-full rounded-2xl" />
          <Skeleton className="h-10 w-full max-w-sm mx-auto" />
          <Skeleton className="h-64 w-full rounded-2xl" />
        </div>
      </div>
    );
  }

  if (!isAuthenticated || !user) {
    return (
      <div className="container mx-auto max-w-lg py-20 px-4 text-center space-y-4">
        <div className="size-16 rounded-full bg-secondary/15 flex items-center justify-center mx-auto text-secondary text-2xl">
          <FontAwesomeIcon icon={faLock} />
        </div>
        <h1 className="text-2xl font-extrabold text-foreground">Bạn Chưa Đăng Nhập</h1>
        <p className="text-sm text-muted-foreground">Vui lòng đăng nhập để xem và quản lý hồ sơ cá nhân của bạn.</p>
        <Button onClick={() => openAuthModal('login')} className="font-bold gap-2">
          <FontAwesomeIcon icon={faArrowRightToBracket} />
          <span>Đăng Nhập Ngay</span>
        </Button>
      </div>
    );
  }

  const userId = user.user_id ?? user.id;
  const shownName = user.display_name || user.username;

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const rawFile = e.target.files?.[0];
    e.target.value = '';
    if (!rawFile) return;

    if (!rawFile.type.startsWith('image/')) {
      toast.error('Vui lòng chọn tệp hình ảnh hợp lệ (JPG, PNG, WEBP, GIF).');
      return;
    }

    setUploadingAvatar(true);
    try {
      let fileToUpload: File = rawFile;
      if (rawFile.size > 1024 * 1024) {
        fileToUpload = await imageCompression(rawFile, {
          maxSizeMB: 1,
          maxWidthOrHeight: 800,
          useWebWorker: true,
        });
      }

      if (fileToUpload.size >= 5 * 1024 * 1024) {
        toast.error('Ảnh vượt quá giới hạn 5MB. Vui lòng chọn ảnh nhỏ hơn.');
        return;
      }

      const res = await uploadApi.uploadImage(fileToUpload);
      const uploadedUrl = res.data?.secure_url || res.data?.url || '';
      if (!uploadedUrl) {
        throw new Error('Không nhận được đường dẫn ảnh sau khi tải lên.');
      }
      setAvatarUrl(uploadedUrl);
      toast.success('Đã tải ảnh đại diện lên. Bấm "Lưu thay đổi" để cập nhật hồ sơ.');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Lỗi khi tải ảnh đại diện lên.');
    } finally {
      setUploadingAvatar(false);
    }
  };

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setProfileSaving(true);
      await usersApi.update(userId!, {
        display_name: displayName.trim() || undefined,
        email: email.trim() || undefined,
        avatar_url: avatarUrl.trim() || null,
      });
      await refreshUser();
      toast.success('Cập nhật thông tin cá nhân thành công!');
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Lỗi cập nhật thông tin');
    } finally {
      setProfileSaving(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!oldPassword.trim()) {
      toast.error('Vui lòng nhập mật khẩu hiện tại');
      return;
    }
    const pwdErr = validatePassword(newPassword);
    if (pwdErr) {
      toast.error(pwdErr);
      return;
    }
    if (newPassword === oldPassword) {
      toast.error('Mật khẩu mới không được trùng với mật khẩu hiện tại');
      return;
    }
    if (newPassword !== confirmNewPassword) {
      toast.error('Mật khẩu xác nhận không khớp');
      return;
    }
    try {
      setSecSaving(true);
      await authApi.changePassword(userId!, { oldPassword, newPassword });
      setOldPassword('');
      setNewPassword('');
      setConfirmNewPassword('');
      toast.success('Đổi mật khẩu thành công! Các phiên đăng nhập khác đã bị đăng xuất.');
    } catch (err: unknown) {
      toast.error(formatApiError(err, 'Đổi mật khẩu'));
    } finally {
      setSecSaving(false);
    }
  };

  const handleDeleteAccount = async () => {
    const confirmation = prompt(
      `CẢNH BÁO: Thao tác này sẽ xóa vĩnh viễn tài khoản của bạn. Nhập "${shownName}" để xác nhận:`
    );
    if (confirmation !== shownName) return;
    try {
      await usersApi.delete(userId!);
      toast.success('Tài khoản của bạn đã được xóa thành công.');
      logout();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Không thể xóa tài khoản');
    }
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] py-7 sm:py-10 px-4 sm:px-6">
      <div className="container mx-auto max-w-3xl space-y-6 sm:space-y-8">
        <header className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-4 sm:p-6 rounded-2xl bg-card border border-border">
          <div className="flex items-center gap-3.5 sm:gap-4 min-w-0 w-full sm:w-auto">
            {user.avatar_url ? (
              <img
                src={user.avatar_url}
                alt={shownName}
                className="size-14 sm:size-16 rounded-xl object-cover border border-border shrink-0"
              />
            ) : (
              <div className="size-14 sm:size-16 rounded-xl bg-primary/15 text-primary flex items-center justify-center font-heading font-semibold text-xl sm:text-2xl border border-primary/25 shrink-0">
                {shownName.charAt(0).toUpperCase()}
              </div>
            )}
            <div className="space-y-1 min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-heading text-xl sm:text-2xl font-semibold text-foreground truncate max-w-full">{shownName}</h1>
                <Badge variant="outline" className="text-[11px] font-semibold px-2 py-0.5 rounded-md border-border text-muted-foreground">
                  {user.role}
                </Badge>
                <Badge
                  variant={user.status === 'ACTIVE' ? 'default' : 'destructive'}
                  className="text-[11px] font-semibold px-2 py-0.5 rounded-md"
                >
                  {user.status === 'ACTIVE' ? 'Hoạt động' : user.status || 'Hoạt động'}
                </Badge>
              </div>
              <p className="text-xs text-muted-foreground tabular-nums break-all sm:break-normal">
                {user.email} · Tham gia:{' '}
                {user.created_at ? new Date(user.created_at).toLocaleDateString('vi-VN') : 'Mới'}
              </p>
            </div>
          </div>
          <Link href="/nhat-ky" className="w-full sm:w-auto shrink-0">
            <Button variant="outline" size="sm" className="w-full sm:w-auto text-xs font-semibold gap-1.5">
              <FontAwesomeIcon icon={faBookOpen} />
              <span>Nhật ký ăn uống</span>
            </Button>
          </Link>
        </header>

        <Tabs value={activeTab} onValueChange={(val) => setActiveTab(val as ProfileTab)} className="space-y-6 w-full">
          <div className="flex justify-center w-full">
            <UnderlineTabs
              layoutId="profile-tab-indicator"
              align="center"
              tabs={[
                { value: 'profile', label: 'Cá Nhân', icon: <FontAwesomeIcon icon={faUser} /> },
                {
                  value: 'allergies',
                  label: 'Dị Ứng & Sở Thích',
                  icon: <FontAwesomeIcon icon={faShieldHeart} className="text-amber-500" />,
                },
                { value: 'posts', label: 'Bài Viết Của Tôi', icon: <FontAwesomeIcon icon={faPenToSquare} /> },
                { value: 'security', label: 'Bảo Mật', icon: <FontAwesomeIcon icon={faLock} /> },
              ]}
              activeTab={activeTab}
              onChange={(val) => setActiveTab(val as ProfileTab)}
              tabClassName="px-4 sm:px-6 py-3"
            />
          </div>

          <TabsContent value="allergies" className="w-full">
            <AllergyProfileTab />
          </TabsContent>

          <TabsContent value="profile" className="w-full">
            <Card className="rounded-xl border-border bg-card w-full shadow-none">
              <CardHeader>
                <CardTitle className="font-heading text-lg font-semibold">Cập nhật thông tin cá nhân</CardTitle>
                <CardDescription className="text-xs text-muted-foreground">
                  Thông tin hồ sơ và tài khoản của bạn trên hệ thống Ăn gì?
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleUpdateProfile} className="space-y-4 w-full">
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-foreground">Tên hiển thị</label>
                    <Input
                      type="text"
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      minLength={3}
                      maxLength={100}
                      required
                      className="w-full"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-foreground">Email</label>
                    <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required className="w-full" />
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-semibold text-foreground block">Ảnh đại diện</label>
                    <div className="flex flex-col sm:flex-row sm:items-center gap-4 p-3.5 rounded-xl bg-background border border-border">
                      <div className="relative size-16 rounded-xl overflow-hidden border border-border bg-primary/12 text-primary flex items-center justify-center font-heading font-semibold text-2xl shrink-0">
                        {avatarUrl ? (
                          <img
                            src={avatarUrl}
                            alt={displayName || shownName}
                            className="size-full object-cover"
                          />
                        ) : (
                          <span>{(displayName || shownName).charAt(0).toUpperCase()}</span>
                        )}
                        {uploadingAvatar && (
                          <div className="absolute inset-0 bg-black/55 flex items-center justify-center text-white">
                            <FontAwesomeIcon icon={faSpinner} className="animate-spin text-sm" />
                          </div>
                        )}
                      </div>

                      <div className="flex-1 min-w-0 space-y-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <label
                            className={`inline-flex items-center gap-2 px-3.5 h-9 rounded-lg border border-border bg-card hover:bg-muted text-xs font-semibold text-foreground transition-colors ${
                              uploadingAvatar ? 'opacity-60 pointer-events-none' : 'cursor-pointer'
                            }`}
                          >
                            <FontAwesomeIcon
                              icon={uploadingAvatar ? faSpinner : faCamera}
                              className={`text-primary text-xs ${uploadingAvatar ? 'animate-spin' : ''}`}
                            />
                            <span>
                              {uploadingAvatar
                                ? 'Đang tải ảnh lên...'
                                : avatarUrl
                                ? 'Đổi ảnh đại diện'
                                : 'Tải ảnh đại diện'}
                            </span>
                            <input
                              type="file"
                              accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
                              disabled={uploadingAvatar}
                              onChange={handleAvatarUpload}
                              className="hidden"
                            />
                          </label>

                          {avatarUrl && (
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              disabled={uploadingAvatar}
                              onClick={() => setAvatarUrl('')}
                              className="h-9 px-2.5 text-xs font-medium text-muted-foreground hover:text-destructive hover:bg-destructive/10 rounded-lg gap-1.5 cursor-pointer"
                            >
                              <FontAwesomeIcon icon={faXmark} className="text-xs" />
                              <span>Xóa ảnh</span>
                            </Button>
                          )}
                        </div>
                        <p className="text-[11px] text-muted-foreground">
                          Hỗ trợ JPG, PNG, WEBP · Tối đa 5MB. Nhấn <strong className="text-foreground font-medium">Lưu thay đổi</strong> sau khi chọn ảnh.
                        </p>
                      </div>
                    </div>
                  </div>
                  <div className="pt-2 flex justify-end">
                    <Button type="submit" disabled={profileSaving || uploadingAvatar} className="font-semibold min-w-32 cursor-pointer">
                      {profileSaving ? <Spinner /> : 'Lưu thay đổi'}
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="posts" className="w-full">
            <Card className="rounded-xl border-border bg-card w-full shadow-none">
              <CardHeader>
                <CardTitle className="font-heading text-lg font-semibold">Công thức bạn đã chia sẻ</CardTitle>
                <CardDescription className="text-xs text-muted-foreground">
                  Danh sách các công thức bạn đã đăng tải trên Cộng đồng Bếp Việt.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                {postsLoading ? (
                  Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-16 w-full rounded-xl" />)
                ) : posts.length === 0 ? (
                  <div className="text-center py-8 space-y-3">
                    <p className="text-xs text-muted-foreground">Bạn chưa chia sẻ công thức nào.</p>
                    <Link href="/cong-dong/tao-mon">
                      <Button size="sm" className="rounded-lg text-xs font-semibold cursor-pointer">
                        Chia sẻ công thức đầu tiên
                      </Button>
                    </Link>
                  </div>
                ) : (
                  posts.map((post) => {
                    const status = POST_STATUS_LABEL[post.status];
                    return (
                      <Link
                        key={post.id}
                        href={`/cong-dong/bai-viet/${post.id}`}
                        className="block p-3.5 rounded-xl border border-border hover:border-foreground/25 transition-colors"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-heading font-semibold text-base text-foreground">{post.title}</span>
                          <span className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-md ${status.className}`}>
                            {status.label}
                          </span>
                        </div>
                        <div className="text-xs text-muted-foreground mt-1 tabular-nums">
                          {post.topic_title || 'Cộng đồng'} ·{' '}
                          {post.created_at ? new Date(post.created_at).toLocaleDateString('vi-VN') : ''}
                        </div>
                        {post.status === 'DELETED' && post.reject_reason && (
                          <p className="text-xs text-destructive mt-1">Lý do: {post.reject_reason}</p>
                        )}
                      </Link>
                    );
                  })
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="security" className="space-y-6 w-full">
            <Card className="rounded-xl border-border bg-card w-full shadow-none">
              <CardHeader>
                <CardTitle className="font-heading text-lg font-semibold">Đổi mật khẩu</CardTitle>
                <CardDescription className="text-xs text-muted-foreground">
                  Thay đổi mật khẩu định kỳ để bảo đảm an toàn tài khoản
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleChangePassword} className="space-y-4 w-full">
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-foreground">Mật khẩu hiện tại</label>
                    <PasswordInput
                      placeholder="••••••••"
                      value={oldPassword}
                      onChange={(e) => setOldPassword(e.target.value)}
                      required
                      className="w-full"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-foreground">Mật khẩu mới</label>
                    <PasswordInput
                      placeholder="Tối thiểu 8 ký tự..."
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      required
                      className="w-full"
                    />
                    <p className="text-[10px] text-muted-foreground">
                      Ít nhất 8 ký tự, bao gồm chữ hoa, chữ thường, số và ký tự đặc biệt.
                    </p>
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-foreground">Xác nhận mật khẩu mới</label>
                    <PasswordInput
                      placeholder="Nhập lại mật khẩu mới..."
                      value={confirmNewPassword}
                      onChange={(e) => setConfirmNewPassword(e.target.value)}
                      required
                      className="w-full"
                    />
                  </div>
                  <div className="pt-2 flex justify-end">
                    <Button type="submit" disabled={secSaving} className="font-semibold min-w-36 cursor-pointer">
                      {secSaving ? <Spinner /> : 'Cập nhật mật khẩu'}
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>

            <Card className="rounded-xl border-destructive/30 bg-destructive/[0.04] w-full shadow-none">
              <CardHeader>
                <CardTitle className="font-heading text-base font-semibold text-destructive">Khu vực nguy hiểm</CardTitle>
                <CardDescription className="text-xs text-muted-foreground">
                  Xóa tài khoản của bạn khỏi hệ thống vĩnh viễn. Hành động này không thể hoàn tác.
                </CardDescription>
              </CardHeader>
              <CardContent className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <p className="text-xs text-muted-foreground max-w-md leading-relaxed">
                  Sau khi xóa, hồ sơ dị ứng, món yêu thích và nhật ký ăn uống của bạn sẽ bị xóa vĩnh viễn.
                </p>
                <Button
                  type="button"
                  onClick={handleDeleteAccount}
                  className="w-full sm:w-auto font-semibold gap-2 text-xs shrink-0 bg-destructive hover:bg-destructive/90 text-destructive-foreground rounded-lg h-9 px-4 cursor-pointer"
                >
                  <FontAwesomeIcon icon={faTrashCan} />
                  <span>Xóa vĩnh viễn tài khoản</span>
                </Button>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
