<?php

namespace App\Http\Controllers\Api;

use App\Enums\ModerationAction;
use App\Enums\ModerationReportStatus;
use App\Enums\PostStatus;
use App\Enums\ReportTargetType;
use App\Http\Controllers\Controller;
use App\Http\Requests\RejectCommunityPostRequest;
use App\Http\Requests\ResolveModerationReportRequest;
use App\Http\Requests\StoreModerationReportRequest;
use App\Http\Resources\CommunityPostResource;
use App\Http\Resources\ModerationReportResource;
use App\Models\CommunityComment;
use App\Models\CommunityPost;
use App\Models\CommunityTopic;
use App\Models\ModerationReport;
use App\Services\ModerationService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Collection;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use OpenApi\Attributes as OA;

/**
 * Báo cáo vi phạm (người dùng) và kiểm duyệt nội dung (ADMIN/MODERATOR).
 */
class ModerationController extends Controller
{
    public function __construct(private ModerationService $moderation) {}

    #[OA\Post(
        path: '/moderation/reports',
        summary: 'Báo cáo vi phạm một bài viết/bình luận',
        security: [['bearerAuth' => []]],
        tags: ['Moderation'],
        responses: [
            new OA\Response(response: 201, description: '{status, report_id, auto_hidden}'),
            new OA\Response(response: 404, description: 'Nội dung không tồn tại'),
            new OA\Response(response: 409, description: 'Đã báo cáo nội dung này'),
            new OA\Response(response: 422, description: 'Dữ liệu không hợp lệ / tự báo cáo nội dung của mình'),
        ]
    )]
    public function report(StoreModerationReportRequest $request): JsonResponse
    {
        $validated = $request->validated();

        $result = $this->moderation->submitReport(
            $request->user(),
            ReportTargetType::from($validated['target_type']),
            (int) $validated['target_id'],
            $validated['reason'],
            $validated['description'] ?? null,
        );

        return response()->json([
            'status' => 'success',
            'message' => 'Báo cáo vi phạm đã được gửi thành công.',
            'report_id' => $result['report']->id,
            'auto_hidden' => $result['auto_hidden'],
        ], 201);
    }

    #[OA\Get(
        path: '/moderation/reports',
        summary: 'Hàng đợi báo cáo vi phạm đang chờ (ADMIN, MODERATOR)',
        security: [['bearerAuth' => []]],
        tags: ['Moderation'],
        responses: [
            new OA\Response(response: 200, description: '{status, data}'),
            new OA\Response(response: 403, description: 'Không đủ quyền'),
        ]
    )]
    public function queue(Request $request): JsonResponse
    {
        $request->validate(['status' => ['nullable', Rule::enum(ModerationReportStatus::class)]]);
        $status = $request->query('status', ModerationReportStatus::PENDING->value);

        $reports = ModerationReport::query()
            ->with('reporter:id,display_name')
            ->where('status', $status)
            ->latest()
            ->limit(200)
            ->get();

        $this->attachTargetSummaries($reports);

        $sorted = $reports
            ->sortBy([['total_reports_for_target', 'desc'], ['created_at', 'desc']])
            ->values();

        return response()->json(['status' => 'success', 'data' => ModerationReportResource::collection($sorted)]);
    }

    #[OA\Post(
        path: '/moderation/reports/{id}/resolve',
        summary: 'Xử lý báo cáo: RESOLVE, DISMISS, DELETE_TARGET, BAN_USER (chỉ ADMIN)',
        security: [['bearerAuth' => []]],
        tags: ['Moderation'],
        parameters: [new OA\Parameter(name: 'id', in: 'path', required: true, schema: new OA\Schema(type: 'integer'))],
        responses: [
            new OA\Response(response: 200, description: 'Đã xử lý'),
            new OA\Response(response: 403, description: 'Không đủ quyền'),
            new OA\Response(response: 409, description: 'Báo cáo đã được xử lý'),
        ]
    )]
    public function resolve(ResolveModerationReportRequest $request, ModerationReport $moderationReport): JsonResponse
    {
        $report = $this->moderation->resolveReport(
            $moderationReport,
            $request->user(),
            ModerationAction::from($request->validated('action')),
        );

        return response()->json([
            'status' => 'success',
            'message' => 'Đã xử lý báo cáo thành công.',
            'data' => new ModerationReportResource($report),
        ]);
    }

    #[OA\Get(
        path: '/moderation/posts',
        summary: 'Danh sách bài viết cộng đồng để quản lý/kiểm duyệt (hỗ trợ ALL và tìm kiếm)',
        security: [['bearerAuth' => []]],
        tags: ['Moderation'],
        parameters: [new OA\Parameter(name: 'status', in: 'query', schema: new OA\Schema(type: 'string', enum: ['ALL', 'PENDING', 'PUBLISHED', 'HIDDEN', 'DELETED']))],
        responses: [new OA\Response(response: 200, description: '{status, data, total}')]
    )]
    public function posts(Request $request): JsonResponse
    {
        $request->validate([
            'status' => ['nullable', Rule::in(['ALL', 'PENDING', 'PUBLISHED', 'HIDDEN', 'DELETED'])],
            'search' => ['nullable', 'string', 'max:200'],
            'page' => ['nullable', 'integer', 'min:1'],
            'per_page' => ['nullable', 'integer', 'min:1', 'max:100'],
        ]);
        $status = $request->query('status', PostStatus::PENDING->value);
        $search = trim((string) $request->query('search', ''));

        $query = CommunityPost::query();
        if ($status !== 'ALL') {
            $query->where('status', $status);
        }
        if ($search !== '') {
            $query->where(function ($q) use ($search) {
                $q->where('title', 'like', "%{$search}%")
                    ->orWhere('story', 'like', "%{$search}%");
            });
        }

        $total = (clone $query)->count();

        $posts = $query
            ->with(['author:id,display_name,avatar_url', 'topic:id,title'])
            ->orderByDesc('created_at')
            ->forPage((int) $request->query('page', 1), (int) $request->query('per_page', 50))
            ->get();

        return response()->json([
            'status' => 'success',
            'data' => CommunityPostResource::collection($posts),
            'total' => $total,
        ]);
    }

    /**
     * Sửa nội dung bài viết cộng đồng (ADMIN, MODERATOR).
     */
    public function updatePost(Request $request, CommunityPost $post): JsonResponse
    {
        $validated = $request->validate([
            'title' => ['required', 'string', 'min:3', 'max:255'],
            'topic_id' => ['nullable', 'integer', 'exists:community_topics,id'],
            'story' => ['nullable', 'string', 'max:5000'],
            'servings' => ['nullable', 'integer', 'min:1', 'max:50'],
            'cook_time' => ['nullable', 'string', 'max:50'],
        ]);

        $post->update([
            'title' => trim($validated['title']),
            'topic_id' => $validated['topic_id'] ?? $post->topic_id,
            'story' => array_key_exists('story', $validated) ? ($validated['story'] ?? null) : $post->story,
            'servings' => $validated['servings'] ?? $post->servings,
            'cook_time' => array_key_exists('cook_time', $validated) ? ($validated['cook_time'] ?? $post->cook_time) : $post->cook_time,
        ]);

        return response()->json([
            'status' => 'success',
            'message' => 'Đã cập nhật bài viết cộng đồng thành công.',
            'data' => new CommunityPostResource($post->fresh(['author:id,display_name,avatar_url', 'topic:id,title'])),
        ]);
    }

    /**
     * Ẩn bài viết cộng đồng (PUBLISHED → HIDDEN).
     */
    public function hidePost(Request $request, CommunityPost $post): JsonResponse
    {
        if ($post->status !== PostStatus::HIDDEN) {
            $wasPublished = $post->status === PostStatus::PUBLISHED;
            $post->update([
                'status' => PostStatus::HIDDEN,
                'reviewed_by' => $request->user()->id,
                'reviewed_at' => now(),
            ]);
            if ($wasPublished) {
                CommunityTopic::whereKey($post->topic_id)->where('post_count', '>', 0)->decrement('post_count');
            }
        }

        return response()->json([
            'status' => 'success',
            'message' => 'Đã ẩn bài viết khỏi Cộng đồng.',
            'data' => new CommunityPostResource($post->fresh(['author:id,display_name,avatar_url', 'topic:id,title'])),
        ]);
    }

    #[OA\Post(
        path: '/moderation/posts/{id}/approve',
        summary: 'Duyệt bài viết (PENDING/HIDDEN → PUBLISHED)',
        security: [['bearerAuth' => []]],
        tags: ['Moderation'],
        parameters: [new OA\Parameter(name: 'id', in: 'path', required: true, schema: new OA\Schema(type: 'integer'))],
        responses: [
            new OA\Response(response: 200, description: 'Đã duyệt'),
            new OA\Response(response: 409, description: 'Trạng thái hiện tại không cho phép duyệt'),
        ]
    )]
    public function approve(Request $request, CommunityPost $post): JsonResponse
    {
        $post = $this->moderation->approvePost($post, $request->user());

        return response()->json([
            'status' => 'success',
            'message' => 'Đã phê duyệt và xuất bản món ăn lên Cộng đồng!',
            'data' => new CommunityPostResource($post),
        ]);
    }

    #[OA\Post(
        path: '/moderation/posts/{id}/reject',
        summary: 'Từ chối bài viết đang chờ duyệt',
        security: [['bearerAuth' => []]],
        tags: ['Moderation'],
        parameters: [new OA\Parameter(name: 'id', in: 'path', required: true, schema: new OA\Schema(type: 'integer'))],
        responses: [
            new OA\Response(response: 200, description: 'Đã từ chối'),
            new OA\Response(response: 409, description: 'Bài không ở trạng thái chờ duyệt'),
        ]
    )]
    public function reject(RejectCommunityPostRequest $request, CommunityPost $post): JsonResponse
    {
        $post = $this->moderation->rejectPost($post, $request->user(), $request->validated('reason'));

        return response()->json([
            'status' => 'success',
            'message' => 'Đã từ chối bài viết.',
            'data' => new CommunityPostResource($post),
        ]);
    }

    /**
     * Gắn tiêu đề xem trước của nội dung bị báo cáo và tổng số báo cáo cho mỗi nội dung.
     *
     * @param  Collection<int, ModerationReport>  $reports
     */
    private function attachTargetSummaries($reports): void
    {
        $postIds = $reports->where('target_type', ReportTargetType::POST)->pluck('target_id')->unique();
        $commentIds = $reports->where('target_type', ReportTargetType::COMMENT)->pluck('target_id')->unique();

        $postTitles = CommunityPost::whereIn('id', $postIds)->pluck('title', 'id');
        $comments = CommunityComment::whereIn('id', $commentIds)->get(['id', 'post_id', 'content'])->keyBy('id');

        $counts = ModerationReport::query()
            ->selectRaw('target_type, target_id, COUNT(*) as total')
            ->where(function ($q) use ($postIds, $commentIds) {
                $q->where(fn ($q) => $q->where('target_type', ReportTargetType::POST->value)->whereIn('target_id', $postIds))
                    ->orWhere(fn ($q) => $q->where('target_type', ReportTargetType::COMMENT->value)->whereIn('target_id', $commentIds));
            })
            ->groupBy('target_type', 'target_id')
            ->get()
            ->mapWithKeys(fn ($row) => [$row->getRawOriginal('target_type').':'.$row->target_id => (int) $row->total]);

        foreach ($reports as $report) {
            $isPost = $report->target_type === ReportTargetType::POST;
            $comment = $isPost ? null : $comments->get($report->target_id);
            $preview = $isPost ? $postTitles->get($report->target_id) : $comment?->content;
            $targetPostId = $isPost
                ? ($postTitles->has($report->target_id) ? (int) $report->target_id : null)
                : ($comment?->post_id ? (int) $comment->post_id : null);

            $report->setAttribute('target_title_preview', $preview ? Str::limit($preview, 120) : null);
            $report->setAttribute('target_post_id', $targetPostId);
            $report->setAttribute('total_reports_for_target', $counts->get($report->target_type->value.':'.$report->target_id, 1));
        }
    }
}
