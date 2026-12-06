'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { toast } from '@/components/ui/toast';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faShieldHalved,
  faTrashCan,
  faCheck,
  faEyeSlash,
  faRotate,
  faUserSlash,
  faMessage,
  faUtensils,
  faClock,
  faHourglassHalf,
  faCheckCircle,
  faXmark,
  faBookOpen,
  faNewspaper,
  faPencil,
  faEye,
  faMagnifyingGlass,
  faUsers,
} from '@fortawesome/free-solid-svg-icons';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { useConfirm } from '@/context/ConfirmContext';
import { useAuth } from '@/context/AuthContext';
import { communityApi, moderationApi } from '@/api';
import type { PostStatus } from '@/api/types/community';

interface ModerationReportItem {
  id: number;
  reporter_id: number;
  reporter_name: string | null;
  target_type: 'POST' | 'COMMENT';
  target_id: number;
  reason: string;
  description: string | null;
  status: 'PENDING' | 'RESOLVED' | 'DISMISSED';
  created_at: string;
  target_title_preview: string | null;
  target_post_id?: number | null;
  total_reports_for_target: number;
}

interface PendingPostItem {
  id: number;
  topic_id: number;
  author_id: number;
  title: string;
  story: string | null;
  servings: number;
  cook_time: string | null;
  ingredients: string[];
  steps: { step?: number; text: string; image?: string | null; image_url?: string }[];
  status: string;
  created_at: string;
  author_name: string | null;
  author_avatar: string | null;
  topic_title: string | null;
}

/** Danh tính người kiểm duyệt lấy từ token ở server; component không cần nhận id. */
type ModerationManagerProps = Record<string, never>;

export const ModerationManager: React.FC<ModerationManagerProps> = () => {
  const { confirm } = useConfirm();
  const { isAdmin } = useAuth();
  // Main view tab: 'ALL_POSTS' (Quản lý bài viết), 'PENDING_POSTS' (Món chờ duyệt), 'REPORTS' (Báo cáo vi phạm)
  const [subTab, setSubTab] = useState<'ALL_POSTS' | 'PENDING_POSTS' | 'REPORTS'>('ALL_POSTS');

  // All Posts management state
  const [allPosts, setAllPosts] = useState<PendingPostItem[]>([]);
  const [allPostsTotal, setAllPostsTotal] = useState<number>(0);
  const [loadingAllPosts, setLoadingAllPosts] = useState(true);
  const [postStatusFilter, setPostStatusFilter] = useState<PostStatus | 'ALL'>('ALL');
  const [postSearch, setPostSearch] = useState('');
  const [topics, setTopics] = useState<{ id: number; title: string }[]>([]);

  // Edit Post modal state
  const [editingPost, setEditingPost] = useState<PendingPostItem | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editTopicId, setEditTopicId] = useState<number>(1);
  const [editServings, setEditServings] = useState<number>(4);
  const [editCookTime, setEditCookTime] = useState('');
  const [editStory, setEditStory] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);

  // Pending Posts state
  const [pendingPosts, setPendingPosts] = useState<PendingPostItem[]>([]);
  const [loadingPosts, setLoadingPosts] = useState(true);
  const [processingPostId, setProcessingPostId] = useState<number | null>(null);

  // Reports state
  const [reports, setReports] = useState<ModerationReportItem[]>([]);
  const [loadingReports, setLoadingReports] = useState(true);
  const [filterType, setFilterType] = useState<'ALL' | 'POST' | 'COMMENT'>('ALL');
  const [processingReportId, setProcessingReportId] = useState<number | null>(null);

  // Fetch All Community Posts
  const fetchAllPosts = useCallback(async () => {
    try {
      setLoadingAllPosts(true);
      const data = await moderationApi.posts(postStatusFilter, 1, 50, postSearch.trim() || undefined);
      setAllPosts((data.data || []) as unknown as PendingPostItem[]);
      setAllPostsTotal(data.total ?? (data.data?.length || 0));
    } catch (e) {
      console.error('Failed to load community posts:', e);
      toast.error('Lỗi khi tải danh sách bài viết cộng đồng');
    } finally {
      setLoadingAllPosts(false);
    }
  }, [postStatusFilter, postSearch]);

  // Fetch Pending Posts
  const fetchPendingPosts = useCallback(async () => {
    try {
      setLoadingPosts(true);
      const data = await moderationApi.posts('PENDING');
      setPendingPosts((data.data || []) as unknown as PendingPostItem[]);
    } catch (e) {
      console.error('Failed to load pending posts:', e);
      toast.error('Lỗi khi tải danh sách món chờ duyệt');
    } finally {
      setLoadingPosts(false);
    }
  }, []);

  // Fetch Reports
  const fetchReports = useCallback(async () => {
    try {
      setLoadingReports(true);
      const data = await moderationApi.queue('PENDING');
      setReports((data.data || []) as ModerationReportItem[]);
    } catch (e) {
      console.error('Failed to load moderation queue:', e);
      toast.error('Lỗi khi tải hàng đợi báo cáo');
    } finally {
      setLoadingReports(false);
    }
  }, []);

  useEffect(() => {
    fetchPendingPosts();
    fetchReports();
    communityApi
      .listTopics()
      .then((res) => setTopics(res.data || []))
      .catch(() => {});
  }, [fetchPendingPosts, fetchReports]);

  useEffect(() => {
    const t = setTimeout(() => {
      fetchAllPosts();
    }, 250);
    return () => clearTimeout(t);
  }, [fetchAllPosts]);

  const openEditModal = (post: PendingPostItem) => {
    setEditingPost(post);
    setEditTitle(post.title);
    setEditTopicId(post.topic_id || topics[0]?.id || 1);
    setEditServings(post.servings || 2);
    setEditCookTime(post.cook_time || '');
    setEditStory(post.story || '');
  };

  const handleSaveEditPost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPost) return;
    if (!editTitle.trim()) {
      toast.error('Vui lòng nhập tiêu đề bài viết');
      return;
    }

    try {
      setSavingEdit(true);
      const res = await moderationApi.updatePost(editingPost.id, {
        title: editTitle.trim(),
        topic_id: editTopicId,
        servings: editServings || 2,
        cook_time: editCookTime.trim() || null,
        story: editStory.trim() || null,
      });
      toast.success(res.message || 'Đã cập nhật bài viết thành công.');
      setEditingPost(null);
      fetchAllPosts();
      fetchPendingPosts();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Lỗi khi cập nhật bài viết');
    } finally {
      setSavingEdit(false);
    }
  };

  const handleManagePostAction = async (post: PendingPostItem, action: 'HIDE' | 'PUBLISH' | 'DELETE') => {
    const configMap = {
      HIDE: {
        title: 'Ẩn bài viết',
        description: `Ẩn bài "${post.title}" khỏi trang Cộng đồng?`,
        confirmText: 'Ẩn bài',
        variant: 'default' as const,
      },
      PUBLISH: {
        title: 'Hiển thị lại bài viết',
        description: `Công khai lại bài "${post.title}" lên Cộng đồng?`,
        confirmText: 'Hiển thị',
        variant: 'default' as const,
      },
      DELETE: {
        title: 'Xóa bài viết',
        description: `Bạn có chắc chắn muốn xóa vĩnh viễn bài "${post.title}"? Thao tác này không thể hoàn tác.`,
        confirmText: 'Xóa',
        variant: 'destructive' as const,
      },
    };
    const ok = await confirm(configMap[action]);
    if (!ok) return;

    try {
      setProcessingPostId(post.id);
      if (action === 'HIDE') {
        const res = await moderationApi.hidePost(post.id);
        toast.success(res.message || 'Đã ẩn bài viết.');
      } else if (action === 'PUBLISH') {
        const res = await moderationApi.approve(post.id);
        toast.success(res.message || 'Đã công khai bài viết.');
      } else {
        const res = await communityApi.deletePost(post.id);
        toast.success(res.message || 'Đã xóa bài viết.');
      }
      fetchAllPosts();
      fetchPendingPosts();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Lỗi thao tác bài viết');
    } finally {
      setProcessingPostId(null);
    }
  };

  // Handle Approve / Reject post
  const handlePostAction = async (postId: number, action: 'APPROVE' | 'REJECT') => {
    const isApprove = action === 'APPROVE';
    const ok = await confirm({
      title: isApprove ? 'Duyệt món lên cộng đồng' : 'Từ chối món ăn',
      description: isApprove
        ? 'Phê duyệt món ăn này để hiển thị công khai trên Cộng đồng Bếp Việt?'
        : 'Bạn có chắc chắn muốn từ chối và loại bỏ món ăn này?',
      confirmText: isApprove ? 'Duyệt Món' : 'Từ chối',
      variant: isApprove ? 'default' : 'destructive',
    });

    if (!ok) return;

    const reason = isApprove
      ? undefined
      : window.prompt('Lý do từ chối (tác giả sẽ thấy lý do này, có thể bỏ trống):')?.trim() || undefined;

    try {
      setProcessingPostId(postId);
      // [Thuyết trình slide 8, 9] Nút Duyệt / Từ chối của ADMIN trên trang kiểm duyệt
      const data = isApprove ? await moderationApi.approve(postId) : await moderationApi.reject(postId, reason);
      toast.success(data.message || (isApprove ? 'Đã duyệt món thành công' : 'Đã từ chối'));
      setPendingPosts((prev) => prev.filter((p) => p.id !== postId));
      fetchAllPosts();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Lỗi thao tác');
      // Bài có thể đã được người khác xử lý: tải lại danh sách cho chính xác.
      fetchPendingPosts();
    } finally {
      setProcessingPostId(null);
    }
  };

  // Handle Report Action
  const handleReportAction = async (
    reportId: number,
    action: 'DELETE_TARGET' | 'BAN_USER' | 'DISMISS' | 'RESOLVE'
  ) => {
    let title = 'Xử lý báo cáo';
    let confirmMsg = 'Xác nhận xử lý báo cáo này?';
    let variant: 'destructive' | 'default' = 'default';
    let confirmText = 'Xác nhận';

    if (action === 'DELETE_TARGET') {
      title = 'Xóa nội dung vi phạm';
      confirmMsg = 'Bạn có chắc chắn muốn xóa/ẩn vĩnh viễn nội dung vi phạm này?';
      variant = 'destructive';
      confirmText = 'Xóa nội dung';
    } else if (action === 'BAN_USER') {
      title = 'Khóa tài khoản vi phạm';
      confirmMsg = 'Bạn có chắc chắn muốn KHÓA TÀI KHOẢN tác giả vi phạm và xóa vĩnh viễn nội dung?';
      variant = 'destructive';
      confirmText = 'Khóa tài khoản';
    } else if (action === 'DISMISS') {
      title = 'Bỏ qua báo cáo';
      confirmMsg = 'Bỏ qua báo cáo này (coi như nội dung hợp lệ không vi phạm)?';
      confirmText = 'Bỏ qua';
    }

    const ok = await confirm({
      title,
      description: confirmMsg,
      variant,
      confirmText,
    });

    if (!ok) return;

    try {
      setProcessingReportId(reportId);
      const data = await moderationApi.resolve(reportId, action);
      toast.success(data.message || 'Xử lý thành công');
      // Xác nhận vi phạm sẽ đóng mọi báo cáo cùng nội dung: tải lại hàng đợi và danh sách bài viết.
      fetchReports();
      fetchAllPosts();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Lỗi xử lý báo cáo');
    } finally {
      setProcessingReportId(null);
    }
  };

  const filteredReports = reports.filter((r) => {
    if (filterType === 'POST') return r.target_type === 'POST';
    if (filterType === 'COMMENT') return r.target_type === 'COMMENT';
    return true;
  });

  const isAnyLoading = loadingAllPosts || loadingPosts || loadingReports;

  return (
    <div className="space-y-5">
      {/* Unified Editorial Control Surface (Subtabs + Refresh + Contextual Filters) */}
      <div className="bg-card rounded-xl border border-border overflow-hidden">
        {/* Top Row: Segmented Subtabs + Icon-Only Refresh */}
        <div className="flex flex-wrap items-center justify-between gap-3 p-3 sm:p-3.5">
          <div className="inline-flex flex-wrap items-center gap-1 p-1 rounded-lg bg-muted/70 border border-border/80">
            <button
              type="button"
              onClick={() => setSubTab('ALL_POSTS')}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-all cursor-pointer inline-flex items-center gap-2 ${
                subTab === 'ALL_POSTS'
                  ? 'bg-card text-foreground shadow-2xs border border-border/70'
                  : 'text-muted-foreground hover:text-foreground border border-transparent'
              }`}
            >
              <FontAwesomeIcon icon={faNewspaper} className={`text-[11px] ${subTab === 'ALL_POSTS' ? 'text-primary' : ''}`} />
              <span>Quản lý bài viết</span>
              <span className="text-[11px] font-semibold text-muted-foreground tabular-nums">
                {allPostsTotal}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setSubTab('PENDING_POSTS')}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-all cursor-pointer inline-flex items-center gap-2 ${
                subTab === 'PENDING_POSTS'
                  ? 'bg-card text-foreground shadow-2xs border border-border/70'
                  : 'text-muted-foreground hover:text-foreground border border-transparent'
              }`}
            >
              <FontAwesomeIcon icon={faHourglassHalf} className={`text-[11px] ${subTab === 'PENDING_POSTS' ? 'text-amber-500' : ''}`} />
              <span>Món chờ duyệt</span>
              <span
                className={`text-[11px] font-semibold tabular-nums ${
                  pendingPosts.length > 0 ? 'text-amber-500' : 'text-muted-foreground'
                }`}
              >
                {pendingPosts.length}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setSubTab('REPORTS')}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-all cursor-pointer inline-flex items-center gap-2 ${
                subTab === 'REPORTS'
                  ? 'bg-card text-foreground shadow-2xs border border-border/70'
                  : 'text-muted-foreground hover:text-foreground border border-transparent'
              }`}
            >
              <FontAwesomeIcon icon={faShieldHalved} className={`text-[11px] ${subTab === 'REPORTS' ? 'text-destructive' : ''}`} />
              <span>Báo cáo vi phạm</span>
              <span
                className={`text-[11px] font-semibold tabular-nums ${
                  reports.length > 0 ? 'text-destructive' : 'text-muted-foreground'
                }`}
              >
                {reports.length}
              </span>
            </button>
          </div>

          <Button
            type="button"
            onClick={() => {
              fetchAllPosts();
              fetchPendingPosts();
              fetchReports();
            }}
            disabled={isAnyLoading}
            variant="outline"
            size="icon"
            title="Làm mới"
            aria-label="Làm mới"
            className="size-9 rounded-lg border-border shrink-0 cursor-pointer"
          >
            <FontAwesomeIcon icon={faRotate} className={`text-xs ${isAnyLoading ? 'animate-spin' : ''}`} />
          </Button>
        </div>

        {/* Second Row: Contextual Search & Filter Bar (only when needed) */}
        {subTab === 'ALL_POSTS' && (
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 px-3 sm:px-3.5 py-3 border-t border-border/80 bg-muted/20">
            <div className="relative flex-1 max-w-md">
              <FontAwesomeIcon
                icon={faMagnifyingGlass}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground text-xs"
              />
              <Input
                type="text"
                placeholder="Tìm theo tiêu đề hoặc nội dung bài viết..."
                value={postSearch}
                onChange={(e) => setPostSearch(e.target.value)}
                className="pl-9 h-9 text-xs sm:text-sm"
              />
            </div>

            <div className="inline-flex flex-wrap items-center gap-1 p-1 rounded-lg bg-background border border-border self-start sm:self-auto">
              {(
                [
                  { id: 'ALL', label: 'Tất cả' },
                  { id: 'PUBLISHED', label: 'Đang hiển thị' },
                  { id: 'HIDDEN', label: 'Đang ẩn' },
                ] as const
              ).map((st) => (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => setPostStatusFilter(st.id)}
                  className={`px-3 py-1 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                    postStatusFilter === st.id
                      ? 'bg-primary text-primary-foreground'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  {st.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {subTab === 'REPORTS' && (
          <div className="flex flex-wrap items-center justify-between gap-2 px-3 sm:px-3.5 py-3 border-t border-border/80 bg-muted/20">
            <span className="text-xs font-medium text-muted-foreground">Lọc loại báo cáo</span>
            <div className="inline-flex flex-wrap items-center gap-1 p-1 rounded-lg bg-background border border-border">
              {(
                [
                  { id: 'ALL', label: `Tất cả (${reports.length})` },
                  { id: 'POST', label: `Công thức (${reports.filter((r) => r.target_type === 'POST').length})` },
                  { id: 'COMMENT', label: `Bình luận (${reports.filter((r) => r.target_type === 'COMMENT').length})` },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setFilterType(f.id)}
                  className={`px-3 py-1 rounded-md text-xs font-semibold transition-colors cursor-pointer tabular-nums ${
                    filterType === f.id
                      ? 'bg-primary text-primary-foreground'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* ================= VIEW 0: ALL COMMUNITY POSTS MANAGEMENT ================= */}
      {subTab === 'ALL_POSTS' && (
        <div className="space-y-3">
          {loadingAllPosts ? (
            <div className="space-y-3">
              {Array.from({ length: 3 }).map((_, idx) => (
                <div key={idx} className="p-4 sm:p-5 rounded-xl bg-card border border-border space-y-3">
                  <Skeleton className="h-4 w-48" />
                  <Skeleton className="h-5 w-2/3" />
                  <Skeleton className="h-4 w-full" />
                </div>
              ))}
            </div>
          ) : allPosts.length === 0 ? (
            <div className="text-center py-14 p-8 rounded-xl bg-card border border-dashed border-border text-muted-foreground text-xs space-y-2">
              <FontAwesomeIcon icon={faNewspaper} className="text-2xl text-muted-foreground/40 mb-2 block mx-auto" />
              <p className="font-semibold text-sm text-foreground">Không tìm thấy bài viết nào</p>
              <p>Thử đổi bộ lọc trạng thái hoặc từ khóa tìm kiếm.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {allPosts.map((post) => {
                const isProcessing = processingPostId === post.id;
                const firstStepWithImage = post.steps?.find((s) => s.image || s.image_url);
                const statusMeta =
                  post.status === 'PUBLISHED'
                    ? { text: 'Đang hiển thị', dot: 'bg-emerald-500', cls: 'text-emerald-600 dark:text-emerald-400' }
                    : post.status === 'HIDDEN'
                    ? { text: 'Đang ẩn', dot: 'bg-amber-500', cls: 'text-amber-600 dark:text-amber-400' }
                    : post.status === 'DELETED'
                    ? { text: 'Đã xóa', dot: 'bg-destructive', cls: 'text-destructive' }
                    : { text: 'Chờ duyệt', dot: 'bg-amber-500', cls: 'text-amber-600 dark:text-amber-400' };

                return (
                  <article
                    key={post.id}
                    className="p-4 sm:p-5 rounded-xl bg-card border border-border hover:border-foreground/20 transition-colors space-y-4"
                  >
                    <div className="flex flex-col sm:flex-row items-start justify-between gap-4">
                      <div className="space-y-2 flex-1 min-w-0">
                        {/* Clean Status + Topic + Date Row (no heavy pill stack) */}
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs tabular-nums">
                          <span className={`inline-flex items-center gap-1.5 font-semibold ${statusMeta.cls}`}>
                            <span className={`size-2 rounded-full ${statusMeta.dot}`} />
                            <span>{statusMeta.text}</span>
                          </span>
                          {post.topic_title && (
                            <>
                              <span className="text-border">·</span>
                              <span className="font-medium text-primary">{post.topic_title}</span>
                            </>
                          )}
                          <span className="text-border">·</span>
                          <span className="text-muted-foreground">
                            {new Date(post.created_at).toLocaleString('vi-VN')}
                          </span>
                        </div>

                        <h3 className="font-heading text-lg font-semibold text-foreground leading-snug line-clamp-1">
                          {post.title}
                        </h3>

                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-foreground/85 tabular-nums">
                          <span className="text-muted-foreground">
                            Tác giả: <strong className="font-semibold text-foreground">{post.author_name || 'Thành viên'}</strong>
                          </span>
                          <span className="inline-flex items-center gap-1.5 font-medium">
                            <FontAwesomeIcon icon={faUsers} className="text-[11px] text-sky-500" />
                            <span>{post.servings} người</span>
                          </span>
                          <span className="inline-flex items-center gap-1.5 font-medium">
                            <FontAwesomeIcon icon={faClock} className="text-[11px] text-amber-500" />
                            <span>{post.cook_time || '30 phút'}</span>
                          </span>
                        </div>

                        {post.story && (
                          <p className="text-xs sm:text-sm text-muted-foreground line-clamp-2 leading-relaxed">
                            {post.story}
                          </p>
                        )}
                      </div>

                      {firstStepWithImage && (
                        <img
                          src={firstStepWithImage.image || firstStepWithImage.image_url}
                          alt={post.title}
                          className="w-full sm:w-24 h-40 sm:h-24 rounded-xl object-cover border border-border shrink-0"
                        />
                      )}
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-border/80">
                      <Link href={`/cong-dong/bai-viet/${post.id}`} target="_blank">
                        <Button size="sm" variant="ghost" className="h-8 px-2.5 text-xs font-semibold text-foreground hover:text-primary rounded-lg gap-1.5 cursor-pointer">
                          <FontAwesomeIcon icon={faBookOpen} className="text-[11px]" />
                          <span>Xem bài</span>
                        </Button>
                      </Link>

                      <div className="flex flex-wrap items-center gap-2">
                        {post.status !== 'DELETED' && (
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={isProcessing}
                            onClick={() => openEditModal(post)}
                            className="h-8 px-3 text-xs font-medium rounded-lg gap-1.5 cursor-pointer"
                          >
                            <FontAwesomeIcon icon={faPencil} className="text-[11px]" />
                            <span>Sửa</span>
                          </Button>
                        )}

                        {post.status === 'PUBLISHED' && (
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={isProcessing}
                            onClick={() => handleManagePostAction(post, 'HIDE')}
                            className="h-8 px-3 text-xs font-medium rounded-lg gap-1.5 text-amber-600 dark:text-amber-400 border-amber-500/30 hover:bg-amber-500/10 cursor-pointer"
                          >
                            <FontAwesomeIcon icon={faEyeSlash} className="text-[11px]" />
                            <span>Ẩn bài</span>
                          </Button>
                        )}

                        {(post.status === 'HIDDEN' || post.status === 'PENDING') && (
                          <Button
                            size="sm"
                            disabled={isProcessing}
                            onClick={() => handleManagePostAction(post, 'PUBLISH')}
                            className="h-8 px-3 text-xs font-semibold rounded-lg gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer"
                          >
                            <FontAwesomeIcon icon={faEye} className="text-[11px]" />
                            <span>Hiện lại</span>
                          </Button>
                        )}

                        <Button
                          size="sm"
                          variant="outline"
                          disabled={isProcessing}
                          onClick={() => handleManagePostAction(post, 'DELETE')}
                          className="h-8 px-3 text-xs font-medium rounded-lg gap-1.5 text-destructive border-destructive/30 hover:bg-destructive/10 cursor-pointer"
                        >
                          <FontAwesomeIcon icon={faTrashCan} className="text-[11px]" />
                          <span>Xóa</span>
                        </Button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ================= VIEW 1: PENDING POSTS ================= */}
      {subTab === 'PENDING_POSTS' && (
        <div className="space-y-3">
          {loadingPosts ? (
            <div className="space-y-3">
              {Array.from({ length: 3 }).map((_, idx) => (
                <div key={idx} className="p-4 sm:p-5 rounded-xl bg-card border border-border space-y-3">
                  <Skeleton className="h-4 w-48" />
                  <Skeleton className="h-5 w-2/3" />
                  <Skeleton className="h-4 w-full" />
                </div>
              ))}
            </div>
          ) : pendingPosts.length === 0 ? (
            <div className="text-center py-14 p-8 rounded-xl bg-card border border-dashed border-border text-muted-foreground text-xs space-y-2">
              <FontAwesomeIcon icon={faCheckCircle} className="text-2xl text-emerald-500 mb-2 block mx-auto" />
              <p className="font-semibold text-sm text-foreground">Không có món ăn nào đang chờ duyệt</p>
              <p>Tất cả công thức đăng từ cộng đồng đã được kiểm duyệt hoàn tất.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {pendingPosts.map((post) => {
                const isProcessing = processingPostId === post.id;
                const firstStepWithImage = post.steps?.find((s) => s.image || s.image_url);

                return (
                  <article
                    key={post.id}
                    className="p-4 sm:p-5 rounded-xl bg-card border border-border hover:border-foreground/20 transition-colors space-y-4"
                  >
                    <div className="flex flex-col sm:flex-row items-start justify-between gap-4">
                      <div className="space-y-2 flex-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs tabular-nums">
                          <span className="inline-flex items-center gap-1.5 font-semibold text-amber-600 dark:text-amber-400">
                            <span className="size-2 rounded-full bg-amber-500" />
                            <span>Chờ duyệt</span>
                          </span>
                          {post.topic_title && (
                            <>
                              <span className="text-border">·</span>
                              <span className="font-medium text-primary">{post.topic_title}</span>
                            </>
                          )}
                          <span className="text-border">·</span>
                          <span className="text-muted-foreground">
                            {new Date(post.created_at).toLocaleString('vi-VN')}
                          </span>
                        </div>

                        <h3 className="font-heading text-lg font-semibold text-foreground leading-snug">
                          {post.title}
                        </h3>

                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-foreground/85 tabular-nums">
                          <span className="text-muted-foreground">
                            Người gửi: <strong className="font-semibold text-foreground">{post.author_name || 'Thành viên'}</strong>
                          </span>
                          <span className="inline-flex items-center gap-1.5 font-medium">
                            <FontAwesomeIcon icon={faUsers} className="text-[11px] text-sky-500" />
                            <span>{post.servings} người</span>
                          </span>
                          <span className="inline-flex items-center gap-1.5 font-medium">
                            <FontAwesomeIcon icon={faClock} className="text-[11px] text-amber-500" />
                            <span>{post.cook_time || '30 phút'}</span>
                          </span>
                        </div>

                        {post.story && (
                          <p className="text-xs sm:text-sm text-muted-foreground italic border-l-2 border-border pl-3 py-0.5 line-clamp-2">
                            “{post.story}”
                          </p>
                        )}

                        {post.ingredients && post.ingredients.length > 0 && (
                          <p className="text-xs text-muted-foreground line-clamp-1">
                            <strong className="text-foreground font-medium">Nguyên liệu:</strong>{' '}
                            {post.ingredients.slice(0, 5).join(', ')}
                            {post.ingredients.length > 5 ? ` (+${post.ingredients.length - 5})` : ''}
                          </p>
                        )}
                      </div>

                      {(firstStepWithImage?.image || firstStepWithImage?.image_url) && (
                        <img
                          src={(firstStepWithImage.image || firstStepWithImage.image_url) as string}
                          alt={post.title}
                          className="w-full sm:w-24 h-40 sm:h-24 rounded-xl object-cover border border-border shrink-0"
                        />
                      )}
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-border/80">
                      <Link href={`/cong-dong/bai-viet/${post.id}`} target="_blank">
                        <Button size="sm" variant="ghost" className="h-8 px-2.5 text-xs font-semibold text-foreground hover:text-primary rounded-lg gap-1.5 cursor-pointer">
                          <FontAwesomeIcon icon={faBookOpen} className="text-[11px]" />
                          <span>Xem chi tiết</span>
                        </Button>
                      </Link>

                      <div className="flex items-center gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={isProcessing}
                          onClick={() => handlePostAction(post.id, 'REJECT')}
                          className="h-8 px-3 text-xs font-medium rounded-lg text-destructive hover:bg-destructive/10 border-destructive/30 gap-1.5 cursor-pointer"
                        >
                          <FontAwesomeIcon icon={faXmark} className="text-[11px]" />
                          <span>Từ chối</span>
                        </Button>

                        <Button
                          size="sm"
                          disabled={isProcessing}
                          onClick={() => handlePostAction(post.id, 'APPROVE')}
                          className="h-8 px-3.5 text-xs font-semibold rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white gap-1.5 cursor-pointer"
                        >
                          <FontAwesomeIcon icon={faCheck} className="text-[11px]" />
                          <span>Duyệt món</span>
                        </Button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ================= VIEW 2: REPORTS QUEUE ================= */}
      {subTab === 'REPORTS' && (
        <div className="space-y-3">
          {loadingReports ? (
            <div className="space-y-3">
              {Array.from({ length: 3 }).map((_, idx) => (
                <div key={idx} className="p-4 sm:p-5 rounded-xl bg-card border border-border space-y-3">
                  <Skeleton className="h-4 w-48" />
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-4 w-2/3" />
                </div>
              ))}
            </div>
          ) : filteredReports.length === 0 ? (
            <div className="text-center py-14 p-8 rounded-xl bg-card border border-dashed border-border text-muted-foreground text-xs space-y-2">
              <FontAwesomeIcon icon={faCheckCircle} className="text-2xl text-emerald-500 mb-2 block mx-auto" />
              <p className="font-semibold text-sm text-foreground">Không có báo cáo vi phạm nào đang chờ xử lý</p>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredReports.map((report) => {
                const isAutoHidden = report.total_reports_for_target >= 3;
                const isProcessing = processingReportId === report.id;

                return (
                  <article
                    key={report.id}
                    className={`p-4 sm:p-5 rounded-xl border transition-colors space-y-3.5 ${
                      isAutoHidden
                        ? 'bg-destructive/[0.04] border-destructive/35'
                        : 'bg-card border-border hover:border-foreground/20'
                    }`}
                  >
                    <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
                      <div className="space-y-2 flex-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs tabular-nums">
                          <span className="inline-flex items-center gap-1.5 font-semibold text-foreground">
                            <FontAwesomeIcon
                              icon={report.target_type === 'POST' ? faUtensils : faMessage}
                              className="text-[11px] text-primary"
                            />
                            <span>{report.target_type === 'POST' ? 'Công thức món' : 'Bình luận / Ảnh thành phẩm'}</span>
                          </span>
                          <span className="text-border">·</span>
                          <span className="font-semibold text-destructive">Lý do: {report.reason}</span>
                          {isAutoHidden && (
                            <>
                              <span className="text-border">·</span>
                              <span className="inline-flex items-center gap-1 font-semibold text-destructive">
                                <FontAwesomeIcon icon={faEyeSlash} className="text-[11px]" />
                                <span>Tự động ẩn ({report.total_reports_for_target} lượt)</span>
                              </span>
                            </>
                          )}
                          <span className="text-border">·</span>
                          <span className="text-muted-foreground">
                            {new Date(report.created_at).toLocaleString('vi-VN')}
                          </span>
                        </div>

                        <div className="border-l-2 border-primary/60 pl-3 py-0.5 space-y-0.5">
                          <span className="text-[11px] text-muted-foreground block">Nội dung bị báo cáo</span>
                          <p className="text-sm font-semibold text-foreground line-clamp-2">
                            {report.target_title_preview || 'Nội dung không còn tồn tại hoặc chưa rõ'}
                          </p>
                        </div>

                        <div className="text-xs text-muted-foreground">
                          Người báo cáo:{' '}
                          <strong className="font-medium text-foreground">
                            {report.reporter_name || 'Ẩn danh'}
                          </strong>
                          {report.description && (
                            <span className="italic block mt-0.5">“{report.description}”</span>
                          )}
                        </div>
                      </div>

                      <div className="flex flex-wrap lg:flex-nowrap items-center gap-2 shrink-0 w-full lg:w-auto justify-end pt-3 lg:pt-0 border-t lg:border-t-0 border-border/80">
                        {(report.target_post_id ?? (report.target_type === 'POST' ? report.target_id : null)) && (
                          <Link
                            href={`/cong-dong/bai-viet/${report.target_post_id ?? report.target_id}`}
                            target="_blank"
                          >
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              className="h-8 px-3 text-xs font-medium rounded-lg gap-1.5 cursor-pointer"
                              title="Mở trang bài viết để xem nội dung bị báo cáo"
                            >
                              <FontAwesomeIcon icon={faEye} className="text-[11px] text-primary" />
                              <span>Xem nội dung</span>
                            </Button>
                          </Link>
                        )}

                        <Button
                          size="sm"
                          variant="outline"
                          disabled={isProcessing}
                          onClick={() => handleReportAction(report.id, 'DISMISS')}
                          className="h-8 px-3 text-xs font-medium rounded-lg cursor-pointer"
                          title="Báo cáo sai - Bỏ qua"
                        >
                          Bỏ qua
                        </Button>

                        <Button
                          size="sm"
                          variant="outline"
                          disabled={isProcessing}
                          onClick={() => handleReportAction(report.id, 'DELETE_TARGET')}
                          className="h-8 px-3 text-xs font-medium rounded-lg text-destructive hover:bg-destructive/10 border-destructive/30 cursor-pointer gap-1.5"
                        >
                          <FontAwesomeIcon icon={faTrashCan} className="text-[11px]" />
                          <span>Xóa nội dung</span>
                        </Button>

                        {isAdmin && (
                          <Button
                            size="sm"
                            disabled={isProcessing}
                            onClick={() => handleReportAction(report.id, 'BAN_USER')}
                            className="h-8 px-3 text-xs font-semibold rounded-lg bg-destructive text-destructive-foreground hover:bg-destructive/90 cursor-pointer gap-1.5"
                          >
                            <FontAwesomeIcon icon={faUserSlash} className="text-[11px]" />
                            <span>Khóa tài khoản</span>
                          </Button>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Edit Post Dialog */}
      <Dialog open={Boolean(editingPost)} onOpenChange={(open) => !open && setEditingPost(null)}>
        <DialogContent className="max-w-lg rounded-3xl">
          <DialogHeader>
            <DialogTitle className="text-lg font-black">Chỉnh Sửa Bài Viết Cộng Đồng</DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              Cập nhật tiêu đề, chủ đề, khẩu phần, thời gian nấu hoặc mô tả câu chuyện món ăn.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSaveEditPost} className="space-y-4 pt-2">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-foreground">Tiêu đề (*)</label>
              <Input
                required
                value={editTitle}
                onChange={(e) => setEditTitle(e.target.value)}
                className="text-xs"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-foreground">Chủ đề</label>
                <Select
                  value={String(editTopicId)}
                  onValueChange={(val) => {
                    if (val) setEditTopicId(Number(val));
                  }}
                >
                  <SelectTrigger className="w-full h-9 rounded-lg bg-background border-input text-xs font-medium">
                    <SelectValue placeholder="Chọn chủ đề">
                      {topics.find((t) => t.id === editTopicId)?.title || 'Chọn chủ đề'}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent alignItemWithTrigger={false}>
                    {topics.map((t) => (
                      <SelectItem key={t.id} value={String(t.id)}>
                        {t.title}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-foreground">Khẩu phần</label>
                <Input
                  type="number"
                  min={1}
                  max={50}
                  value={editServings}
                  onChange={(e) => setEditServings(Number(e.target.value))}
                  className="h-9 text-xs"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-foreground">Thời gian nấu</label>
                <Input
                  value={editCookTime}
                  onChange={(e) => setEditCookTime(e.target.value)}
                  placeholder="VD: 30 phút"
                  className="h-9 text-xs"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-foreground">Câu chuyện / Mô tả</label>
              <textarea
                rows={3}
                value={editStory}
                onChange={(e) => setEditStory(e.target.value)}
                className="w-full rounded-xl border border-input bg-background p-2.5 text-xs focus:outline-none focus:ring-1 focus:ring-primary resize-none"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" size="sm" onClick={() => setEditingPost(null)} disabled={savingEdit}>
                Hủy
              </Button>
              <Button type="submit" size="sm" disabled={savingEdit} className="font-bold">
                {savingEdit ? 'Đang lưu...' : 'Lưu Thay Đổi'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};
