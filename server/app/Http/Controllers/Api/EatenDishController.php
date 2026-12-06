<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\EatenDishRequest;
use App\Http\Resources\EatenDishResource;
use App\Models\UserEatenDish;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use OpenApi\Attributes as OA;

/**
 * Nhật ký ăn uống của người đang đăng nhập.
 */
class EatenDishController extends Controller
{
    #[OA\Get(
        path: '/me/eaten',
        summary: 'Nhật ký ăn uống (lọc theo khoảng ngày, phân trang)',
        security: [['bearerAuth' => []]],
        tags: ['Me'],
        parameters: [
            new OA\Parameter(name: 'from', in: 'query', schema: new OA\Schema(type: 'string', format: 'date')),
            new OA\Parameter(name: 'to', in: 'query', schema: new OA\Schema(type: 'string', format: 'date')),
            new OA\Parameter(name: 'page', in: 'query', schema: new OA\Schema(type: 'integer')),
            new OA\Parameter(name: 'per_page', in: 'query', schema: new OA\Schema(type: 'integer', maximum: 100)),
        ],
        responses: [new OA\Response(response: 200, description: '{status, data, total, total_calo}')]
    )]
    public function index(Request $request): JsonResponse
    {
        $request->validate([
            'from' => ['nullable', 'date'],
            'to' => ['nullable', 'date', 'after_or_equal:from'],
            'page' => ['nullable', 'integer', 'min:1'],
            'per_page' => ['nullable', 'integer', 'min:1', 'max:100'],
        ], [
            'to.after_or_equal' => 'Ngày kết thúc phải sau hoặc bằng ngày bắt đầu.',
        ]);

        $query = UserEatenDish::query()
            ->where('user_id', $request->user()->id)
            ->when($request->query('from'), fn ($q, $from) => $q->where('eaten_at', '>=', $from.' 00:00:00'))
            ->when($request->query('to'), fn ($q, $to) => $q->where('eaten_at', '<=', $to.' 23:59:59'));

        $total = (clone $query)->count();
        $totalCalo = (float) (clone $query)
            ->join('system_dishes', 'system_dishes.id', '=', 'user_eaten_dishes.dish_id')
            ->sum('system_dishes.total_calo');

        $entries = $query->with('dish:id,title,slug,image_url,total_calo')
            ->orderByDesc('eaten_at')
            ->orderByDesc('id')
            ->forPage((int) $request->query('page', 1), (int) $request->query('per_page', 50))
            ->get();

        return response()->json([
            'status' => 'success',
            'data' => EatenDishResource::collection($entries),
            'total' => $total,
            'total_calo' => round($totalCalo, 2),
        ]);
    }

    #[OA\Post(
        path: '/me/eaten',
        summary: 'Ghi món đã ăn vào nhật ký',
        security: [['bearerAuth' => []]],
        tags: ['Me'],
        responses: [
            new OA\Response(response: 201, description: 'Đã ghi'),
            new OA\Response(response: 422, description: 'Dữ liệu không hợp lệ'),
        ]
    )]
    // [Thuyết trình slide 3] Nhật ký ăn uống: ghi món đã ăn
    public function store(EatenDishRequest $request): JsonResponse
    {
        $validated = $request->validated();

        $entry = UserEatenDish::create([
            'user_id' => $request->user()->id,
            'dish_id' => $validated['dish_id'],
            'meal_session' => $validated['meal_session'],
            'eaten_at' => $validated['eaten_at'] ?? now(),
            'note' => $validated['note'] ?? null,
        ]);

        return response()->json([
            'status' => 'success',
            'message' => 'Đã ghi món vào nhật ký ăn uống.',
            'data' => new EatenDishResource($entry->load('dish')),
        ], 201);
    }

    #[OA\Put(
        path: '/me/eaten/{id}',
        summary: 'Sửa một mục trong nhật ký',
        security: [['bearerAuth' => []]],
        tags: ['Me'],
        responses: [
            new OA\Response(response: 200, description: 'Đã cập nhật'),
            new OA\Response(response: 404, description: 'Không tìm thấy (hoặc không thuộc về bạn)'),
        ]
    )]
    public function update(EatenDishRequest $request, UserEatenDish $eatenDish): JsonResponse
    {
        $this->ensureOwner($request, $eatenDish);
        $eatenDish->update($request->validated());

        return response()->json([
            'status' => 'success',
            'message' => 'Đã cập nhật nhật ký.',
            'data' => new EatenDishResource($eatenDish->load('dish')),
        ]);
    }

    #[OA\Delete(
        path: '/me/eaten/{id}',
        summary: 'Xóa một mục khỏi nhật ký',
        security: [['bearerAuth' => []]],
        tags: ['Me'],
        responses: [
            new OA\Response(response: 200, description: 'Đã xóa'),
            new OA\Response(response: 404, description: 'Không tìm thấy (hoặc không thuộc về bạn)'),
        ]
    )]
    public function destroy(Request $request, UserEatenDish $eatenDish): JsonResponse
    {
        $this->ensureOwner($request, $eatenDish);
        $eatenDish->delete();

        return response()->json(['status' => 'success', 'message' => 'Đã xóa khỏi nhật ký.']);
    }

    /**
     * Trả 404 (không phải 403) để không tiết lộ nhật ký của người khác có tồn tại.
     */
    private function ensureOwner(Request $request, UserEatenDish $eatenDish): void
    {
        abort_unless((int) $eatenDish->user_id === $request->user()->id, 404);
    }
}
