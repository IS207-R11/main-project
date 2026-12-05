'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { toast } from '@/components/ui/toast';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faArrowLeft,
  faClock,
  faUsers,
  faCamera,
  faFlag,
  faComment,
  faPaperPlane,
  faTrash,
  faCheck,
  faUser,
  faShareNodes,
  faSpinner,
  faXmark,
} from '@fortawesome/free-solid-svg-icons';
import imageCompression from 'browser-image-compression';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { ReportModal } from '@/components/community/ReportModal';
import { useAuth } from '@/context/AuthContext';
import { communityApi, uploadApi } from '@/api';

export default function PostDetailPage() {
  const params = useParams();
  const router = useRouter();
  const id = params?.id as string;
  const { user, isAuthenticated, isModerator, openAuthModal } = useAuth();
  const currentUserId = user?.user_id ?? user?.id ?? null;

  const requireLogin = (message: string): boolean => {
    if (isAuthenticated) return true;
    toast.info(message);
    openAuthModal('login');
    return false;
  };

  const [post, setPost] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  // New comment
  const [commentContent, setCommentContent] = useState('');
  const [cooksnapPhoto, setCooksnapPhoto] = useState('');
  const [uploadingCooksnap, setUploadingCooksnap] = useState(false);
  const [isSubmittingComment, setIsSubmittingComment] = useState(false);

  // Report modal
  const [reportModalOpen, setReportModalOpen] = useState(false);
  const [reportTarget, setReportTarget] = useState<{ type: 'POST' | 'COMMENT'; id: number; title: string }>({
    type: 'POST',
    id: 0,
    title: '',
  });

  const fetchPost = async () => {
    setLoading(true);
    try {
      const data = await communityApi.getPost(id);
      setPost(data.data);
    } catch (err) {
      console.error(err);
      setPost(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (id) fetchPost();
    // Tải lại khi đăng nhập/đăng xuất: bài chờ duyệt chỉ tác giả và kiểm duyệt viên xem được.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, isAuthenticated]);

  const handleCooksnapUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const rawFile = e.target.files?.[0];
    e.target.value = '';
    if (!rawFile) return;

    if (!requireLogin('Đăng nhập để tải ảnh thành phẩm lên nhé!')) return;

    if (!rawFile.type.startsWith('image/')) {
      toast.error('Vui lòng chọn tệp hình ảnh hợp lệ.');
      return;
    }

    setUploadingCooksnap(true);
    try {
      let fileToUpload: File = rawFile;
      if (rawFile.size > 1.5 * 1024 * 1024) {
        fileToUpload = await imageCompression(rawFile, {
          maxSizeMB: 1.5,
          maxWidthOrHeight: 1600,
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
        throw new Error('Không nhận được đường dẫn ảnh từ Cloudinary.');
      }
      setCooksnapPhoto(uploadedUrl);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Lỗi khi tải ảnh lên Cloudinary.');
    } finally {
      setUploadingCooksnap(false);
    }
  };

  const handleAddComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentContent.trim()) return;
    if (!requireLogin('Đăng nhập để bình luận nhé!')) return;

    setIsSubmittingComment(true);
    try {
      await communityApi.createComment({
        post_id: post.id,
        content: commentContent.trim(),
        image_url: cooksnapPhoto.trim() ? [cooksnapPhoto.trim()] : undefined,
      });
      toast.success(cooksnapPhoto ? 'Đã gửi bình luận kèm ảnh thành phẩm!' : 'Đã đăng bình luận!');
      setCommentContent('');
      setCooksnapPhoto('');
      fetchPost();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Lỗi khi gửi bình luận.');
    } finally {
      setIsSubmittingComment(false);
    }
  };

  const handleDeletePost = async () => {
    if (!confirm('Bạn có chắc chắn muốn xóa vĩnh viễn bài viết này? Thao tác này không thể hoàn tác.')) return;
    try {
      await communityApi.deletePost(post.id);
      toast.success('Đã xóa vĩnh viễn bài viết.');
      router.push('/cong-dong');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Không thể xóa bài viết.');
    }
  };

  if (loading) {
    return (
      <div className="container mx-auto max-w-3xl px-4 py-10 space-y-6">
        <Skeleton className="h-6 w-32 rounded-lg" />
        <Skeleton className="h-12 w-3/4 rounded-xl" />
        <Skeleton className="h-80 w-full rounded-3xl" />
      </div>
    );
  }

  if (!post) {
    return (
      <div className="container mx-auto max-w-3xl px-4 py-20 text-center space-y-4">
        <h2 className="text-xl font-bold">Không tìm thấy bài viết này.</h2>
        <Link href="/cong-dong">
          <Button variant="outline" className="rounded-xl">
            <FontAwesomeIcon icon={faArrowLeft} className="mr-2" /> Quay lại Cộng Đồng
          </Button>
        </Link>
      </div>
    );
  }

  const isOwner = currentUserId !== null && post.author_id === currentUserId;
  const canDelete = isOwner || isModerator;
  const isPublished = !post.status || post.status === 'PUBLISHED';
  const cooksnaps = (post.comments || []).filter((c: any) => c.photos && c.photos.length > 0);

  return (
    <div className="min-h-screen pb-24">
      {/* Top Breadcrumb */}
      <div className="border-b border-border bg-card/75 backdrop-blur-md sticky top-16 z-30">
        <div className="container mx-auto max-w-3xl px-4 sm:px-6 py-3 flex items-center justify-between text-xs">
          <Link href="/cong-dong" className="text-muted-foreground hover:text-foreground inline-flex items-center gap-1.5 font-medium transition-colors">
            <FontAwesomeIcon icon={faArrowLeft} />
            <span>Quay lại Cộng đồng</span>
          </Link>

          <div className="flex items-center gap-2">
            {canDelete && (
              <Button
                variant="ghost"
                size="sm"
                onClick={handleDeletePost}
                className="h-8 text-xs text-destructive hover:bg-destructive/10 rounded-lg"
              >
                <FontAwesomeIcon icon={faTrash} className="text-xs" />
                <span>Xóa bài</span>
              </Button>
            )}

            <button
              onClick={() => {
                if (!requireLogin('Đăng nhập để báo cáo vi phạm nhé!')) return;
                setReportTarget({ type: 'POST', id: post.id, title: post.title });
                setReportModalOpen(true);
              }}
              className="text-muted-foreground hover:text-destructive text-xs inline-flex items-center gap-1.5 transition-colors px-2.5 h-8 rounded-lg hover:bg-muted cursor-pointer"
            >
              <FontAwesomeIcon icon={faFlag} className="text-[11px]" />
              <span>Báo cáo</span>
            </button>
          </div>
        </div>
      </div>

      <div className="container mx-auto max-w-3xl px-4 sm:px-6 pt-8 space-y-8">
        {post.status && post.status !== 'PUBLISHED' && (
          <div className="border-l-2 border-amber-500 pl-3.5 py-1 text-xs text-amber-700 dark:text-amber-300">
            {post.status === 'PENDING' && 'Bài viết đang chờ kiểm duyệt — chỉ bạn và ban quản trị nhìn thấy.'}
            {post.status === 'HIDDEN' && 'Bài viết đang bị tạm ẩn do có nhiều báo cáo vi phạm.'}
            {post.status === 'DELETED' &&
              `Bài viết đã bị từ chối/xóa${post.reject_reason ? `: ${post.reject_reason}` : '.'}`}
          </div>
        )}

        {/* Title & Author Info */}
        <header className="space-y-4">
          <p className="text-xs font-semibold text-primary">
            {post.topic_title || 'Bếp Việt'}
          </p>

          <h1 className="font-heading text-2xl sm:text-4xl font-semibold text-foreground tracking-tight leading-[1.18] sm:leading-[1.15]">
            {post.title}
          </h1>

          {/* Author & Metadata row */}
          <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-y border-border py-3.5">
            <div className="flex items-center gap-2.5">
              <span className="size-9 rounded-full bg-muted border border-border text-foreground flex items-center justify-center font-semibold text-xs">
                {post.author_name ? post.author_name.charAt(0).toUpperCase() : 'U'}
              </span>
              <div>
                <p className="text-sm font-semibold text-foreground">{post.author_name || 'Đầu bếp'}</p>
                <p className="text-xs text-muted-foreground tabular-nums">
                  Đăng ngày {new Date(post.created_at).toLocaleDateString('vi-VN')}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-4 text-xs sm:text-sm font-medium text-foreground/90 tabular-nums">
              <span className="inline-flex items-center gap-1.5">
                <FontAwesomeIcon icon={faClock} className="text-amber-500 text-xs" />
                <span>{post.cook_time || '30 phút'}</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <FontAwesomeIcon icon={faUsers} className="text-sky-500 text-xs" />
                <span>{post.servings} người</span>
              </span>
            </div>
          </div>

          {/* Featured Dish Cover Image */}
          {post.steps?.find((s: any) => Boolean(s?.image))?.image && (
            <div className="relative aspect-[16/9] w-full rounded-2xl overflow-hidden border border-border bg-muted">
              <img
                src={post.steps.find((s: any) => Boolean(s?.image)).image}
                alt={post.title}
                className="w-full h-full object-cover"
              />
            </div>
          )}

          {/* Story */}
          {post.story && (
            <p className="text-sm sm:text-base text-muted-foreground leading-relaxed italic border-l-2 border-primary pl-4 py-1">
              “{post.story}”
            </p>
          )}
        </header>

        {/* Ingredients */}
        <section className="bg-card p-4 sm:p-7 rounded-2xl border border-border space-y-4">
          <h2 className="font-heading text-xl font-semibold text-foreground border-b border-border pb-3">
            Nguyên liệu <span className="text-primary">chuẩn bị</span>
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {(post.ingredients || []).map((ing: string, i: number) => (
              <div
                key={i}
                className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl bg-background border border-border text-sm text-foreground"
              >
                <span className="text-xs font-semibold text-primary tabular-nums shrink-0 w-5">
                  {String(i + 1).padStart(2, '0')}
                </span>
                <span>{ing}</span>
              </div>
            ))}
          </div>
        </section>

        {/* Steps */}
        <section className="bg-card p-4 sm:p-7 rounded-2xl border border-border space-y-6">
          <h2 className="font-heading text-xl font-semibold text-foreground border-b border-border pb-3">
            Các bước <span className="text-primary">thực hiện</span>
          </h2>

          <div className="space-y-6">
            {(post.steps || []).map((st: any, i: number) => (
              <div key={i} className="space-y-3 pb-6 border-b border-border/70 last:border-none last:pb-0">
                <div className="flex items-center gap-3">
                  <span className="size-8 rounded-lg bg-primary text-primary-foreground text-xs font-semibold flex items-center justify-center shrink-0 tabular-nums">
                    {st.step || i + 1}
                  </span>
                  <span className="font-heading font-semibold text-base text-foreground">
                    Bước {st.step || i + 1}
                  </span>
                </div>

                <p className="text-sm sm:text-base text-muted-foreground leading-relaxed pl-0 sm:pl-11">
                  {st.text}
                </p>

                {st.image && (
                  <div className="pl-0 sm:pl-11 pt-1">
                    <img
                      src={st.image}
                      alt={`Bước ${st.step}`}
                      className="max-h-64 w-full sm:w-auto rounded-xl object-cover border border-border"
                    />
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>

        {/* Ảnh thành phẩm Highlight (only when published) */}
        {isPublished && cooksnaps.length > 0 && (
          <section className="bg-card p-4 sm:p-7 rounded-2xl border border-border space-y-4">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <h2 className="font-heading text-lg font-semibold text-foreground">
                Ảnh thành phẩm <span className="text-primary">từ cộng đồng</span>
              </h2>
              <span className="text-xs text-muted-foreground tabular-nums">{cooksnaps.length} ảnh</span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {cooksnaps.map((cs: any, i: number) => (
                <div key={i} className="group space-y-1.5">
                  <div className="aspect-square rounded-xl overflow-hidden bg-muted border border-border">
                    <img
                      src={cs.photos[0]}
                      alt="Ảnh thành phẩm"
                      className="h-full w-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                    />
                  </div>
                  <p className="text-xs font-medium text-muted-foreground truncate">
                    {cs.user_name || 'Đầu bếp'}
                  </p>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Comments Section (hidden when post is pending/hidden/deleted) */}
        {isPublished && (
        <section className="bg-card p-4 sm:p-7 rounded-2xl border border-border space-y-6">
          <div className="flex items-center justify-between border-b border-border pb-3">
            <h2 className="font-heading text-xl font-semibold text-foreground">
              Bình luận{' '}
              <span className="text-sm font-sans font-normal text-muted-foreground tabular-nums">
                ({(post.comments || []).length})
              </span>
            </h2>
          </div>

          {/* Add Comment Form */}
          <form onSubmit={handleAddComment} className="space-y-3 pb-4 border-b border-border">
            <textarea
              required
              value={commentContent}
              onChange={(e) => setCommentContent(e.target.value)}
              placeholder="Chia sẻ nhận xét hoặc cảm ơn tác giả vì công thức ngon..."
              rows={3}
              className="w-full bg-background border border-input rounded-lg px-3.5 py-2.5 text-sm text-foreground placeholder:text-muted-foreground/75 focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 resize-none leading-relaxed transition-all"
            />

            {cooksnapPhoto && (
              <div className="relative inline-block">
                <img
                  src={cooksnapPhoto}
                  alt="Ảnh thành phẩm đã tải lên"
                  className="h-24 w-24 rounded-xl object-cover border border-border"
                />
                <button
                  type="button"
                  onClick={() => setCooksnapPhoto('')}
                  className="absolute -top-2 -right-2 size-6 rounded-full bg-destructive text-white flex items-center justify-center shadow-sm hover:brightness-110 cursor-pointer"
                  title="Xóa ảnh thành phẩm"
                >
                  <FontAwesomeIcon icon={faXmark} className="text-[10px]" />
                </button>
              </div>
            )}

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2 flex-1">
                <label
                  className={`inline-flex items-center gap-2 px-3.5 h-9 rounded-lg border border-border bg-background hover:bg-muted text-xs font-semibold text-foreground transition-colors ${
                    uploadingCooksnap ? 'opacity-60 pointer-events-none' : 'cursor-pointer'
                  }`}
                >
                  <FontAwesomeIcon
                    icon={uploadingCooksnap ? faSpinner : faCamera}
                    className={`text-primary text-xs ${uploadingCooksnap ? 'animate-spin' : ''}`}
                  />
                  <span>
                    {uploadingCooksnap
                      ? 'Đang tải ảnh lên...'
                      : cooksnapPhoto
                      ? 'Đổi ảnh thành phẩm'
                      : 'Tải ảnh thành phẩm (tùy chọn)'}
                  </span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
                    disabled={uploadingCooksnap}
                    onChange={handleCooksnapUpload}
                    className="hidden"
                  />
                </label>
              </div>

              <Button
                type="submit"
                size="sm"
                disabled={isSubmittingComment || uploadingCooksnap}
                className="font-semibold bg-primary hover:bg-primary/90 text-primary-foreground shrink-0 w-full sm:w-auto"
              >
                <FontAwesomeIcon icon={faPaperPlane} className="text-xs" />
                <span>{isSubmittingComment ? 'Đang gửi...' : 'Gửi bình luận'}</span>
              </Button>
            </div>
          </form>

          {/* Comment List */}
          <div className="space-y-4">
            {(post.comments || []).length === 0 ? (
              <p className="text-xs text-muted-foreground text-center py-4 italic">
                Chưa có bình luận nào. Hãy là người đầu tiên chia sẻ cảm nhận hoặc ảnh thành phẩm!
              </p>
            ) : (
              post.comments.map((c: any) => (
                <div key={c.id} className="pb-4 border-b border-border/60 last:border-b-0 last:pb-0 space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <span className="size-7 rounded-full bg-muted border border-border text-foreground flex items-center justify-center text-xs font-semibold">
                        {c.user_name ? c.user_name.charAt(0).toUpperCase() : 'U'}
                      </span>
                      <span className="text-xs font-semibold text-foreground">{c.user_name || 'Thành viên'}</span>
                      <span className="text-xs text-muted-foreground tabular-nums">
                        {new Date(c.created_at).toLocaleDateString('vi-VN')}
                      </span>
                    </div>

                    <button
                      onClick={() => {
                        if (!requireLogin('Đăng nhập để báo cáo vi phạm nhé!')) return;
                        setReportTarget({ type: 'COMMENT', id: c.id, title: c.content });
                        setReportModalOpen(true);
                      }}
                      className="text-muted-foreground hover:text-destructive text-xs p-1 cursor-pointer"
                      title="Báo cáo bình luận"
                      aria-label="Báo cáo bình luận"
                    >
                      <FontAwesomeIcon icon={faFlag} className="text-[11px]" />
                    </button>
                  </div>

                  <p className="text-sm text-foreground/90 pl-0 sm:pl-9.5 leading-relaxed">
                    {c.content}
                  </p>

                  {c.photos && c.photos.length > 0 && (
                    <div className="pl-0 sm:pl-9.5 pt-1">
                      <img
                        src={c.photos[0]}
                        alt="Ảnh thành phẩm"
                        className="size-36 rounded-xl object-cover border border-border"
                      />
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </section>
        )}
      </div>

      {/* Report Modal */}
      <ReportModal
        isOpen={reportModalOpen}
        onClose={() => setReportModalOpen(false)}
        targetType={reportTarget.type}
        targetId={reportTarget.id}
        targetTitle={reportTarget.title}
      />
    </div>
  );
}

