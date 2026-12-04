<?php

use App\Models\CommunityPost;
use App\Models\NutritionIngredient;
use App\Models\SystemDish;
use App\Models\User;
use App\Models\UserDishInteraction;
use App\Models\UserEatenDish;

beforeEach(function () {
    $this->user = User::factory()->create();
});

// T11
test('the profile requires a token and only returns the caller data', function () {
    $other = User::factory()->create();
    $mine = SystemDish::factory()->create();
    $theirs = SystemDish::factory()->create();
    UserDishInteraction::create(['user_id' => $this->user->id, 'dish_id' => $mine->id, 'interaction_type' => 'FAVOURITE', 'created_at' => now()]);
    UserDishInteraction::create(['user_id' => $other->id, 'dish_id' => $theirs->id, 'interaction_type' => 'FAVOURITE', 'created_at' => now()]);
    CommunityPost::factory()->for($this->user, 'author')->create();

    $this->getJson('/api/me/profile')->assertUnauthorized();
    $this->getJson("/api/me/profile?user_id={$other->id}")->assertUnauthorized();

    $this->withHeaders(authHeaders($this->user))
        ->getJson("/api/me/profile?user_id={$other->id}")
        ->assertOk()
        ->assertJsonPath('data.user.id', $this->user->id)
        ->assertJsonCount(1, 'data.favourites')
        ->assertJsonPath('data.favourites.0.id', $mine->id)
        ->assertJsonCount(1, 'data.posts')
        ->assertJsonPath('data.posts.0.status', 'PENDING');
});

test('users manage their allergy list', function () {
    $ingredient = NutritionIngredient::factory()->create();
    $headers = authHeaders($this->user);

    $this->withHeaders($headers)->postJson("/api/me/allergies/{$ingredient->id}")->assertOk()->assertJsonPath('action', 'ADDED');
    $this->withHeaders($headers)->postJson("/api/me/allergies/{$ingredient->id}")->assertOk();
    expect($this->user->allergyIngredients()->count())->toBe(1);

    $this->withHeaders($headers)->deleteJson("/api/me/allergies/{$ingredient->id}")->assertOk()->assertJsonPath('action', 'REMOVED');
    expect($this->user->allergyIngredients()->count())->toBe(0);

    $this->withHeaders($headers)->postJson('/api/me/allergies/999999')->assertNotFound();
});

test('removing a favourite interaction also lowers the public counter', function () {
    $dish = SystemDish::factory()->create(['favourite_count' => 1]);
    UserDishInteraction::create(['user_id' => $this->user->id, 'dish_id' => $dish->id, 'interaction_type' => 'FAVOURITE', 'created_at' => now()]);

    $this->withHeaders(authHeaders($this->user))->deleteJson("/api/me/interactions/{$dish->slug}/FAVOURITE")->assertOk();

    expect(UserDishInteraction::where('user_id', $this->user->id)->exists())->toBeFalse()
        ->and($dish->fresh()->favourite_count)->toBe(0);
});

test('users log eaten dishes and see their own totals', function () {
    $this->freezeTime();
    $dish = SystemDish::factory()->create(['total_calo' => 450]);
    $headers = authHeaders($this->user);

    $this->withHeaders($headers)
        ->postJson('/api/me/eaten', ['dish_id' => $dish->id, 'meal_session' => 'LUNCH', 'note' => 'Ngon'])
        ->assertCreated();
    $this->withHeaders($headers)
        ->postJson('/api/me/eaten', ['dish_id' => $dish->id, 'meal_session' => 'DINNER'])
        ->assertCreated();
    UserEatenDish::create(['user_id' => User::factory()->create()->id, 'dish_id' => $dish->id, 'meal_session' => 'LUNCH', 'eaten_at' => now()]);

    $this->withHeaders($headers)
        ->getJson('/api/me/eaten?from='.now()->toDateString().'&to='.now()->toDateString())
        ->assertOk()
        ->assertJsonPath('total', 2)
        ->assertJsonPath('total_calo', 900);
});

test('eaten entries are validated', function (array $payload, string $field) {
    $dish = SystemDish::factory()->create();

    $this->withHeaders(authHeaders($this->user))
        ->postJson('/api/me/eaten', array_merge(['dish_id' => $dish->id, 'meal_session' => 'LUNCH'], $payload))
        ->assertUnprocessable()
        ->assertJsonValidationErrors([$field]);
})->with([
    'unknown dish' => [['dish_id' => 999999], 'dish_id'],
    'invalid session' => [['meal_session' => 'MIDNIGHT'], 'meal_session'],
    'future date' => [['eaten_at' => '2999-01-01 08:00:00'], 'eaten_at'],
]);

test('users cannot modify eaten entries of other users', function () {
    $dish = SystemDish::factory()->create();
    $entry = UserEatenDish::create(['user_id' => User::factory()->create()->id, 'dish_id' => $dish->id, 'meal_session' => 'LUNCH', 'eaten_at' => now()]);
    $headers = authHeaders($this->user);

    $this->withHeaders($headers)->putJson("/api/me/eaten/{$entry->id}", ['note' => 'sửa trộm'])->assertNotFound();
    $this->withHeaders($headers)->deleteJson("/api/me/eaten/{$entry->id}")->assertNotFound();

    $this->assertModelExists($entry);
    expect($entry->fresh()->note)->toBeNull();
});

test('users update and delete their own eaten entries', function () {
    $dish = SystemDish::factory()->create();
    $entry = UserEatenDish::create(['user_id' => $this->user->id, 'dish_id' => $dish->id, 'meal_session' => 'LUNCH', 'eaten_at' => now()]);
    $headers = authHeaders($this->user);

    $this->withHeaders($headers)->putJson("/api/me/eaten/{$entry->id}", ['meal_session' => 'BREAKFAST'])->assertOk();
    expect($entry->fresh()->meal_session->value)->toBe('BREAKFAST');

    $this->withHeaders($headers)->deleteJson("/api/me/eaten/{$entry->id}")->assertOk();
    $this->assertModelMissing($entry);
});
