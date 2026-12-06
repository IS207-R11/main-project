<?php

use App\Enums\UserRole;
use App\Enums\UserStatus;
use App\Models\AuditLog;
use App\Models\User;

beforeEach(function () {
    $this->user = User::factory()->create();
    $this->moderator = User::factory()->moderator()->create();
    $this->admin = User::factory()->admin()->create();
});

test('listing users requires a staff role', function () {
    $this->getJson('/api/users')->assertUnauthorized();
    $this->withHeaders(authHeaders($this->user))->getJson('/api/users')->assertForbidden();

    $this->withHeaders(authHeaders($this->moderator))
        ->getJson('/api/users?role=ADMIN')
        ->assertOk()
        ->assertJsonPath('total_records', 1)
        ->assertJsonPath('data.0.id', $this->admin->id);
});

test('users can read and update only their own profile', function () {
    $other = User::factory()->create();

    $this->withHeaders(authHeaders($this->user))->getJson("/api/users/{$other->id}")->assertForbidden();
    $this->withHeaders(authHeaders($this->user))->putJson("/api/users/{$other->id}", ['display_name' => 'bi_doi_ten'])->assertForbidden();

    $this->withHeaders(authHeaders($this->user))
        ->putJson("/api/users/{$this->user->id}", ['display_name' => 'ten_moi', 'role' => 'ADMIN'])
        ->assertOk()
        ->assertJsonPath('data.display_name', 'ten_moi');

    $this->user->refresh();
    expect($this->user->display_name)->toBe('ten_moi')
        ->and($this->user->role)->toBe(UserRole::USER)
        ->and($other->fresh()->display_name)->not->toBe('bi_doi_ten');
});

test('only admins change roles and never their own', function () {
    $this->withHeaders(authHeaders($this->moderator))
        ->putJson("/api/users/{$this->user->id}/change-role", ['role' => 'ADMIN'])
        ->assertForbidden();

    $this->withHeaders(authHeaders($this->admin))
        ->putJson("/api/users/{$this->admin->id}/change-role", ['role' => 'USER'])
        ->assertUnprocessable();

    $this->withHeaders(authHeaders($this->admin))
        ->putJson("/api/users/{$this->user->id}/change-role", ['role' => 'MODERATOR'])
        ->assertOk();

    expect($this->user->fresh()->role)->toBe(UserRole::MODERATOR)
        ->and(AuditLog::where('action', 'USER_ROLE_CHANGED')->where('target_id', $this->user->id)->exists())->toBeTrue();
});

test('only admins can lock or unlock accounts', function () {
    $this->withHeaders(authHeaders($this->moderator))
        ->putJson("/api/users/{$this->user->id}/change-status", ['status' => 'BANNED'])
        ->assertForbidden();
    $this->withHeaders(authHeaders($this->moderator))
        ->putJson("/api/users/{$this->admin->id}/change-status", ['status' => 'BANNED'])
        ->assertForbidden();
    expect($this->user->fresh()->status)->toBe(UserStatus::ACTIVE)
        ->and($this->admin->fresh()->status)->toBe(UserStatus::ACTIVE);

    $this->withHeaders(authHeaders($this->admin))
        ->putJson("/api/users/{$this->user->id}/change-status", ['status' => 'BANNED'])
        ->assertOk();
    expect($this->user->fresh()->status)->toBe(UserStatus::BANNED)
        ->and(AuditLog::where('action', 'USER_STATUS_CHANGED')->where('target_id', $this->user->id)->exists())->toBeTrue();

    $this->withHeaders(authHeaders($this->admin))
        ->putJson("/api/users/{$this->user->id}/change-status", ['status' => 'ACTIVE'])
        ->assertOk();
    expect($this->user->fresh()->status)->toBe(UserStatus::ACTIVE);
});

test('role and status values are validated', function () {
    $this->withHeaders(authHeaders($this->admin))
        ->putJson("/api/users/{$this->user->id}/change-role", ['role' => 'SUPERADMIN'])
        ->assertUnprocessable()
        ->assertJsonValidationErrors(['role']);
});

test('admins can delete accounts and every deletion is audited', function () {
    $secondAdmin = User::factory()->admin()->create();

    $this->withHeaders(authHeaders($this->admin))->deleteJson("/api/users/{$secondAdmin->id}")->assertOk();
    $this->assertModelMissing($secondAdmin);

    $this->withHeaders(authHeaders($this->admin))->deleteJson("/api/users/{$this->user->id}")->assertOk();
    expect(AuditLog::where('action', 'USER_DELETED')->count())->toBe(2);
});

test('the last remaining admin cannot delete their own account', function () {
    $this->withHeaders(authHeaders($this->admin))->deleteJson("/api/users/{$this->admin->id}")->assertUnprocessable();

    $this->assertModelExists($this->admin);
});

test('users can delete their own account', function () {
    $this->withHeaders(authHeaders($this->user))->deleteJson("/api/users/{$this->user->id}")->assertOk();

    $this->assertModelMissing($this->user);
});

test('unknown users return 404 for staff', function () {
    $this->withHeaders(authHeaders($this->admin))->getJson('/api/users/999999')->assertNotFound();
});
