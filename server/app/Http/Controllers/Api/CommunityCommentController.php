<?php

namespace App\Http\Controllers\Api;

use App\Enums\CommentStatus;
use App\Enums\PostStatus;
use App\Exceptions\BusinessRuleViolation;
use App\Http\Controllers\Controller;
use App\Http\Requests\StoreCommunityCommentRequest;
use App\Http\Resources\CommunityCommentResource;
use App\Models\CommunityComment;
use App\Models\CommunityPost;
use Illuminate\Http\JsonResponse;
use OpenApi\Attributes as OA;

class CommunityCommentController extends Controller
{
    #[OA\Post(
        path: '/community/comments',
        summary: 'Bình luận / gửi ảnh Cooksnap cho bài viết đã xuất bản',
        security: [['bearerAuth' => []]],
        tags: ['Community'],
        responses: [
            new OA\Response(response: 201, description: 'Đã bình luận'),
            new OA\Response(response: 401, description: 'Chưa đăng nhập'),
            new OA\Response(response: 404, description: 'Bài viết không tồn tại hoặc chưa công khai'),
            new OA\Response(response: 422, description: 'Dữ liệu không hợp lệ'),
        ]
    )]
    public function store(StoreCommunityCommentRequest $request): JsonResponse
    {
        $validated = $request->validated();

        $post = CommunityPost::whereKey($validated['post_id'])->where('status', PostStatus::PUBLISHED->value)->first();
        if (! $post) {
            throw new BusinessRuleViolation('Bài viết không tồn tại hoặc chưa được công khai.', 404);
        }

        $parentId = $validated['parent_comment_id'] ?? null;
        if ($parentId && ! CommunityComment::whereKey($parentId)->where('post_id', $post->id)->exists()) {
            throw new BusinessRuleViolation('Bình luận gốc không thuộc bài viết này.', 422);
        }

        $comment = CommunityComment::create([
            'post_id' => $post->id,
            'user_id' => $request->user()->id,
            'parent_comment_id' => $parentId,
            'content' => trim($validated['content']),
            'image_url' => ! empty($validated['image_url']) ? array_values($validated['image_url']) : null,
            'status' => CommentStatus::PUBLISHED,
        ]);

        return response()->json([
            'status' => 'success',
            'data' => new CommunityCommentResource($comment->load('user:id,display_name,avatar_url')),
        ], 201);
    }
}
