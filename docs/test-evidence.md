# MINH CHỨNG KIỂM THỬ — AnGi (Project chính)

Tài liệu đáp ứng mục 3.8 và sản phẩm nộp số 6 (Test evidence) của hướng dẫn đồ án. Gồm bốn phần:

1. Cách chạy lại các bộ kiểm thử và kết quả.
2. Danh mục test case tự động, phân loại theo hợp lệ / không hợp lệ / biên / phân quyền.
3. Kịch bản kiểm thử thủ công cho luồng nghiệp vụ chính, kèm checklist giao diện thích ứng.
4. Nhật ký lỗi đã phát hiện và cách xử lý.

Ký hiệu loại test: **H** hợp lệ · **K** không hợp lệ · **B** trường hợp biên · **P** phân quyền · **S** bảo mật.

---

## 1. Cách chạy và kết quả

```sh
# Backend: chạy trên SQLite in-memory, không đụng CSDL thật
cd server
php artisan test --compact
vendor/bin/pint --test

# Frontend
cd client
npm run typecheck
npm run lint
npm test
npm run build
```

| Bộ kiểm thử | Kết quả ngày 05/12/2026 | Ghi chú |
|---|---|---|
| Pest (backend) | **101/101 pass**, 390 assertion (chạy lại 06/12/2026), ~3–48 giây | 84 khai báo `test()`; một số test chạy với nhiều bộ dữ liệu (dataset) |
| Pint | Pass | |
| Vitest (frontend) | **82/82 pass**, 16 tệp | |
| TypeScript `tsc --noEmit` | Pass | |
| ESLint | 0 lỗi, 36 cảnh báo (import không dùng) | |

CI (GitHub Actions) chạy lại các bước trên **mỗi Pull Request** có thay đổi trong `server/` hoặc `client/`:

- `ci-server.yml`: composer install → tạo `.env` và SQLite → `migrate --seed` → Pint → Pest.
- `ci-client.yml`: kiểm tra kiến trúc (không có `src/app/api`, không import driver CSDL) → lint → test → build.

Lưu ý: ở giai đoạn 2, các commit được đẩy thẳng lên `main` (không qua PR), nên hai workflow CI chưa có lần chạy nào. Kết quả ở bảng trên là chạy cùng các lệnh ở máy local. Workflow `deploy-client.yml` chạy trên mỗi lần push vào `main`; tab Actions của repo ghi nhận các lần deploy thành công, gần nhất là commit `3232fa2` ngày 05/12/2026.

---

## 2. Danh mục test case tự động

### 2.1. Backend (`server/tests/Feature`)

#### Luồng nghiệp vụ chính — `CommunityModerationTest.php` (30 test)

| # | Test | Loại |
|---|---|---|
| 1 | a user submits a valid post which waits for review and is not listed publicly | H |
| 2 | the author id is always taken from the token, never from the payload | S |
| 3 | posting without steps or with an unknown topic is rejected (dataset) | K |
| 4 | guests cannot post, comment or report | P |
| 5 | regular users cannot use moderation endpoints | P |
| 6 | a moderator approves a pending post | H |
| 7 | a moderator rejects a pending post with a reason (xóa mềm, giữ lý do) | H |
| 8 | the author sees the rejection reason in their profile | H |
| 9 | posts by staff are published immediately | H |
| 10 | submitting a post is recorded in the audit log without touching the topic counter | H |
| 11 | a moderator hides a published post and the action is audited | H |
| 12 | a pending post cannot be hidden | K (trạng thái) |
| 13 | editing a post as a moderator is audited with the changed fields | H |
| 14 | the database rejects a duplicate report from the same user | B (đồng thời) |
| 15 | approving a post that is not pending is refused and counters do not change (published, deleted) | K (trạng thái) |
| 16 | rejecting an already published post is refused | K (trạng thái) |
| 17 | the same user cannot report the same post more than once | B (trùng) |
| 18 | users cannot report their own content | K |
| 19 | reporting content that is not public returns 404 | K |
| 20 | three distinct reporters automatically hide the post | B (ngưỡng) |
| 21 | a reported comment can be removed by resolving with DELETE_TARGET | H |
| 22 | dismissing a report only closes that report | H |
| 23 | moderators cannot ban users but admins can, and the banned token stops working | P |
| 24 | staff accounts cannot be banned through reports | P |
| 25 | pending posts are visible to their author and staff only | P |
| 26 | only the author or staff can delete a post | P |
| 27 | comments can only be added to published posts | K (trạng thái) |
| 28 | post listing validates the page size (dataset) | B |
| 29 | post listing returns an empty list when there is nothing published | B (rỗng) |
| 30 | creating a duplicate topic suggests the existing one | B (trùng) |

#### Xác thực — `AuthTest.php` (11 test)

| Test | Loại |
|---|---|
| a visitor can sign up with a strong password and receives tokens | H |
| sign up cannot escalate the role | S |
| sign up validates input (dataset: mật khẩu yếu, email sai định dạng, trùng email, trùng tên hiển thị) | K / B |
| a user can sign in with email or display name (dataset) | H |
| sign in fails with a wrong password or a banned account | K / P |
| protected endpoints reject missing, malformed and forged tokens | S |
| refresh token issues a new access token and is revoked on sign out | H / S |
| refreshing rotates the refresh token and the old one expires after the grace period | S / B (thời gian) |
| the owner changes their password with the current password | H |
| only the owner or an admin can change a password | P |
| banned users are blocked even with a previously issued access token | S |

#### Quản lý người dùng — `UserManagementTest.php` (9 test)

| Test | Loại |
|---|---|
| listing users requires a staff role | P |
| users can read and update only their own profile | P |
| only admins change roles and never their own | P / B |
| only admins can lock or unlock accounts | P |
| role and status values are validated | K |
| admins can delete accounts and every deletion is audited | H |
| the last remaining admin cannot delete their own account | B |
| users can delete their own account | H |
| unknown users return 404 for staff | K |

#### Kho món và mini-game — `SystemDishTest.php` (13 test)

| Test | Loại |
|---|---|
| anyone can browse dishes with search and pagination limits | H / B |
| dish detail resolves by slug or id and returns 404 otherwise | H / K |
| dishes containing a user allergy or marked disliked are hidden from that user only | H / S |
| toggling a favourite updates the public counter and the user flag | H |
| interactions require login and a valid type | P / K |
| marking a dish as allergic stores the chosen ingredients as allergies | H |
| only admins can create dishes and calories are computed on the server | P / S |
| dish creation validates ingredients | K |
| admins can delete a dish together with its dependent rows | H |
| the anonymous dish list cache is refreshed after a dish is created | H |
| the tinder game returns random dishes and respects the limit | B |
| the gacha game never returns dishes the user is allergic to | S |
| nutrition ingredients are public | H |

#### Dữ liệu cá nhân — `MeTest.php` (7 test)

| Test | Loại |
|---|---|
| the profile requires a token and only returns the caller data | P |
| users manage their allergy list | H |
| removing a favourite interaction also lowers the public counter | H |
| users log eaten dishes and see their own totals | H |
| eaten entries are validated (dataset: món không tồn tại, buổi ăn sai, ngày ở tương lai) | K / B |
| users cannot modify eaten entries of other users | P |
| users update and delete their own eaten entries | H |

#### Khác

| Tệp | Test | Loại |
|---|---|---|
| `AdminDashboardTest.php` | dashboard statistics are restricted to staff | P |
| | dashboard statistics summarise moderation activity | H |
| | audit logs are admin only | P |
| | users send feedback that staff can review and admins can resolve | H / P |
| | feedback content must be meaningful | K |
| `UploadImageTest.php` | unauthenticated request to upload image is rejected with 401 | P |
| | upload image rejects non-image file with 422 | K |
| | upload image rejects svg files with 422 | S |
| | upload image rejects file larger than 5MB with 422 | B |
| `PostImageCleanupTest.php` | deleting a post only removes images uploaded by their owners | S |
| | the cleaner only accepts paths inside the owner folder (7 bộ dữ liệu: thư mục người khác, tiền tố `u55` so với `u5`, path traversal…) | S / B |
| `DishIngredientParserTest.php` | inferred ingredients never carry a database id | H |
| | dish detail falls back to inferred ingredients without ids | B |
| `ExampleTest.php` | the application returns a successful response | H |

### 2.2. Frontend (`client/src/**/*.test.ts(x)`)

| Tệp | Nội dung kiểm thử | Số test |
|---|---|---|
| `lib/validation.test.ts` | Tên đăng nhập, email, mật khẩu: rỗng, sai định dạng, thiếu từng tiêu chí, hợp lệ | 15 |
| `lib/errorMapping.test.ts` | Chuẩn hóa lỗi API sang tiếng Việt, lỗi không xác định | 10 |
| `components/ui/DataPagination.test.tsx` | Chuyển trang; biên: trang 1 / trang cuối, tổng ≤ 0, dấu rút gọn | 7 |
| `components/home/GameSettingsDialog.test.tsx` | Cấu hình Gacha/Tinder, đặt lại, chọn món | 6 |
| `context/GameSettingsContext.test.tsx` | Lưu cấu hình; dữ liệu localStorage hỏng được đưa về biên hợp lệ | 5 |
| `lib/foodFilter.test.ts` | Lọc chay/mặn, dị ứng, khung giờ | 5 |
| `components/tinder/*` (3 tệp) | Thẻ, nút điều khiển (hoàn tác khi không được phép, disabled), modal match (dữ liệu null) | 12 |
| `components/ui/PasswordInput.test.tsx` | Ẩn/hiện mật khẩu, aria-label, disabled | 4 |
| `lib/foodAdapter.test.ts` | Ánh xạ món API sang thẻ; dữ liệu thiếu | 4 |
| `components/resources/ResourcesExplorer.test.tsx` | Đọc bộ lọc từ URL, tải thêm, **hiển thị lỗi và thử lại khi API lỗi** | 3 |
| `lib/dishNutrition.test.ts`, `lib/foodData.test.ts` | Phân tích nguyên liệu, thời gian nấu, định dạng | 6 |
| `components/ui/UnderlineTabs.test.tsx`, `components/gacha/GachaVortex.test.tsx` | Render và tương tác | 5 |

---

## 3. Kiểm thử thủ công

### 3.1. Kịch bản luồng nghiệp vụ chính (đầu – cuối)

Môi trường: https://is207r11-main-project.vercel.app (hoặc local `http://localhost:3000` + `http://localhost:8000/api`). Người thực hiện: nhóm BA/kiểm thử (Minh Anh, Giáng Trân) theo task [15]; lỗi tìm được chuyển cho Bảo và Quân xử lý ở task [16]. Dữ liệu: `php artisan migrate:fresh --seed`.

Tài khoản: ADMIN `admin@angi.vn`; USER A (tác giả) `user@angi.vn`; USER B, C, D (người báo cáo) tự đăng ký trước khi chạy kịch bản.

| # | Bước của luồng | Thao tác | Tài khoản | Kết quả mong đợi | Kết quả thực tế | Người kiểm tra |
|---|---|---|---|---|---|---|
| M1 | 1. Gửi công thức | Cộng đồng → Tạo món, bỏ trống tiêu đề, bấm Đăng | USER A | Báo lỗi ngay trên form, không gửi request | ⟨điền⟩ | ⟨điền⟩ |
| M2 | 1. Gửi công thức | Điền đủ, tải 1 ảnh bước (< 5 MB), bấm Đăng | USER A | Toast "đang chờ kiểm duyệt"; trang bài có banner chờ duyệt | ⟨điền⟩ | |
| M3 | 2. Chờ duyệt | Mở URL bài M2 bằng cửa sổ khách và bằng USER B; tìm bài ở trang Cộng đồng | Khách, USER B | Trang "không tìm thấy" (404); bài không có trong danh sách | ⟨điền⟩ | |
| M4 | 2. Chờ duyệt | Hồ sơ → Bài viết | USER A | Bài M2 có nhãn "Chờ duyệt" | ⟨điền⟩ | |
| M5 | 3. Duyệt / từ chối | `/admin` → Kiểm duyệt → Món chờ duyệt → **Từ chối**, lý do "Thiếu định lượng" | ADMIN | Bài biến khỏi hàng chờ | ⟨điền⟩ | |
| M6 | 3. Duyệt / từ chối | Hồ sơ → Bài viết | USER A | Bài M2: "Bị từ chối / đã xóa", hiện lý do | ⟨điền⟩ | |
| M7 | 3 → 4. Duyệt rồi công khai | USER A đăng bài thứ hai; ADMIN bấm **Duyệt món** | USER A, ADMIN | Bài xuất hiện ở trang Cộng đồng, bình luận được; dashboard tăng số "duyệt" | ⟨điền⟩ | |
| M8 | 5. Báo cáo vi phạm | USER A báo cáo bài của chính mình | USER A | Bị từ chối: không tự báo cáo nội dung của mình | ⟨điền⟩ | |
| M9 | 5. Báo cáo vi phạm | B, C lần lượt báo cáo bài M7; B báo cáo lại lần 2 | USER B, C | Lần đầu thành công; B lần 2 nhận "đã báo cáo trước đó"; bài vẫn hiển thị | ⟨điền⟩ | |
| M10 | 5. Báo cáo vi phạm | D báo cáo bài M7 (người thứ 3) | USER D | Bài tự ẩn khỏi trang Cộng đồng | ⟨điền⟩ | |
| M11 | 6. ADMIN xử lý | Kiểm duyệt → Báo cáo vi phạm: thấy bài M7 với 3 báo cáo; chọn **Khóa tài khoản** | ADMIN | Bài bị xóa; USER A bị khóa, cửa sổ của A bị đăng xuất ở thao tác kế tiếp; các báo cáo → đã giải quyết | ⟨điền⟩ | |
| M12 | 6. ADMIN xử lý | Một báo cáo khác: chọn **Bỏ qua** | ADMIN | Chỉ báo cáo đó đóng lại, nội dung giữ nguyên | ⟨điền⟩ | |
| M13 | 7. Nhật ký thao tác | `/admin` → Nhật ký, lọc theo hành động | ADMIN | Có đủ: Đăng bài mới, Từ chối bài viết, Duyệt bài viết, Tự động ẩn bài viết, Xóa bài viết, Khóa tài khoản, Khóa tài khoản vi phạm, Bỏ qua báo cáo | ⟨điền⟩ | |
| M14 | Phân quyền | USER gọi trực tiếp `POST /api/moderation/posts/{id}/approve` (Swagger/curl) | USER | 403: quyền được kiểm tra ở server, không chỉ ẩn nút | ⟨điền⟩ | |

### 3.2. Các luồng quan trọng khác

| # | Kịch bản | Kết quả mong đợi | Kết quả thực tế |
|---|---|---|---|
| O1 | Đăng ký với mật khẩu `abc12345` | Báo lỗi thiếu chữ hoa, ký tự đặc biệt (FE và BE) | ⟨điền⟩ |
| O2 | Khai báo dị ứng "Tôm", tìm "tôm" ở Tài nguyên, chơi Gacha | Không xuất hiện món chứa tôm | ⟨điền⟩ |
| O3 | Ghi nhật ký 2 món, lọc theo ngày | Tổng calo đúng; lọc "đến ngày" < "từ ngày" thì báo lỗi | ⟨điền⟩ |
| O4 | Tải ảnh SVG hoặc ảnh 6 MB | Báo lỗi định dạng / kích thước | ⟨điền⟩ |
| O5 | Tải lại trang (F5) khi đang đăng nhập | Vẫn đăng nhập; localStorage không có `auth_token` | ⟨điền⟩ |
| O6 | Tắt mạng rồi mở trang Tài nguyên | Thông báo lỗi và nút thử lại | ⟨điền⟩ |
| O7 | Tìm kiếm không có kết quả | Hiển thị trạng thái rỗng | ⟨điền⟩ |

### 3.3. Kiểm thử giao diện thích ứng

| Màn hình | Desktop 1440 px | Tablet 768 px | Mobile 375 px | Ghi chú |
|---|---|---|---|---|
| Trang chủ / Gacha | ⟨✓/✗⟩ | ⟨✓/✗⟩ | ⟨✓/✗⟩ | |
| Tài nguyên (lưới món) | | | | Số cột thay đổi theo màn hình |
| Tinder | | | | Thao tác vuốt trên cảm ứng |
| Cộng đồng / Tạo món | | | | |
| Hồ sơ / Nhật ký | | | | |
| Admin (bảng, dashboard) | | | | |

Trình duyệt đã thử: ⟨Chrome, Edge, Safari iOS, …⟩. Ảnh chụp minh chứng: ⟨đường dẫn⟩.

---

### 3.4. Kiểm tra trên môi trường production (05/12/2026)

| Kiểm tra | Cách thực hiện | Kết quả |
|---|---|---|
| Migration | `php artisan migrate --force`, rồi `migrate:status` | 19/19 migration *Ran*; có chỉ mục unique `moderation_reports_reporter_target_unique` |
| Đăng nhập 3 tài khoản mẫu | `POST /api/auth/signin` trên API production | ADMIN, MODERATOR, USER đều nhận token, đúng vai trò |
| Phân quyền ở server | Token USER gọi `GET /api/moderation/reports`, `GET /api/admin/audit-logs` | `403`, `403` |
| | Token ADMIN gọi `GET /api/moderation/posts?status=PENDING`, `/moderation/reports`, `/admin/audit-logs` | `200` (hàng chờ có 5 bài PENDING) |
| CORS cho domain frontend | Preflight `OPTIONS` từ `https://is207r11-main-project.vercel.app` | `204`, `Access-Control-Allow-Origin` đúng domain |

## 4. Nhật ký lỗi

Gồm lỗi của giai đoạn 1 (mini project, mã G) và giai đoạn 2 (project chính, mã L). Bảng báo cáo mục 4.4 lấy cùng mã.

| # | Ngày | Lỗi | Phát hiện bởi | Nguyên nhân | Cách xử lý | Trạng thái |
|---|---|---|---|---|---|---|
| G1 | 10/2026 | Ảnh món ăn bị méo, biến dạng khi hiển thị (Task 6) | Thủ công (quan sát giao diện local) | Script AI cắt sprite sai tỉ lệ khung hình (aspect ratio) | Điều chỉnh chiều cao khung, cắt lại theo tỉ lệ, kiểm tra lại danh sách ID trước khi lưu | Đã xử lý |
| G2 | 10/2026 | Giật, lag khi chuyển tab Tài nguyên và đổi ngôn ngữ dù đã dùng react-window (Task 7) | Thủ công (trình duyệt) | AI chỉ đặt virtual scroll ở khung ngoài; `useState` + `onLoad` gây 15–20 lần render thừa mỗi thẻ; sắp xếp tạo `localeCompare` liên tục | Bỏ state `isImageLoaded` (dùng CSS và skeleton), dùng `Intl.Collator` tĩnh, thêm `will-change: transform`, khởi tạo `columnCount` sớm | Đã xử lý |
| G3 | 05/10/2026 | Gọi API trên Render báo *Failed to fetch* (CORS), URL bị chuyển hướng dấu "/" (Task 11) | Thủ công (curl, Swagger) | Apache chuyển hướng sau proxy; cấu hình CORS thiếu route `/api` | Sửa cấu hình, xóa cache trình duyệt, gọi lại API qua Swagger và curl (`78c3868`, `ccadea1`) | Đã xử lý |
| G4 | 10/2026 | Mật khẩu đăng ký không được kiểm tra độ mạnh (Task 11) | Rà soát yêu cầu đề bài | Chưa có rule ở cả FE và BE | Rule `Password::min(8)->letters()->mixedCase()->numbers()->symbols()` ở BE và `lib/validation.ts` ở FE | Đã xử lý |
| G5 | 10/2026 | Nguy cơ lộ API key trong tài liệu và mã nguồn (Task 8) | Rà soát tài liệu | Khóa thật trong file `get-name.py` có nguy cơ bị đưa vào trang tài liệu | Thay khóa bằng "..." hoặc tên biến môi trường; rà soát toàn bộ tệp tài liệu và log | Đã xử lý |
| L1 | 05/12/2026 | Bài mới xuất bản ngay, bỏ qua kiểm duyệt; 2 test fail | Pest | `status` đặt cứng là PUBLISHED | Khôi phục PENDING cho USER (`3232fa2`) | Đã xử lý |
| L2 | 05/12/2026 | Pint báo sai định dạng; bước Pint của CI backend sẽ thất bại | Pint | Migration `add_cook_time_minutes` chưa định dạng | Chạy Pint | Đã xử lý |
| L3 | 05/12/2026 | Lý do từ chối không bao giờ đến được tác giả | Rà soát luồng nghiệp vụ | Từ chối xóa cứng bản ghi | Đổi sang xóa mềm (DELETED + `reject_reason`) | Đã xử lý |
| L4 | 05/12/2026 | API upload lộ thông báo lỗi nội bộ và tên biến môi trường | Rà soát mã | Trả `$e->getMessage()` cho client | Ghi log phía server, trả thông báo chung | Đã xử lý |
| L5 | 05/12/2026 | Có thể xóa ảnh Cloudinary của người khác | Rà soát bảo mật | Dọn mọi URL ảnh có trong bài | Thư mục theo người dùng + kiểm tra chủ sở hữu | Đã xử lý |
| L6 | 05/12/2026 | Ảnh Cooksnap không được dọn sau khi sửa L5 | `PostImageCleanupTest` | Arrow function trong PHP bắt biến theo giá trị | Đổi sang vòng `foreach` | Đã xử lý |
| L7 | 05/12/2026 | Có thể tạo báo cáo trùng khi gửi đồng thời | Rà soát mã | Không có ràng buộc unique ở CSDL | Thêm unique index và bắt `UniqueConstraintViolationException` | Đã xử lý |
| L8 | 05/12/2026 | Ẩn/sửa bài không ghi nhật ký kiểm toán | Rà soát mã | Logic nằm trong controller | Chuyển vào `ModerationService` | Đã xử lý |
| L9 | 05/12/2026 | Lỗi giao diện tìm được khi kiểm thử thủ công (task [15]) | Trân, Minh Anh | Hiển thị, bố cục trên các màn hình | Quân, Bảo xử lý ở task [16] | ⟨điền⟩ |
| L10 | 05/12/2026 | URL frontend cũ `angi-chi.vercel.app` trả `DEPLOYMENT_NOT_FOUND` | Kiểm tra URL | Đổi project/domain trên Vercel | Chuyển sang `is207r11-main-project.vercel.app`; CORS preflight từ domain mới trả đúng `Access-Control-Allow-Origin` | Đã xử lý |

## 5. Hạn chế còn biết (chưa xử lý)

- Bỏ qua báo cáo không tự mở lại nội dung đã bị tự ẩn.
- Xóa món hệ thống xóa luôn nhật ký ăn uống liên quan của người dùng.
- Chưa có test tự động cho nhánh fallback lưu ảnh cục bộ khi upload lên Cloudinary lỗi.
- ESLint còn 36 cảnh báo import không dùng.
