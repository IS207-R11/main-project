<?php

use App\Http\Controllers\Api\AdminStatsController;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\CommunityCommentController;
use App\Http\Controllers\Api\CommunityPostController;
use App\Http\Controllers\Api\CommunityTopicController;
use App\Http\Controllers\Api\DishInteractionController;
use App\Http\Controllers\Api\EatenDishController;
use App\Http\Controllers\Api\FeedbackReportController;
use App\Http\Controllers\Api\MeController;
use App\Http\Controllers\Api\MiniGameController;
use App\Http\Controllers\Api\ModerationController;
use App\Http\Controllers\Api\NutritionIngredientController;
use App\Http\Controllers\Api\RootController;
use App\Http\Controllers\Api\SystemDishController;
use App\Http\Controllers\Api\UploadController;
use App\Http\Controllers\Api\UserController;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| API Routes (tiền tố /api)
|--------------------------------------------------------------------------
| Quy ước phân quyền:
|  - jwt.optional : công khai, cá nhân hóa nếu có token (lọc dị ứng, cờ yêu thích).
|  - jwt.auth     : bắt buộc đăng nhập; danh tính lấy từ token, không nhận user_id từ client.
|  - role:...     : giới hạn theo vai trò (403 nếu không đủ quyền).
|  - owner:...    : chỉ chủ tài khoản hoặc vai trò được liệt kê.
*/

Route::get('/', [RootController::class, 'index']);

// ---------------------------------------------------------------- Xác thực
Route::prefix('auth')->group(function () {
    Route::middleware('throttle:10,1')->group(function () {
        Route::post('/signin', [AuthController::class, 'signin']);
        Route::post('/signup', [AuthController::class, 'signup']);
    });
    Route::post('/signout', [AuthController::class, 'signout']);
    Route::post('/refresh-token', [AuthController::class, 'refreshToken'])->middleware('throttle:30,1');

    Route::post('/change-password/{user}', [AuthController::class, 'changePassword'])
        ->middleware('jwt.auth')
        ->whereNumber('user');
});

// ---------------------------------------------------------------- Công khai (cá nhân hóa nếu có token)
Route::middleware('jwt.optional')->group(function () {
    Route::get('/system-dishes', [SystemDishController::class, 'index']);
    Route::get('/system-dishes/{dish}', [SystemDishController::class, 'show']);

    Route::get('/mini-games/tinder', [MiniGameController::class, 'tinder']);
    Route::post('/mini-games/gacha', [MiniGameController::class, 'gacha']);

    Route::get('/nutrition-ingredients', [NutritionIngredientController::class, 'index']);

    Route::get('/community/topics', [CommunityTopicController::class, 'index']);
    Route::get('/community/posts', [CommunityPostController::class, 'index']);
    Route::get('/community/posts/{post}', [CommunityPostController::class, 'show'])->whereNumber('post');
});

// ---------------------------------------------------------------- Người dùng đã đăng nhập
// [Thuyết trình slide 4, 5] Nhóm route bắt buộc đăng nhập (jwt.auth); danh tính lấy từ token
Route::middleware('jwt.auth')->group(function () {
    Route::post('/system-dishes/{dish}/interactions', [DishInteractionController::class, 'toggle']);

    // [Thuyết trình slide 15] Giới hạn 20 request/phút cho ghi dữ liệu (đăng bài, báo cáo…)
    Route::middleware('throttle:20,1')->group(function () {
        Route::post('/community/topics', [CommunityTopicController::class, 'store']);
        Route::post('/community/posts', [CommunityPostController::class, 'store']);
        Route::post('/community/comments', [CommunityCommentController::class, 'store']);
        Route::post('/moderation/reports', [ModerationController::class, 'report']);
        Route::post('/feedback-reports', [FeedbackReportController::class, 'store']);
    });
    Route::delete('/community/posts/{post}', [CommunityPostController::class, 'destroy'])->whereNumber('post');

    Route::prefix('me')->group(function () {
        Route::get('/profile', [MeController::class, 'profile']);
        Route::post('/allergies', [MeController::class, 'addAllergyByName']);
        Route::post('/allergies/{ingredient}', [MeController::class, 'addAllergy'])->whereNumber('ingredient');
        Route::delete('/allergies/{ingredient}', [MeController::class, 'removeAllergy'])->whereNumber('ingredient');
        Route::delete('/interactions/{dish}/{type}', [MeController::class, 'removeInteraction']);

        Route::get('/eaten', [EatenDishController::class, 'index']);
        Route::post('/eaten', [EatenDishController::class, 'store']);
        Route::put('/eaten/{eatenDish}', [EatenDishController::class, 'update'])->whereNumber('eatenDish');
        Route::delete('/eaten/{eatenDish}', [EatenDishController::class, 'destroy'])->whereNumber('eatenDish');
    });

    Route::post('/upload/image', [UploadController::class, 'uploadImage'])->middleware('throttle:20,1');

    // Tài khoản
    Route::prefix('users')->whereNumber('id')->group(function () {
        Route::get('/', [UserController::class, 'index'])->middleware('role:ADMIN,MODERATOR');
        Route::get('/{id}', [UserController::class, 'show'])->middleware('owner:ADMIN,MODERATOR');
        Route::put('/{id}', [UserController::class, 'update'])->middleware('owner:ADMIN');
        Route::delete('/{id}', [UserController::class, 'destroy'])->middleware('owner:ADMIN');
        Route::put('/{id}/change-role', [UserController::class, 'changeRole'])->middleware('role:ADMIN');
        // [Thuyết trình slide 4] Khóa/mở tài khoản: role:ADMIN, MODERATOR nhận 403
        Route::put('/{id}/change-status', [UserController::class, 'changeStatus'])->middleware('role:ADMIN');
    });

    // ------------------------------------------------------------ Kiểm duyệt (ADMIN, MODERATOR)
    // [Thuyết trình slide 4] Route dành cho ADMIN và MODERATOR (kiểm duyệt, xem người dùng, dashboard)
    Route::middleware('role:ADMIN,MODERATOR')->group(function () {
        Route::get('/moderation/reports', [ModerationController::class, 'queue']);
        Route::post('/moderation/reports/{moderationReport}/resolve', [ModerationController::class, 'resolve'])->whereNumber('moderationReport');
        Route::get('/moderation/posts', [ModerationController::class, 'posts']);
        Route::put('/moderation/posts/{post}', [ModerationController::class, 'updatePost'])->whereNumber('post');
        Route::post('/moderation/posts/{post}/hide', [ModerationController::class, 'hidePost'])->whereNumber('post');
        Route::post('/moderation/posts/{post}/approve', [ModerationController::class, 'approve'])->whereNumber('post');
        Route::post('/moderation/posts/{post}/reject', [ModerationController::class, 'reject'])->whereNumber('post');

        Route::get('/feedback-reports', [FeedbackReportController::class, 'index']);
        Route::get('/admin/stats', [AdminStatsController::class, 'index']);
    });

    // ------------------------------------------------------------ Quản trị (ADMIN)
    // [Thuyết trình slide 4] Route chỉ dành cho ADMIN (quản lý món hệ thống)
    Route::middleware('role:ADMIN')->group(function () {
        Route::post('/system-dishes', [SystemDishController::class, 'store']);
        Route::delete('/system-dishes/{dish}', [SystemDishController::class, 'destroy']);
        Route::put('/feedback-reports/{feedbackReport}/status', [FeedbackReportController::class, 'changeStatus'])->whereNumber('feedbackReport');
        Route::get('/admin/audit-logs', [AdminStatsController::class, 'auditLogs']);
    });
});
