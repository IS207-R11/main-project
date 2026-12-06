<?php

namespace App\Services;

use App\Enums\CommentStatus;
use App\Enums\ModerationAction;
use App\Enums\ModerationReportStatus;
use App\Enums\PostStatus;
use App\Enums\ReportTargetType;
use App\Enums\UserStatus;
use App\Exceptions\BusinessRuleViolation;
use App\Models\CommunityComment;
use App\Models\CommunityPost;
use App\Models\CommunityTopic;
use App\Models\ModerationReport;
use App\Models\User;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Support\Facades\DB;

/**
 * Luồng nghiệp vụ chính: kiểm duyệt nội dung cộng đồng.
 *
 *  1. Người dùng đăng bài → PENDING.
 *  2. Kiểm duyệt viên duyệt (→ PUBLISHED) hoặc từ chối (→ DELETED, kèm lý do).
 *  3. Người dùng báo cáo vi phạm; khi ≥ AUTO_HIDE_THRESHOLD người khác nhau báo cáo,
 *     nội dung tự động chuyển HIDDEN chờ xử lý.
 *  4. Kiểm duyệt viên xử lý báo cáo: bỏ qua, xác nhận, xóa nội dung, hoặc (ADMIN) khóa tác giả.
 *
 * Mọi chuyển trạng thái đều được kiểm tra bằng {@see PostStatus::canTransitionTo()},
 * chạy trong transaction và ghi audit log.
 */
class ModerationService
{
    public const AUTO_HIDE_THRESHOLD = 3;

    public function __construct(
        private AuditLogger $audit,
        private JwtService $jwt,
        private CloudinaryImageCleaner $imageCleaner,
    ) {}

    // [Thuyết trình slide 3, 9, 11] Duyệt bài: PENDING → PUBLISHED, post_count +1, ghi POST_APPROVED
    public function approvePost(CommunityPost $post, User $moderator): CommunityPost
    {
        return $this->transitionPost($post, PostStatus::PUBLISHED, $moderator, 'POST_APPROVED');
    }

    /**
     * Từ chối bài đang chờ duyệt: xóa mềm (PENDING → DELETED) và giữ lý do để tác giả xem lại trong hồ sơ.
     */
    // [Thuyết trình slide 9] Từ chối bài: xóa mềm (DELETED), lưu lý do, ghi POST_REJECTED
    public function rejectPost(CommunityPost $post, User $moderator, ?string $reason): CommunityPost
    {
        if ($post->status !== PostStatus::PENDING) {
            throw new BusinessRuleViolation('Chỉ có thể từ chối bài viết đang chờ duyệt.');
        }

        return $this->transitionPost($post, PostStatus::DELETED, $moderator, 'POST_REJECTED', ['reject_reason' => $reason]);
    }

    /**
     * Kiểm duyệt viên chủ động ẩn bài khỏi Cộng đồng (PUBLISHED → HIDDEN). Gọi lại khi bài đã ẩn thì không làm gì.
     */
    public function hidePost(CommunityPost $post, User $moderator): CommunityPost
    {
        if ($post->status === PostStatus::HIDDEN) {
            return $post;
        }

        return $this->transitionPost($post, PostStatus::HIDDEN, $moderator, 'POST_HIDDEN');
    }

    /**
     * Kiểm duyệt viên sửa nội dung bài viết; chỉ ghi nhật ký khi thật sự có thay đổi.
     *
     * @param  array<string, mixed>  $attributes
     */
    public function updatePost(CommunityPost $post, User $moderator, array $attributes): CommunityPost
    {
        return DB::transaction(function () use ($post, $moderator, $attributes) {
            $previousTopicId = (int) $post->topic_id;
            $post->fill($attributes)->save();

            $changes = array_keys(array_diff_key($post->getChanges(), array_flip(['updated_at'])));
            if ($changes === []) {
                return $post;
            }

            // post_count chỉ đếm bài PUBLISHED: chuyển chủ đề thì chuyển cả bộ đếm.
            if (in_array('topic_id', $changes, true) && $post->status === PostStatus::PUBLISHED) {
                CommunityTopic::whereKey($previousTopicId)->where('post_count', '>', 0)->decrement('post_count');
                CommunityTopic::whereKey($post->topic_id)->increment('post_count');
            }

            $this->audit->log($moderator, 'POST_UPDATED', 'COMMUNITY_POST', $post->id, ['fields' => $changes]);

            return $post;
        });
    }

    /**
     * Tác giả tự xóa hoặc kiểm duyệt viên xóa vĩnh viễn bài viết (gồm bình luận và ảnh Cloudinary).
     */
    public function deletePost(CommunityPost $post, User $actor): CommunityPost
    {
        return $this->permanentlyDeletePost($post, $actor, 'POST_DELETED');
    }

    /**
     * Ghi nhận báo cáo vi phạm và áp dụng quy tắc tự ẩn.
     *
     * @return array{report: ModerationReport, auto_hidden: bool}
     */
    // [Thuyết trình slide 8, 9, 12] Gửi báo cáo: kiểm tra quy tắc, lưu báo cáo PENDING, tự ẩn khi ≥ 3 người báo cáo
    public function submitReport(User $reporter, ReportTargetType $targetType, int $targetId, string $reason, ?string $description): array
    {
        $target = $this->findVisibleTarget($targetType, $targetId);
        if (! $target) {
            throw new BusinessRuleViolation('Không tìm thấy nội dung cần báo cáo.', 404);
        }

        if ($this->authorIdOf($target) === $reporter->id) {
            throw new BusinessRuleViolation('Bạn không thể báo cáo nội dung của chính mình.', 422);
        }

        $alreadyReported = ModerationReport::query()
            ->where('reporter_id', $reporter->id)
            ->where('target_type', $targetType->value)
            ->where('target_id', $targetId)
            ->exists();
        if ($alreadyReported) {
            throw new BusinessRuleViolation('Bạn đã báo cáo nội dung này trước đó.');
        }

        try {
            return $this->storeReport($reporter, $targetType, $targetId, $reason, $description, $target);
        } catch (UniqueConstraintViolationException) {
            // Hai request đồng thời cùng vượt qua kiểm tra ở trên: chỉ mục unique chặn bản thứ hai.
            throw new BusinessRuleViolation('Bạn đã báo cáo nội dung này trước đó.');
        }
    }

    /**
     * @return array{report: ModerationReport, auto_hidden: bool}
     */
    private function storeReport(
        User $reporter,
        ReportTargetType $targetType,
        int $targetId,
        string $reason,
        ?string $description,
        CommunityPost|CommunityComment $target,
    ): array {
        return DB::transaction(function () use ($reporter, $targetType, $targetId, $reason, $description, $target) {
            $report = ModerationReport::create([
                'reporter_id' => $reporter->id,
                'target_type' => $targetType,
                'target_id' => $targetId,
                'reason' => $reason,
                'description' => $description,
                'status' => ModerationReportStatus::PENDING,
            ]);

            $distinctReporters = ModerationReport::query()
                ->where('target_type', $targetType->value)
                ->where('target_id', $targetId)
                ->where('status', '!=', ModerationReportStatus::DISMISSED->value)
                ->distinct()
                ->count('reporter_id');

            $autoHidden = false;
            if ($distinctReporters >= self::AUTO_HIDE_THRESHOLD) {
                $autoHidden = $this->hideTarget($target);
            }

            return ['report' => $report, 'auto_hidden' => $autoHidden];
        });
    }

    /**
     * Xử lý một báo cáo đang chờ. Các báo cáo PENDING khác cùng nội dung được đóng theo.
     */
    // [Thuyết trình slide 8, 9, 12] Xử lý báo cáo: bỏ qua, xóa nội dung hoặc khóa tài khoản; ghi nhật ký
    public function resolveReport(ModerationReport $report, User $moderator, ModerationAction $action): ModerationReport
    {
        if ($report->status !== ModerationReportStatus::PENDING) {
            throw new BusinessRuleViolation('Báo cáo này đã được xử lý.');
        }

        $target = $this->findTarget($report->target_type, $report->target_id);

        if ($action === ModerationAction::BAN_USER) {
            if (! $moderator->isAdmin()) {
                throw new BusinessRuleViolation('Chỉ quản trị viên mới được khóa tài khoản.', 403);
            }
            $author = $target ? User::find($this->authorIdOf($target)) : null;
            if (! $author) {
                throw new BusinessRuleViolation('Không xác định được tác giả của nội dung bị báo cáo.', 422);
            }
            if ($author->isStaff()) {
                throw new BusinessRuleViolation('Không thể khóa tài khoản quản trị viên/kiểm duyệt viên.', 422);
            }
        }

        return DB::transaction(function () use ($report, $moderator, $action, $target) {
            if (in_array($action, [ModerationAction::DELETE_TARGET, ModerationAction::BAN_USER], true) && $target) {
                $this->deleteTarget($target, $moderator);
            }

            if ($action === ModerationAction::BAN_USER && $target) {
                $author = User::findOrFail($this->authorIdOf($target));
                $author->update(['status' => UserStatus::BANNED]);
                $this->jwt->revokeAllRefreshTokens($author);
                $this->audit->log($moderator, 'USER_BANNED', 'USER', $author->id, ['report_id' => $report->id]);
            }

            // Bỏ qua: chỉ đóng báo cáo này. Xác nhận vi phạm: đóng mọi báo cáo đang chờ của cùng nội dung.
            $affectedReports = ModerationReport::query()->whereKey($report->id);
            if ($action !== ModerationAction::DISMISS) {
                $affectedReports = ModerationReport::query()
                    ->where('target_type', $report->target_type->value)
                    ->where('target_id', $report->target_id)
                    ->where('status', ModerationReportStatus::PENDING->value);
            }

            $newStatus = $action === ModerationAction::DISMISS
                ? ModerationReportStatus::DISMISSED
                : ModerationReportStatus::RESOLVED;

            $affectedReports->update(['status' => $newStatus->value, 'reviewed_by' => $moderator->id, 'updated_at' => now()]);

            $this->audit->log($moderator, 'REPORT_'.$action->value, 'MODERATION_REPORT', $report->id, [
                'target_type' => $report->target_type->value,
                'target_id' => $report->target_id,
            ]);

            return $report->refresh();
        });
    }

    /**
     * @param  array<string, mixed>  $extra
     */
    // [Thuyết trình slide 8, 10] Đổi trạng thái bài trong một transaction cùng ghi nhật ký
    private function transitionPost(CommunityPost $post, PostStatus $next, User $actor, string $auditAction, array $extra = []): CommunityPost
    {
        $current = $post->status;
        if (! $current->canTransitionTo($next)) {
            throw new BusinessRuleViolation(sprintf(
                'Không thể chuyển bài viết từ trạng thái %s sang %s.',
                $current->value,
                $next->value,
            ));
        }

        return DB::transaction(function () use ($post, $current, $next, $actor, $auditAction, $extra) {
            $post->fill(array_merge($extra, [
                'status' => $next,
                'reviewed_by' => $actor->id,
                'reviewed_at' => now(),
            ]))->save();

            $this->syncTopicPostCount($post, $current, $next);
            $this->audit->log($actor, $auditAction, 'COMMUNITY_POST', $post->id, array_merge($extra, [
                'from' => $current->value,
                'to' => $next->value,
            ]));

            if ($next === PostStatus::DELETED) {
                $this->cleanUpImagesAfterCommit($this->collectPostImages($post));
            }

            return $post;
        });
    }

    /**
     * `community_topics.post_count` chỉ đếm bài đang PUBLISHED.
     */
    private function syncTopicPostCount(CommunityPost $post, PostStatus $from, PostStatus $to): void
    {
        if ($from === PostStatus::PUBLISHED && $to !== PostStatus::PUBLISHED) {
            CommunityTopic::whereKey($post->topic_id)->where('post_count', '>', 0)->decrement('post_count');
        } elseif ($from !== PostStatus::PUBLISHED && $to === PostStatus::PUBLISHED) {
            CommunityTopic::whereKey($post->topic_id)->increment('post_count');
        }
    }

    private function hideTarget(CommunityPost|CommunityComment $target): bool
    {
        if ($target instanceof CommunityPost) {
            if ($target->status !== PostStatus::PUBLISHED) {
                return false;
            }
            $target->update(['status' => PostStatus::HIDDEN]);
            $this->syncTopicPostCount($target, PostStatus::PUBLISHED, PostStatus::HIDDEN);
            $this->audit->log(null, 'POST_AUTO_HIDDEN', 'COMMUNITY_POST', $target->id);

            return true;
        }

        if ($target->status !== CommentStatus::PUBLISHED) {
            return false;
        }
        $target->update(['status' => CommentStatus::HIDDEN]);
        $this->audit->log(null, 'COMMENT_AUTO_HIDDEN', 'COMMUNITY_COMMENT', $target->id);

        return true;
    }

    /**
     * Xóa vĩnh viễn bài viết khỏi cơ sở dữ liệu, dọn bình luận, báo cáo đang chờ và ảnh trên Cloudinary.
     *
     * @param  array<string, mixed>  $extra
     */
    private function permanentlyDeletePost(
        CommunityPost $post,
        User $actor,
        string $auditAction = 'POST_DELETED',
        array $extra = [],
        bool $resolvePendingReports = true,
    ): CommunityPost {
        $current = $post->status;

        return DB::transaction(function () use ($post, $current, $actor, $auditAction, $extra, $resolvePendingReports) {
            $postId = (int) $post->id;
            $imagesByOwner = $this->collectPostImages($post);
            $commentIds = CommunityComment::where('post_id', $postId)->pluck('id')->all();

            if ($resolvePendingReports) {
                ModerationReport::query()
                    ->where('status', ModerationReportStatus::PENDING->value)
                    ->where(function ($q) use ($postId, $commentIds) {
                        $q->where(fn ($sub) => $sub->where('target_type', ReportTargetType::POST->value)->where('target_id', $postId));
                        if ($commentIds !== []) {
                            $q->orWhere(fn ($sub) => $sub->where('target_type', ReportTargetType::COMMENT->value)->whereIn('target_id', $commentIds));
                        }
                    })
                    ->update([
                        'status' => ModerationReportStatus::RESOLVED->value,
                        'reviewed_by' => $actor->id,
                        'updated_at' => now(),
                    ]);
            }

            if ($current === PostStatus::PUBLISHED) {
                CommunityTopic::whereKey($post->topic_id)->where('post_count', '>', 0)->decrement('post_count');
            }

            // Gỡ liên kết reply tự tham chiếu trước rồi xóa toàn bộ bình luận và bài viết khỏi DB.
            CommunityComment::where('post_id', $postId)->whereNotNull('parent_comment_id')->update(['parent_comment_id' => null]);
            CommunityComment::where('post_id', $postId)->delete();
            $post->delete();

            $this->audit->log($actor, $auditAction, 'COMMUNITY_POST', $postId, array_merge($extra, [
                'title' => $post->title,
                'from' => $current->value,
                'permanent' => true,
            ]));

            $this->cleanUpImagesAfterCommit($imagesByOwner);

            $post->status = PostStatus::DELETED;

            return $post;
        });
    }

    private function deleteTarget(CommunityPost|CommunityComment $target, User $moderator): void
    {
        if ($target instanceof CommunityPost) {
            $this->permanentlyDeletePost($target, $moderator, 'POST_DELETED', [], false);

            return;
        }

        $commentId = (int) $target->id;
        $childComments = CommunityComment::where('parent_comment_id', $commentId)->get();
        $imagesByOwner = [];
        foreach ([$target, ...$childComments] as $comment) {
            $this->addCommentPhotos($imagesByOwner, $comment);
        }

        CommunityComment::where('parent_comment_id', $commentId)->delete();
        $target->delete();
        $this->audit->log($moderator, 'COMMENT_DELETED', 'COMMUNITY_COMMENT', $commentId, ['permanent' => true]);

        $this->cleanUpImagesAfterCommit($imagesByOwner);
    }

    /**
     * Thu thập URL ảnh bước nấu (của tác giả bài) và ảnh Cooksnap (của người bình luận),
     * gom theo người sở hữu để chỉ xóa ảnh do chính người đó tải lên.
     *
     * @return array<int, list<string>>
     */
    private function collectPostImages(CommunityPost $post): array
    {
        $imagesByOwner = [];
        $authorId = (int) $post->author_id;
        $steps = is_array($post->steps_json) ? $post->steps_json : [];
        foreach ($steps as $step) {
            if (! is_array($step)) {
                continue;
            }
            foreach (['image', 'image_url'] as $key) {
                if (! empty($step[$key]) && is_string($step[$key])) {
                    $imagesByOwner[$authorId][] = $step[$key];
                }
            }
        }

        $comments = CommunityComment::where('post_id', $post->id)
            ->whereNotNull('image_url')
            ->get(['id', 'user_id', 'image_url']);
        foreach ($comments as $comment) {
            $this->addCommentPhotos($imagesByOwner, $comment);
        }

        return $imagesByOwner;
    }

    /**
     * @param  array<int, list<string>>  $imagesByOwner
     */
    private function addCommentPhotos(array &$imagesByOwner, CommunityComment $comment): void
    {
        if (! is_array($comment->image_url)) {
            return;
        }

        foreach ($comment->image_url as $photoUrl) {
            if (is_string($photoUrl) && $photoUrl !== '') {
                $imagesByOwner[(int) $comment->user_id][] = $photoUrl;
            }
        }
    }

    /**
     * @param  array<int, list<string>>  $imagesByOwner
     */
    private function cleanUpImagesAfterCommit(array $imagesByOwner): void
    {
        if ($imagesByOwner === []) {
            return;
        }

        DB::afterCommit(function () use ($imagesByOwner) {
            foreach ($imagesByOwner as $ownerId => $urls) {
                $this->imageCleaner->deleteUrls($urls, (int) $ownerId);
            }
        });
    }

    private function findTarget(ReportTargetType $type, int $id): CommunityPost|CommunityComment|null
    {
        return $type === ReportTargetType::POST
            ? CommunityPost::find($id)
            : CommunityComment::find($id);
    }

    /**
     * Chỉ được báo cáo nội dung đang hiển thị công khai.
     */
    private function findVisibleTarget(ReportTargetType $type, int $id): CommunityPost|CommunityComment|null
    {
        return $type === ReportTargetType::POST
            ? CommunityPost::whereKey($id)->where('status', PostStatus::PUBLISHED->value)->first()
            : CommunityComment::whereKey($id)->where('status', CommentStatus::PUBLISHED->value)->first();
    }

    private function authorIdOf(CommunityPost|CommunityComment $target): int
    {
        return (int) ($target instanceof CommunityPost ? $target->author_id : $target->user_id);
    }
}
