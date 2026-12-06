<?php

namespace App\Http\Controllers\Api;

use App\Enums\InteractionType;
use App\Http\Controllers\Controller;
use App\Http\Requests\ToggleDishInteractionRequest;
use App\Models\SystemDish;
use App\Models\User;
use App\Models\UserDishInteraction;
use App\Services\AllergyMatcher;
use App\Services\DishIngredientParser;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use OpenApi\Attributes as OA;

/**
 * Tương tác riêng tư của người dùng với món ăn: yêu thích / không thích / dị ứng.
 */
class DishInteractionController extends Controller
{
    #[OA\Post(
        path: '/system-dishes/{id}/interactions',
        summary: 'Bật/tắt tương tác FAVOURITE, DISLIKE, ALLERGY với món ăn',
        security: [['bearerAuth' => []]],
        tags: ['System dishes'],
        parameters: [new OA\Parameter(name: 'id', in: 'path', required: true, schema: new OA\Schema(type: 'string'))],
        responses: [
            new OA\Response(response: 200, description: '{status, interaction_type, active}'),
            new OA\Response(response: 401, description: 'Chưa đăng nhập'),
            new OA\Response(response: 422, description: 'Dữ liệu không hợp lệ'),
        ]
    )]
    public function toggle(
        ToggleDishInteractionRequest $request,
        SystemDish $dish,
        AllergyMatcher $allergyMatcher,
        DishIngredientParser $parser,
    ): JsonResponse {
        /** @var User $user */
        $user = $request->user();
        $type = InteractionType::from($request->validated('interaction_type'));
        $allergyIngredientIds = $request->validated('allergy_ingredient_ids') ?? [];
        $allergyIngredientNames = $request->validated('allergy_ingredient_names') ?? [];

        $active = DB::transaction(function () use ($user, $dish, $type, $allergyIngredientIds, $allergyIngredientNames, $allergyMatcher, $parser) {
            $existing = UserDishInteraction::query()
                ->where('user_id', $user->id)
                ->where('dish_id', $dish->id)
                ->where('interaction_type', $type->value);

            if ($existing->exists()) {
                $existing->delete();
                if ($type === InteractionType::FAVOURITE) {
                    SystemDish::whereKey($dish->id)->where('favourite_count', '>', 0)->decrement('favourite_count');
                }

                return false;
            }

            UserDishInteraction::create([
                'user_id' => $user->id,
                'dish_id' => $dish->id,
                'interaction_type' => $type,
                'created_at' => now(),
            ]);

            if ($type === InteractionType::FAVOURITE) {
                SystemDish::whereKey($dish->id)->increment('favourite_count');
            }

            if ($type === InteractionType::ALLERGY && ($allergyIngredientIds !== [] || $allergyIngredientNames !== [])) {
                $resolvedIds = $allergyIngredientNames !== []
                    ? $allergyMatcher->findOrCreateIngredientIdsByNames($allergyIngredientNames, $parser)
                    : [];
                $mergedIds = array_values(array_unique(array_merge($allergyIngredientIds, $resolvedIds)));
                if ($mergedIds !== []) {
                    $user->allergyIngredients()->syncWithoutDetaching($mergedIds);
                }
            }

            return true;
        });

        if ($type === InteractionType::FAVOURITE) {
            Cache::increment('system_dishes:version');
        }

        return response()->json([
            'status' => 'success',
            'interaction_type' => $type->value,
            'active' => $active,
            'favourite_count' => (int) $dish->fresh()->favourite_count,
        ]);
    }
}
