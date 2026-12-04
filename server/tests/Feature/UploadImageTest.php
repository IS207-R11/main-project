<?php

use App\Models\User;
use Illuminate\Http\UploadedFile;

beforeEach(function () {
    $this->user = User::factory()->create();
});

test('unauthenticated request to upload image is rejected with 401', function () {
    $this->postJson('/api/upload/image', [
        'image' => UploadedFile::fake()->image('food.jpg', 600, 400),
    ])->assertUnauthorized();
});

test('upload image rejects non-image file with 422', function () {
    $this->withHeaders(authHeaders($this->user))
        ->postJson('/api/upload/image', [
            'image' => UploadedFile::fake()->create('document.pdf', 500, 'application/pdf'),
        ])
        ->assertUnprocessable()
        ->assertJsonValidationErrors(['image']);
});

test('upload image rejects svg files with 422', function () {
    $this->withHeaders(authHeaders($this->user))
        ->postJson('/api/upload/image', [
            'image' => UploadedFile::fake()->create('logo.svg', 10, 'image/svg+xml'),
        ])
        ->assertUnprocessable()
        ->assertJsonValidationErrors(['image']);
});

test('upload image rejects file larger than 5MB with 422', function () {
    $this->withHeaders(authHeaders($this->user))
        ->postJson('/api/upload/image', [
            'image' => UploadedFile::fake()->image('large_food.jpg')->size(5632),
        ])
        ->assertUnprocessable()
        ->assertJsonValidationErrors(['image']);
});
