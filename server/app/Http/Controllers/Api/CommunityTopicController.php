<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreCommunityTopicRequest;
use App\Http\Resources\CommunityTopicResource;
use App\Models\CommunityTopic;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use OpenApi\Attributes as OA;

class CommunityTopicController extends Controller
{
    #[OA\Get(
        path: '/community/topics',
        summary: 'Danh sách chủ đề cộng đồng',
        tags: ['Community'],
        parameters: [new OA\Parameter(name: 'search', in: 'query', schema: new OA\Schema(type: 'string'))],
        responses: [new OA\Response(response: 200, description: '{status, data}')]
    )]
    public function index(Request $request): JsonResponse
    {
        $request->validate(['search' => ['nullable', 'string', 'max:100']]);
        $search = trim((string) $request->query('search', ''));

        $topics = CommunityTopic::query()
            ->when($search !== '', fn ($query) => $query->where(function ($q) use ($search) {
                $q->where('title', 'like', "%{$search}%")->orWhere('description', 'like', "%{$search}%");
            }))
            ->orderByDesc('post_count')
            ->orderBy('id')
            ->get();

        return response()->json(['status' => 'success', 'data' => CommunityTopicResource::collection($topics)]);
    }

    #[OA\Post(
        path: '/community/topics',
        summary: 'Tạo chủ đề mới (chặn trùng tên)',
        security: [['bearerAuth' => []]],
        tags: ['Community'],
        responses: [
            new OA\Response(response: 201, description: 'Đã tạo'),
            new OA\Response(response: 409, description: '{status: duplicate, suggested_topic}'),
            new OA\Response(response: 422, description: 'Dữ liệu không hợp lệ'),
        ]
    )]
    public function store(StoreCommunityTopicRequest $request): JsonResponse
    {
        $validated = $request->validated();
        $title = trim($validated['title']);

        $existing = CommunityTopic::whereRaw('LOWER(title) = ?', [mb_strtolower($title)])->first();
        if ($existing) {
            return response()->json([
                'status' => 'duplicate',
                'message' => 'Chủ đề tương tự đã có sẵn trên hệ thống.',
                'suggested_topic' => new CommunityTopicResource($existing),
            ], 409);
        }

        $topic = CommunityTopic::create([
            'title' => $title,
            'slug' => Str::slug($title).'-'.Str::lower(Str::random(4)),
            'description' => $validated['description'] ?? null,
            'cover_image' => $validated['cover_image'] ?? null,
            'created_by' => $request->user()->id,
            'post_count' => 0,
        ]);

        return response()->json(['status' => 'success', 'data' => new CommunityTopicResource($topic)], 201);
    }
}
