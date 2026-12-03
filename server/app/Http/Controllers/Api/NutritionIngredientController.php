<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\NutritionIngredientResource;
use App\Models\NutritionIngredient;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use OpenApi\Attributes as OA;

/**
 * Danh mục nguyên liệu dinh dưỡng (dùng cho hồ sơ dị ứng và form tạo món).
 */
class NutritionIngredientController extends Controller
{
    #[OA\Get(
        path: '/nutrition-ingredients',
        summary: 'Danh sách nguyên liệu dinh dưỡng',
        tags: ['Nutrition'],
        parameters: [new OA\Parameter(name: 'search', in: 'query', schema: new OA\Schema(type: 'string'))],
        responses: [new OA\Response(response: 200, description: '{status, data}')]
    )]
    public function index(Request $request): JsonResponse
    {
        $request->validate(['search' => ['nullable', 'string', 'max:100']]);
        $search = trim((string) $request->query('search', ''));

        $ingredients = NutritionIngredient::query()
            ->when($search !== '', fn ($query) => $query->where('name', 'like', "%{$search}%"))
            ->orderBy('name')
            ->get();

        return response()->json([
            'status' => 'success',
            'data' => NutritionIngredientResource::collection($ingredients),
        ]);
    }
}
