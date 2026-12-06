<?php

namespace App\Http\Controllers\Api;

use App\Enums\InteractionType;
use App\Http\Controllers\Controller;
use App\Http\Resources\NutritionIngredientResource;
use App\Http\Resources\UserResource;
use App\Models\NutritionIngredient;
use App\Models\SystemDish;
use App\Models\User;
use App\Models\UserDishInteraction;
use App\Services\AllergyMatcher;
use App\Services\DishIngredientParser;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use OpenApi\Attributes as OA;

/**
 * Dữ liệu cá nhân của người đang đăng nhập. Không nhận user_id từ client:
 * mọi thao tác chỉ áp dụng cho chính chủ token.
 */
class MeController extends Controller
{
    #[OA\Get(
        path: '/me/profile',
        summary: 'Hồ sơ cá nhân: dị ứng, món yêu thích/không thích/dị ứng, bài đã đăng',
        security: [['bearerAuth' => []]],
        tags: ['Me'],
        responses: [
            new OA\Response(response: 200, description: '{status, data}'),
            new OA\Response(response: 401, description: 'Chưa đăng nhập'),
        ]
    )]
    // [Thuyết trình slide 3, 15] Hồ sơ cá nhân: dị ứng, yêu thích, không thích; dữ liệu lấy từ token
    public function profile(Request $request): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();

        $dishesByType = fn (InteractionType $type) => SystemDish::query()
            ->join('user_dish_interactions as udi', 'udi.dish_id', '=', 'system_dishes.id')
            ->where('udi.user_id', $user->id)
            ->where('udi.interaction_type', $type->value)
            ->orderByDesc('udi.created_at')
            ->get(['system_dishes.id', 'system_dishes.title', 'system_dishes.slug', 'system_dishes.image_url', 'system_dishes.total_calo', 'system_dishes.favourite_count'])
            ->map(fn (SystemDish $dish) => [
                'id' => $dish->id,
                'title' => $dish->title,
                'slug' => $dish->slug,
                'image_url' => $dish->image_url,
                'total_calo' => (float) $dish->total_calo,
                'favourite_count' => (int) $dish->favourite_count,
            ]);

        $posts = $user->communityPosts()
            ->with('topic:id,title')
            ->latest()
            ->get()
            ->map(fn ($post) => [
                'id' => $post->id,
                'title' => $post->title,
                'servings' => $post->servings,
                'cook_time' => $post->cook_time,
                'status' => $post->status->value,
                'reject_reason' => $post->reject_reason,
                'created_at' => $post->created_at?->toDateTimeString(),
                'topic_title' => $post->topic?->title,
            ]);

        return response()->json([
            'status' => 'success',
            'data' => [
                'user' => new UserResource($user),
                'allergies' => NutritionIngredientResource::collection($user->allergyIngredients()->orderBy('name')->get()),
                'favourites' => $dishesByType(InteractionType::FAVOURITE),
                'dislikes' => $dishesByType(InteractionType::DISLIKE),
                'allergic_dishes' => $dishesByType(InteractionType::ALLERGY),
                'posts' => $posts,
            ],
        ]);
    }

    #[OA\Post(
        path: '/me/allergies',
        summary: 'Thêm nguyên liệu dị ứng theo tên (tự tạo trong nutrition_ingredients nếu chưa có)',
        security: [['bearerAuth' => []]],
        tags: ['Me'],
        responses: [new OA\Response(response: 200, description: '{status, action: ADDED, data}')]
    )]
    public function addAllergyByName(
        Request $request,
        AllergyMatcher $allergyMatcher,
        DishIngredientParser $parser,
    ): JsonResponse {
        $validated = $request->validate(
            ['name' => ['required', 'string', 'min:2', 'max:255']],
            [],
            ['name' => 'tên nguyên liệu'],
        );

        $ids = $allergyMatcher->findOrCreateIngredientIdsByNames([$validated['name']], $parser);
        $ingredient = NutritionIngredient::findOrFail($ids[0]);
        $request->user()->allergyIngredients()->syncWithoutDetaching([$ingredient->id]);

        return response()->json([
            'status' => 'success',
            'action' => 'ADDED',
            'data' => new NutritionIngredientResource($ingredient),
        ]);
    }

    #[OA\Post(
        path: '/me/allergies/{ingredientId}',
        summary: 'Thêm nguyên liệu vào danh sách dị ứng',
        security: [['bearerAuth' => []]],
        tags: ['Me'],
        parameters: [new OA\Parameter(name: 'ingredientId', in: 'path', required: true, schema: new OA\Schema(type: 'integer'))],
        responses: [new OA\Response(response: 200, description: '{status, action: ADDED}')]
    )]
    public function addAllergy(Request $request, NutritionIngredient $ingredient): JsonResponse
    {
        $request->user()->allergyIngredients()->syncWithoutDetaching([$ingredient->id]);

        return response()->json(['status' => 'success', 'action' => 'ADDED']);
    }

    #[OA\Delete(
        path: '/me/allergies/{ingredientId}',
        summary: 'Bỏ nguyên liệu khỏi danh sách dị ứng',
        security: [['bearerAuth' => []]],
        tags: ['Me'],
        parameters: [new OA\Parameter(name: 'ingredientId', in: 'path', required: true, schema: new OA\Schema(type: 'integer'))],
        responses: [new OA\Response(response: 200, description: '{status, action: REMOVED}')]
    )]
    public function removeAllergy(Request $request, NutritionIngredient $ingredient): JsonResponse
    {
        $request->user()->allergyIngredients()->detach($ingredient->id);

        return response()->json(['status' => 'success', 'action' => 'REMOVED']);
    }

    #[OA\Delete(
        path: '/me/interactions/{dishId}/{type}',
        summary: 'Hủy một tương tác (yêu thích/không thích/dị ứng) với món ăn',
        security: [['bearerAuth' => []]],
        tags: ['Me'],
        responses: [new OA\Response(response: 200, description: 'Đã hủy')]
    )]
    public function removeInteraction(Request $request, SystemDish $dish, string $type): JsonResponse
    {
        validator(['type' => $type], ['type' => [Rule::enum(InteractionType::class)]], [], ['type' => 'loại tương tác'])->validate();
        $interactionType = InteractionType::from($type);
        $userId = $request->user()->id;

        DB::transaction(function () use ($dish, $interactionType, $userId) {
            $deleted = UserDishInteraction::query()
                ->where('user_id', $userId)
                ->where('dish_id', $dish->id)
                ->where('interaction_type', $interactionType->value)
                ->delete();

            if ($deleted && $interactionType === InteractionType::FAVOURITE) {
                SystemDish::whereKey($dish->id)->where('favourite_count', '>', 0)->decrement('favourite_count');
            }
        });

        return response()->json(['status' => 'success', 'message' => 'Đã hủy trạng thái tương tác.']);
    }
}
