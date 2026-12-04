<?php

namespace Database\Seeders;

use App\Enums\UserRole;
use App\Enums\UserStatus;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class DatabaseSeeder extends Seeder
{
    /**
     * Tài khoản demo cho môi trường phát triển / chấm bài. KHÔNG chạy seeder này trên production.
     *
     * @var list<array{email: string, display_name: string, role: UserRole, password: string}>
     */
    public const DEMO_ACCOUNTS = [
        ['email' => 'admin@angi.vn', 'display_name' => 'Quản trị AnGi', 'role' => UserRole::ADMIN, 'password' => 'Admin@123'],
        ['email' => 'mod@angi.vn', 'display_name' => 'Kiểm duyệt AnGi', 'role' => UserRole::MODERATOR, 'password' => 'Mod@12345'],
        ['email' => 'user@angi.vn', 'display_name' => 'Người dùng AnGi', 'role' => UserRole::USER, 'password' => 'User@12345'],
    ];

    /**
     * Seed the application's database.
     */
    public function run(): void
    {
        if (app()->isProduction()) {
            $this->command?->error('Không seed tài khoản demo trên production.');

            return;
        }

        foreach (self::DEMO_ACCOUNTS as $account) {
            User::updateOrCreate(['email' => $account['email']], [
                'display_name' => $account['display_name'],
                'password_hash' => Hash::make($account['password']),
                'role' => $account['role'],
                'status' => UserStatus::ACTIVE,
            ]);
        }

        $this->call([
            CatalogSeeder::class,
            CommunitySeeder::class,
        ]);
    }
}
