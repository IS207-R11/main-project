<?php

use App\Enums\ModerationReportStatus;
use App\Enums\PostStatus;
use App\Enums\UserStatus;
use App\Models\AuditLog;
use App\Models\CommunityComment;
use App\Models\CommunityPost;
use App\Models\CommunityTopic;
use App\Models\ModerationReport;
use App\Models\User;
use Illuminate\Database\UniqueConstraintViolationException;

beforeEach(function () {
    $this->author = User::factory()->create();
    $this->moderator = User::factory()->moderator()->create();
    $this->admin = User::factory()->admin()->create();
    $this->topic = CommunityTopic::factory()->create();
});

/**
 * @return array<string, mixed>
 */
function validPostPayload(int $topicId): array
{
    return [
        'topic_id' => $topicId,
        'title' => 'Canh chua cá lóc',
        'story' => 'Món canh quen thuộc của miền Tây.',
        'servings' => 4,
        'cook_time' => '30 phút',
        'ingredients' => ['1 con cá lóc', '2 quả cà chua'],
        'steps' => [['text' => 'Sơ chế cá.', 'image' => null], ['text' => 'Nấu canh.']],
    ];
}

/**
 * @param  array<string, mixed>  $overrides
 * @return array<string, mixed>
 */
function reportPayload(CommunityPost $post, array $overrides = []): array
{
    return array_merge(['target_type' => 'POST', 'target_id' => $post->id, 'reason' => 'Spam'], $overrides);
}

// T1
test('a user submits a valid post which waits for review and is not listed publicly', function () {
    $response = $this->withHeaders(authHeaders($this->author))
        ->postJson('/api/community/posts', validPostPayload($this->topic->id));

    $response->assertCreated()->assertJsonPath('data.status', 'PENDING');

    $post = CommunityPost::findOrFail($response->json('data.id'));
    expect($post->author_id)->toBe($this->author->id)
        ->and($post->status)->toBe(PostStatus::PENDING)
        ->and($this->topic->fresh()->post_count)->toBe(0);

    $this->getJson('/api/community/posts')->assertOk()->assertJsonCount(0, 'data');
    expect(AuditLog::where('action', 'POST_SUBMITTED')->where('target_id', $post->id)->exists())->toBeTrue();
});

// [Thuyết trình slide 16] Test: author_id luôn lấy từ token, không lấy từ payload
test('the author id is always taken from the token, never from the payload', function () {
    $other = User::factory()->create();

    $response = $this->withHeaders(authHeaders($this->author))
        ->postJson('/api/community/posts', validPostPayload($this->topic->id) + ['author_id' => $other->id, 'status' => 'PUBLISHED']);

    $response->assertCreated();
    $post = CommunityPost::findOrFail($response->json('data.id'));
    expect($post->author_id)->toBe($this->author->id)->and($post->status)->toBe(PostStatus::PENDING);
});

// T2
test('posting without steps or with an unknown topic is rejected', function (array $override, string $field) {
    $payload = array_merge(validPostPayload($this->topic->id), $override);

    $this->withHeaders(authHeaders($this->author))
        ->postJson('/api/community/posts', $payload)
        ->assertUnprocessable()
        ->assertJsonValidationErrors([$field]);

    expect(CommunityPost::count())->toBe(0);
})->with([
    'missing steps' => [['steps' => []], 'steps'],
    'unknown topic' => [['topic_id' => 999999], 'topic_id'],
    'missing title' => [['title' => ''], 'title'],
]);

// T3
test('guests cannot post, comment or report', function () {
    $post = CommunityPost::factory()->published()->create();

    $this->postJson('/api/community/posts', validPostPayload($this->topic->id))->assertUnauthorized();
    $this->postJson('/api/community/comments', ['post_id' => $post->id, 'content' => 'Ngon!'])->assertUnauthorized();
    $this->postJson('/api/moderation/reports', reportPayload($post))->assertUnauthorized();
});

// T4
test('regular users cannot use moderation endpoints', function () {
    $post = CommunityPost::factory()->create();
    $headers = authHeaders($this->author);

    $this->withHeaders($headers)->postJson("/api/moderation/posts/{$post->id}/approve")->assertForbidden();
    $this->withHeaders($headers)->postJson("/api/moderation/posts/{$post->id}/reject")->assertForbidden();
    $this->withHeaders($headers)->getJson('/api/moderation/posts')->assertForbidden();
    $this->withHeaders($headers)->getJson('/api/moderation/reports')->assertForbidden();

    expect($post->fresh()->status)->toBe(PostStatus::PENDING);
});

// T5
// [Thuyết trình slide 16] Test: moderator duyệt bài PENDING
test('a moderator approves a pending post', function () {
    $post = CommunityPost::factory()->for($this->topic, 'topic')->create();

    $this->withHeaders(authHeaders($this->moderator))
        ->postJson("/api/moderation/posts/{$post->id}/approve")
        ->assertOk()
        ->assertJsonPath('data.status', 'PUBLISHED');

    $post->refresh();
    expect($post->status)->toBe(PostStatus::PUBLISHED)
        ->and($post->reviewed_by)->toBe($this->moderator->id)
        ->and($this->topic->fresh()->post_count)->toBe(1)
        ->and(AuditLog::where('action', 'POST_APPROVED')->where('target_id', $post->id)->where('actor_id', $this->moderator->id)->exists())->toBeTrue();

    $this->getJson('/api/community/posts')->assertOk()->assertJsonPath('data.0.id', $post->id);
});

test('a moderator rejects a pending post with a reason', function () {
    $post = CommunityPost::factory()->for($this->topic, 'topic')->create();

    $this->withHeaders(authHeaders($this->moderator))
        ->postJson("/api/moderation/posts/{$post->id}/reject", ['reason' => 'Thiếu ảnh minh họa'])
        ->assertOk()
        ->assertJsonPath('data.status', 'DELETED');

    // Xóa mềm: bản ghi và lý do được giữ lại để tác giả xem lại trong hồ sơ.
    $post->refresh();
    expect($post->status)->toBe(PostStatus::DELETED)
        ->and($post->reject_reason)->toBe('Thiếu ảnh minh họa')
        ->and($post->reviewed_by)->toBe($this->moderator->id)
        ->and($this->topic->fresh()->post_count)->toBe(0)
        ->and(AuditLog::where('action', 'POST_REJECTED')->where('target_id', $post->id)->exists())->toBeTrue();

    $this->flushHeaders();
    $this->getJson("/api/community/posts/{$post->id}")->assertNotFound();
});

test('the author sees the rejection reason in their profile', function () {
    $post = CommunityPost::factory()->for($this->topic, 'topic')->for($this->author, 'author')->create();

    $this->withHeaders(authHeaders($this->moderator))
        ->postJson("/api/moderation/posts/{$post->id}/reject", ['reason' => 'Trùng công thức đã có'])
        ->assertOk();

    $this->withHeaders(authHeaders($this->author))->getJson('/api/me/profile')
        ->assertOk()
        ->assertJsonPath('data.posts.0.id', $post->id)
        ->assertJsonPath('data.posts.0.status', 'DELETED')
        ->assertJsonPath('data.posts.0.reject_reason', 'Trùng công thức đã có');
});

test('posts by staff are published immediately', function () {
    $this->withHeaders(authHeaders($this->moderator))
        ->postJson('/api/community/posts', validPostPayload($this->topic->id))
        ->assertCreated()
        ->assertJsonPath('data.status', 'PUBLISHED');

    $post = CommunityPost::firstOrFail();
    expect($this->topic->fresh()->post_count)->toBe(1)
        ->and(AuditLog::where('action', 'POST_PUBLISHED')->where('target_id', $post->id)->exists())->toBeTrue();
});

test('submitting a post is recorded in the audit log without touching the topic counter', function () {
    $this->withHeaders(authHeaders($this->author))
        ->postJson('/api/community/posts', validPostPayload($this->topic->id))
        ->assertCreated();

    $post = CommunityPost::firstOrFail();
    expect($this->topic->fresh()->post_count)->toBe(0)
        ->and(AuditLog::where('action', 'POST_SUBMITTED')->where('target_id', $post->id)->where('actor_id', $this->author->id)->exists())->toBeTrue();
});

test('a moderator hides a published post and the action is audited', function () {
    $post = CommunityPost::factory()->published()->for($this->topic, 'topic')->create();
    $this->topic->update(['post_count' => 1]);

    $this->withHeaders(authHeaders($this->moderator))
        ->postJson("/api/moderation/posts/{$post->id}/hide")
        ->assertOk()
        ->assertJsonPath('data.status', 'HIDDEN');

    expect($post->fresh()->status)->toBe(PostStatus::HIDDEN)
        ->and($this->topic->fresh()->post_count)->toBe(0)
        ->and(AuditLog::where('action', 'POST_HIDDEN')->where('target_id', $post->id)->where('actor_id', $this->moderator->id)->exists())->toBeTrue();

    $this->flushHeaders();
    $this->getJson('/api/community/posts')->assertOk()->assertJsonCount(0, 'data');
});

test('a pending post cannot be hidden', function () {
    $post = CommunityPost::factory()->for($this->topic, 'topic')->create();

    $this->withHeaders(authHeaders($this->moderator))
        ->postJson("/api/moderation/posts/{$post->id}/hide")
        ->assertStatus(409);

    expect($post->fresh()->status)->toBe(PostStatus::PENDING);
});

test('editing a post as a moderator is audited with the changed fields', function () {
    $post = CommunityPost::factory()->published()->for($this->topic, 'topic')->create();

    $this->withHeaders(authHeaders($this->moderator))
        ->putJson("/api/moderation/posts/{$post->id}", ['title' => 'Tiêu đề đã sửa'])
        ->assertOk()
        ->assertJsonPath('data.title', 'Tiêu đề đã sửa');

    $log = AuditLog::where('action', 'POST_UPDATED')->where('target_id', $post->id)->firstOrFail();
    expect($log->actor_id)->toBe($this->moderator->id)
        ->and($log->meta['fields'] ?? null)->toBe(['title']);
});

// [Thuyết trình slide 16] Test: CSDL từ chối báo cáo trùng (unique index)
test('the database rejects a duplicate report from the same user', function () {
    $post = CommunityPost::factory()->published()->create();
    $reporter = User::factory()->create();
    $attributes = ['reporter_id' => $reporter->id, 'target_type' => 'POST', 'target_id' => $post->id, 'reason' => 'Spam', 'status' => 'PENDING'];

    ModerationReport::create($attributes);

    expect(fn () => ModerationReport::create($attributes))->toThrow(UniqueConstraintViolationException::class);
});

// T6
test('approving a post that is not pending is refused and counters do not change', function (string $state) {
    $post = CommunityPost::factory()->for($this->topic, 'topic')->{$state}()->create();
    $this->topic->update(['post_count' => 5]);

    $this->withHeaders(authHeaders($this->moderator))
        ->postJson("/api/moderation/posts/{$post->id}/approve")
        ->assertStatus(409);

    expect($this->topic->fresh()->post_count)->toBe(5);
})->with(['published', 'deleted']);

test('rejecting an already published post is refused', function () {
    $post = CommunityPost::factory()->published()->create();

    $this->withHeaders(authHeaders($this->moderator))
        ->postJson("/api/moderation/posts/{$post->id}/reject")
        ->assertStatus(409);

    expect($post->fresh()->status)->toBe(PostStatus::PUBLISHED);
});

// T7
test('the same user cannot report the same post more than once', function () {
    $post = CommunityPost::factory()->published()->create();
    $reporter = User::factory()->create();

    $this->withHeaders(authHeaders($reporter))->postJson('/api/moderation/reports', reportPayload($post))
        ->assertCreated()
        ->assertJsonPath('auto_hidden', false);
    $this->withHeaders(authHeaders($reporter))->postJson('/api/moderation/reports', reportPayload($post))->assertStatus(409);
    $this->withHeaders(authHeaders($reporter))->postJson('/api/moderation/reports', reportPayload($post))->assertStatus(409);

    expect(ModerationReport::count())->toBe(1)
        ->and($post->fresh()->status)->toBe(PostStatus::PUBLISHED);
});

test('users cannot report their own content', function () {
    $post = CommunityPost::factory()->published()->for($this->author, 'author')->create();

    $this->withHeaders(authHeaders($this->author))
        ->postJson('/api/moderation/reports', reportPayload($post))
        ->assertUnprocessable();

    expect(ModerationReport::count())->toBe(0);
});

test('reporting content that is not public returns 404', function () {
    $post = CommunityPost::factory()->create();

    $this->withHeaders(authHeaders(User::factory()->create()))
        ->postJson('/api/moderation/reports', reportPayload($post))
        ->assertNotFound();
});

// T8
test('three distinct reporters automatically hide the post', function () {
    $post = CommunityPost::factory()->published()->for($this->topic, 'topic')->create();
    $this->topic->update(['post_count' => 1]);
    $reporters = User::factory()->count(3)->create();

    foreach ($reporters->take(2) as $reporter) {
        $this->withHeaders(authHeaders($reporter))->postJson('/api/moderation/reports', reportPayload($post))->assertCreated();
    }
    expect($post->fresh()->status)->toBe(PostStatus::PUBLISHED);

    $this->withHeaders(authHeaders($reporters[2]))
        ->postJson('/api/moderation/reports', reportPayload($post))
        ->assertCreated()
        ->assertJsonPath('auto_hidden', true);

    expect($post->fresh()->status)->toBe(PostStatus::HIDDEN)
        ->and($this->topic->fresh()->post_count)->toBe(0);
    $this->getJson("/api/community/posts/{$post->id}")->assertNotFound();
});

test('a reported comment can be removed by resolving with DELETE_TARGET', function () {
    $comment = CommunityComment::factory()->create();
    $reporter = User::factory()->create();

    $reportId = $this->withHeaders(authHeaders($reporter))
        ->postJson('/api/moderation/reports', ['target_type' => 'COMMENT', 'target_id' => $comment->id, 'reason' => 'Ngôn từ thô tục'])
        ->assertCreated()
        ->json('report_id');

    $this->withHeaders(authHeaders($this->moderator))
        ->postJson("/api/moderation/reports/{$reportId}/resolve", ['action' => 'DELETE_TARGET'])
        ->assertOk();

    expect(CommunityComment::find($comment->id))->toBeNull()
        ->and(ModerationReport::find($reportId)->status)->toBe(ModerationReportStatus::RESOLVED);
});

test('dismissing a report only closes that report', function () {
    $post = CommunityPost::factory()->published()->create();
    $reports = User::factory()->count(2)->create()->map(fn (User $reporter) => $this->withHeaders(authHeaders($reporter))
        ->postJson('/api/moderation/reports', reportPayload($post))
        ->json('report_id'));

    $this->withHeaders(authHeaders($this->moderator))
        ->postJson("/api/moderation/reports/{$reports[0]}/resolve", ['action' => 'DISMISS'])
        ->assertOk();

    expect(ModerationReport::find($reports[0])->status)->toBe(ModerationReportStatus::DISMISSED)
        ->and(ModerationReport::find($reports[1])->status)->toBe(ModerationReportStatus::PENDING)
        ->and($post->fresh()->status)->toBe(PostStatus::PUBLISHED);

    $this->withHeaders(authHeaders($this->moderator))
        ->postJson("/api/moderation/reports/{$reports[0]}/resolve", ['action' => 'DISMISS'])
        ->assertStatus(409);
});

// T9
test('moderators cannot ban users but admins can, and the banned token stops working', function () {
    $post = CommunityPost::factory()->published()->for($this->author, 'author')->create();
    $authorHeaders = authHeaders($this->author);
    $reportId = $this->withHeaders(authHeaders(User::factory()->create()))
        ->postJson('/api/moderation/reports', reportPayload($post))
        ->json('report_id');

    $this->withHeaders(authHeaders($this->moderator))
        ->postJson("/api/moderation/reports/{$reportId}/resolve", ['action' => 'BAN_USER'])
        ->assertForbidden();
    expect($this->author->fresh()->status)->toBe(UserStatus::ACTIVE);

    $this->withHeaders(authHeaders($this->admin))
        ->postJson("/api/moderation/reports/{$reportId}/resolve", ['action' => 'BAN_USER'])
        ->assertOk();

    expect($this->author->fresh()->status)->toBe(UserStatus::BANNED)
        ->and(AuditLog::where('action', 'USER_BANNED')->where('target_id', $this->author->id)->exists())->toBeTrue();

    $this->flushHeaders();
    app('auth')->forgetGuards();
    $this->withHeaders($authorHeaders)->getJson('/api/me/profile')->assertUnauthorized();
});

test('staff accounts cannot be banned through reports', function () {
    $post = CommunityPost::factory()->published()->for($this->moderator, 'author')->create();
    $reportId = $this->withHeaders(authHeaders($this->author))
        ->postJson('/api/moderation/reports', reportPayload($post))
        ->json('report_id');

    $this->withHeaders(authHeaders($this->admin))
        ->postJson("/api/moderation/reports/{$reportId}/resolve", ['action' => 'BAN_USER'])
        ->assertUnprocessable();

    expect($this->moderator->fresh()->status)->toBe(UserStatus::ACTIVE);
});

// T10
test('pending posts are visible to their author and staff only', function () {
    $post = CommunityPost::factory()->for($this->author, 'author')->create();

    $this->withHeaders(authHeaders($this->author))->getJson("/api/community/posts/{$post->id}")
        ->assertOk()
        ->assertJsonPath('data.status', 'PENDING');

    $this->flushHeaders();
    $this->getJson("/api/community/posts/{$post->id}")->assertNotFound();
    $this->withHeaders(authHeaders(User::factory()->create()))->getJson("/api/community/posts/{$post->id}")->assertNotFound();
    $this->withHeaders(authHeaders($this->moderator))->getJson("/api/community/posts/{$post->id}")->assertOk();
});

test('only the author or staff can delete a post', function () {
    $post = CommunityPost::factory()->published()->for($this->author, 'author')->create();

    $this->withHeaders(authHeaders(User::factory()->create()))
        ->deleteJson("/api/community/posts/{$post->id}")
        ->assertForbidden();
    expect($post->fresh()->status)->toBe(PostStatus::PUBLISHED);

    $this->withHeaders(authHeaders($this->author))->deleteJson("/api/community/posts/{$post->id}")->assertOk();
    expect(CommunityPost::find($post->id))->toBeNull();
});

test('comments can only be added to published posts', function () {
    $pending = CommunityPost::factory()->create();
    $published = CommunityPost::factory()->published()->create();
    $headers = authHeaders($this->author);

    $this->withHeaders($headers)
        ->postJson('/api/community/comments', ['post_id' => $pending->id, 'content' => 'Ngon quá'])
        ->assertNotFound();

    $this->withHeaders($headers)
        ->postJson('/api/community/comments', ['post_id' => $published->id, 'content' => 'Ngon quá'])
        ->assertCreated();

    expect(CommunityComment::where('post_id', $published->id)->where('user_id', $this->author->id)->count())->toBe(1);
});

// T12
test('post listing validates the page size', function (int $limit) {
    $this->getJson("/api/community/posts?limit={$limit}")->assertUnprocessable()->assertJsonValidationErrors(['limit']);
})->with([0, 10000]);

test('post listing returns an empty list when there is nothing published', function () {
    CommunityPost::factory()->create();

    $this->getJson('/api/community/posts')
        ->assertOk()
        ->assertJsonPath('total', 0)
        ->assertJsonCount(0, 'data');
});

test('creating a duplicate topic suggests the existing one', function () {
    $headers = authHeaders($this->author);

    $this->withHeaders($headers)
        ->postJson('/api/community/topics', ['title' => $this->topic->title, 'description' => 'Trùng'])
        ->assertStatus(409)
        ->assertJsonPath('status', 'duplicate')
        ->assertJsonPath('suggested_topic.id', $this->topic->id);
});
