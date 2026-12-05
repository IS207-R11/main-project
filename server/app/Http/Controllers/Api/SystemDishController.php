<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\ListSystemDishesRequest;
use App\Http\Requests\StoreSystemDishRequest;
use App\Http\Resources\SystemDishResource;
use App\Models\NutritionIngredient;
use App\Models\SystemDish;
use App\Services\AuditLogger;
use App\Services\CloudinaryImageCleaner;
use App\Services\DishIngredientParser;
use App\Services\DishQueryService;
use App\Services\NutritionCalculator;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use OpenApi\Attributes as OA;

/**
 * Kho món ăn hệ thống (Món Ngon Mỗi Ngày).
 */
class SystemDishController extends Controller
{
    private const CACHE_TTL_SECONDS = 180;

    private const CACHE_VERSION_KEY = 'system_dishes:version';

    public function __construct(
        private DishQueryService $dishes,
        private NutritionCalculator $calculator,
        private AuditLogger $audit,
        private CloudinaryImageCleaner $imageCleaner,
    ) {}

    #[OA\Get(
        path: '/system-dishes',
        summary: 'Danh sách món ăn hệ thống (lọc dị ứng nếu đã đăng nhập)',
        tags: ['System dishes'],
        parameters: [
            new OA\Parameter(name: 'search', in: 'query', schema: new OA\Schema(type: 'string')),
            new OA\Parameter(name: 'category', in: 'query', schema: new OA\Schema(type: 'string', enum: DishQueryService::CATEGORIES)),
            new OA\Parameter(name: 'limit', in: 'query', schema: new OA\Schema(type: 'integer', maximum: 100)),
            new OA\Parameter(name: 'offset', in: 'query', schema: new OA\Schema(type: 'integer')),
        ],
        responses: [
            new OA\Response(response: 200, description: '{status, total, data: SystemDish[]}'),
            new OA\Response(response: 422, description: 'Tham số không hợp lệ'),
        ]
    )]
    public function index(ListSystemDishesRequest $request): JsonResponse
    {
        $user = $request->user();
        $filters = [
            'search' => $request->validated('search') ?? $request->validated('q'),
            'category' => $request->validated('category'),
            'dietary' => $request->validated('dietary'),
            'session' => $request->validated('session'),
            'max_cook_time' => $request->validated('max_cook_time') ? (int) $request->validated('max_cook_time') : null,
            'calo_band' => $request->validated('calo_band'),
            'sort' => $request->validated('sort') ?? 'popular',
            'limit' => (int) ($request->validated('limit') ?? 20),
            'offset' => (int) ($request->validated('offset') ?? 0),
        ];

        $build = function () use ($filters, $user): array {
            $query = $this->dishes->query()->with('ingredients');
            $this->dishes->excludeUnsafeFor($query, $user);
            $this->dishes->search($query, $filters['search']);
            $this->dishes->category($query, $filters['category']);
            $this->dishes->dietary($query, $filters['dietary']);
            $this->dishes->session($query, $filters['session']);

            if ($filters['max_cook_time'] !== null) {
                $query->whereNotNull('cook_time_minutes')
                    ->where('cook_time_minutes', '>', 0)
                    ->where('cook_time_minutes', '<=', $filters['max_cook_time']);
            }

            if ($filters['calo_band'] === 'under_400') {
                $query->where('total_calo', '>', 0)->where('total_calo', '<=', 400);
            } elseif ($filters['calo_band'] === '400_600') {
                $query->whereBetween('total_calo', [400, 600]);
            } elseif ($filters['calo_band'] === 'over_600') {
                $query->where('total_calo', '>', 600);
            }

            $total = (clone $query)->count();

            $this->dishes->withUserFlags($query, $user);
            if ($filters['sort'] === 'newest') {
                $query->orderByDesc('created_at')->orderByDesc('id');
            } elseif ($filters['sort'] === 'calo_asc') {
                $query->orderByRaw('CASE WHEN total_calo IS NULL OR total_calo <= 0 THEN 1 ELSE 0 END')
                    ->orderBy('total_calo')
                    ->orderBy('id');
            } elseif ($filters['sort'] === 'quickest') {
                $query->orderByRaw('CASE WHEN cook_time_minutes IS NULL OR cook_time_minutes <= 0 THEN 1 ELSE 0 END')
                    ->orderBy('cook_time_minutes')
                    ->orderBy('id');
            } else {
                $query->orderByDesc('favourite_count')->orderBy('id');
            }

            $items = $query
                ->skip($filters['offset'])
                ->take($filters['limit'])
                ->get();

            return ['total' => $total, 'data' => SystemDishResource::collection($items)->resolve()];
        };

        // Kết quả cá nhân hóa (theo dị ứng) không được cache chung.
        $payload = $user
            ? $build()
            : Cache::remember($this->cacheKey($filters), self::CACHE_TTL_SECONDS, $build);

        return response()->json(['status' => 'success', ...$payload]);
    }

    #[OA\Get(
        path: '/system-dishes/{slugOrId}',
        summary: 'Chi tiết món ăn theo slug hoặc id',
        tags: ['System dishes'],
        parameters: [new OA\Parameter(name: 'slugOrId', in: 'path', required: true, schema: new OA\Schema(type: 'string'))],
        responses: [
            new OA\Response(response: 200, description: '{status, data: SystemDish}'),
            new OA\Response(response: 404, description: 'Không tìm thấy món'),
        ]
    )]
    public function show(Request $request, SystemDish $dish): JsonResponse
    {
        $query = SystemDish::query()->whereKey($dish->id)->with('ingredients');
        $this->dishes->withUserFlags($query, $request->user());

        return response()->json([
            'status' => 'success',
            'data' => (new SystemDishResource($query->firstOrFail()))->withEstimatedCalories(),
        ]);
    }

    #[OA\Post(
        path: '/system-dishes',
        summary: 'Tạo món ăn hệ thống, tự tính năng lượng (ADMIN)',
        security: [['bearerAuth' => []]],
        tags: ['System dishes'],
        responses: [
            new OA\Response(response: 201, description: 'Đã tạo món'),
            new OA\Response(response: 401, description: 'Chưa đăng nhập'),
            new OA\Response(response: 403, description: 'Không phải ADMIN'),
            new OA\Response(response: 422, description: 'Dữ liệu không hợp lệ'),
        ]
    )]
    public function store(StoreSystemDishRequest $request): JsonResponse
    {
        $validated = $request->validated();
        $nutrition = NutritionIngredient::whereIn('id', collect($validated['ingredients'])->pluck('ingredient_id'))
            ->get()
            ->keyBy('id');

        $dish = DB::transaction(function () use ($validated, $nutrition, $request) {
            $rows = collect($validated['ingredients'])->map(fn (array $item) => [
                'ingredient_id' => (int) $item['ingredient_id'],
                'quantity_display' => $item['quantity_display'] ?? ((float) $item['weight_in_grams']).'g',
                'weight_in_grams' => (float) $item['weight_in_grams'],
                'calo_per_100g' => (float) $nutrition[$item['ingredient_id']]->calo_per_100g,
                'refuse_rate' => (float) $nutrition[$item['ingredient_id']]->refuse_rate,
            ]);

            $parser = app(DishIngredientParser::class);
            $timeBreakdown = $parser->computeTimeBreakdown($parser->parseInstructions($validated['instructions']));

            $dish = SystemDish::create([
                'title' => $validated['title'],
                'slug' => Str::slug($validated['title']).'-'.Str::lower(Str::random(5)),
                'image_url' => $validated['image_url'] ?? null,
                'instructions' => $validated['instructions'],
                'source_url' => $validated['source_url'] ?? null,
                'total_calo' => $this->calculator->totalCalories($rows),
                'cook_time_minutes' => $timeBreakdown['cook_time_minutes'],
                'favourite_count' => 0,
            ]);

            $dish->ingredients()->attach($rows->mapWithKeys(fn (array $row) => [
                $row['ingredient_id'] => [
                    'quantity_display' => $row['quantity_display'],
                    'weight_in_grams' => $row['weight_in_grams'],
                ],
            ])->all());

            $this->audit->log($request->user(), 'SYSTEM_DISH_CREATED', 'SYSTEM_DISH', $dish->id, ['title' => $dish->title]);

            return $dish;
        });

        $this->bumpCacheVersion();

        return response()->json([
            'status' => 'success',
            'message' => 'Tạo món ăn thành công với tính toán dinh dưỡng tự động.',
            'data' => new SystemDishResource($dish->load('ingredients')),
        ], 201);
    }

    #[OA\Delete(
        path: '/system-dishes/{id}',
        summary: 'Xóa món ăn hệ thống (ADMIN)',
        security: [['bearerAuth' => []]],
        tags: ['System dishes'],
        parameters: [new OA\Parameter(name: 'id', in: 'path', required: true, schema: new OA\Schema(type: 'string'))],
        responses: [
            new OA\Response(response: 200, description: 'Đã xóa'),
            new OA\Response(response: 403, description: 'Không phải ADMIN'),
            new OA\Response(response: 404, description: 'Không tìm thấy món'),
        ]
    )]
    public function destroy(Request $request, SystemDish $dish): JsonResponse
    {
        $imageUrl = $dish->image_url;

        DB::transaction(function () use ($dish, $request, $imageUrl) {
            $dish->interactions()->delete();
            $dish->dishIngredients()->delete();
            DB::table('user_eaten_dishes')->where('dish_id', $dish->id)->delete();
            $dish->delete();

            $this->audit->log($request->user(), 'SYSTEM_DISH_DELETED', 'SYSTEM_DISH', $dish->id, ['title' => $dish->title]);

            if (! empty($imageUrl)) {
                DB::afterCommit(fn () => $this->imageCleaner->deleteUrl($imageUrl));
            }
        });

        $this->bumpCacheVersion();

        return response()->json(['status' => 'success', 'message' => 'Đã xóa món ăn hệ thống thành công.']);
    }

    /**
     * @param  array<string, mixed>  $filters
     */
    private function cacheKey(array $filters): string
    {
        $version = Cache::get(self::CACHE_VERSION_KEY, 1);

        return 'system_dishes:v'.$version.':'.md5((string) json_encode($filters));
    }

    /**
     * Đổi phiên bản để vô hiệu toàn bộ cache danh sách sau khi dữ liệu thay đổi.
     */
    private function bumpCacheVersion(): void
    {
        Cache::forever(self::CACHE_VERSION_KEY, Cache::get(self::CACHE_VERSION_KEY, 1) + 1);
    }
}
