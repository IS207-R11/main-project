'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { toast } from 'react-toastify';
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
} from '@fortawesome/free-solid-svg-icons';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { useConfirm } from '@/context/ConfirmContext';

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
  steps: { step: number; text: string; image_url?: string }[];
  status: string;
  created_at: string;
  author_name: string | null;
  author_avatar: string | null;
  topic_title: string | null;
}

interface ModerationManagerProps {
  adminId?: number;
}

export const ModerationManager: React.FC<ModerationManagerProps> = ({ adminId = 1 }) => {
  const { confirm } = useConfirm();
  // Main view tab: 'PENDING_POSTS' (Chờ duyệt món mới) vs 'REPORTS' (Báo cáo vi phạm)
  const [subTab, setSubTab] = useState<'PENDING_POSTS' | 'REPORTS'>('PENDING_POSTS');

  // Pending Posts state
  const [pendingPosts, setPendingPosts] = useState<PendingPostItem[]>([]);
  const [loadingPosts, setLoadingPosts] = useState(true);
  const [processingPostId, setProcessingPostId] = useState<number | null>(null);

  // Reports state
  const [reports, setReports] = useState<ModerationReportItem[]>([]);
  const [loadingReports, setLoadingReports] = useState(true);
  const [filterType, setFilterType] = useState<'ALL' | 'POST' | 'COMMENT'>('ALL');
  const [processingReportId, setProcessingReportId] = useState<number | null>(null);

  // Fetch Pending Posts
  const fetchPendingPosts = useCallback(async () => {
    try {
      setLoadingPosts(true);
      const res = await fetch('/api/moderation/posts?status=PENDING');
      const data = await res.json();
      if (data.status === 'success') {
        setPendingPosts(data.data || []);
      }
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
      const res = await fetch('/api/moderation/queue');
      const data = await res.json();
      if (data.status === 'success') {
        setReports(data.data || []);
      }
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
  }, [fetchPendingPosts, fetchReports]);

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

    try {
      setProcessingPostId(postId);
      const res = await fetch('/api/moderation/posts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          post_id: postId,
          action,
          admin_id: adminId,
        }),
      });

      const data = await res.json();
      if (data.status === 'success') {
        toast.success(data.message || (isApprove ? 'Đã duyệt món thành công' : 'Đã từ chối'));
        setPendingPosts((prev) => prev.filter((p) => p.id !== postId));
      } else {
        toast.error(data.message || 'Lỗi thao tác');
      }
    } catch {
      toast.error('Lỗi kết nối máy chủ');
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
      const res = await fetch('/api/moderation/queue', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          report_id: reportId,
          admin_id: adminId,
          action,
        }),
      });

      const data = await res.json();
      if (data.status === 'success') {
        toast.success(data.message || 'Xử lý thành công');
        setReports((prev) => prev.filter((r) => r.id !== reportId));
      } else {
        toast.error(data.message || 'Lỗi xử lý báo cáo');
      }
    } catch {
      toast.error('Lỗi kết nối máy chủ');
    } finally {
      setProcessingReportId(null);
    }
  };

  const filteredReports = reports.filter((r) => {
    if (filterType === 'POST') return r.target_type === 'POST';
    if (filterType === 'COMMENT') return r.target_type === 'COMMENT';
    return true;
  });

  return (
    <div className="space-y-6">
      {/* Moderation Policy Notice */}
      <div className="bg-amber-500/10 border border-amber-500/20 rounded-2xl p-4 flex items-start gap-3 text-xs text-amber-900 dark:text-amber-200">
        <FontAwesomeIcon icon={faShieldHalved} className="text-amber-600 text-base mt-0.5 shrink-0" />
        <div className="space-y-1">
          <p className="font-bold">Quy chuẩn Kiểm Duyệt Cộng Đồng Bếp Việt</p>
          <p className="leading-relaxed text-muted-foreground">
            Mọi món ăn mới do thành viên đăng tải sẽ ở trạng thái <strong>Chờ duyệt (PENDING)</strong> cho đến khi Quản trị viên thẩm định và bấm <strong>Duyệt món (Accept)</strong>. Ngoài ra, hệ thống tự động ẩn nội dung bị từ 3 báo cáo trở lên.
          </p>
        </div>
      </div>

      {/* Main SubTab Switcher */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-card p-3 rounded-2xl border border-border">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setSubTab('PENDING_POSTS')}
            className={`px-4 py-2 rounded-xl text-xs font-black transition-all cursor-pointer flex items-center gap-2 ${
              subTab === 'PENDING_POSTS'
                ? 'bg-primary text-primary-foreground shadow-sm'
                : 'bg-muted hover:bg-muted/80 text-foreground'
            }`}
          >
            <FontAwesomeIcon icon={faHourglassHalf} />
            <span>Món Chờ Duyệt</span>
            <span
              className={`px-2 py-0.2 rounded-full text-[10px] font-bold ${
                subTab === 'PENDING_POSTS'
                  ? 'bg-white/20 text-white'
                  : 'bg-primary/10 text-primary'
              }`}
            >
              {pendingPosts.length}
            </span>
          </button>

          <button
            onClick={() => setSubTab('REPORTS')}
            className={`px-4 py-2 rounded-xl text-xs font-black transition-all cursor-pointer flex items-center gap-2 ${
              subTab === 'REPORTS'
                ? 'bg-primary text-primary-foreground shadow-sm'
                : 'bg-muted hover:bg-muted/80 text-foreground'
            }`}
          >
            <FontAwesomeIcon icon={faShieldHalved} />
            <span>Báo Cáo Vi Phạm</span>
            <span
              className={`px-2 py-0.2 rounded-full text-[10px] font-bold ${
                subTab === 'REPORTS'
                  ? 'bg-white/20 text-white'
                  : 'bg-destructive/15 text-destructive'
              }`}
            >
              {reports.length}
            </span>
          </button>
        </div>

        <Button
          onClick={() => {
            fetchPendingPosts();
            fetchReports();
          }}
          variant="outline"
          size="sm"
          className="font-bold text-xs"
        >
          <FontAwesomeIcon icon={faRotate} className="mr-1.5" />
          Làm mới
        </Button>
      </div>

      {/* ================= VIEW 1: PENDING POSTS ================= */}
      {subTab === 'PENDING_POSTS' && (
        <div className="space-y-4">
          {loadingPosts ? (
            <div className="space-y-3">
              {Array.from({ length: 3 }).map((_, idx) => (
                <div key={idx} className="p-4 rounded-2xl bg-card border border-border space-y-3">
                  <Skeleton className="h-5 w-48 rounded-full" />
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-4 w-2/3" />
                </div>
              ))}
            </div>
          ) : pendingPosts.length === 0 ? (
            <div className="text-center py-16 p-8 rounded-2xl bg-card border border-border text-muted-foreground text-xs space-y-2">
              <FontAwesomeIcon icon={faCheckCircle} className="text-3xl text-emerald-500 mb-2 block mx-auto" />
              <p className="font-bold text-sm text-foreground">Không có món ăn nào đang chờ duyệt!</p>
              <p>Tất cả công thức đăng từ cộng đồng đã được kiểm duyệt hoàn tất.</p>
            </div>
          ) : (
            <div className="space-y-4">
              {pendingPosts.map((post) => {
                const isProcessing = processingPostId === post.id;
                const firstStepWithImage = post.steps?.find((s) => s.image_url);

                return (
                  <div
                    key={post.id}
                    className="p-5 rounded-2xl bg-card border border-border shadow-xs hover:border-primary/40 transition-all space-y-4"
                  >
                    <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                      {/* Left: Info */}
                      <div className="space-y-2 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge className="bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30 text-[10px] font-black px-2.5 py-0.5 rounded-full">
                            <FontAwesomeIcon icon={faHourglassHalf} className="mr-1" />
                            Chờ duyệt (PENDING)
                          </Badge>

                          {post.topic_title && (
                            <Badge className="bg-primary/10 text-primary border-primary/20 text-[10px] font-bold">
                              Chủ đề: {post.topic_title}
                            </Badge>
                          )}

                          <span className="text-[11px] text-muted-foreground flex items-center gap-1">
                            <FontAwesomeIcon icon={faClock} className="text-[10px]" />
                            {new Date(post.created_at).toLocaleString('vi-VN')}
                          </span>
                        </div>

                        {/* Title & author */}
                        <div className="space-y-1">
                          <h3 className="text-base font-extrabold text-foreground hover:text-primary transition-colors">
                            {post.title}
                          </h3>
                          <div className="flex items-center gap-2 text-xs text-muted-foreground">
                            <span>
                              Người gửi: <strong className="text-foreground">{post.author_name || 'Thành viên'}</strong>
                            </span>
                            <span>• Khẩu phần: {post.servings} người</span>
                            <span>• Thời gian: {post.cook_time || '30 phút'}</span>
                          </div>
                        </div>

                        {/* Story quote */}
                        {post.story && (
                          <p className="text-xs text-muted-foreground italic line-clamp-2 bg-muted/30 p-2.5 rounded-xl border border-border/50">
                            &quot;{post.story}&quot;
                          </p>
                        )}

                        {/* Ingredients preview */}
                        {post.ingredients && post.ingredients.length > 0 && (
                          <div className="text-xs text-muted-foreground flex flex-wrap gap-1.5 pt-1">
                            <span className="font-bold text-foreground mr-1">Nguyên liệu:</span>
                            {post.ingredients.slice(0, 5).map((ing, i) => (
                              <span key={i} className="bg-muted px-2 py-0.5 rounded-md text-[11px]">
                                {ing}
                              </span>
                            ))}
                            {post.ingredients.length > 5 && (
                              <span className="text-[11px] text-muted-foreground">
                                +{post.ingredients.length - 5} nữa
                              </span>
                            )}
                          </div>
                        )}
                      </div>

                      {/* Right thumbnail preview if available */}
                      {firstStepWithImage?.image_url && (
                        <div className="shrink-0 w-24 h-24 rounded-xl overflow-hidden border border-border">
                          <img
                            src={firstStepWithImage.image_url}
                            alt={post.title}
                            className="w-full h-full object-cover"
                          />
                        </div>
                      )}
                    </div>

                    {/* Bottom Actions */}
                    <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-border">
                      <Link href={`/cong-dong/bai-viet/${post.id}`} target="_blank">
                        <Button size="sm" variant="outline" className="text-xs font-semibold h-8 gap-1.5 cursor-pointer">
                          <FontAwesomeIcon icon={faBookOpen} />
                          <span>Xem chi tiết công thức</span>
                        </Button>
                      </Link>

                      <div className="flex items-center gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={isProcessing}
                          onClick={() => handlePostAction(post.id, 'REJECT')}
                          className="text-xs font-bold text-destructive hover:bg-destructive/10 border-destructive/30 h-8 gap-1.5 cursor-pointer"
                        >
                          <FontAwesomeIcon icon={faXmark} />
                          <span>Từ chối</span>
                        </Button>

                        <Button
                          size="sm"
                          disabled={isProcessing}
                          onClick={() => handlePostAction(post.id, 'APPROVE')}
                          className="text-xs font-extrabold bg-emerald-600 hover:bg-emerald-700 text-white h-8 gap-1.5 cursor-pointer shadow-sm"
                        >
                          <FontAwesomeIcon icon={faCheck} />
                          <span>Duyệt Món (Accept)</span>
                        </Button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ================= VIEW 2: REPORTS QUEUE ================= */}
      {subTab === 'REPORTS' && (
        <div className="space-y-4">
          {/* Filter Bar */}
          <div className="flex items-center gap-2 bg-card p-3 rounded-2xl border border-border">
            <span className="text-xs font-bold text-muted-foreground mr-1">Lọc báo cáo:</span>
            <button
              onClick={() => setFilterType('ALL')}
              className={`px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                filterType === 'ALL'
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-muted hover:bg-muted/80 text-foreground'
              }`}
            >
              Tất cả ({reports.length})
            </button>
            <button
              onClick={() => setFilterType('POST')}
              className={`px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                filterType === 'POST'
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-muted hover:bg-muted/80 text-foreground'
              }`}
            >
              Công thức ({reports.filter((r) => r.target_type === 'POST').length})
            </button>
            <button
              onClick={() => setFilterType('COMMENT')}
              className={`px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                filterType === 'COMMENT'
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-muted hover:bg-muted/80 text-foreground'
              }`}
            >
              Bình luận ({reports.filter((r) => r.target_type === 'COMMENT').length})
            </button>
          </div>

          {loadingReports ? (
            <div className="space-y-3">
              {Array.from({ length: 3 }).map((_, idx) => (
                <div key={idx} className="p-4 rounded-2xl bg-card border border-border space-y-3">
                  <Skeleton className="h-5 w-48 rounded-full" />
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-4 w-2/3" />
                </div>
              ))}
            </div>
          ) : filteredReports.length === 0 ? (
            <div className="text-center py-16 p-8 rounded-2xl bg-card border border-border text-muted-foreground text-xs">
              Tuyệt vời! Không có báo cáo vi phạm nào đang chờ xử lý trong hệ thống.
            </div>
          ) : (
            <div className="space-y-4">
              {filteredReports.map((report) => {
                const isAutoHidden = report.total_reports_for_target >= 3;
                const isProcessing = processingReportId === report.id;

                return (
                  <div
                    key={report.id}
                    className={`p-5 rounded-2xl border transition-all ${
                      isAutoHidden
                        ? 'bg-destructive/5 border-destructive/30'
                        : 'bg-card border-border shadow-xs'
                    }`}
                  >
                    <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
                      {/* Info details */}
                      <div className="space-y-2 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge
                            className={`text-[10px] font-black px-2.5 py-0.5 rounded-full border ${
                              report.target_type === 'POST'
                                ? 'bg-primary/10 text-primary border-primary/20'
                                : 'bg-secondary/15 text-foreground border-secondary/30'
                            }`}
                          >
                            <FontAwesomeIcon
                              icon={report.target_type === 'POST' ? faUtensils : faMessage}
                              className="mr-1 text-[9px]"
                            />
                            {report.target_type === 'POST' ? 'Công thức Món' : 'Cooksnap / Bình luận'}
                          </Badge>

                          <Badge className="bg-destructive/15 text-destructive border-destructive/30 text-[10px] font-bold">
                            Lý do: {report.reason}
                          </Badge>

                          {isAutoHidden && (
                            <Badge className="bg-destructive text-destructive-foreground text-[10px] font-black px-2 py-0.5 animate-pulse">
                              <FontAwesomeIcon icon={faEyeSlash} className="mr-1" />
                              Đã tự động ẩn ({report.total_reports_for_target} lượt báo cáo)
                            </Badge>
                          )}

                          <span className="text-[11px] text-muted-foreground flex items-center gap-1">
                            <FontAwesomeIcon icon={faClock} className="text-[10px]" />
                            {new Date(report.created_at).toLocaleString('vi-VN')}
                          </span>
                        </div>

                        {/* Target Content Preview */}
                        <div className="p-3 rounded-xl bg-muted/40 border border-border/70 space-y-1">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground block">
                            Nội dung bị báo cáo:
                          </span>
                          <p className="text-xs font-bold text-foreground line-clamp-2">
                            {report.target_title_preview || '(Nội dung không còn tồn tại hoặc chưa rõ)'}
                          </p>
                        </div>

                        {/* Reporter note */}
                        <div className="text-xs text-muted-foreground">
                          <span className="font-semibold text-foreground">Người báo cáo: </span>
                          {report.reporter_name || 'Người dùng ẩn danh'}
                          {report.description && (
                            <span className="italic block mt-0.5">
                              &quot;Ghi chú: {report.description}&quot;
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Action Buttons */}
                      <div className="flex flex-wrap lg:flex-nowrap items-center gap-2 shrink-0 w-full lg:w-auto justify-end pt-3 lg:pt-0 border-t lg:border-t-0 border-border">
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={isProcessing}
                          onClick={() => handleReportAction(report.id, 'DISMISS')}
                          className="text-xs font-semibold h-8 cursor-pointer"
                          title="Báo cáo sai - Bỏ qua"
                        >
                          Bỏ qua
                        </Button>

                        <Button
                          size="sm"
                          variant="outline"
                          disabled={isProcessing}
                          onClick={() => handleReportAction(report.id, 'DELETE_TARGET')}
                          className="text-xs font-bold text-destructive hover:bg-destructive/10 border-destructive/30 h-8 cursor-pointer gap-1.5"
                        >
                          <FontAwesomeIcon icon={faTrashCan} />
                          <span>Xóa nội dung</span>
                        </Button>

                        <Button
                          size="sm"
                          disabled={isProcessing}
                          onClick={() => handleReportAction(report.id, 'BAN_USER')}
                          className="text-xs font-bold bg-destructive text-destructive-foreground hover:bg-destructive/90 h-8 cursor-pointer gap-1.5"
                        >
                          <FontAwesomeIcon icon={faUserSlash} />
                          <span>Khóa tài khoản</span>
                        </Button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
