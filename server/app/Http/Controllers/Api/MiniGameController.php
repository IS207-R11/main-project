<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\MiniGameRequest;
use App\Http\Resources\SystemDishResource;
use App\Models\SystemDish;
use App\Services\DishQueryService;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use OpenApi\Attributes as OA;

/**
 * Mini-game gợi ý món: Tinder (quẹt thẻ) và Gacha (mở gói thẻ).
 * Cả hai luôn loại bỏ món người dùng dị ứng/không thích.
 */
class MiniGameController extends Controller
{
    /** Món đã yêu thích có trọng số cao hơn khi rút thẻ Gacha. */
    private const FAVOURITE_WEIGHT = 1.5;

    public function __construct(private DishQueryService $dishes) {}

    #[OA\Get(
        path: '/mini-games/tinder',
        summary: 'Lấy danh sách món ngẫu nhiên để quẹt thẻ',
        tags: ['Mini games'],
        parameters: [
            new OA\Parameter(name: 'dietary', in: 'query', schema: new OA\Schema(type: 'string', enum: DishQueryService::DIETARY)),
            new OA\Parameter(name: 'session', in: 'query', schema: new OA\Schema(type: 'string')),
            new OA\Parameter(name: 'price', in: 'query', schema: new OA\Schema(type: 'string', enum: DishQueryService::CALORIE_BANDS)),
            new OA\Parameter(name: 'limit', in: 'query', schema: new OA\Schema(type: 'integer', maximum: 50)),
        ],
        responses: [new OA\Response(response: 200, description: '{status, total, count, data}')]
    )]
    public function tinder(MiniGameRequest $request): JsonResponse
    {
        $query = $this->filteredQuery($request);
        $total = (clone $query)->count();

        $this->dishes->withUserFlags($query, $request->user());
        $items = $query->inRandomOrder()->take((int) ($request->validated('limit') ?? 15))->get();

        return response()->json([
            'status' => 'success',
            'total' => $total,
            'count' => $items->count(),
            'data' => SystemDishResource::collection($items),
        ]);
    }

    #[OA\Post(
        path: '/mini-games/gacha',
        summary: 'Mở gói thẻ món ăn (ưu tiên món yêu thích)',
        tags: ['Mini games'],
        responses: [new OA\Response(response: 200, description: '{status, pack_type, card_count, data}')]
    )]
    // [Thuyết trình slide 3] Mini-game Gacha: chọn ngẫu nhiên món theo bộ lọc
    public function gacha(MiniGameRequest $request): JsonResponse
    {
        $cardCount = (int) ($request->validated('dish_count') ?? 3);
        $packType = $request->validated('pack_type') ?? 'random';

        $query = $this->filteredQuery($request);
        $this->dishes->packType($query, $packType);
        $this->dishes->withUserFlags($query, $request->user());

        // Lấy một tập ứng viên ngẫu nhiên rồi rút có trọng số trong PHP (không phụ thuộc hàm RAND của CSDL).
        $cards = $query->inRandomOrder()->take($cardCount * 4)->get()
            ->sortByDesc(fn (SystemDish $dish) => (mt_rand() / mt_getrandmax()) * ($dish->is_favourited ? self::FAVOURITE_WEIGHT : 1.0))
            ->take($cardCount)
            ->values();

        return response()->json([
            'status' => 'success',
            'pack_type' => $packType,
            'card_count' => $cards->count(),
            'data' => SystemDishResource::collection($cards),
        ]);
    }

    private function filteredQuery(MiniGameRequest $request): Builder
    {
        $query = $this->dishes->query()->with('ingredients');
        $this->dishes->excludeUnsafeFor($query, $request->user());
        $this->dishes->dietary($query, $request->validated('dietary'));
        $this->dishes->session($query, $request->validated('session'));
        $this->dishes->calorieBand($query, $request->validated('price'));

        return $query;
    }
}
