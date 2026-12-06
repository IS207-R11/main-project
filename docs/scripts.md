# KỊCH BẢN TRÌNH BÀY, PHÂN CÔNG VÀ CÂU HỎI ÔN TẬP — Nhóm 200 OK

Tài liệu nội bộ để nhóm chuẩn bị cho buổi báo cáo cuối kỳ (mục 3.13 của hướng dẫn). Giảng viên sẽ:

- xem demo theo luồng nghiệp vụ chính;
- chọn ngẫu nhiên một chức năng và yêu cầu giải thích HTTP request đi qua những lớp nào;
- hỏi về phân quyền, kiểm tra dữ liệu, CSDL, xử lý lỗi và việc dùng AI;
- có thể yêu cầu sửa nhanh một thay đổi nhỏ.

**Mỗi thành viên phải trả lời được về phần việc mình đã khai báo.**

**Phân vai của nhóm:** 4 thành viên đóng góp như nhau (mỗi người 25%) và tham gia ở mọi giai đoạn. **Bảo và Quân lập trình chính**; **Minh Anh và Giáng Trân giữ vai trò BA (phân tích nghiệp vụ) và kiểm thử chính.** Nếu được hỏi vì sao số commit chênh lệch: số commit phản ánh cách phân vai, không phản ánh mức đóng góp. Công việc BA, thiết kế và kiểm thử được ghi nhận trên issue (repo `.github` #3, #4, #8, #9; `main-project` #2, #3) và tài liệu đi kèm.

> Phần "Việc đã làm" lấy từ GitHub Projects (17 task, `docs/project-board.md`), issue, PR, commit của các repo và báo cáo mini project. Mục nào ghi `⟨cần bổ sung⟩` thì thành viên đó tự điền thêm chi tiết.

---

## 1. Phân công trình bày (đề xuất)

| Thứ tự | Nội dung | Người trình bày | Thời lượng gợi ý |
|---|---|---|---|
| 1 | Bài toán, khảo sát hệ thống tương tự, persona, user story, phạm vi | Vũ Lê Minh Anh (BA) | 3 phút |
| 2 | Kiến trúc, MVC + Service, tiến hóa từ mini project lên project chính | Cao Thái Bảo | 2 phút |
| 3 | ERD và quy tắc của luồng nghiệp vụ chính (máy trạng thái) | Bùi Phan Giáng Trân (BA) | 2 phút |
| 4 | **Demo luồng nghiệp vụ chính** (mục 3 bên dưới) | Võ Minh Quân (thao tác) + Cao Thái Bảo (dẫn) | 6–7 phút |
| 5 | Kiểm thử và bảo mật: kịch bản, test case, lỗi đã sửa, kiểm soát 3.7 | Giáng Trân + Minh Anh | 3 phút |
| 6 | Quản lý dự án, AI log, bài học | Cao Thái Bảo | 2 phút |

---|---|---|---|
| 1 | Bài toán, mục tiêu, phạm vi; tiến hóa từ mini project lên project chính | Cao Thái Bảo | 2 phút |
| 2 | Kiến trúc, ERD, MVC + Service | Cao Thái Bảo | 3 phút |
| 3 | **Demo luồng nghiệp vụ chính** (mục 3 bên dưới) | Võ Minh Quân (thao tác) + Bảo (dẫn) | 6–7 phút |
| 4 | Giao diện, trải nghiệm, responsive, mini-game | Vũ Lê Minh Anh | 2 phút |
| 5 | Kiểm thử và bảo mật: test case, lỗi đã sửa, kiểm soát 3.7 | Bùi Phan Giáng Trân | 3 phút |
| 6 | Quản lý dự án, AI log, bài học | Cao Thái Bảo | 2 phút |

---

## 2. Từng thành viên: nhiệm vụ, việc đã làm, phần phải nắm, câu hỏi

### 2.1. Cao Thái Bảo — Nhóm trưởng, lập trình chính: backend và DevOps (GitHub: `helitoo`)

**Nhiệm vụ:** điều phối, giao task trên GitHub Projects, review và hợp nhất; phụ trách backend, hạ tầng và tài liệu.

**Việc đã làm (có minh chứng):**

- *Mini project:*
  - task [1] setup project hub; khởi tạo repo, workflow, skills;
  - task [4] thu thập dữ liệu hình ảnh, phân loại món theo thời gian trong ngày;
  - task [6] tích hợp dữ liệu (PR #4);
  - task [11] giao diện theo brand guideline, so sánh Antigravity và Codex;
  - tham gia task [13] mini-game;
  - review và hợp nhất các PR #2, #4, #8.
- *Project chính:*
  - task [12] dựng server và CSDL (Docker, Render, Aiven);
  - tái cấu trúc ba tầng (*Refactor system*, *Update client*);
  - luồng upload ảnh; xác thực (JWT, refresh token);
  - CI/CD (`ci-server`, `ci-client`, `deploy-client`), Vitest;
  - luồng gacha; ResourcesExplorer;
  - vai trò MODERATOR;
  - sửa lỗi bảo mật, resolver CORS;
  - khôi phục luồng duyệt bài và gia cố bảo mật (`3232fa2`);
  - task [14] kiểm thử đợt 1 (cùng cả nhóm); task [16] sửa lỗi sau kiểm thử;
  - task [17] tổng hợp báo cáo.

**Phải nắm vững:**

- `server/routes/api.php`, `server/bootstrap/app.php` (đăng ký middleware, handler lỗi);
- `app/Http/Middleware/*`, `app/Services/JwtService.php`, `app/Http/Controllers/Api/AuthController.php`;
- `app/Services/ModerationService.php`, `app/Enums/PostStatus.php`;
- `Dockerfile`, `docker-entrypoint.sh`, `.github/workflows/*`, `config/cors.php`.

**Câu hỏi có thể gặp:**

1. *Vì sao dùng JWT thay vì session của Laravel? Có cần CSRF token không?*
   → Frontend và backend khác domain. Token gửi qua header `Authorization: Bearer`, trình duyệt không tự đính kèm như cookie, nên không bị tấn công CSRF. Đánh đổi là phải tự lo thu hồi token: refresh token lưu trong cache và bị thu hồi khi đăng xuất, đổi mật khẩu hoặc bị khóa. Mỗi request đều kiểm tra lại trạng thái tài khoản (`JwtAuth` → `isActive()`).
2. *JWT được kiểm tra thế nào?*
   → `JwtService::validateAccessToken`: tách 3 phần; header phải là `alg = HS256` (chống tấn công `alg: none`); tính lại HMAC-SHA256 và so sánh bằng `hash_equals` (chống timing attack); kiểm tra `exp`.
3. *Access token hết hạn thì sao? Xoay vòng refresh token là gì?*
   → Client nhận 401, gọi `/auth/refresh-token`. Server cấp access token mới **và** refresh token mới; token cũ chỉ còn hiệu lực 60 giây để các tab khác kịp đổi.
4. *Tài khoản bị khóa mà còn access token thì sao?* → Bị chặn ngay ở request tiếp theo, vì middleware kiểm tra `status` trong CSDL. Có test `banned users are blocked even with a previously issued access token`.
5. *Triển khai thế nào? Migration chạy lúc nào?*
   → Render build Docker từ `server/`; entrypoint sinh Swagger và cache config/route/view nhưng **không** chạy migration, nên sau khi deploy bản có migration mới phải chạy `php artisan migrate --force`. Frontend deploy bằng `deploy-client.yml` (Vercel CLI).
6. *Vì sao có tầng Service mà không viết hết trong Controller?* → Luồng kiểm duyệt được gọi từ nhiều nơi (duyệt, từ chối, ẩn, xử lý báo cáo, tác giả tự xóa); gom vào một chỗ giúp quy tắc nhất quán, có transaction và audit chung.
7. *Vì sao số commit của các thành viên chênh lệch?* → Do phân vai: Bảo và Quân lập trình chính, còn Minh Anh và Trân là BA và kiểm thử chính, công việc của hai bạn nằm trên issue và tài liệu (user story, khảo sát, sơ đồ CSDL, brand guideline, kịch bản và kết quả kiểm thử). Cả 4 người đóng góp như nhau và có mặt ở mọi giai đoạn.
8. *Tại sao giai đoạn 2 ít PR?* → Trả lời trung thực: nhóm đã đẩy thẳng lên `main` cho nhanh, đó là điểm yếu. Workflow CI của nhóm chỉ chạy trên Pull Request, nên các commit đẩy thẳng không được CI kiểm tra; lỗi mất bước chờ duyệt chỉ lộ ra khi chạy bộ test lúc rà soát (2 test fail). Bài học: bật bảo vệ nhánh, bắt buộc PR và CI pass trước khi hợp nhất.

### 2.2. Võ Minh Quân — Lập trình chính: frontend / full-stack (GitHub: `MinhQuan805`)

**Việc đã làm (có minh chứng):**

- *Mini project:* task [5] landing page — chuyển Vite sang Next.js 15 App Router, Tailwind 4, shadcn/ui, giao diện Gacha bốc thẻ, tra cứu dinh dưỡng, đa ngôn ngữ (PR #2).
- *Project chính:*
  - sửa giao diện; tính năng tự reset món đã ăn; nền trời đêm theo thời gian;
  - nâng cấp dish explorer, starry background, cộng đồng, món hệ thống (`b8feff7`);
  - thêm kho món Ajinomoto (`54a07ac`);
  - **luồng admin duyệt món cộng đồng, đồng bộ ảnh món ăn, modal xác nhận shadcn** (`75d14b8`);
  - task [14] kiểm thử đợt 1 (cùng cả nhóm);
  - sửa lỗi dự án (12/2026); task [16] sửa các lỗi do nhóm kiểm thử tìm được ở task [15].
- ⟨cần bổ sung: chi tiết phần đã làm trong các commit "Fix lỗi giao diện", "Cập nhật và thay đổi giao diện UI"⟩

**Phải nắm vững:**

- `client/src/app/cong-dong/*`, `client/src/components/admin/ModerationManager.tsx`, `client/src/context/ConfirmContext.tsx`;
- `client/src/api/client.ts` (đính kèm token, tự làm mới khi gặp 401);
- `client/src/app/profile/page.tsx` (badge trạng thái bài, lý do từ chối);
- `server/app/Http/Controllers/Api/CommunityPostController.php`, `ModerationController.php`;
- dữ liệu món: `server/database/seeders/CatalogSeeder.php`.

**Câu hỏi có thể gặp:**

1. *Khi bấm "Đăng" ở trang tạo món, chuyện gì xảy ra?* → Trả lời theo mục 4.1 (trace request).
2. *Ẩn nút "Duyệt" với USER là đủ chưa?* → Chưa. Server kiểm tra quyền bằng middleware `role:ADMIN,MODERATOR` và trả 403. Giao diện chỉ ẩn nút để tiện dùng.
3. *Frontend có truy cập CSDL không? Next.js có đóng vai trò backend không?* → Không. Mọi dữ liệu đi qua `apiClient` tới Laravel. ESLint chặn import `mysql2`/`pg`, CI chặn tạo `src/app/api`.
4. *Hộp xác nhận dùng chung làm thế nào?* → `ConfirmContext` cung cấp hàm `confirm()` trả về Promise, dùng cho các thao tác phá hủy như xóa hay từ chối.
5. *Dữ liệu món lấy ở đâu, có vi phạm bản quyền không?* → Chuẩn hóa từ Món Ngon Mỗi Ngày (Ajinomoto) và bảng dinh dưỡng của Viện Dinh dưỡng; dùng cho mục đích học tập và có ghi nguồn trong báo cáo, metadata trang chủ, README.
6. *Lỗi từ server hiển thị cho người dùng thế nào?* → `lib/errorMapping.ts` chuẩn hóa thông báo sang tiếng Việt; lỗi validation 422 hiển thị theo từng trường; toast cho lỗi chung.

### 2.3. Vũ Lê Minh Anh — BA và kiểm thử chính (GitHub: `minhanhvu-sys`)

**Việc đã làm (có minh chứng):**

- *Phân tích nghiệp vụ (BA):*
  - task [2] user stories + khảo sát ứng dụng: bảng user story ở giai đoạn 1; ở project chính là bối cảnh, khảo sát và so sánh hệ thống tương tự, mục tiêu, phạm vi, persona, các bên liên quan (nội dung Chương 1, mục 2.1 của báo cáo);
  - task [10] xác định đề tài nhóm: nhu cầu thị trường, khách hàng mục tiêu, đối thủ, tầm nhìn.
- *Mini project:*
  - task [7] tối ưu hiển thị: `react-window` virtual scroll, FoodFlashCard thu gọn, skeleton khi tải ảnh, ẩn thuộc tính rỗng hoặc bằng 0 (commit `0d2c8a3`; đây là trường hợp AI ở Chương IV báo cáo mini project);
  - task [13] mini-game (PR #8).
- *Kiểm thử:* task [14] kiểm thử hệ thống đợt 1 (cùng cả nhóm); task [15] thiết kế kịch bản và kiểm thử thủ công đợt 2 (cùng Giáng Trân), đối chiếu tiêu chí chấp nhận của user story.
- ⟨cần bổ sung: danh sách lỗi đã tìm ở task [15], ảnh chụp, kịch bản đã chạy (điền vào `docs/test-evidence.md` mục 3, 4)⟩

**Phải nắm vững:**

- Chương 1 và mục 2.1–2.2 của báo cáo (khảo sát, persona, user story, tiêu chí chấp nhận, use case);
- `client/src/components/resources/ResourcesExplorer.tsx` (đọc bộ lọc từ URL, gọi API phân trang, nút "Tải thêm", trạng thái lỗi/thử lại);
- `client/src/components/tinder/*`, `client/src/components/games/*`;
- kịch bản kiểm thử thủ công M1–M14, O1–O7 và bảng responsive trong `docs/test-evidence.md`.

**Câu hỏi có thể gặp:**

1. *Bạn xác định yêu cầu thế nào? User story nào gắn với luồng nghiệp vụ chính?* → Từ khảo sát (Món Ngon Mỗi Ngày, Cookpad, MyFitnessPal) và persona. US-06 đến US-10 (đăng bài, xem lý do từ chối, báo cáo, duyệt, xử lý báo cáo); mỗi story có tiêu chí chấp nhận, và đó là cơ sở cho test case TC-01 đến TC-12.
2. *Virtual scroll là gì? Sao bản hiện tại không còn dùng?* → Virtual scroll chỉ render các thẻ nằm trong khung nhìn, giảm số node DOM và tình trạng giật. Ở mini project nó cần thiết vì client giữ toàn bộ dữ liệu món. Sang project chính, server phân trang (`limit`/`offset`, tối đa 100 món mỗi lần, mặc định 20) và giao diện tải thêm theo trang, nên mỗi lần chỉ có ít thẻ trên màn hình và không cần ảo hóa nữa.
3. *Bạn kiểm thử giao diện thích ứng thế nào?* → DevTools Device Mode (375 / 768 / 1440 px) ⟨và thiết bị thật nếu có⟩; kiểm tra các luồng chính như tạo món, hồ sơ, admin.
4. *Kể một lỗi bạn tìm được khi kiểm thử và nó được xử lý ra sao?* → ⟨cần bổ sung từ task [15]⟩
5. *Khác nhau giữa kiểm thử tự động và thủ công trong dự án?* → Tự động: Pest/Vitest chạy trên CI, kiểm tra quy tắc và phân quyền. Thủ công: trải nghiệm thật trên trình duyệt (giao diện, responsive, lỗi mạng).
6. *Mini-game Gacha/Tinder có cá nhân hóa không?* → Có. Khi đã đăng nhập, API loại món chứa nguyên liệu dị ứng và món không thích (`DishQueryService::excludeUnsafeFor`). Có test `the gacha game never returns dishes the user is allergic to`.

### 2.4. Bùi Phan Giáng Trân — BA và kiểm thử chính (GitHub: `akophailaga`)

**Việc đã làm (có minh chứng):**

- *Phân tích và thiết kế (BA):*
  - task [3] vẽ sơ đồ database: thực thể món ăn, thành phần dinh dưỡng; là nền cho ERD ở giai đoạn 2;
  - task [9] brand guideline (tên, logo, bảng màu, font, câu chuyện thương hiệu) trên Canva; giao diện được sửa theo guideline ở task [11].
- *Mini project:*
  - task [8] trang Tài liệu `/tai-lieu`: tài liệu hóa pipeline dữ liệu dinh dưỡng 7 bước từ 4 nguồn, song ngữ, metadata SEO, không lộ API key (commit `2bb4a8d`; trường hợp AI số 2 trong báo cáo mini project);
  - task [13] mini-game.
- *Kiểm thử:* task [14] kiểm thử hệ thống đợt 1 (cùng cả nhóm); task [15] thiết kế kịch bản và kiểm thử thủ công đợt 2 (cùng Minh Anh).
- ⟨cần bổ sung: lỗi tìm được, kịch bản và kết quả⟩

**Phải nắm vững:**

- ERD (mục 2.5) và sơ đồ trạng thái (mục 2.6) của báo cáo: giải thích được từng quan hệ và quy tắc;
- `docs/test-evidence.md` (toàn bộ), bảng 4.5 "Biện pháp bảo mật" trong báo cáo;
- `server/app/Http/Requests/*` (validate phía server), `server/bootstrap/app.php` (xử lý lỗi an toàn);
- `server/tests/Feature/CommunityModerationTest.php` (đọc hiểu cấu trúc test).

**Câu hỏi có thể gặp:**

1. *Giải thích ERD: vì sao `moderation_reports` dùng `target_type` + `target_id`? Từ sơ đồ CSDL ở mini project đến bây giờ thay đổi gì?* → Quan hệ đa hình: một bảng báo cáo cho cả bài viết và bình luận. Sơ đồ ban đầu chỉ có món ăn và dinh dưỡng; giai đoạn 2 chuẩn hóa nguyên liệu thành bảng riêng (N–N với món), thêm người dùng/vai trò, cộng đồng, kiểm duyệt, nhật ký ăn uống, nhật ký kiểm toán.
2. *Hệ thống chống SQL Injection thế nào?* → Eloquent và Query Builder dùng tham số ràng buộc. Các chỗ `whereRaw` đều dùng `?`; tên collation là hằng trong code, không lấy từ người dùng.
3. *Chống XSS thế nào?* → React escape mọi giá trị hiển thị; không chèn HTML do người dùng nhập; access token chỉ nằm trong bộ nhớ nên XSS khó lấy được.
4. *Nếu server lỗi, người dùng thấy gì?* → Khi `APP_DEBUG=false`, handler trả `"Đã có lỗi xảy ra phía máy chủ…"`, không có stack trace hay SQL. Lỗi upload chỉ ghi vào log.
5. *Đọc một test và giải thích nó kiểm tra gì?* → Ví dụ `three distinct reporters automatically hide the post`: tạo bài PUBLISHED, cho 3 người khác nhau báo cáo, kiểm tra lần thứ 3 trả `auto_hidden = true` và bài thành HIDDEN.
6. *Test chạy trên CSDL nào? Có ảnh hưởng dữ liệu thật không?* → SQLite in-memory (`phpunit.xml`), mỗi test có CSDL sạch (`LazilyRefreshDatabase`).
7. *Trang tài liệu ở mini project bảo đảm không lộ API key thế nào?* → Chỉ mô tả tên biến môi trường, thay giá trị bằng "…", rà soát lại toàn bộ trước khi commit.

---

## 3. Kịch bản demo luồng nghiệp vụ chính (6–7 phút)

**Chuẩn bị trước buổi báo cáo:**

- Gọi trước `https://is207r11-main-project.onrender.com/api/` để Render "thức dậy".
- Tài khoản (có cả trên production và local): ADMIN `admin@angi.vn` / `Admin@123`; tác giả USER `user@angi.vn` / `User@12345`. Đăng ký trước 3 tài khoản USER làm người báo cáo (bước 8).
- Mở sẵn các cửa sổ ẩn danh, mỗi cửa sổ một tài khoản.
- **Phương án dự phòng:** chạy local (`php artisan serve` + `npm run dev`) và video demo.

| # | Thao tác | Lời dẫn |
|---|---|---|
| 1 | Trang chủ → mở Gacha; vào Tài nguyên, tìm "ga" (không dấu), lọc buổi trưa, calo dưới 400 | "Phần khám phá: tìm có/không dấu, lọc, phân trang ở server." |
| 2 | (USER) Hồ sơ → thêm dị ứng "Tôm" → quay lại Tài nguyên tìm "tôm" | "Món nguy hiểm bị loại ngay trong truy vấn ở backend." |
| 3 | (USER) Cộng đồng → Tạo món: bỏ trống tiêu đề → lỗi; điền đủ, tải ảnh → Đăng | "Kiểm tra dữ liệu ở cả hai phía. Bài vào trạng thái **PENDING**." |
| 4 | Mở bài vừa đăng → banner chờ duyệt; mở cùng URL ở cửa sổ khách → 404 | "Bài chưa công khai thì người ngoài không thấy, server trả 404 để không lộ bài có tồn tại." |
| 5 | (ADMIN) `/admin` → Kiểm duyệt → Món chờ duyệt → **Từ chối** với lý do | "Chỉ bài PENDING mới từ chối được; xóa mềm, có ghi audit." |
| 6 | (USER) Hồ sơ → bài có nhãn "Bị từ chối / đã xóa" kèm lý do | |
| 7 | (USER) đăng bài thứ hai → (ADMIN) **Duyệt món** → bài lên trang Cộng đồng | "Chỉ bài đã duyệt mới công khai." |
| 8 | 3 tài khoản USER khác nhau báo cáo bài → lần thứ 3 bài biến mất | "Quy tắc tự ẩn khi ≥ 3 người khác nhau báo cáo." |
| 9 | (ADMIN) Kiểm duyệt → Báo cáo vi phạm → **Khóa tài khoản** → cửa sổ của tác giả bấm thao tác bất kỳ → bị đăng xuất | "Nội dung bị xóa, tác giả bị khóa, token cũ mất hiệu lực ngay." |
| 10 | (ADMIN) `/admin` → **Nhật ký**: lọc "Từ chối bài viết", "Khóa tài khoản vi phạm" | "Mọi bước của luồng đều được lưu vết." |
| 11 | (tùy chọn) Swagger: gọi `POST /moderation/posts/{id}/approve` bằng token USER → 403 | "Phân quyền ở server, không chỉ ẩn nút." |

---

## 4. Câu hỏi chung (ai cũng phải trả lời được)

### 4.1. Trace một HTTP request: "Đăng công thức"

```
Trình duyệt (/cong-dong/tao-mon) → communityApi.createPost()
 → apiClient: thêm header Authorization: Bearer <access token trong bộ nhớ>
 → POST https://…onrender.com/api/community/posts
 → Apache (Docker trên Render) → public/index.php → Laravel kernel
 → middleware: throttle:20,1 → jwt.auth (JwtAuth: kiểm tra chữ ký, hạn, user ACTIVE; sai → 401)
 → route model / StoreCommunityPostRequest: validate (sai → 422 + lỗi theo trường)
 → CommunityPostController@store: author_id = $request->user()->id; status = PENDING (USER) / PUBLISHED (staff)
 → Model CommunityPost::create (Eloquent, câu SQL có binding) → MySQL
 → AuditLogger::log('POST_SUBMITTED')
 → CommunityPostResource → JSON 201
 → Frontend: toast + router.push('/cong-dong/bai-viet/{id}')
```

Request "Duyệt bài" đi tương tự nhưng thêm middleware `role:ADMIN,MODERATOR` (403), rồi `ModerationController@approve` → `ModerationService::approvePost` → `transitionPost` (kiểm tra `canTransitionTo` → 409; transaction; cập nhật `post_count`; audit).

### 4.2. Danh sách câu hỏi theo chủ đề

| Chủ đề | Câu hỏi | Ý chính để trả lời |
|---|---|---|
| Luồng nghiệp vụ | Bài viết có những trạng thái nào, chuyển thế nào? | PENDING → PUBLISHED/DELETED; PUBLISHED → HIDDEN/DELETED; HIDDEN → PUBLISHED/DELETED. Khai báo trong `PostStatus::allowedTransitions()` |
| | Vì sao duyệt bài đã PUBLISHED trả 409 mà không phải 422? | Dữ liệu gửi lên hợp lệ, nhưng trạng thái hiện tại của tài nguyên không cho phép thao tác: đó là xung đột (409). `BusinessRuleViolation` mặc định trả 409 |
| | Hai người báo cáo cùng lúc thì sao? | Đếm số người báo cáo khác nhau trong transaction; ràng buộc unique `(reporter_id, target_type, target_id)` chặn bản trùng |
| | Vì sao từ chối là xóa mềm, còn tác giả xóa là xóa vĩnh viễn? | Giữ lý do cho tác giả và bằng chứng cho ban quản trị; tôn trọng quyền xóa dữ liệu của tác giả |
| Phân quyền | 401, 403, 404 khác nhau thế nào trong hệ thống? | 401: thiếu hoặc sai token. 403: đủ token nhưng không đủ vai trò/quyền. 404: không tồn tại, hoặc là tài nguyên riêng tư của người khác (nhật ký, bài chưa công khai) để không lộ sự tồn tại |
| | Ai kiểm duyệt? MODERATOR dùng để làm gì? | Cả ADMIN và MODERATOR đều kiểm duyệt được (giao diện quản trị cho ADMIN gán vai trò USER / MODERATOR / ADMIN và đổi trạng thái Đang hoạt động / Đã khóa / Bị cấm). MODERATOR được duyệt/từ chối/ẩn/sửa bài, xử lý báo cáo (trừ khóa tài khoản), xem người dùng, góp ý và dashboard; không đổi vai trò, không khóa/mở tài khoản, không quản lý món hệ thống, không xem nhật ký kiểm toán |
| | Client gửi `author_id` của người khác thì sao? | Bị bỏ qua; luôn lấy từ token (có test) |
| Kiểm tra dữ liệu | Validate ở đâu? | Form Request (`app/Http/Requests`) hoặc `$request->validate()`; FE kiểm tra để phản hồi sớm nhưng không thay thế BE |
| | Upload ảnh được kiểm tra gì? | Bắt buộc đăng nhập; là ảnh; MIME jpeg/png/webp/gif/avif (chặn SVG); < 5 MB; giới hạn 20 lần/phút |
| CSDL | Giải thích ERD, vì sao `moderation_reports` dùng `target_type` + `target_id`? | Quan hệ đa hình: một bảng báo cáo cho cả bài viết và bình luận |
| | Calo của món được tính thế nào? | `Σ khối lượng × (1 − tỉ lệ thải bỏ) × calo/100g`, tính ở server (`NutritionCalculator`) |
| | Vì sao `user_dish_interactions` có khóa chính 3 cột? | Mỗi người có tối đa một tương tác mỗi loại với một món |
| | Vì sao khi xóa user thì `audit_logs.actor_id` đặt NULL? | Giữ lịch sử kiểm toán sau khi xóa tài khoản |
| Xử lý lỗi | Lỗi validate trả về dạng gì? | 422 `{message, errors: {field: [...]}}`, thông báo tiếng Việt |
| | `APP_DEBUG=true` trên production thì sao? | Lộ stack trace và SQL. README và `.env.example` ghi rõ production phải đặt `false` |
| Bảo mật | Mật khẩu lưu thế nào? | Băm bcrypt (`Hash::make`), cột `password_hash`, không bao giờ trả về trong `UserResource` |
| | Bí mật (API key) để đâu? | `.env` (không commit), Render/Vercel Environment Variables, GitHub Secrets |
| AI | AI hỗ trợ phần nào? Nhóm kiểm chứng thế nào? Kể một lần từ chối đề xuất của AI | Xem `docs/ai-development-log.md` mục 3: từ chối cookie HttpOnly; test bắt lỗi arrow function |

### 4.3. Luyện "thay đổi nhỏ" tại chỗ

| Yêu cầu có thể gặp | Sửa ở đâu | Kiểm chứng |
|---|---|---|
| Đổi ngưỡng tự ẩn từ 3 lên 5 | `ModerationService::AUTO_HIDE_THRESHOLD` | Sửa test `three distinct reporters…` tương ứng, chạy `php artisan test --filter=reporters` |
| Bắt buộc nhập lý do khi từ chối | `RejectCommunityPostRequest`: đổi `'nullable'` thành `'required'` cho `reason` | Gọi reject không có lý do → 422 |
| Giới hạn tiêu đề bài tối đa 150 ký tự | `StoreCommunityPostRequest`: `'max:255'` → `'max:150'` | Gửi tiêu đề 151 ký tự → 422 |
| Thêm trường vào JSON người dùng | `app/Http/Resources/UserResource.php` | `GET /api/users/{id}` |
| Cho MOD được xem nhật ký kiểm toán | `routes/api.php`: chuyển route `admin/audit-logs` sang nhóm `role:ADMIN,MODERATOR` | Sửa test `audit logs are admin only` |
| Đổi số món mỗi trang mặc định | `SystemDishController::index` (`limit` mặc định 20) và `ListSystemDishesRequest` | `GET /api/system-dishes` |

Sau mỗi thay đổi: `php artisan test --compact` và `vendor/bin/pint`.

---

## 5. Checklist trước buổi báo cáo

- [ ] Kiểm tra lại https://is207r11-main-project.vercel.app và API trước giờ báo cáo (CORS đã cho phép domain này).
- [x] Đã chạy migration trên production (05/12/2026) và tạo 3 tài khoản mẫu.
- [ ] Dữ liệu demo sạch (tài khoản, bài mẫu); tài khoản phụ để báo cáo.
- [ ] Video demo dự phòng ⟨đường dẫn⟩.
- [ ] Mỗi thành viên đọc lại phần của mình và mục 4.
- [ ] Điền các mục `⟨cần bổ sung⟩` trong `docs/`.
