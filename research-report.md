# Báo cáo rà soát repo AnGi & kế hoạch di dời API từ Frontend sang Backend

> Ngày rà soát: 02/12/2026 — Nhánh: `main` (commit `af43317`)
> Phạm vi: toàn bộ `client/` (Next.js), `server/` (Laravel), `.github/workflows/`, các file SQL/JSON ở thư mục gốc, đối chiếu với [report-requirement.md](report-requirement.md) (Mục 3 – Project chính).
> Phương pháp: đọc mã nguồn tĩnh. **Chưa chạy** `php artisan test` vì `phpunit.xml` không cô lập CSDL (test sẽ ghi vào CSDL thật đang cấu hình trong `server/.env`); chưa kết nối CSDL production nên các nhận định về schema dựa trên migration + code.

---

## 0. Trạng thái triển khai (cập nhật 02/12/2026)

> Đã triển khai toàn bộ kế hoạch ở Mục 5 và các mục bổ sung ở Mục 6. Các thay đổi **chưa được commit**.

| Hạng mục | Trạng thái |
|---|---|
| Di dời 14 route `client/src/app/api/**` sang Laravel | ✅ Đã xoá `src/app/api`, `lib/db.ts`, `lib/dishCache.ts` và gói `mysql2`. FE gọi API qua `apiClient` (`src/api/endpoints/{dishes,community,me,admin}.ts`) |
| Xác thực và phân quyền phía server | ✅ Danh tính lấy từ JWT. Trả `401` khi không có hoặc sai token, `403` khi sai vai trò, `404` khi truy cập tài nguyên của người khác. `BAN_USER` chỉ dành cho ADMIN và không áp dụng lên nhân sự (staff) |
| JWT secret | ✅ Đọc từ `JWT_SECRET` trong env. TTL cấu hình được. Refresh token tự động phía FE |
| Thống nhất schema và loại bỏ bảng "cũ" | ✅ Mô hình mới là chuẩn. Bỏ `address` và các API foods, nutritions, health-profiles, reports đời cũ |
| Test cô lập CSDL | ✅ `phpunit.xml` ép dùng SQLite `:memory:`. 85 test Pest đều pass (kiểm duyệt cộng đồng, auth, quản lý user, món hệ thống, `/me`, dashboard, parser) |
| Seeder | ✅ Tạo 3 tài khoản demo và kho món (`catalog.json.gz`: 2.540 món) bằng `php artisan migrate --seed` |
| Dashboard thống kê và audit log | ✅ Admin có hai tab mới: "Tổng quan" (biểu đồ kèm bảng) và "Nhật ký" |
| Chặn kiến trúc sai | ✅ ESLint `no-restricted-imports` và bước Guard trong CI client. CI server chạy migrate, seed và test trên SQLite |
| README, Swagger, dọn repo | ✅ README viết lại. Swagger đã sinh lại. Các file SQL/JSON rời đã chuyển vào `server/database/seeders/{data,legacy}` |

**Việc nhóm cần tự làm:**

1. Chạy `php artisan migrate` trên CSDL production. Trong quá trình triển khai, không có thao tác ghi nào được chạy lên CSDL thật.
2. Đặt `JWT_SECRET` và `CORS_ALLOWED_ORIGINS` trên Render, và `NEXT_PUBLIC_API_URL` trên Vercel.
3. Đổi khoá JWT cũ vì khoá này đã lộ trong lịch sử Git.
4. Rà soát và xoá các tài khoản ADMIN thừa trên production.

---

## 1. Tóm tắt nhanh

| Mức độ | Vấn đề chính |
|---|---|
| 🔴 Nghiêm trọng | **14 file route handler Next.js (`client/src/app/api/**`) kết nối thẳng MySQL** bằng `mysql2` → Node.js đang đóng vai backend, **vi phạm trực tiếp Mục 3.4** ("KHÔNG sử dụng Node.js… để thay thế backend PHP"). Luồng nghiệp vụ chính (đăng món cộng đồng → kiểm duyệt → báo cáo vi phạm → ẩn/ban) **chạy hoàn toàn trên Node**. |
| 🔴 Nghiêm trọng | Các handler này **không xác thực/phân quyền**: `user_id`, `admin_id`, `author_id`, `reporter_id` lấy từ query/body → ai cũng có thể giả danh người khác, duyệt bài, **ban user**, xóa món hệ thống, đọc email + danh sách món ghét của người khác. Các endpoint "mới" tương ứng ở Laravel (`/system-dishes`, `/community`, `/moderation`) **cũng không có `jwt.auth`**. |
| 🔴 Nghiêm trọng | **JWT secret hard-code** trong [JwtService.php:11](server/app/Services/JwtService.php#L11) và đã nằm trong lịch sử Git. |
| 🔴 Nghiêm trọng | **Hai mô hình dữ liệu chồng chéo**: bảng "cũ" (`USERS` có `username/address`, `FOODS`, `NUTRITIONS`, `HEALTH_PROFILES`, `REPORTS`, `EATEN_FOODS`, `V_FOODS_RANKED`…) **không có migration**, và bảng "mới" (`users` có `email/password_hash/display_name`, `system_dishes`, `community_*`…). `AuthController` vẫn truy vấn cột `username` không tồn tại trong migration `users` mới. `migrate` trên CSDL trống sẽ tạo sai bảng `users`. |
| 🟠 Cao | Lộ thông báo lỗi nội bộ (`error.message`, `$e->getMessage()`) ra client; test không cô lập CSDL và viết cho schema cũ; không có seed cho `system_dishes`/`nutrition_ingredients`; FE gọi `/nutritions`, `/health-profiles` nhưng BE không đăng ký route. |
| 🟡 Trung bình | Thiếu dashboard thống kê có ý nghĩa, thiếu audit log, phân trang chưa đồng bộ, controller "béo" (FoodController 1.313 dòng), README thiếu tài khoản demo/URL triển khai, minh chứng quy trình nhóm còn mỏng (2 người commit, 1 nhánh, không PR). |

**Kết luận:** Ưu tiên số 1 là di dời toàn bộ `client/src/app/api/**` sang Laravel kèm phân quyền phía server (Mục 5). Đây vừa là điều kiện bắt buộc về công nghệ, vừa sửa gần hết lỗ hổng bảo mật nghiêm trọng.

---

## 2. Kiến trúc hiện tại (thực tế trong code)

```
Browser (Next.js 15 / React, Tailwind, shadcn)
   │
   ├── apiClient (src/api/*) ──Bearer JWT──► Laravel  /api/auth, /api/users, /api/foods,
   │                                                  /api/reports, /api/upload      ──► MySQL (bảng CŨ: USERS, FOODS…)
   │
   └── fetch('/api/...')  ──không token──► Next.js Route Handlers (Node + mysql2) ───► MySQL (bảng MỚI: users, system_dishes,
                                             client/src/app/api/**                        community_*, moderation_reports…)
                                             client/src/lib/db.ts

Laravel còn có SystemDishController / CommunityController / ModerationController (bảng MỚI) nhưng FE KHÔNG gọi tới.
```

Hệ quả: có **hai backend** song song cùng ghi vào một CSDL, logic nghiệp vụ bị nhân đôi và lệch nhau (xem Mục 5.2), và Next.js cần giữ mật khẩu CSDL trong biến môi trường của nơi deploy FE.

---

## 3. Danh sách vấn đề chi tiết

### 3.1. 🔴 Nghiêm trọng

**C1. Next.js đóng vai backend, truy cập CSDL trực tiếp** — vi phạm Mục 3.4.
- [client/src/lib/db.ts](client/src/lib/db.ts) tạo pool `mysql2`, đọc `DB_HOST/DB_PASSWORD`… và tắt kiểm tra chứng chỉ SSL (`rejectUnauthorized: false`).
- 14 file route trong [client/src/app/api/](client/src/app/api/) (≈ 20 handler GET/POST/DELETE) chứa SQL thô, transaction, tính calo, quy tắc tự ẩn bài khi ≥ 3 báo cáo, ban user…
- [client/src/lib/dishCache.ts](client/src/lib/dishCache.ts): cache trong bộ nhớ process Node (không có tác dụng ổn định khi deploy serverless).

**C2. Không có xác thực/phân quyền phía server cho các luồng cộng đồng, kiểm duyệt, hồ sơ dị ứng.** (Vi phạm bảng kiểm soát "Phân quyền – kiểm tra quyền ở phía máy chủ".)

| Endpoint (Next.js) | Khai thác được |
|---|---|
| `GET /api/user/profile?user_id=X` | Đọc email, role, danh sách món ghét/dị ứng, bài viết (kể cả PENDING) của **bất kỳ** user |
| `POST /api/user/profile` | Thêm/xóa dị ứng, xóa tương tác của user khác |
| `POST /api/moderation/posts` | Bất kỳ ai cũng **duyệt/từ chối** bài |
| `POST /api/moderation/queue` `action=BAN_USER` | Bất kỳ ai cũng **ban** tác giả bài/bình luận |
| `GET /api/moderation/queue`, `/moderation/posts` | Lộ toàn bộ hàng đợi kiểm duyệt |
| `POST /api/system-dishes`, `DELETE /api/system-dishes/{slug}` | Ai cũng tạo/xóa món hệ thống |
| `DELETE /api/community/posts/{id}` | Nếu **bỏ trống** `user_id` thì bỏ qua kiểm tra chủ sở hữu → xóa bài bất kỳ ([posts/[id]/route.ts](client/src/app/api/community/posts/[id]/route.ts)) |
| `POST /api/community/posts|comments|topics`, `/moderation/report`, `/system-dishes/interact` | Đăng bài/bình luận/báo cáo/tương tác **dưới tên người khác** (giả `author_id`/`user_id`) |

Các route tương ứng trong [server/routes/api.php](server/routes/api.php) (nhóm `system-dishes`, `community`, `moderation`) cũng **không có middleware** `jwt.auth`/`role`, và cũng nhận `user_id`/`admin_id` từ body.

**C3. Bí mật trong mã nguồn.** `JwtService::$secretKey = '75402ffd…'` hard-code ([JwtService.php:11](server/app/Services/JwtService.php#L11)). Cần chuyển sang `env('JWT_SECRET')`, **đổi khóa** (khóa cũ coi như đã lộ vì nằm trong lịch sử Git). Ngoài ra `server/storage/certs/ca.pem` được commit (CA công khai – chấp nhận được, nhưng nên ghi chú).

**C4. Schema không nhất quán / không tái lập được CSDL từ repo.**
- [0001_01_01_000000_create_users_table.php](server/database/migrations/0001_01_01_000000_create_users_table.php) (mặc định Laravel: `name`, `password`) chạy trước, sau đó [2026_10_19_000002_create_users_table.php](server/database/migrations/2026_10_19_000002_create_users_table.php) bị **bỏ qua** do `if (!Schema::hasTable('users'))` → CSDL mới tạo sẽ thiếu `password_hash`, `display_name`, `role`, `status` → `CommunitySeeder` lỗi.
- `AuthController::signin` dùng `User::where('username', …)`; `signup` validate `unique:USERS,username` và `User::create(['username','address','hashed_password'…])` — không khớp model `User` mới (`$fillable` không có `username/address`, Laravel sẽ âm thầm bỏ các khóa này → `password_hash` rỗng). Cần đối chiếu với CSDL thật để xác nhận luồng đăng ký/đăng nhập đang chạy trên bảng nào.
- Model/Controller cũ (`Food`, `FavoriteFood`, `HatedFood`, `EatenFood`, `GachaFood`, `Nutrition`, `HealthProfile`, `Report`, view `V_FOODS_RANKED`) **không có migration** nào.
- `monngonmoingay_data.json` (7 MB) nằm ở thư mục gốc nhưng **không có seeder/command import** vào `system_dishes`, `nutrition_ingredients`, `system_dish_ingredients` → không đáp ứng Mục 3.10 mục 5 (schema + dữ liệu mẫu).

**C5. Route BE thiếu so với FE.** `NutritionController`, `HealthProfileController` tồn tại nhưng **không được đăng ký** trong `routes/api.php`, trong khi [client/src/api/endpoints/nutritions.ts](client/src/api/endpoints/nutritions.ts) và [healthProfiles.ts](client/src/api/endpoints/healthProfiles.ts) gọi `/nutritions`, `/health-profiles/...` → 404. Cần quyết định: xóa phần FE chết hoặc đăng ký route.

### 3.2. 🟠 Cao

- **H1 – Lộ lỗi nội bộ:** mọi handler Next.js trả `{ message: error.message }` (có thể chứa câu SQL, tên bảng). `SystemDishController::store/interact` trả `$e->getMessage()`. `.env.example` có `APP_DEBUG=true`. → Vi phạm "Xử lý lỗi an toàn". Sửa: log server-side (`Log::error`), trả thông điệp chung; production `APP_DEBUG=false`.
- **H2 – Kiểm thử không tin cậy:**
  - [phpunit.xml](server/phpunit.xml) đã comment `DB_CONNECTION=sqlite` / `:memory:`, test không dùng `RefreshDatabase` → test chạy trên CSDL thật (ô nhiễm dữ liệu, không lặp lại được).
  - [ApiTest.php](server/tests/Feature/ApiTest.php) kiểm thử schema cũ (`username`, `address`, `FOODS`…).
  - CI ([ci-server.yml](.github/workflows/ci-server.yml)) copy `.env.example` (sqlite) nhưng không `migrate` → test sẽ fail.
  - **Không có test nào cho luồng nghiệp vụ chính** (đăng bài → duyệt → báo cáo → ẩn/ban).
- **H3 – Quy tắc nghiệp vụ lệch nhau giữa 2 backend:**
  - Laravel `storePost` đặt `status = PUBLISHED` và tăng `post_count` ngay; Next.js đặt `PENDING` chờ duyệt.
  - Tự ẩn khi ≥ 3 báo cáo: Laravel đếm **reporter khác nhau**; Next.js đếm **tổng số báo cáo** → 1 người báo cáo 3 lần là ẩn được bài.
  - Không chặn báo cáo trùng (cùng reporter/target), không chặn tự báo cáo bài của mình.
- **H4 – Middleware phân quyền trả mã sai:** `CheckRole`/`CheckOwner` trả **401** cho trường hợp "đã đăng nhập nhưng không đủ quyền" (đúng phải là **403**). `CheckOwner` cho qua khi không xác định được `targetUserId`.
- **H5 – Cấu hình bảo mật web:** CORS `allowed_origins => ['*']`; access token lưu `localStorage` (rủi ro khi có XSS); cookie refresh token `secure=false`. Đề xuất: giới hạn origin về domain FE, `secure=true` + `SameSite` trên production.

### 3.3. 🟡 Trung bình / chất lượng

- **Dashboard/Báo cáo (Mục 3.6):** chưa có trang thống kê có ý nghĩa cho admin (VD: số bài chờ duyệt theo ngày, tỉ lệ duyệt/từ chối, top món yêu thích, số báo cáo theo lý do). Có sẵn `components/ui/chart.tsx` (Recharts) để làm nhanh.
- **Audit log (Mục 3.7, khuyến khích):** chưa ghi vết thao tác duyệt bài/ban user/xóa món. Đề xuất bảng `audit_logs(actor_id, action, target_type, target_id, meta, created_at)`.
- **Phân trang:** `community/posts` chỉ có `limit` (không `offset/page`), `topics` và `moderation/queue` không phân trang; `limit` không có trần (FE gửi `limit=100000` được).
- **MVC/phân lớp (Mục 3.4–3.5):** controller chứa validate + query + nghiệp vụ; `FoodController` 1.313 dòng. Chưa dùng `FormRequest`, `Policy`, `Service`, `API Resource` cho nhóm endpoint mới. Logic lọc dị ứng bị chép lại 3 lần (index/tinder/gacha).
- **Logic lọc "ngây thơ":** lọc chay/mặn, buổi ăn, "giá" bằng `LIKE '%cơm%'`; bộ lọc `price` thực ra lọc **calo** — dễ bị hỏi vặn khi bảo vệ. Nên có cột/tag rõ ràng (`is_vegetarian`, `meal_sessions`, `cook_minutes`) hoặc đổi tên bộ lọc cho đúng.
- **`favourite_count` phi chuẩn hóa:** Laravel `decrement` có thể âm; nên dùng `GREATEST(0, …)` hoặc tính bằng `COUNT`.
- **Vệ sinh repo:** `server/php` (file rỗng), `server/composer.phar`, `client/.vitest/` (build artifact), `client/.github/workflows/*` (GitHub không chạy workflow trong thư mục con), SQL trùng (`seed_community_data.sql` ở gốc và trong `seeders/`), `update_posts_images.sql` ở gốc, ảnh `client/public/tham khảo/` (ảnh chụp tham khảo – cần kiểm tra bản quyền, không nên public), `report-requirement.md` mã hóa UTF‑16.
- **README (Mục 3.9, 3.10):** thiếu tài khoản demo, URL triển khai, bước `php artisan migrate --seed`, tên biến `NEXT_PUBLIC_API_URL`, sơ đồ cấu trúc thư mục, cấu hình `JWT_SECRET`, Cloudinary.
- **Quy trình nhóm (Mục 1.1, Chương 5):** `git shortlog` chỉ có 2 tác giả (24 + 6 commit), 1 nhánh `main`, không thấy PR/review. Yêu cầu nhóm ~8 người đều có commit/issue/PR.

---

## 4. Đối chiếu với yêu cầu đồ án (Mục 3)

Ký hiệu: ✅ Đạt · ⚠️ Đạt một phần · ❌ Chưa đạt · ❓ Không kiểm chứng được từ repo

### 4.1. Công nghệ & kiến trúc (3.4, 3.5)

| Yêu cầu | Trạng thái | Minh chứng / Nhận xét | Đề xuất |
|---|---|---|---|
| Backend chính là PHP | ❌ | Laravel có, nhưng luồng cộng đồng/kiểm duyệt/dị ứng/mini-game chạy trên Node ([client/src/app/api](client/src/app/api/)) | Di dời theo Mục 5 |
| Node chỉ là toolchain FE | ❌ | `mysql2` trong `client/package.json`, route handler truy cập DB | Xóa `app/api`, `lib/db.ts`, gỡ `mysql2` |
| CSDL MySQL | ✅ | `DB_CONNECTION=mysql`, SSL `ca.pem` | — |
| MVC rõ ràng | ⚠️ | Có Model/Controller/Resource; View là SPA Next.js (hợp lệ khi giải thích). Controller béo, thiếu Service/FormRequest/Policy | Thêm `app/Services`, `app/Http/Requests`, `app/Policies`; giải thích vai trò trong báo cáo |
| Sơ đồ kiến trúc, ERD, sơ đồ tuần tự | ❓ | Không có trong repo | Vẽ sau khi hợp nhất schema; đưa vào báo cáo/Project Hub |

### 4.2. Yêu cầu chức năng (3.6)

| Nhóm | Trạng thái | Nhận xét | Đề xuất |
|---|---|---|---|
| Xác thực & phân quyền | ⚠️ | JWT tự viết + refresh token, role USER/MODERATOR/ADMIN, middleware `jwt.auth`/`role`/`owner` cho nhóm route cũ. Nhóm route mới **không** được bảo vệ; secret hard-code; schema users lệch | Sửa C2–C4; `JWT_SECRET` qua env; 403 cho thiếu quyền |
| CRUD dữ liệu chính | ⚠️ | Có CRUD món hệ thống, bài viết, bình luận, chủ đề… nhưng một nửa nằm trên Node | Dời sang Laravel + `FormRequest` |
| Kiểm tra hợp lệ phía server | ⚠️ | Laravel có `validate()`; handler Node chỉ check rỗng (không kiểm kiểu, độ dài, enum `target_type`, tồn tại khóa ngoại) | Dời sang Laravel |
| Tìm kiếm / lọc / phân trang | ⚠️ | Có search + filter; phân trang offset cho món, còn bài viết/chủ đề/hàng đợi chưa | Chuẩn hóa `page/per_page` + trần `per_page ≤ 50` |
| **Luồng nghiệp vụ chính (bắt buộc)** | ⚠️ | Đã có luồng có trạng thái: bài viết `PENDING → PUBLISHED / DELETED`, báo cáo `PENDING → RESOLVED / DISMISSED`, tự `HIDDEN` khi ≥ 3 báo cáo, `BAN_USER`. **Nhưng chạy trên Node, không phân quyền, quy tắc lệch nhau** | Dời sang Laravel, định nghĩa máy trạng thái rõ (enum + kiểm tra chuyển trạng thái hợp lệ), test đầy đủ |
| Quản trị | ⚠️ | Trang [admin/page.tsx](client/src/app/admin/page.tsx) có tab món hệ thống, kiểm duyệt, user, report; `RoleGuard` chỉ là ẩn/hiện ở FE | Bảo vệ API admin bằng `role:ADMIN,MODERATOR` |
| Báo cáo / Dashboard | ❌ | Không có trang thống kê ý nghĩa | Thêm `GET /admin/stats` + trang dashboard (biểu đồ) |
| Xử lý lỗi | ⚠️ | FE có `errorMapping`, toast; BE lộ message nội bộ | Sửa H1 |
| Responsive | ✅/❓ | Tailwind + `use-mobile`, layout responsive; chưa có minh chứng test mobile | Chụp minh chứng các luồng chính trên mobile |

### 4.3. Bảo mật cơ bản (3.7)

| Kiểm soát | Trạng thái | Nhận xét |
|---|---|---|
| Băm mật khẩu | ✅ | `Hash::make` / `password_hash(PASSWORD_BCRYPT)` |
| Session/đăng xuất | ⚠️ | Có thu hồi refresh token; access token 1h không thu hồi được (chấp nhận, nhưng cần giải thích) |
| Phân quyền phía server | ❌ | Xem C2 |
| Kiểm tra đầu vào phía server | ⚠️ | Thiếu ở nhóm Node |
| SQL Injection | ✅ | Eloquent/query builder có binding; mysql2 dùng placeholder `?` (gacha có `pool.escape` nối chuỗi – an toàn nhưng nên bỏ khi dời) |
| XSS | ✅ | React tự escape; `dangerouslySetInnerHTML` chỉ dùng cho script/JSON-LD tĩnh trong `layout.tsx` và `chart.tsx` |
| CSRF | ✅ (cần giải thích) | Dùng Bearer token trong header, không dựa cookie session → không chịu CSRF; endpoint `/auth/refresh-token` đọc cookie nên cần `SameSite` |
| Bí mật | ❌ | JWT secret hard-code (C3) |
| Lỗi an toàn | ❌ | H1 |
| Audit log | ❌ | Chưa có |

### 4.4. Kiểm thử & chất lượng (3.8)

| Hoạt động | Trạng thái | Nhận xét |
|---|---|---|
| Test chức năng BE | ⚠️ | 19 test Pest nhưng cho schema cũ, không cô lập DB |
| Test luồng chính | ❌ | Chưa có |
| Test phân quyền | ⚠️ | Có cho nhóm route cũ; chưa có cho nhóm mới |
| Test FE | ✅ | Vitest + Testing Library (~15 file test) |
| Lint/format | ✅ | ESLint, Prettier (FE); Pint (BE) |
| CI | ⚠️ | Có workflow CI client/server + deploy client; CI server sẽ fail do thiếu migrate/DB |
| Rà soát mã qua PR | ❌ | Không thấy PR/nhánh tính năng |

### 4.5. Triển khai & sản phẩm nộp (3.9, 3.10)

| Hạng mục | Trạng thái | Ghi chú |
|---|---|---|
| README cài đặt/chạy | ⚠️ | Có, nhưng thiếu demo account, URL, seed, biến env FE |
| Migration + seed tái lập CSDL | ❌ | C4 |
| Dockerfile BE / deploy FE | ✅ | `server/Dockerfile`, `deploy-client.yml` |
| Báo cáo PDF/DOCX, slide, AI log, Project Hub, test evidence, video | ❓ | Không nằm trong repo – cần chuẩn bị |

---

## 5. Kế hoạch di dời toàn bộ API endpoint từ FE (Next.js) sang BE (Laravel)

### 5.1. Mục tiêu & nguyên tắc

1. **Sau khi xong:** `client/` không còn `src/app/api/**`, `src/lib/db.ts`, `src/lib/dishCache.ts`, không còn dependency `mysql2`, không còn biến `DB_*` ở môi trường deploy FE. Mọi request dữ liệu đi qua `apiClient` → Laravel.
2. **Danh tính lấy từ token, không lấy từ request:** bỏ hẳn `user_id`, `author_id`, `reporter_id`, `admin_id`, `created_by` khỏi body/query; server dùng `$request->user()->id`.
3. **Giữ nguyên đường dẫn** khi có thể: `API_BASE_URL` của FE đã kết thúc bằng `/api`, nên route Laravel `community/posts` ứng với `apiClient('/community/posts')` — FE chỉ cần đổi `fetch('/api/x')` thành `apiClient('/x')`, giảm rủi ro.
4. **Giữ nguyên hình dạng response** `{ status, data, total?, message? }` và các trường FE đang dùng (`author_name`, `comment_count`, `parsed_instructions`, `is_favourited`…) bằng **API Resource**, để FE không phải sửa component.
5. **Lấy Next.js handler làm "đặc tả hành vi"** (vì FE đang chạy trên nó), nhưng sửa các quy tắc sai (Mục 3.2-H3) và ghi lại thay đổi.

### 5.2. Bảng ánh xạ endpoint

| # | Next.js hiện tại | Dùng bởi (FE) | Laravel hiện có | Khoảng trống cần bổ sung | Route Laravel đích | Quyền |
|---|---|---|---|---|---|---|
| 1 | `GET /api/system-dishes` | [MonNgonHome.tsx](client/src/components/home/MonNgonHome.tsx), [ResourcesExplorer.tsx](client/src/components/resources/ResourcesExplorer.tsx), [SystemDishesManager.tsx](client/src/components/admin/SystemDishesManager.tsx) | `SystemDishController@index` | Thiếu category `giam_mo, co_xuong, bo_mau, tri_nao`; thiếu `parsed_instructions` + fallback parse nguyên liệu; cache; `user_id` → token tùy chọn | `GET /system-dishes` | Public, cá nhân hóa nếu có token |
| 2 | `POST /api/system-dishes` | SystemDishesManager | `@store` | Chấp nhận `instructions` dạng object (FE gửi JSON); `quantity_display` cho phép rỗng; xóa cache | `POST /system-dishes` | ADMIN |
| 3 | `GET /api/system-dishes/{slug}` | [mon-an/[slug]/page.tsx](client/src/app/mon-an/[slug]/page.tsx) | `@show` | Fallback parse nguyên liệu + ước tính calo từ `instructions` (≈ 90 dòng heuristic) → chuyển vào `DishIngredientParser` service | `GET /system-dishes/{slug}` | Public (+token tùy chọn) |
| 4 | `DELETE /api/system-dishes/{slug}` | SystemDishesManager | ❌ | Viết mới (transaction xóa interactions, ingredients, dish – hoặc dựa `onDelete cascade`) | `DELETE /system-dishes/{id}` | ADMIN |
| 5 | `POST /api/system-dishes/interact` | mon-an page, [MonNgonCard.tsx](client/src/components/food/MonNgonCard.tsx), [AllergyActionModal.tsx](client/src/components/food/AllergyActionModal.tsx), [CulinaryGacha.tsx](client/src/components/games/CulinaryGacha.tsx) | `@interact` | Bỏ `user_id` từ body; `allergy_ingredient_ids.*` validate `exists`; chống `favourite_count` âm | `POST /system-dishes/{id}/interactions` (alias `POST /system-dishes/interact`) | USER đăng nhập |
| 6 | `POST /api/mini-games/gacha` | CulinaryGacha | `@gacha` | Thiếu `dish_count/num`, `dietary`, `session`, `price`; trọng số món yêu thích; `is_favourited` | `POST /mini-games/gacha` | Public (+token tùy chọn) |
| 7 | `GET /api/mini-games/tinder` | [CulinaryTinder.tsx](client/src/components/games/CulinaryTinder.tsx) | `@tinder` | Thiếu `dietary`, `mealSession`, `price`, `limit`, trả `total`, `count`, `is_favourited` | `GET /mini-games/tinder` | Public (+token tùy chọn) |
| 8 | `GET /api/community/topics` | [cong-dong/page.tsx](client/src/app/cong-dong/page.tsx), [tao-mon/page.tsx](client/src/app/cong-dong/tao-mon/page.tsx) | `CommunityController@topics` | Search thêm `description` | `GET /community/topics` | Public |
| 9 | `POST /api/community/topics` | cong-dong page | `@createTopic` | `created_by` → token | `POST /community/topics` | USER |
| 10 | `GET /api/community/posts` | cong-dong page | `@posts` | Thiếu `comment_count`, `cooksnap_count`, `author_name/avatar`, `topic_title` dạng phẳng; `ingredients/steps` đã decode; phân trang | `GET /community/posts` | Public |
| 11 | `POST /api/community/posts` | tao-mon page | `@storePost` | **Sửa trạng thái thành `PENDING`**, không tăng `post_count` lúc tạo; `author_id` → token; validate cấu trúc `ingredients.*`, `steps.*` | `POST /community/posts` | USER |
| 12 | `GET /api/community/posts/{id}` | [bai-viet/[id]/page.tsx](client/src/app/cong-dong/bai-viet/[id]/page.tsx) | `@showPost` | Chỉ cho xem bài `PENDING/HIDDEN` nếu là tác giả hoặc ADMIN/MOD; comments phẳng có `user_name`, `photos` | `GET /community/posts/{id}` | Public (+token tùy chọn) |
| 13 | `DELETE /api/community/posts/{id}` | bai-viet page | ❌ | Viết mới, kiểm tra qua `CommunityPostPolicy@delete` (tác giả hoặc ADMIN/MOD); giảm `post_count` nếu đang PUBLISHED | `DELETE /community/posts/{id}` | Tác giả / ADMIN / MOD |
| 14 | `POST /api/community/comments` | bai-viet page | `@addComment` | `user_id` → token; chỉ bình luận bài `PUBLISHED`; validate `image_url.*` là URL | `POST /community/comments` | USER |
| 15 | `POST /api/moderation/report` | [community/ReportModal.tsx](client/src/components/community/ReportModal.tsx) | `ModerationController@report` | `reporter_id` → token; chặn trùng (unique reporter+target); kiểm tra target tồn tại; đếm reporter **distinct** | `POST /moderation/report` | USER |
| 16 | `GET /api/moderation/queue` | [ModerationManager.tsx](client/src/components/admin/ModerationManager.tsx) | `@queue` | Thêm `reporter_name`, `target_title_preview`, `total_reports_for_target`, sắp theo số báo cáo; phân trang | `GET /moderation/queue` | ADMIN, MOD |
| 17 | `POST /api/moderation/queue` | ModerationManager | `@resolve` (`/moderation/resolve/{id}`) | `admin_id` → token; transaction; ghi audit log; `BAN_USER` chỉ ADMIN; không cho ban ADMIN | `POST /moderation/reports/{id}/resolve` | ADMIN, MOD (ban: ADMIN) |
| 18 | `GET /api/moderation/posts?status=` | ModerationManager | ❌ | Viết mới, validate `status ∈ {PENDING, PUBLISHED, HIDDEN, DELETED}` | `GET /moderation/posts` | ADMIN, MOD |
| 19 | `POST /api/moderation/posts` (APPROVE/REJECT) | ModerationManager | ❌ | Viết mới: **chỉ chuyển từ `PENDING`**, transaction tăng `post_count`, lưu `reviewed_by/reviewed_at`, lý do từ chối, audit log | `POST /moderation/posts/{id}/approve`, `…/reject` | ADMIN, MOD |
| 20 | `GET /api/nutrition/ingredients` | SystemDishesManager, [AllergyProfileTab.tsx](client/src/components/profile/AllergyProfileTab.tsx) | ❌ (`NutritionController` là bảng cũ, chưa route) | Viết `NutritionIngredientController@index` (+ search, cache) | `GET /nutrition-ingredients` | Public |
| 21 | `GET /api/user/profile?user_id=` | AllergyProfileTab | ❌ | Viết `MeController@profile`: user, allergies, favourites, dislikes, allergic_dishes, posts — **chỉ của chính mình** | `GET /me/profile` | USER |
| 22 | `POST /api/user/profile` `TOGGLE_ALLERGY_INGREDIENT` | AllergyProfileTab | ❌ | Tách thành REST | `POST /me/allergies/{ingredientId}` / `DELETE /me/allergies/{ingredientId}` | USER |
| 23 | `POST /api/user/profile` `REMOVE_INTERACTION` | AllergyProfileTab | ❌ | Tách thành REST | `DELETE /me/interactions/{dishId}/{type}` | USER |

### 5.3. Thiết kế phía Laravel

```
server/app/
├── Http/
│   ├── Controllers/Api/
│   │   ├── SystemDishController.php         (index, show, store, destroy)
│   │   ├── DishInteractionController.php    (toggle)
│   │   ├── MiniGameController.php           (gacha, tinder)
│   │   ├── NutritionIngredientController.php
│   │   ├── CommunityTopicController.php
│   │   ├── CommunityPostController.php      (index, show, store, destroy)
│   │   ├── CommunityCommentController.php
│   │   ├── ModerationController.php         (report, queue, resolve, pendingPosts, approve, reject)
│   │   ├── MeController.php                 (profile, toggleAllergy, removeInteraction)
│   │   └── AdminStatsController.php         (dashboard – bổ sung cho Mục 3.6)
│   ├── Middleware/OptionalJwtAuth.php       (gắn user nếu có token hợp lệ, không chặn nếu thiếu)
│   ├── Requests/…                           (StoreCommunityPostRequest, ResolveReportRequest, …)
│   └── Resources/…                          (SystemDishResource, CommunityPostResource, ModerationReportResource…)
├── Policies/CommunityPostPolicy.php, CommunityCommentPolicy.php
├── Services/
│   ├── DishQueryService.php       (lọc dị ứng/ghét, dietary, session, calo, category – dùng chung cho list/tinder/gacha)
│   ├── DishIngredientParser.php   (fallback parse nguyên liệu & ước tính calo từ JSON scrape)
│   ├── NutritionCalculator.php    (T = Σ Wi·(1−Ri)·Ni/100)
│   ├── ModerationService.php      (máy trạng thái bài/báo cáo, auto-hide, ban)
│   └── AuditLogger.php
└── Enums/PostStatus.php, ReportStatus (mới), InteractionType.php
```

Nhóm route (rút gọn):

```php
Route::middleware('jwt.optional')->group(function () {
    Route::get('system-dishes', …); Route::get('system-dishes/{slug}', …);
    Route::get('mini-games/tinder', …); Route::post('mini-games/gacha', …);
    Route::get('community/topics', …); Route::get('community/posts', …); Route::get('community/posts/{id}', …);
    Route::get('nutrition-ingredients', …);
});
Route::middleware('jwt.auth')->group(function () {
    Route::post('system-dishes/{id}/interactions', …);
    Route::post('community/topics', …); Route::post('community/posts', …);
    Route::delete('community/posts/{id}', …)->can('delete', 'post');
    Route::post('community/comments', …); Route::post('moderation/report', …);
    Route::prefix('me')->group(…);
    Route::middleware('role:ADMIN,MODERATOR')->group(…moderation queue/posts/approve/reject/resolve…);
    Route::middleware('role:ADMIN')->group(…system-dishes store/destroy, admin/stats…);
});
```

Thay đổi CSDL đi kèm (migration mới, không sửa migration cũ đã chạy):
- `community_posts`: thêm `reviewed_by`, `reviewed_at`, `reject_reason`; đổi default `status` thành `PENDING`; index `(status, created_at)`.
- `moderation_reports`: unique `(reporter_id, target_type, target_id)`; index `(target_type, target_id)`.
- `audit_logs` (mới).
- Cache: thay `dishCache.ts` bằng `Cache::remember()` với khóa có "version" (tăng version khi tạo/xóa món) – tránh phụ thuộc cache tag.

### 5.4. Thay đổi phía Frontend

1. Tạo `client/src/api/endpoints/` + `types/`: `systemDishes.ts`, `miniGames.ts`, `community.ts`, `moderation.ts`, `nutritionIngredients.ts`, `me.ts`, đều dùng `apiClient` (tự gắn Bearer token, xử lý lỗi thống nhất).
2. Thay toàn bộ `fetch('/api/...')` trong 14 file sau, đồng thời **xóa tham số `user_id`/`author_id`/`admin_id`/`reporter_id`** khỏi query/body:
   `app/cong-dong/page.tsx`, `app/cong-dong/tao-mon/page.tsx`, `app/cong-dong/bai-viet/[id]/page.tsx`, `app/mon-an/[slug]/page.tsx`, `components/admin/ModerationManager.tsx`, `components/admin/SystemDishesManager.tsx`, `components/community/ReportModal.tsx`, `components/food/AllergyActionModal.tsx`, `components/food/MonNgonCard.tsx`, `components/games/CulinaryGacha.tsx`, `components/games/CulinaryTinder.tsx`, `components/home/MonNgonHome.tsx`, `components/profile/AllergyProfileTab.tsx`, `components/resources/ResourcesExplorer.tsx`.
3. Xử lý 401 (chưa đăng nhập → mở `AuthDialog`) và 403 (không đủ quyền → toast) ở các thao tác ghi.
4. Dọn dẹp: xóa `src/app/api/`, `src/lib/db.ts`, `src/lib/dishCache.ts`; `npm uninstall mysql2`; xóa biến `DB_*` trên nơi deploy FE; thêm rule ESLint `no-restricted-imports` cấm `mysql2` và thêm bước CI fail nếu tồn tại `client/src/app/api`.

### 5.5. Lộ trình thực hiện (đề xuất ~3 tuần, có thể chia cho nhiều thành viên → tăng minh chứng đóng góp)

| Giai đoạn | Nội dung | Kết quả kiểm chứng | Gợi ý phân công |
|---|---|---|---|
| **P0 – Nền tảng** (2–3 ngày) | Sửa migration `users` (bỏ/đổi migration mặc định 0001 cho khớp schema thật); `JWT_SECRET` qua env + đổi khóa; `OptionalJwtAuth`; `CheckRole/CheckOwner` trả 403; cấu hình test SQLite in-memory + `RefreshDatabase`; factory cho các model mới; seeder import `monngonmoingay_data.json` + tài khoản demo ADMIN/MOD/USER | `php artisan migrate:fresh --seed` chạy được trên DB trống; CI server xanh | 1–2 người BE |
| **P1 – Endpoint đọc công khai** (3 ngày) | #1, #3, #6, #7, #8, #10, #12, #20 + `DishQueryService`, `DishIngredientParser`, Resources | Test so sánh response với Next.js handler trên cùng dữ liệu seed | 2 người BE |
| **P2 – Endpoint người dùng** (3 ngày) | #5, #9, #11, #13, #14, #15, #21–#23 + Policy + FormRequest | Test 200/401/403/422 cho từng endpoint | 2 người BE |
| **P3 – Kiểm duyệt & admin** (3 ngày) | #2, #4, #16–#19, `ModerationService`, audit log, `GET /admin/stats` | Test máy trạng thái: PENDING→PUBLISHED, PENDING→DELETED, không duyệt lại bài đã xóa, auto-hide khi 3 reporter khác nhau, MOD không ban được, USER bị 403 | 1–2 người BE |
| **P4 – Chuyển FE** (song song P1–P3, theo từng module) | Module API client mới; thay `fetch` từng file; xử lý 401/403; trang dashboard | Vitest cập nhật; test tay luồng chính trên desktop + mobile | 2–3 người FE |
| **P5 – Dọn dẹp & khóa** (1 ngày) | Xóa `app/api`, `lib/db.ts`, `mysql2`, biến `DB_*` FE; rule ESLint + bước CI; cập nhật Swagger (`l5-swagger:generate`), README | `grep -r "mysql2\|getDbPool" client/src` rỗng; build/CI xanh | 1 người |

Chiến lược chuyển đổi an toàn: làm **theo từng module** (Món ăn → Mini-game → Cộng đồng → Kiểm duyệt → Hồ sơ). Với mỗi module: viết endpoint Laravel + test → đổi FE sang `apiClient` → xóa route Next.js tương ứng ngay trong cùng PR. Mỗi PR nhỏ, có reviewer là thành viên khác (đáp ứng "Rà soát mã nguồn" của Mục 3.8).

### 5.6. Bộ test tối thiểu cho luồng nghiệp vụ chính (sau di dời)

| # | Kịch bản | Kỳ vọng |
|---|---|---|
| T1 | USER đăng bài hợp lệ | 201, `status=PENDING`, không xuất hiện ở `GET /community/posts` |
| T2 | Đăng bài thiếu `steps` / `topic_id` không tồn tại | 422 |
| T3 | Khách (không token) đăng bài | 401 |
| T4 | USER gọi `POST /moderation/posts/{id}/approve` | 403 |
| T5 | MOD duyệt bài PENDING | 200, `PUBLISHED`, `post_count +1`, có audit log |
| T6 | Duyệt lại bài đã `PUBLISHED`/`DELETED` | 409/422, `post_count` không đổi |
| T7 | Cùng 1 user báo cáo 1 bài 3 lần | Lần 2, 3 bị từ chối; bài **không** bị ẩn |
| T8 | 3 user khác nhau báo cáo | Bài chuyển `HIDDEN` |
| T9 | MOD dùng `BAN_USER` | 403; ADMIN dùng → tác giả `BANNED`, token của tác giả bị từ chối ở request kế tiếp |
| T10 | Tác giả xem bài PENDING của mình / người khác xem | 200 / 404 |
| T11 | `GET /me/profile` không token | 401; không còn cách đọc profile người khác |
| T12 | Danh sách rỗng, `per_page=0`, `per_page=10000` | Trả mảng rỗng / 422 / bị chặn ở trần |

---

## 6. Các việc bổ sung khác (ngoài di dời API), theo thứ tự ưu tiên

1. **Hợp nhất mô hình dữ liệu:** quyết định giữ nhóm bảng mới (`users`, `system_dishes`, `community_*`) làm chuẩn; viết lại `AuthController` (đăng nhập bằng email hoặc thêm cột `username` có migration), đánh giá có cần giữ `FOODS/EATEN_FOODS/…` không. Nếu giữ thì **phải có migration**; nếu bỏ thì xóa model/controller/endpoint FE cũ (trang `nhat-ky`, tab foods/reports ở admin) cho gọn.
2. **Bảo mật:** đổi JWT secret, CORS theo domain, `APP_DEBUG=false`, không trả `getMessage()`, cookie `secure`, giới hạn tần suất (`throttle`) cho `/auth/*`, `/moderation/report`, `/community/comments`.
3. **Dashboard thống kê** cho ADMIN/MOD (Mục 3.6).
4. **Audit log** cho duyệt bài, xử lý báo cáo, ban user, xóa món (Mục 3.7).
5. **Tài liệu & quy trình:** README bổ sung tài khoản demo, URL, seed, cấu trúc thư mục; sơ đồ kiến trúc + ERD + sơ đồ tuần tự cho luồng kiểm duyệt; AI Development Log; Project Hub; dùng nhánh tính năng + PR có review; mỗi thành viên có commit/issue/PR.
6. **Vệ sinh repo:** xóa `server/php`, `client/.vitest/`, `client/.github/`, file SQL trùng ở gốc; chuyển `monngonmoingay_data.json` vào `server/database/seeders/data/`; cân nhắc gỡ ảnh tham khảo khỏi `public/`; chuyển `report-requirement.md` sang UTF‑8.
7. **Lọc món có ngữ nghĩa:** thay `LIKE` bằng cột/tag (`is_vegetarian`, `meal_sessions`, `cook_minutes`) được gán lúc import; đổi tên bộ lọc "giá" nếu thực chất là calo.

---

## 7. Phụ lục – Danh sách file liên quan đến di dời

**Xóa sau khi di dời (client):**
```
client/src/app/api/community/comments/route.ts
client/src/app/api/community/posts/route.ts
client/src/app/api/community/posts/[id]/route.ts
client/src/app/api/community/topics/route.ts
client/src/app/api/mini-games/gacha/route.ts
client/src/app/api/mini-games/tinder/route.ts
client/src/app/api/moderation/posts/route.ts
client/src/app/api/moderation/queue/route.ts
client/src/app/api/moderation/report/route.ts
client/src/app/api/nutrition/ingredients/route.ts
client/src/app/api/system-dishes/route.ts
client/src/app/api/system-dishes/[slug]/route.ts
client/src/app/api/system-dishes/interact/route.ts
client/src/app/api/user/profile/route.ts
client/src/lib/db.ts
client/src/lib/dishCache.ts
```

**Sửa (server):** `routes/api.php`, `bootstrap/app.php` (alias `jwt.optional`), `app/Services/JwtService.php`, `app/Http/Middleware/CheckRole.php`, `CheckOwner.php`, `SystemDishController.php`, `CommunityController.php` (tách), `ModerationController.php`, `AuthController.php`, `config/cors.php`, `phpunit.xml`, `.env.example` (`JWT_SECRET`, `APP_DEBUG=false` cho production), migration/seeder mới.
