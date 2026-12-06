<?php

namespace App\Http\Controllers\Api;

use App\Enums\CommentStatus;
use App\Enums\PostStatus;
use App\Http\Controllers\Controller;
use App\Http\Requests\ListCommunityPostsRequest;
use App\Http\Requests\StoreCommunityPostRequest;
use App\Http\Resources\CommunityPostResource;
use App\Models\CommunityPost;
use App\Models\CommunityTopic;
use App\Services\AuditLogger;
use App\Services\ModerationService;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use OpenApi\Attributes as OA;

/**
 * Bài viết công thức của cộng đồng. Bài của người dùng thường vào hàng chờ (PENDING) để
 * kiểm duyệt viên duyệt/từ chối; bài của ADMIN/MODERATOR được xuất bản ngay (PUBLISHED).
 */
class CommunityPostController extends Controller
{
    public function __construct(
        private ModerationService $moderation,
        private AuditLogger $audit,
    ) {}

    #[OA\Get(
        path: '/community/posts',
        summary: 'Danh sách bài viết đã xuất bản',
        tags: ['Community'],
        parameters: [
            new OA\Parameter(name: 'topic_id', in: 'query', schema: new OA\Schema(type: 'integer')),
            new OA\Parameter(name: 'search', in: 'query', schema: new OA\Schema(type: 'string')),
            new OA\Parameter(name: 'exclude', in: 'query', description: 'Loại bài có nguyên liệu này', schema: new OA\Schema(type: 'string')),
            new OA\Parameter(name: 'sort', in: 'query', schema: new OA\Schema(type: 'string', enum: ['newest', 'popular'])),
            new OA\Parameter(name: 'limit', in: 'query', schema: new OA\Schema(type: 'integer', maximum: 50)),
            new OA\Parameter(name: 'page', in: 'query', schema: new OA\Schema(type: 'integer')),
        ],
        responses: [new OA\Response(response: 200, description: '{status, data, total, page, per_page}')]
    )]
    public function index(ListCommunityPostsRequest $request): JsonResponse
    {
        $perPage = (int) ($request->validated('limit') ?? 30);
        $page = (int) ($request->validated('page') ?? 1);
        $search = trim((string) $request->validated('search'));
        $exclude = trim((string) $request->validated('exclude'));

        $query = CommunityPost::query()
            ->where('status', PostStatus::PUBLISHED->value)
            ->when($request->validated('topic_id'), fn (Builder $q, $topicId) => $q->where('topic_id', $topicId))
            ->when($search !== '', fn (Builder $q) => $q->where(function (Builder $q) use ($search) {
                $q->where('title', 'like', "%{$search}%")
                    ->orWhere('story', 'like', "%{$search}%")
                    ->orWhere('ingredients_json', 'like', "%{$search}%");
            }))
            ->when($exclude !== '', function (Builder $q) use ($exclude) {
                $terms = array_filter(array_map('trim', explode(',', $exclude)));
                foreach ($terms as $term) {
                    $q->where('ingredients_json', 'not like', "%{$term}%");
                }
            });

        $total = (clone $query)->count();

        $posts = $this->withCounts($query)
            ->with(['author:id,display_name,avatar_url', 'topic:id,title'])
            ->when(
                $request->validated('sort') === 'popular',
                fn (Builder $q) => $q->orderByDesc('comment_count')->orderByDesc('created_at'),
                fn (Builder $q) => $q->orderByDesc('created_at'),
            )
            ->orderByDesc('id')
            ->forPage($page, $perPage)
            ->get();

        return response()->json([
            'status' => 'success',
            'data' => CommunityPostResource::collection($posts),
            'total' => $total,
            'page' => $page,
            'per_page' => $perPage,
        ]);
    }

    #[OA\Get(
        path: '/community/posts/{id}',
        summary: 'Chi tiết bài viết kèm bình luận',
        tags: ['Community'],
        parameters: [new OA\Parameter(name: 'id', in: 'path', required: true, schema: new OA\Schema(type: 'integer'))],
        responses: [
            new OA\Response(response: 200, description: '{status, data}'),
            new OA\Response(response: 404, description: 'Không tìm thấy hoặc không có quyền xem'),
        ]
    )]
    public function show(Request $request, CommunityPost $post): JsonResponse
    {
        // Trả 404 thay vì 403 để không tiết lộ sự tồn tại của bài chưa công khai.
        abort_unless(Gate::forUser($request->user())->allows('view', $post), 404);

        $post->load([
            'author:id,display_name,avatar_url',
            'topic:id,title',
            'allComments' => fn ($q) => $q->where('status', CommentStatus::PUBLISHED->value)
                ->with('user:id,display_name,avatar_url')
                ->orderBy('created_at')
                ->orderBy('id'),
        ]);

        return response()->json(['status' => 'success', 'data' => new CommunityPostResource($post)]);
    }

    #[OA\Post(
        path: '/community/posts',
        summary: 'Đăng công thức mới (USER: chờ duyệt PENDING; ADMIN/MODERATOR: xuất bản ngay)',
        security: [['bearerAuth' => []]],
        tags: ['Community'],
        responses: [
            new OA\Response(response: 201, description: 'Đã tạo bài viết (data.status = PENDING hoặc PUBLISHED)'),
            new OA\Response(response: 401, description: 'Chưa đăng nhập'),
            new OA\Response(response: 422, description: 'Dữ liệu không hợp lệ'),
        ]
    )]
    // [Thuyết trình slide 5, 8, 9, 11] Tạo bài: author_id lấy từ token, status PENDING, ghi POST_SUBMITTED
    public function store(StoreCommunityPostRequest $request): JsonResponse
    {
        $validated = $request->validated();
        $author = $request->user();
        // Bài của người dùng thường chờ kiểm duyệt; bài của ban quản trị được xuất bản ngay.
        $publishNow = $author->isStaff();

        $post = CommunityPost::create([
            'topic_id' => $validated['topic_id'],
            'author_id' => $request->user()->id,
            'title' => trim($validated['title']),
            'story' => $validated['story'] ?? null,
            'servings' => $validated['servings'] ?? 2,
            'cook_time' => $validated['cook_time'] ?? '30 phút',
            'ingredients_json' => array_values(array_map('trim', $validated['ingredients'])),
            'steps_json' => collect($validated['steps'])->values()->map(fn (array $step, int $index) => [
                'step' => $index + 1,
                'text' => trim($step['text']),
                'image' => $step['image'] ?? '',
            ])->all(),
            'status' => $publishNow ? PostStatus::PUBLISHED : PostStatus::PENDING,
        ]);

        if ($publishNow) {
            CommunityTopic::whereKey($post->topic_id)->increment('post_count');
        }

        $this->audit->log($author, $publishNow ? 'POST_PUBLISHED' : 'POST_SUBMITTED', 'COMMUNITY_POST', $post->id);

        return response()->json([
            'status' => 'success',
            'message' => $publishNow
                ? 'Đã đăng công thức thành công!'
                : 'Đã gửi công thức, bài viết đang chờ kiểm duyệt.',
            'data' => new CommunityPostResource($post->load(['author:id,display_name,avatar_url', 'topic:id,title'])),
        ], 201);
    }

    #[OA\Delete(
        path: '/community/posts/{id}',
        summary: 'Xóa bài viết (tác giả hoặc kiểm duyệt viên)',
        security: [['bearerAuth' => []]],
        tags: ['Community'],
        parameters: [new OA\Parameter(name: 'id', in: 'path', required: true, schema: new OA\Schema(type: 'integer'))],
        responses: [
            new OA\Response(response: 200, description: 'Đã xóa'),
            new OA\Response(response: 403, description: 'Không phải tác giả/kiểm duyệt viên'),
            new OA\Response(response: 409, description: 'Bài đã bị xóa'),
        ]
    )]
    public function destroy(Request $request, CommunityPost $post): JsonResponse
    {
        Gate::authorize('delete', $post);

        $this->moderation->deletePost($post, $request->user());

        return response()->json(['status' => 'success', 'message' => 'Đã xóa vĩnh viễn bài viết thành công.']);
    }

    /**
     * Số bình luận công khai và số bình luận có ảnh thực hành (Cooksnap).
     */
    public static function withCounts(Builder $query): Builder
    {
        return $query->withCount([
            'allComments as comment_count' => fn (Builder $q) => $q->where('status', CommentStatus::PUBLISHED->value),
            'allComments as cooksnap_count' => fn (Builder $q) => $q->where('status', CommentStatus::PUBLISHED->value)->whereNotNull('image_url'),
        ]);
    }
}
