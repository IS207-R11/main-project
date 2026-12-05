<?php

use App\Models\CommunityComment;
use App\Models\CommunityPost;
use App\Models\User;
use App\Services\CloudinaryImageCleaner;
use Illuminate\Support\Facades\Storage;

beforeEach(function () {
    Storage::fake('public');
    $this->author = User::factory()->create();
    $this->victim = User::factory()->create();
});

function localImageUrl(string $path): string
{
    return url('storage/'.$path);
}

test('deleting a post only removes images uploaded by their owners', function () {
    $ownPath = CloudinaryImageCleaner::userFolder($this->author->id).'/own.jpg';
    $victimPath = CloudinaryImageCleaner::userFolder($this->victim->id).'/victim.jpg';
    $commenterPath = CloudinaryImageCleaner::userFolder($this->victim->id).'/cooksnap.jpg';
    Storage::disk('public')->put($ownPath, 'x');
    Storage::disk('public')->put($victimPath, 'x');
    Storage::disk('public')->put($commenterPath, 'x');

    // Tác giả dán URL ảnh của người khác vào bài của mình.
    $post = CommunityPost::factory()->published()->for($this->author, 'author')->create([
        'steps_json' => [
            ['step' => 1, 'text' => 'Bước 1', 'image' => localImageUrl($ownPath)],
            ['step' => 2, 'text' => 'Bước 2', 'image' => localImageUrl($victimPath)],
        ],
    ]);
    CommunityComment::factory()->for($post, 'post')->for($this->victim, 'user')->create([
        'image_url' => [localImageUrl($commenterPath)],
    ]);

    $this->withHeaders(authHeaders($this->author))
        ->deleteJson("/api/community/posts/{$post->id}")
        ->assertOk();

    // Ảnh của tác giả bị xóa; ảnh của người khác dán vào bài vẫn còn; ảnh Cooksnap thuộc người bình luận nên được xóa đúng chủ.
    Storage::disk('public')->assertMissing($ownPath);
    Storage::disk('public')->assertExists($victimPath);
    Storage::disk('public')->assertMissing($commenterPath);
});

test('the cleaner only accepts paths inside the owner folder', function (string $path, ?int $ownerId, bool $expected) {
    expect(app(CloudinaryImageCleaner::class)->isDeletable($path, $ownerId))->toBe($expected);
})->with([
    'own folder' => ['foods/u5/a.jpg', 5, true],
    'other user folder' => ['foods/u7/a.jpg', 5, false],
    'prefix trick' => ['foods/u55/a.jpg', 5, false],
    'legacy shared folder' => ['foods/a.jpg', 5, false],
    'path traversal' => ['foods/u5/../u7/a.jpg', 5, false],
    'admin, any user folder' => ['foods/u7/a.jpg', null, true],
    'admin, outside foods' => ['avatars/a.jpg', null, false],
]);
