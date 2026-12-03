<?php

use App\Models\AuditLog;
use App\Models\CommunityPost;
use App\Models\FeedbackReport;
use App\Models\User;

beforeEach(function () {
    $this->user = User::factory()->create();
    $this->moderator = User::factory()->moderator()->create();
    $this->admin = User::factory()->admin()->create();
});

test('dashboard statistics are restricted to staff', function () {
    $this->getJson('/api/admin/stats')->assertUnauthorized();
    $this->withHeaders(authHeaders($this->user))->getJson('/api/admin/stats')->assertForbidden();
    $this->withHeaders(authHeaders($this->moderator))->getJson('/api/admin/stats')->assertOk();
});

test('dashboard statistics summarise moderation activity', function () {
    $this->freezeTime();
    CommunityPost::factory()->count(2)->create();
    CommunityPost::factory()->published()->create();

    $response = $this->withHeaders(authHeaders($this->admin))->getJson('/api/admin/stats?days=7');

    $response->assertOk()
        ->assertJsonPath('data.totals.users', User::count())
        ->assertJsonPath('data.totals.pending_posts', 2)
        ->assertJsonCount(7, 'data.daily')
        ->assertJsonPath('data.daily.6.date', now()->toDateString())
        ->assertJsonPath('data.daily.6.posts_submitted', 3);

    $statuses = collect($response->json('data.posts_by_status'))->pluck('total', 'status');
    expect($statuses['PENDING'])->toBe(2)->and($statuses['PUBLISHED'])->toBe(1);

    $this->withHeaders(authHeaders($this->admin))->getJson('/api/admin/stats?days=1000')->assertUnprocessable();
});

test('audit logs are admin only', function () {
    AuditLog::create(['actor_id' => $this->admin->id, 'action' => 'USER_ROLE_CHANGED', 'target_type' => 'USER', 'target_id' => $this->user->id, 'created_at' => now()]);

    $this->withHeaders(authHeaders($this->moderator))->getJson('/api/admin/audit-logs')->assertForbidden();
    $this->withHeaders(authHeaders($this->admin))
        ->getJson('/api/admin/audit-logs')
        ->assertOk()
        ->assertJsonPath('total_records', 1);
});

test('users send feedback that staff can review and admins can resolve', function () {
    $this->postJson('/api/feedback-reports', ['content' => 'Trang bị lỗi khi tải ảnh.'])->assertUnauthorized();

    $id = $this->withHeaders(authHeaders($this->user))
        ->postJson('/api/feedback-reports', ['type' => 'ERROR', 'title' => 'Lỗi tải ảnh', 'content' => 'Trang bị lỗi khi tải ảnh.'])
        ->assertCreated()
        ->json('data.report_id');

    $feedback = FeedbackReport::findOrFail($id);
    expect($feedback->author_id)->toBe($this->user->id)->and($feedback->status->value)->toBe('PENDING');

    $this->withHeaders(authHeaders($this->user))->getJson('/api/feedback-reports')->assertForbidden();
    $this->withHeaders(authHeaders($this->moderator))->getJson('/api/feedback-reports')->assertOk()->assertJsonPath('total_records', 1);

    $this->withHeaders(authHeaders($this->moderator))
        ->putJson("/api/feedback-reports/{$id}/status", ['status' => 'RESOLVED'])
        ->assertForbidden();

    $this->withHeaders(authHeaders($this->admin))
        ->putJson("/api/feedback-reports/{$id}/status", ['status' => 'RESOLVED'])
        ->assertOk();

    $feedback->refresh();
    expect($feedback->status->value)->toBe('RESOLVED')
        ->and($feedback->resolved_by)->toBe($this->admin->id);
});

test('feedback content must be meaningful', function () {
    $this->withHeaders(authHeaders($this->user))
        ->postJson('/api/feedback-reports', ['content' => 'ngắn'])
        ->assertUnprocessable()
        ->assertJsonValidationErrors(['content']);
});
