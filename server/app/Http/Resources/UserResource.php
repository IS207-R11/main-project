<?php

namespace App\Http\Resources;

use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin User
 */
class UserResource extends JsonResource
{
    /**
     * `user_id` và `username` là alias của `id` và `display_name`, giữ tương thích với client.
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'user_id' => $this->id,
            'email' => $this->email,
            'display_name' => $this->display_name,
            'username' => $this->display_name,
            'avatar_url' => $this->avatar_url,
            'role' => $this->role->value,
            'status' => $this->status->value,
            'created_at' => $this->created_at?->toDateTimeString(),
        ];
    }
}
