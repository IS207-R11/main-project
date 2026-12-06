<?php

use App\Enums\UserRole;
use App\Enums\UserStatus;
use App\Models\AuditLog;
use App\Models\User;
use App\Services\JwtService;
use Illuminate\Support\Facades\Hash;

// [Thuyết trình slide 16] Test: đăng ký với mật khẩu mạnh, nhận token
test('a visitor can sign up with a strong password and receives tokens', function () {
    $response = $this->postJson('/api/auth/signup', [
        'username' => 'bep_nha_lan',
        'email' => 'lan@example.com',
        'password' => 'Secret123!',
    ]);

    $response->assertCreated()
        ->assertJsonStructure(['access_token', 'refresh_token', 'user' => ['id', 'email', 'display_name', 'role']])
        ->assertJsonPath('user.role', 'USER');

    $user = User::where('email', 'lan@example.com')->firstOrFail();
    expect($user->display_name)->toBe('bep_nha_lan')
        ->and($user->role)->toBe(UserRole::USER)
        ->and(Hash::check('Secret123!', $user->password_hash))->toBeTrue();
});

test('sign up cannot escalate the role', function () {
    $this->postJson('/api/auth/signup', [
        'username' => 'hacker',
        'email' => 'hacker@example.com',
        'password' => 'Secret123!',
        'role' => 'ADMIN',
    ])->assertCreated();

    expect(User::where('email', 'hacker@example.com')->value('role'))->toBe(UserRole::USER);
});

test('sign up validates input', function (array $payload, string $field) {
    User::factory()->create(['email' => 'taken@example.com', 'display_name' => 'taken_name']);

    $this->postJson('/api/auth/signup', array_merge([
        'username' => 'new_user',
        'email' => 'new@example.com',
        'password' => 'Secret123!',
    ], $payload))->assertUnprocessable()->assertJsonValidationErrors([$field]);
})->with([
    'weak password' => [['password' => 'password'], 'password'],
    'invalid email' => [['email' => 'not-an-email'], 'email'],
    'duplicate email' => [['email' => 'taken@example.com'], 'email'],
    'duplicate display name' => [['username' => 'taken_name'], 'display_name'],
]);

test('a user can sign in with email or display name', function (string $login) {
    User::factory()->create(['email' => 'an@example.com', 'display_name' => 'an_nguyen']);

    $this->postJson('/api/auth/signin', ['username' => $login, 'password' => 'Password123!'])
        ->assertOk()
        ->assertJsonPath('user.email', 'an@example.com');
})->with(['an@example.com', 'an_nguyen']);

test('sign in fails with a wrong password or a banned account', function () {
    $active = User::factory()->create();
    $banned = User::factory()->banned()->create();

    $this->postJson('/api/auth/signin', ['username' => $active->email, 'password' => 'wrong'])->assertUnauthorized();
    $this->postJson('/api/auth/signin', ['username' => $banned->email, 'password' => 'Password123!'])->assertUnauthorized();
});

test('protected endpoints reject missing, malformed and forged tokens', function () {
    $this->getJson('/api/me/profile')->assertUnauthorized();
    $this->withHeaders(['Authorization' => 'Bearer not-a-jwt'])->getJson('/api/me/profile')->assertUnauthorized();

    $user = User::factory()->create();
    $forged = authHeaders($user)['Authorization'];
    $parts = explode('.', substr($forged, 7));
    $payload = json_decode(base64_decode(strtr($parts[1], '-_', '+/')), true);
    $payload['role'] = 'ADMIN';
    $parts[1] = rtrim(strtr(base64_encode(json_encode($payload)), '+/', '-_'), '=');

    $this->withHeaders(['Authorization' => 'Bearer '.implode('.', $parts)])->getJson('/api/me/profile')->assertUnauthorized();
});

test('refresh token issues a new access token and is revoked on sign out', function () {
    $user = User::factory()->create();
    $refresh = $this->postJson('/api/auth/signin', ['username' => $user->email, 'password' => 'Password123!'])->json('refresh_token');

    $this->postJson('/api/auth/refresh-token', ['refreshToken' => $refresh])
        ->assertOk()
        ->assertJsonStructure(['access_token']);

    $this->postJson('/api/auth/signout', ['refreshToken' => $refresh])->assertOk();

    $this->postJson('/api/auth/refresh-token', ['refreshToken' => $refresh])->assertUnauthorized();
});

test('refreshing rotates the refresh token and the old one expires after the grace period', function () {
    $user = User::factory()->create();
    $old = $this->postJson('/api/auth/signin', ['username' => $user->email, 'password' => 'Password123!'])->json('refresh_token');

    $new = $this->postJson('/api/auth/refresh-token', ['refreshToken' => $old])
        ->assertOk()
        ->assertJsonStructure(['access_token', 'refresh_token'])
        ->json('refresh_token');

    expect($new)->not->toBe($old);

    // Trong thời gian ân hạn, tab khác còn giữ token cũ vẫn làm mới được.
    $this->postJson('/api/auth/refresh-token', ['refreshToken' => $old])->assertOk();

    $this->travel(JwtService::ROTATION_GRACE_SECONDS + 1)->seconds();

    $this->postJson('/api/auth/refresh-token', ['refreshToken' => $old])->assertUnauthorized();
    $this->postJson('/api/auth/refresh-token', ['refreshToken' => $new])->assertOk();
});

test('the owner changes their password with the current password', function () {
    $user = User::factory()->create();
    $headers = authHeaders($user);

    $this->withHeaders($headers)
        ->postJson("/api/auth/change-password/{$user->id}", ['oldPassword' => 'wrong', 'newPassword' => 'NewSecret1!'])
        ->assertUnprocessable()
        ->assertJsonValidationErrors(['oldPassword']);

    $this->withHeaders($headers)
        ->postJson("/api/auth/change-password/{$user->id}", ['oldPassword' => 'Password123!', 'newPassword' => 'NewSecret1!'])
        ->assertOk();

    expect(Hash::check('NewSecret1!', $user->fresh()->password_hash))->toBeTrue();
});

test('only the owner or an admin can change a password', function () {
    $user = User::factory()->create();
    $other = User::factory()->create();
    $admin = User::factory()->admin()->create();

    $this->withHeaders(authHeaders($other))
        ->postJson("/api/auth/change-password/{$user->id}", ['newPassword' => 'NewSecret1!'])
        ->assertForbidden();

    $this->withHeaders(authHeaders($admin))
        ->postJson("/api/auth/change-password/{$user->id}", ['newPassword' => 'NewSecret1!'])
        ->assertOk();

    expect(Hash::check('NewSecret1!', $user->fresh()->password_hash))->toBeTrue()
        ->and(AuditLog::where('action', 'USER_PASSWORD_RESET')->where('target_id', $user->id)->exists())->toBeTrue();
});

test('banned users are blocked even with a previously issued access token', function () {
    $user = User::factory()->create();
    $headers = authHeaders($user);

    $user->update(['status' => UserStatus::BANNED]);

    $this->withHeaders($headers)->getJson('/api/me/profile')->assertUnauthorized();
});
