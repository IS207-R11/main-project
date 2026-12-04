<?php

use App\Models\SystemDish;
use App\Services\DishIngredientParser;

test('inferred ingredients never carry a database id', function () {
    $result = app(DishIngredientParser::class)->inferIngredients([
        'ingredients' => ['300g thịt heo', '2 quả trứng', 'Hành lá'],
    ]);

    expect($result['ingredients'])->toHaveCount(3)
        ->and(collect($result['ingredients'])->pluck('ingredient_id')->filter()->all())->toBe([])
        ->and(collect($result['ingredients'])->pluck('inferred')->unique()->all())->toBe([true])
        ->and($result['total_calo'])->toBeGreaterThan(0);
});

test('dish detail falls back to inferred ingredients without ids', function () {
    $dish = SystemDish::factory()->create([
        'instructions' => json_encode(['ingredients' => ['200g ức gà', '1 củ hành tím']], JSON_UNESCAPED_UNICODE),
    ]);

    $this->getJson("/api/system-dishes/{$dish->slug}")
        ->assertOk()
        ->assertJsonCount(2, 'data.ingredients')
        ->assertJsonPath('data.ingredients.0.ingredient_id', null)
        ->assertJsonPath('data.ingredients.0.inferred', true);
});
