<?php

use App\Models\AuditLog;
use App\Models\NutritionIngredient;
use App\Models\SystemDish;
use App\Models\User;
use App\Models\UserDishInteraction;

beforeEach(function () {
    $this->user = User::factory()->create();
    $this->admin = User::factory()->admin()->create();
});

test('anyone can browse dishes with search and pagination limits', function () {
    SystemDish::factory()->create(['title' => 'Canh chua cá lóc', 'slug' => 'canh-chua-ca-loc']);
    SystemDish::factory()->count(3)->create();

    $this->getJson('/api/system-dishes?search=canh chua')
        ->assertOk()
        ->assertJsonPath('total', 1)
        ->assertJsonPath('data.0.title', 'Canh chua cá lóc');

    $this->getJson('/api/system-dishes?limit=2')->assertOk()->assertJsonPath('total', 4)->assertJsonCount(2, 'data');
    $this->getJson('/api/system-dishes?limit=1000')->assertUnprocessable()->assertJsonValidationErrors(['limit']);
});

test('search matches dish titles accurately for Vietnamese (accented/unaccented/mixed) and English terms', function () {
    $egg = NutritionIngredient::factory()->create(['name' => 'Trứng gà']);
    $chicken = SystemDish::factory()->create(['title' => 'Gà chiên nước mắm', 'slug' => 'ga-chien-nuoc-mam']);
    $mushroom = SystemDish::factory()->create(['title' => 'Nấm chiên giòn', 'slug' => 'nam-chien-gion']);
    $mushroom->ingredients()->attach($egg->id, ['weight_in_grams' => 50, 'quantity_display' => '1 quả']);
    $tofu = SystemDish::factory()->create(['title' => 'Đậu hũ hấp tôm', 'slug' => 'dau-hu-hap-tom']);
    $duck = SystemDish::factory()->create(['title' => 'Vịt xào lá mắc mật', 'slug' => 'vit-xao-la-mac-mat']);
    SystemDish::factory()->create(['title' => 'Gạo lứt muối mè', 'slug' => 'gao-lut-muoi-me']);

    // Có dấu: chỉ khớp đúng tên món có "Gà", không khớp "Nấm chiên giòn" dù có nguyên liệu "Trứng gà"
    $this->getJson('/api/system-dishes?search='.urlencode('Gà'))
        ->assertOk()
        ->assertJsonPath('total', 1)
        ->assertJsonPath('data.0.id', $chicken->id);

    // Không dấu (kể cả d/đ): "Ga" khớp "Gà", không dính "Gạo lứt"; "dau hu" khớp "Đậu hũ"
    $this->getJson('/api/system-dishes?search=Ga')
        ->assertOk()
        ->assertJsonPath('total', 1)
        ->assertJsonPath('data.0.id', $chicken->id);

    $this->getJson('/api/system-dishes?search='.urlencode('dau hu'))
        ->assertOk()
        ->assertJsonPath('total', 1)
        ->assertJsonPath('data.0.id', $tofu->id);

    // Gõ lẫn có dấu + không dấu hoặc bỏ bớt từ đệm ở giữa
    $this->getJson('/api/system-dishes?search='.urlencode('gà chien'))
        ->assertOk()
        ->assertJsonPath('total', 1)
        ->assertJsonPath('data.0.id', $chicken->id);

    $this->getJson('/api/system-dishes?search='.urlencode('vit mac mat'))
        ->assertOk()
        ->assertJsonPath('total', 1)
        ->assertJsonPath('data.0.id', $duck->id);

    // Tiếng Anh cho nhiều loại món khác nhau
    $this->getJson('/api/system-dishes?search=chicken')
        ->assertOk()
        ->assertJsonPath('total', 1)
        ->assertJsonPath('data.0.id', $chicken->id);

    $this->getJson('/api/system-dishes?search='.urlencode('fried chicken'))
        ->assertOk()
        ->assertJsonPath('total', 1)
        ->assertJsonPath('data.0.id', $chicken->id);

    $this->getJson('/api/system-dishes?search=tofu')
        ->assertOk()
        ->assertJsonPath('total', 1)
        ->assertJsonPath('data.0.id', $tofu->id);

    $this->getJson('/api/system-dishes?search=duck')
        ->assertOk()
        ->assertJsonPath('total', 1)
        ->assertJsonPath('data.0.id', $duck->id);
});

test('allergy ingredients mirror prepared ingredients and selecting any prepared ingredient name saves and filters matching dishes', function () {
    $egg = NutritionIngredient::factory()->create(['name' => 'Trứng gà']);

    $dish = SystemDish::factory()->create([
        'title' => 'Canh đậu hũ hạt sen',
        'slug' => 'canh-dau-hu-hat-sen',
        'instructions' => json_encode([
            'ingredients' => [
                'Đậu hũ non 1 miếng',
                'Hạt sen tươi 100g',
                'Hành tím thái lát 20g',
                'Hạt sen tươi 50g',
            ],
        ], JSON_UNESCAPED_UNICODE),
    ]);
    $otherLotusDish = SystemDish::factory()->create([
        'title' => 'Chè hạt sen táo đỏ',
        'slug' => 'che-hat-sen-tao-do',
        'instructions' => json_encode(['ingredients' => ['Hạt sen 150g']], JSON_UNESCAPED_UNICODE),
    ]);
    $eggDish = SystemDish::factory()->create([
        'title' => 'Bánh quẩy nhồi chả tôm',
        'slug' => 'banh-quay-nhoi-cha-tom',
        'instructions' => json_encode(['ingredients' => ['Lòng trắng trứng gà 1 quả']], JSON_UNESCAPED_UNICODE),
    ]);
    $safeDish = SystemDish::factory()->create([
        'title' => 'Canh rau cải xanh',
        'slug' => 'canh-rau-cai-xanh',
        'instructions' => json_encode(['ingredients' => ['Rau cải xanh 200g']], JSON_UNESCAPED_UNICODE),
    ]);

    // 1. allergy_ingredients trùng đúng tên với Nguyên liệu chuẩn bị (và đã loại trùng)
    $allergyNames = collect($this->getJson("/api/system-dishes/{$dish->slug}")
        ->assertOk()
        ->json('data.allergy_ingredients'))
        ->pluck('name')
        ->all();

    expect($allergyNames)->toBe(['Đậu hũ non', 'Hạt sen tươi', 'Hành tím thái lát']);

    // 2. Chọn báo dị ứng bằng tên nguyên liệu chuẩn bị chưa có sẵn trong DB → tự tạo + ẩn cả món khác chứa Hạt sen
    $this->withHeaders(authHeaders($this->user))
        ->postJson("/api/system-dishes/{$dish->id}/interactions", [
            'interaction_type' => 'ALLERGY',
            'allergy_ingredient_names' => ['Hạt sen tươi'],
        ])
        ->assertOk();

    // 3. Đồng thời dị ứng Trứng gà qua ID → món có "Lòng trắng trứng gà" cũng bị ẩn dù không có pivot
    $this->user->allergyIngredients()->syncWithoutDetaching([$egg->id]);

    $visibleIds = collect($this->withHeaders(authHeaders($this->user))
        ->getJson('/api/system-dishes')
        ->assertOk()
        ->json('data'))
        ->pluck('id')
        ->all();

    expect($visibleIds)
        ->toContain($safeDish->id)
        ->not->toContain($dish->id)
        ->not->toContain($otherLotusDish->id)
        ->not->toContain($eggDish->id);
});

test('compound comma-separated ingredient lines are split cleanly and users can add custom allergies by name', function () {
    $dish = SystemDish::factory()->create([
        'title' => 'Gỏi gà mè rang',
        'slug' => 'goi-ga-me-rang',
        'instructions' => json_encode([
            'ingredients' => [
                'Mè rang, tiêu, đường, nước mắm, dầu ăn Vừa đủ',
                'Rau thơm (ngò, húng, quế) 20g',
            ],
        ], JSON_UNESCAPED_UNICODE),
    ]);

    $allergyNames = collect($this->getJson("/api/system-dishes/{$dish->slug}")
        ->assertOk()
        ->json('data.allergy_ingredients'))
        ->pluck('name')
        ->all();

    expect($allergyNames)->toBe([
        'Mè rang',
        'Tiêu',
        'Đường',
        'Nước mắm',
        'Dầu ăn',
        'Rau thơm (ngò, húng, quế)',
    ]);

    // Thêm nguyên liệu tùy ý trực tiếp từ Hồ sơ cá nhân theo tên
    $this->withHeaders(authHeaders($this->user))
        ->postJson('/api/me/allergies', ['name' => 'Mè rang'])
        ->assertOk()
        ->assertJsonPath('data.name', 'Mè rang');

    $visibleIds = collect($this->withHeaders(authHeaders($this->user))
        ->getJson('/api/system-dishes')
        ->assertOk()
        ->json('data'))
        ->pluck('id')
        ->all();

    expect($visibleIds)->not->toContain($dish->id);
});

test('dish detail resolves by slug or id and returns 404 otherwise', function () {
    $dish = SystemDish::factory()->create();

    $this->getJson("/api/system-dishes/{$dish->slug}")->assertOk()->assertJsonPath('data.id', $dish->id);
    $this->getJson("/api/system-dishes/{$dish->id}")->assertOk()->assertJsonPath('data.slug', $dish->slug);
    $this->getJson('/api/system-dishes/khong-ton-tai')->assertNotFound();
});

test('dish detail returns ingredients, nutrition breakdown, and user flags without redundant dish query', function () {
    $chicken = NutritionIngredient::factory()->create(['name' => 'Thịt gà ta', 'calo_per_100g' => 199, 'refuse_rate' => 25]);
    $dish = SystemDish::factory()->create([
        'title' => 'Gà nướng mật ong',
        'slug' => 'ga-nuong-mat-ong',
        'total_calo' => 320,
        'instructions' => json_encode([
            'servings' => '2 người',
            'cook_time' => '25 phút',
            'ingredients' => ['Thịt gà ta 200g'],
            'steps' => ['Ướp gà và nướng chín.'],
        ], JSON_UNESCAPED_UNICODE),
    ]);
    $dish->ingredients()->attach($chicken->id, ['quantity_display' => '200g', 'weight_in_grams' => 200]);

    $guestRes = $this->getJson("/api/system-dishes/{$dish->slug}")->assertOk();
    expect($guestRes->json('data.ingredients.0.name'))->toBe('Thịt gà ta')
        ->and($guestRes->json('data.allergy_ingredients.0.name'))->toBe('Thịt gà ta')
        ->and((float) $guestRes->json('data.total_calo'))->toBe(320.0)
        ->and($guestRes->json('data'))->not->toHaveKey('is_favourited')
        ->and($guestRes->json('data'))->not->toHaveKey('is_disliked')
        ->and($guestRes->json('data'))->not->toHaveKey('is_allergic');

    UserDishInteraction::create(['user_id' => $this->user->id, 'dish_id' => $dish->id, 'interaction_type' => 'FAVOURITE', 'created_at' => now()]);
    UserDishInteraction::create(['user_id' => $this->user->id, 'dish_id' => $dish->id, 'interaction_type' => 'DISLIKE', 'created_at' => now()]);
    UserDishInteraction::create(['user_id' => $this->user->id, 'dish_id' => $dish->id, 'interaction_type' => 'ALLERGY', 'created_at' => now()]);
    $authRes = $this->withHeaders(authHeaders($this->user))
        ->getJson("/api/system-dishes/{$dish->slug}")
        ->assertOk();
    expect($authRes->json('data.is_favourited'))->toBeTrue()
        ->and($authRes->json('data.is_disliked'))->toBeTrue()
        ->and($authRes->json('data.is_allergic'))->toBeTrue();
});

test('dishes containing a user allergy or marked disliked are hidden from that user only', function () {
    $peanut = NutritionIngredient::factory()->create(['name' => 'Đậu phộng']);
    $withPeanut = SystemDish::factory()->create();
    $withPeanut->ingredients()->attach($peanut->id, ['quantity_display' => '50g', 'weight_in_grams' => 50]);
    $disliked = SystemDish::factory()->create();
    $safe = SystemDish::factory()->create();

    $this->user->allergyIngredients()->attach($peanut->id);
    UserDishInteraction::create(['user_id' => $this->user->id, 'dish_id' => $disliked->id, 'interaction_type' => 'DISLIKE', 'created_at' => now()]);

    $ids = collect($this->withHeaders(authHeaders($this->user))->getJson('/api/system-dishes')->assertOk()->json('data'))->pluck('id');
    expect($ids->all())->toBe([$safe->id]);

    $this->flushHeaders();
    $this->getJson('/api/system-dishes')->assertOk()->assertJsonPath('total', 3);
});

test('toggling a favourite updates the public counter and the user flag', function () {
    $dish = SystemDish::factory()->create();
    $headers = authHeaders($this->user);

    $this->withHeaders($headers)
        ->postJson("/api/system-dishes/{$dish->slug}/interactions", ['interaction_type' => 'FAVOURITE'])
        ->assertOk()
        ->assertJsonPath('active', true);
    expect($dish->fresh()->favourite_count)->toBe(1);

    $this->withHeaders($headers)->getJson('/api/system-dishes')->assertJsonPath('data.0.is_favourited', true);

    $this->withHeaders($headers)
        ->postJson("/api/system-dishes/{$dish->slug}/interactions", ['interaction_type' => 'FAVOURITE'])
        ->assertOk()
        ->assertJsonPath('active', false);
    expect($dish->fresh()->favourite_count)->toBe(0);
});

test('interactions require login and a valid type', function () {
    $dish = SystemDish::factory()->create();

    $this->postJson("/api/system-dishes/{$dish->slug}/interactions", ['interaction_type' => 'FAVOURITE'])->assertUnauthorized();
    $this->withHeaders(authHeaders($this->user))
        ->postJson("/api/system-dishes/{$dish->slug}/interactions", ['interaction_type' => 'LOVE'])
        ->assertUnprocessable()
        ->assertJsonValidationErrors(['interaction_type']);
});

test('marking a dish as allergic stores the chosen ingredients as allergies', function () {
    $shrimp = NutritionIngredient::factory()->create();
    $dish = SystemDish::factory()->create();

    $this->withHeaders(authHeaders($this->user))
        ->postJson("/api/system-dishes/{$dish->slug}/interactions", ['interaction_type' => 'ALLERGY', 'allergy_ingredient_ids' => [$shrimp->id]])
        ->assertOk();

    expect($this->user->allergyIngredients()->pluck('nutrition_ingredients.id')->all())->toBe([$shrimp->id]);
});

test('only admins can create dishes and calories are computed on the server', function () {
    $rice = NutritionIngredient::factory()->create(['calo_per_100g' => 130, 'refuse_rate' => 0]);
    $egg = NutritionIngredient::factory()->create(['calo_per_100g' => 150, 'refuse_rate' => 10]);
    $payload = [
        'title' => 'Cơm chiên trứng',
        'instructions' => 'Chiên cơm với trứng.',
        'ingredients' => [
            ['ingredient_id' => $rice->id, 'weight_in_grams' => 200],
            ['ingredient_id' => $egg->id, 'weight_in_grams' => 100, 'quantity_display' => '2 quả'],
        ],
    ];

    $this->postJson('/api/system-dishes', $payload)->assertUnauthorized();
    $this->withHeaders(authHeaders($this->user))->postJson('/api/system-dishes', $payload)->assertForbidden();

    $response = $this->withHeaders(authHeaders($this->admin))->postJson('/api/system-dishes', $payload);

    $response->assertCreated();
    $dish = SystemDish::findOrFail($response->json('data.id'));
    // 200g * 1.30 + 100g * 0.9 * 1.50 = 260 + 135
    expect((float) $dish->total_calo)->toBe(395.0)
        ->and($dish->ingredients()->count())->toBe(2)
        ->and(AuditLog::where('action', 'SYSTEM_DISH_CREATED')->where('target_id', $dish->id)->exists())->toBeTrue();
});

test('dish creation validates ingredients', function () {
    $this->withHeaders(authHeaders($this->admin))
        ->postJson('/api/system-dishes', ['title' => 'Món lạ', 'instructions' => 'x', 'ingredients' => [['ingredient_id' => 999999, 'weight_in_grams' => 10]]])
        ->assertUnprocessable()
        ->assertJsonValidationErrors(['ingredients.0.ingredient_id']);
});

test('admins can delete a dish together with its dependent rows', function () {
    $dish = SystemDish::factory()->create();
    UserDishInteraction::create(['user_id' => $this->user->id, 'dish_id' => $dish->id, 'interaction_type' => 'FAVOURITE', 'created_at' => now()]);

    $this->withHeaders(authHeaders($this->user))->deleteJson("/api/system-dishes/{$dish->id}")->assertForbidden();
    $this->withHeaders(authHeaders($this->admin))->deleteJson("/api/system-dishes/{$dish->id}")->assertOk();

    $this->assertModelMissing($dish);
    expect(UserDishInteraction::where('dish_id', $dish->id)->exists())->toBeFalse();
});

test('the anonymous dish list cache is refreshed after a dish is created', function () {
    $this->getJson('/api/system-dishes')->assertJsonPath('total', 0);

    SystemDish::factory()->create();
    $this->getJson('/api/system-dishes')->assertJsonPath('total', 0);

    $rice = NutritionIngredient::factory()->create();
    $this->withHeaders(authHeaders($this->admin))->postJson('/api/system-dishes', [
        'title' => 'Cơm trắng',
        'instructions' => 'Nấu cơm.',
        'ingredients' => [['ingredient_id' => $rice->id, 'weight_in_grams' => 100]],
    ])->assertCreated();

    $this->flushHeaders();
    app('auth')->forgetGuards();
    $this->getJson('/api/system-dishes')->assertJsonPath('total', 2);
});

test('the tinder game returns random dishes and respects the limit', function () {
    SystemDish::factory()->count(5)->create();

    $this->getJson('/api/mini-games/tinder?limit=3')
        ->assertOk()
        ->assertJsonPath('total', 5)
        ->assertJsonPath('count', 3);

    $this->getJson('/api/mini-games/tinder?limit=0')->assertUnprocessable();
    $this->getJson('/api/mini-games/tinder?dietary=khong-hop-le')->assertUnprocessable();
});

test('the gacha game never returns dishes the user is allergic to', function () {
    $peanut = NutritionIngredient::factory()->create(['name' => 'Đậu phộng']);
    $unsafe = SystemDish::factory()->create();
    $unsafe->ingredients()->attach($peanut->id, ['quantity_display' => '10g', 'weight_in_grams' => 10]);
    SystemDish::factory()->count(3)->create();
    $this->user->allergyIngredients()->attach($peanut->id);

    $ids = collect($this->withHeaders(authHeaders($this->user))
        ->postJson('/api/mini-games/gacha', ['dish_count' => 10])
        ->assertOk()
        ->json('data'))->pluck('id');

    expect($ids)->toHaveCount(3)->and($ids->contains($unsafe->id))->toBeFalse();
});

test('nutrition ingredients are public', function () {
    NutritionIngredient::factory()->count(2)->create();

    $this->getJson('/api/nutrition-ingredients')->assertOk()->assertJsonCount(2, 'data');
});
