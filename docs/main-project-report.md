# BÁO CÁO ĐỒ ÁN PHÁT TRIỂN ỨNG DỤNG WEB — PROJECT CHÍNH

> **Ghi chú biên soạn.** Tệp này là bản nội dung (Markdown) của báo cáo. Khi xuất ra DOCX/PDF để nộp, nhóm áp dụng định dạng của Trường: Times New Roman 13pt, giãn dòng 1.5; lề trên/dưới 2.5 cm, trái 3.5 cm, phải 2 cm; số trang ở giữa, cuối trang; mục lục, danh mục hình và danh mục bảng tạo tự động. Các sơ đồ viết bằng Mermaid (GitHub hiển thị trực tiếp), khi xuất ra DOCX thì chụp hoặc xuất thành ảnh.

---

## BÌA

```
TRƯỜNG ĐẠI HỌC CÔNG NGHỆ THÔNG TIN
KHOA HỆ THỐNG THÔNG TIN

NHÓM 200 OK

CAO THÁI BẢO
VŨ LÊ MINH ANH
VÕ MINH QUÂN
BÙI PHAN GIÁNG TRÂN

ANGI — ỨNG DỤNG WEB GỢI Ý MÓN ĂN
VÀ CỘNG ĐỒNG CHIA SẺ CÔNG THỨC CÓ KIỂM DUYỆT

ĐỒ ÁN PHÁT TRIỂN ỨNG DỤNG WEB

TP. HCM, 2026
```

## BÌA PHỤ

```
TRƯỜNG ĐẠI HỌC CÔNG NGHỆ THÔNG TIN
KHOA HỆ THỐNG THÔNG TIN

NHÓM 200 OK
CAO THÁI BẢO       – 24520145
VŨ LÊ MINH ANH     – 24520137
VÕ MINH QUÂN       – 24521459
BÙI PHAN GIÁNG TRÂN – 24521808

ANGI — ỨNG DỤNG WEB GỢI Ý MÓN ĂN
VÀ CỘNG ĐỒNG CHIA SẺ CÔNG THỨC CÓ KIỂM DUYỆT

ĐỒ ÁN PHÁT TRIỂN ỨNG DỤNG WEB

GIẢNG VIÊN: ThS. TẠ VIỆT PHƯƠNG

TP. HCM, 2026
```

## MỤC LỤC

_(Tạo tự động khi xuất DOCX. Kèm danh mục hình và danh mục bảng.)_

---

## ABSTRACT

AnGi ("What should I eat?") is a web application that helps Vietnamese users decide what to eat and share home-cooked recipes in a moderated community. The project was carried out in two phases. Phase 1 (mini project) delivered a Next.js prototype with a gacha-style recommendation experience, a time-of-day theme and a searchable library of dishes backed by static JSON. Phase 2 (main project), described in this report, rebuilt the system into a three-tier application: a Next.js 15 / React 19 front end that only renders the interface, a Laravel 13 (PHP 8.3) REST API that owns all business logic, authorization and validation, and a MySQL database seeded with about 2,500 standardized dishes and their nutrition data.

The main business flow is community content moderation. A recipe submitted by a regular user enters the `PENDING` state; an administrator approves it (`PUBLISHED`) or rejects it with a reason (`DELETED`, visible to the author). Published content can be reported; when three distinct users report the same item it is automatically hidden (`HIDDEN`) until an administrator handles the reports by dismissing them, deleting the content or banning the author. Every transition is validated by an explicit state machine, executed in a database transaction and recorded in an audit log. Other features include JWT authentication with server-side role checks (USER and ADMIN in operation; the API also supports a MODERATOR role), allergy-aware dish search and filtering with pagination, a personal eating diary with calorie totals, two recommendation mini-games, and an administration dashboard with moderation statistics.

Quality was ensured by 101 automated back-end tests (Pest) and 82 front-end tests (Vitest), covering valid, invalid, edge and authorization cases, together with Laravel Pint, ESLint, TypeScript checks and GitHub Actions workflows (CI on pull requests, automatic front-end deployment on every push to main). Basic web security controls (password hashing, server-side authorization and validation, parameterized queries, output escaping, rate limiting, secret management, safe error handling and auditing) are implemented and evidenced in code and tests. The back end is deployed as a Docker container on Render with a managed MySQL database and Cloudinary image storage; the front end is deployed on Vercel.

---

## ĐỀ CƯƠNG CHI TIẾT

**TÊN ĐỀ TÀI:** AnGi — Ứng dụng web gợi ý món ăn và cộng đồng chia sẻ công thức có kiểm duyệt

**TÊN ĐỀ TÀI (TIẾNG ANH):** AnGi — A meal recommendation web application with a moderated recipe-sharing community

**Giảng viên hướng dẫn:** ThS. Tạ Việt Phương

**Thời gian thực hiện:** Từ ngày 08/09/2026 đến ngày 06/12/2026

**Sinh viên thực hiện:**

- Cao Thái Bảo (MSSV: 24520145) — Nhóm trưởng
- Vũ Lê Minh Anh (MSSV: 24520137)
- Võ Minh Quân (MSSV: 24521459)
- Bùi Phan Giáng Trân (MSSV: 24521808)

**Short Description:**

AnGi helps users answer the everyday question "What should I eat today?". Users can explore a library of about 2,500 Vietnamese dishes with calorie information, filter them by meal session, diet, cooking time and calorie band, and exclude dishes containing ingredients they are allergic to. Two mini-games (a gacha card pack and a Tinder-style swipe) turn choosing a meal into a quick, playful decision. Logged-in users keep favourites, dislikes and allergies, and record what they ate in a personal diary with calorie totals. Users can also publish their own recipes to a community; these go through a moderation workflow (submit → review → publish/reject → report → auto-hide → resolve) handled by administrators. Administrators manage users, roles and account status, the system dish catalogue, user feedback, and can review a dashboard and a full audit log. The system follows an MVC architecture with an additional service layer on a Laravel REST API, uses MySQL as the main database, and is deployed online with CI/CD.

**Technologies/Frameworks/Tools/Languages:**

- Backend: PHP 8.3, Laravel 13, Eloquent ORM, Pest 4, Laravel Pint, l5-swagger (OpenAPI), Cloudinary SDK.
- Cơ sở dữ liệu: MySQL (Aiven, môi trường production); SQLite in-memory cho kiểm thử tự động.
- Frontend: Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS 4, shadcn/ui, Framer Motion, Vitest, Testing Library, ESLint, Prettier.
- Hạ tầng: Docker (php:8.3-apache) trên Render, Vercel, Cloudinary, GitHub Actions.
- Quản lý dự án: GitHub Organization, GitHub Projects, Issues, Pull Request, Git.
- Công cụ AI hỗ trợ: Antigravity IDE (Gemini), Codex, DeepSeek, GitHub Copilot, Claude Code (chi tiết trong `docs/ai-development-log.md`).

### Tóm tắt nội dung đề tài

**1. Lý do chọn đề tài**

Ngành ăn uống (F&B) là một trong những lĩnh vực tiêu dùng sôi động tại Việt Nam. Số lựa chọn món ăn và kênh tiếp cận ngày càng nhiều, nhưng người dùng lại gặp nghịch lý "càng nhiều lựa chọn càng khó chọn". Sinh viên và nhân viên văn phòng thường mất thời gian cho câu hỏi "hôm nay ăn gì?", nhất là khi phải tính đến sở thích, dị ứng thực phẩm hay lượng calo. Các nền tảng hiện có thường chỉ giải một phần bài toán: trang công thức thì không cá nhân hóa, ứng dụng đếm calo thì không giúp ra quyết định, còn cộng đồng chia sẻ công thức thì cần cơ chế kiểm duyệt để giữ chất lượng nội dung. Đề tài AnGi kết hợp ba phần này trong một ứng dụng web. Đây cũng là cơ hội để nhóm vận dụng các nội dung trọng tâm của môn học: phân tích yêu cầu, MVC, PHP/Laravel, CSDL quan hệ, phân quyền, bảo mật, kiểm thử và triển khai trực tuyến.

**2. Mục tiêu**

- Xây dựng ứng dụng web ba tầng (frontend, backend PHP, CSDL MySQL), toàn bộ nghiệp vụ nằm ở backend.
- Hiện thực đầy đủ một luồng nghiệp vụ chính có trạng thái và quy tắc: kiểm duyệt nội dung cộng đồng.
- Gợi ý món ăn có cá nhân hóa: lọc theo dị ứng và món không thích, gợi ý theo buổi trong ngày, mini-game.
- Đáp ứng các yêu cầu bảo mật cơ bản (mục 3.7 của hướng dẫn) và có minh chứng bằng kiểm thử tự động.
- Triển khai trực tuyến, có CI/CD, tài liệu cài đặt và dữ liệu mẫu đủ để kiểm tra.

**3. Phạm vi**

- _Phạm vi chức năng:_ xác thực và phân quyền; kho món ăn (tìm kiếm, lọc, phân trang, chi tiết, dinh dưỡng); mini-game Gacha và Tinder; hồ sơ cá nhân (yêu thích, không thích, dị ứng); nhật ký ăn uống; cộng đồng (chủ đề, bài viết, bình luận/Cooksnap, báo cáo vi phạm); kiểm duyệt; quản trị người dùng, món hệ thống, góp ý; dashboard và nhật ký kiểm toán. Ngoài phạm vi: thanh toán, đặt bàn, chat thời gian thực, bản đồ quán ăn.
- _Phạm vi người dùng/vai trò:_ Khách (chưa đăng nhập), USER, ADMIN. Backend hỗ trợ thêm vai trò MODERATOR (quyền kiểm duyệt hạn chế), hiện chỉ có một tài khoản mẫu và chưa dùng trong vận hành.
- _Phạm vi dữ liệu:_ khoảng 2.500 món ăn và nguyên liệu dinh dưỡng (chuẩn hóa từ nguồn Món Ngon Mỗi Ngày của Ajinomoto và bảng thành phần dinh dưỡng của Viện Dinh dưỡng Quốc gia); dữ liệu người dùng, cộng đồng và nhật ký phát sinh khi sử dụng.
- _Phạm vi kỹ thuật và triển khai:_ Laravel REST API (JWT), Next.js chỉ làm giao diện, MySQL. Backend chạy Docker trên Render, frontend trên Vercel, ảnh lưu trên Cloudinary, CI bằng GitHub Actions.

**4. Đối tượng sử dụng**

Sinh viên, nhân viên văn phòng, người bận rộn hay phân vân khi chọn món; người thích nấu ăn muốn chia sẻ công thức; quản trị viên kiểm duyệt và vận hành cộng đồng.

**5. Phương pháp thực hiện**

- _Tổ chức/làm việc nhóm:_ 4 thành viên đóng góp như nhau, phân vai theo thế mạnh: Cao Thái Bảo (nhóm trưởng) và Võ Minh Quân lập trình chính; Vũ Lê Minh Anh và Bùi Phan Giáng Trân giữ vai trò BA (phân tích nghiệp vụ) và kiểm thử chính. Công việc chia thành 17 task trên GitHub Projects; mỗi task là một issue có người phụ trách, ngày bắt đầu và hạn chót; phần mã nguồn phát triển trên nhánh `task/<số>` rồi hợp nhất vào `main`.
- _Phân tích và thiết kế:_ user story và tiêu chí chấp nhận, use case, ERD, sơ đồ trạng thái, sơ đồ tuần tự và hoạt động cho luồng kiểm duyệt.
- _Công nghệ và phát triển:_ MVC của Laravel kết hợp tầng Service. API mô tả bằng OpenAPI/Swagger. Lập trình có hỗ trợ của AI, mọi kết quả AI đều được kiểm chứng (mục 3.5).
- _Kiểm thử và đánh giá:_ kiểm thử tự động (Pest cho backend, Vitest cho frontend), kiểm thử thủ công theo kịch bản, lint/format; CI (GitHub Actions) chạy trên Pull Request.

**6. Kết quả mong đợi**

Một website hoạt động trực tuyến có luồng kiểm duyệt hoàn chỉnh, phân quyền ba vai trò, bộ test tự động chạy trên CI, tài liệu cài đặt, báo cáo, slide và Project Hub.

**Kế hoạch làm việc** (bảng chi tiết ở mục 5.3):

- Giai đoạn 1 – Mini project (08/09 – 10/10/2026): project hub, user story và khảo sát, sơ đồ CSDL, xác định đề tài, brand guideline; khung Next.js, gacha, kho món, tối ưu hiển thị, trang tài liệu, mini-game.
- Giai đoạn 2 – Project chính (21/09 – 06/12/2026): dựng server và CSDL; tái cấu trúc sang Laravel API; xác thực và phân quyền; cộng đồng và kiểm duyệt; quản trị và dashboard; bảo mật; kiểm thử hệ thống; báo cáo.

---

## CHƯƠNG 1. TỔNG QUAN VÀ BÀI TOÁN

### 1.1. Bối cảnh và nhu cầu

Quyết định "ăn gì" lặp lại nhiều lần mỗi ngày. Với sinh viên và người đi làm, quyết định này bị ràng buộc bởi thời gian, ngân sách, sức khỏe (calo, dị ứng) và khẩu vị. Khảo sát ở giai đoạn 1 cho thấy ba nhu cầu nổi bật: (1) cần một công cụ giúp ra quyết định nhanh và có yếu tố giải trí; (2) cần lọc bỏ món không phù hợp với cá nhân, như món gây dị ứng hay món không thích; (3) cần nơi chia sẻ và tham khảo công thức nấu tại nhà, đồng thời nội dung phải được kiểm soát.

### 1.2. Khảo sát hệ thống tương tự

_(Kết quả task [2] "User stories + khảo sát ứng dụng" và task [10] "Xác định đề tài nhóm", do Vũ Lê Minh Anh phụ trách.)_

| Hệ thống                      | Điểm mạnh                                   | Hạn chế so với nhu cầu                                  | AnGi kế thừa / khác biệt                                               |
| ----------------------------- | ------------------------------------------- | ------------------------------------------------------- | ---------------------------------------------------------------------- |
| Món Ngon Mỗi Ngày (Ajinomoto) | Kho công thức món Việt lớn, chuẩn hóa       | Không cá nhân hóa, không lọc dị ứng, không có cộng đồng | Dùng làm nguồn dữ liệu chuẩn (có ghi nguồn), bổ sung lớp cá nhân hóa   |
| Cookpad                       | Cộng đồng chia sẻ công thức, có ảnh nấu thử | Không tập trung vào hỗ trợ ra quyết định hay dinh dưỡng | Học mô hình bài viết công thức và bình luận kèm ảnh nấu thử (Cooksnap) |
| MyFitnessPal                  | Ghi nhật ký ăn uống, theo dõi calo          | Không gợi ý món Việt, không có yếu tố giải trí          | Nhật ký ăn uống với tổng calo theo khoảng ngày                         |
| Ứng dụng "random món ăn"      | Ra quyết định nhanh                         | Ngẫu nhiên thuần túy, không tính đến người dùng         | Mini-game gacha/tinder nhưng loại món dị ứng và món không thích        |

_(Bảng 1.1 – So sánh các hệ thống tương tự. Nhóm có thể bổ sung ảnh chụp minh họa từng hệ thống.)_

### 1.3. Mô tả vấn đề

Cần một ứng dụng web giúp người dùng chọn món nhanh và an toàn với bản thân, đồng thời cho phép cộng đồng đóng góp công thức mà không làm giảm chất lượng nội dung. Phần khó về nghiệp vụ nằm ở chỗ: nội dung do người dùng tạo phải qua kiểm duyệt; nội dung vi phạm phải được phát hiện (qua báo cáo), xử lý kịp thời (tự ẩn khi đủ ngưỡng) và truy vết được (nhật ký kiểm toán).

### 1.4. Mục tiêu và phạm vi

Đã trình bày ở mục 2–3 của Đề cương. Tóm lại, AnGi gồm hai nhóm chức năng: (a) **khám phá và cá nhân hóa** (kho món, lọc, mini-game, hồ sơ, nhật ký); (b) **cộng đồng có kiểm duyệt** (đăng bài, duyệt, báo cáo, tự ẩn, xử lý, khóa tài khoản), cùng các chức năng quản trị và dashboard đi kèm.

### 1.5. Chân dung người dùng và các bên liên quan

| Persona                                    | Mô tả                                        | Nhu cầu chính                                                                                                                                                |
| ------------------------------------------ | -------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Lan – sinh viên** (20 tuổi)              | Ăn ngoài nhiều, ngân sách thấp, hay phân vân | Chọn món nhanh, vui; xem calo; lưu món yêu thích                                                                                                             |
| **Bảo – nhân viên văn phòng** (28 tuổi)    | Dị ứng hải sản, muốn kiểm soát cân nặng      | Ẩn món chứa nguyên liệu dị ứng; ghi nhật ký calo                                                                                                             |
| **Cô Mai – người nội trợ** (45 tuổi)       | Thích nấu ăn, muốn chia sẻ công thức         | Đăng công thức kèm ảnh từng bước; biết bài được duyệt hay bị từ chối và vì sao                                                                               |
| **Minh – quản trị viên** (tài khoản ADMIN) | Vận hành cộng đồng và hệ thống               | Hàng chờ duyệt rõ ràng; xử lý báo cáo nhanh; khóa tài khoản vi phạm; quản lý vai trò/trạng thái tài khoản, kho món, góp ý; xem dashboard và nhật ký thao tác |

**Các bên liên quan khác:** Giảng viên hướng dẫn (duyệt phạm vi, đánh giá dự án), nhóm phát triển, các nhà cung cấp dịch vụ bên ngoài (Render, Vercel, Aiven, Cloudinary).

---

## CHƯƠNG 2. YÊU CẦU VÀ THIẾT KẾ HỆ THỐNG

### 2.1. Câu chuyện người dùng và tiêu chí chấp nhận

| ID    | Vai trò   | Câu chuyện                                           | Tiêu chí chấp nhận (rút gọn)                                                                                                                                                                          |
| ----- | --------- | ---------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| US-01 | Khách     | Tôi muốn tìm và lọc món ăn để chọn món phù hợp       | Tìm theo tên/nguyên liệu (có/không dấu); lọc theo buổi, chế độ ăn, thời gian nấu, mức calo; phân trang (mặc định 20, tối đa 100 món mỗi trang); danh sách rỗng hiển thị trạng thái "không có kết quả" |
| US-02 | Khách     | Tôi muốn chơi Gacha/Tinder để được gợi ý món         | Trả về món ngẫu nhiên theo số lượng yêu cầu (có giới hạn); khi đã đăng nhập thì không bao giờ trả món chứa nguyên liệu dị ứng                                                                         |
| US-03 | Khách     | Tôi muốn đăng ký tài khoản                           | Mật khẩu ≥ 8 ký tự, có chữ hoa, chữ thường, số, ký tự đặc biệt; email và tên không trùng; không thể tự gán vai trò khác USER                                                                          |
| US-04 | USER      | Tôi muốn khai báo dị ứng để không thấy món nguy hiểm | Món chứa nguyên liệu dị ứng bị ẩn khỏi danh sách và mini-game, chỉ với chính người đó                                                                                                                 |
| US-05 | USER      | Tôi muốn ghi nhật ký món đã ăn                       | Thêm/sửa/xóa mục của mình; xem tổng calo theo khoảng ngày; không truy cập được mục của người khác (404)                                                                                               |
| US-06 | USER      | Tôi muốn đăng công thức lên cộng đồng                | Bài mới ở trạng thái PENDING, chỉ tác giả và ban quản trị xem được; tác giả luôn lấy từ token                                                                                                         |
| US-07 | USER      | Tôi muốn biết vì sao bài bị từ chối                  | Hồ sơ hiển thị trạng thái và lý do từ chối                                                                                                                                                            |
| US-08 | USER      | Tôi muốn báo cáo nội dung vi phạm                    | Mỗi người chỉ báo cáo một nội dung một lần; không tự báo cáo nội dung của mình; chỉ báo cáo được nội dung đang công khai                                                                              |
| US-09 | ADMIN     | Tôi muốn duyệt hoặc từ chối bài đang chờ             | Chỉ bài PENDING mới duyệt/từ chối được (ngược lại trả 409); có ghi nhật ký kiểm toán                                                                                                                  |
| US-10 | ADMIN     | Tôi muốn xử lý báo cáo vi phạm                       | Bỏ qua / xóa nội dung / khóa tài khoản tác giả; không khóa được tài khoản ban quản trị; báo cáo đã xử lý không xử lý lại được (409)                                                                   |
| US-11 | ADMIN     | Tôi muốn quản lý người dùng                          | Tìm kiếm, lọc, phân trang; đổi vai trò (trừ chính mình); khóa/mở; không xóa được ADMIN cuối cùng; đổi vai trò, đổi trạng thái, đặt lại mật khẩu, xóa tài khoản đều được ghi nhật ký                   |
| US-12 | ADMIN     | Tôi muốn quản lý món hệ thống                        | Tạo món (calo do server tính), xóa món; chỉ ADMIN được làm                                                                                                                                            |
| US-13 | ADMIN/MOD | Tôi muốn xem dashboard                               | Tổng quan người dùng, bài chờ duyệt, báo cáo chờ xử lý, chuỗi số liệu theo ngày (7–90 ngày), lý do báo cáo phổ biến, món được yêu thích nhiều nhất                                                    |

_(Bảng 2.1 – User story và tiêu chí chấp nhận.)_

### 2.2. Use-cases

Gồm có các actor sau:

- **Khách:** chưa đăng nhập; xem, tìm kiếm món ăn và bài viết công khai, chơi mini-game.
- **USER:** người dùng đã đăng nhập.
- **ADMIN:** quản trị viên, thực hiện mọi thao tác kiểm duyệt và quản trị.
- **MODERATOR:** vai trò kiểm duyệt do backend định nghĩa. MODERATOR được duyệt, từ chối, ẩn và sửa bài; xử lý báo cáo bằng Bỏ qua hoặc Xóa nội dung; xem danh sách người dùng, góp ý và dashboard. MODERATOR không được khóa/mở tài khoản (kể cả qua báo cáo), đổi vai trò, xóa tài khoản người khác, quản lý món, xử lý góp ý hay xem nhật ký kiểm toán. Hiện vai trò này bị ẩn khỏi giao diện đổi vai trò, và trên production chỉ có một tài khoản MODERATOR mẫu (`mod@angi.vn`) để minh họa phân quyền. Vì vậy trong vận hành thực tế, **ADMIN là người kiểm duyệt**.

Sơ đồ use-case:

```mermaid
flowchart LR
  Guest([Khách])
  User([USER])
  Mod([MODERATOR])
  Admin([ADMIN])
  subgraph S[Hệ thống AnGi]
    UC1[Tìm kiếm, lọc, xem món ăn]
    UC2[Chơi Gacha / Tinder]
    UC3[Xem bài viết cộng đồng công khai]
    UC4[Đăng ký / Đăng nhập]
    UC5[Quản lý hồ sơ, dị ứng, yêu thích]
    UC6[Ghi nhật ký ăn uống]
    UC7[Gửi công thức]
    UC8[Bình luận, ảnh Cooksnap]
    UC9[Báo cáo vi phạm]
    UC10[Gửi góp ý hệ thống]
    UC11[Duyệt / từ chối công thức]
    UC12[Xử lý báo cáo: bỏ qua / xóa nội dung]
    UC12B[Khóa tác giả qua báo cáo]
    UC13[Ẩn, hiện lại, sửa, xóa bài viết]
    UC14[Xem nhật ký thao tác]
    UC15[Xem người dùng, xem góp ý]
    UC15B[Khóa/mở tài khoản, đổi vai trò, xóa tài khoản, quản lý món hệ thống, xử lý góp ý]
    UC16[Xem dashboard]
  end
  Guest --- UC1 & UC2 & UC3 & UC4
  User --- UC1 & UC2 & UC3 & UC5 & UC6 & UC7 & UC8 & UC9 & UC10
  %% Liên kết ẩn: xếp use case kiểm duyệt/quản trị thành cột thứ hai
  UC1 ~~~ UC11
  UC2 ~~~ UC12
  UC3 ~~~ UC12B
  UC4 ~~~ UC13
  UC5 ~~~ UC14
  UC6 ~~~ UC15
  UC7 ~~~ UC15B
  UC8 ~~~ UC16
  UC11 & UC12 & UC13 & UC15 & UC16 --- Mod
  UC11 & UC12 & UC12B & UC13 & UC14 & UC15 & UC15B & UC16 --- Admin
```

_(Hình 2.1 – Sơ đồ use case. MODERATOR và ADMIN có mọi quyền của USER. Các use case UC7, UC11, UC9, UC12, UC12B, UC14 tạo thành luồng nghiệp vụ chính, trình bày ở mục 2.6. MODERATOR có trong API nhưng chưa dùng trong vận hành.)_

### 2.3. Kiến trúc hệ thống

```mermaid
flowchart LR
  C["Client<br/>Trình duyệt + Next.js 15 (giao diện)<br/>Vercel · is207r11-main-project.vercel.app"]
  S["Server<br/>Laravel 13 REST API<br/>Render · Docker (Apache + PHP 8.3)"]
  D[("Database<br/>MySQL 8.4<br/>Aiven · kết nối SSL")]
  I["Cloudinary<br/>lưu trữ ảnh"]
  C -->|"HTTPS · JSON + Bearer JWT<br/>(CORS cho origin FE)"| S
  S -->|"Eloquent / PDO · SSL"| D
  S -->|"upload / destroy ảnh"| I
```

_(Hình 2.2 – Kiến trúc triển khai thực tế: 4 thành phần và đường đi giữa chúng.)_

Nguyên tắc kiến trúc:

- Trình duyệt tải giao diện từ Vercel, sau đó **gọi thẳng** Laravel API trên Render. CORS của backend chỉ cho phép origin của frontend. Next.js không có route `src/app/api` và không truy cập CSDL.
- Node.js chỉ là môi trường build/dev cho frontend, đúng quy định mục 3.4. Toàn bộ nghiệp vụ, xác thực, phân quyền và kiểm tra dữ liệu nằm ở PHP.
- Danh tính người gọi luôn lấy từ JWT ở server. Server bỏ qua `user_id`, `author_id`, `reporter_id` do client gửi.
- Laravel lưu refresh token và cache danh sách món nằm trong bảng `cache` của chính MySQL. Hệ thống không cần thêm các dịch vụ cache như Redis.

### 2.4. Phân rã module

| Module                       | Backend (Laravel)                                                                                                          | Frontend (Next.js)                                                 |
| ---------------------------- | -------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------ |
| Xác thực & tài khoản         | `AuthController`, `UserController`, `JwtService`, middleware `JwtAuth`, `OptionalJwtAuth`, `CheckRole`, `CheckOwner`       | `AuthDialog`, `AuthContext`, `api/client.ts` (tự làm mới token)    |
| Kho món & dinh dưỡng         | `SystemDishController`, `NutritionIngredientController`, `DishQueryService`, `NutritionCalculator`, `DishIngredientParser` | `/tai-nguyen`, `/mon-an/[slug]`, `ResourcesExplorer`               |
| Mini-game                    | `MiniGameController`                                                                                                       | `/mini-games`, `/tinder`, `CulinaryGacha`, `CulinaryTinder`        |
| Cá nhân hóa                  | `MeController`, `DishInteractionController`, `EatenDishController`                                                         | `/profile`, `/nhat-ky`, `AllergyProfileTab`                        |
| Cộng đồng                    | `CommunityTopicController`, `CommunityPostController`, `CommunityCommentController`, `UploadController`                    | `/cong-dong`, `/cong-dong/tao-mon`, `/cong-dong/bai-viet/[id]`     |
| **Kiểm duyệt (luồng chính)** | `ModerationController`, **`ModerationService`**, `CommunityPostPolicy`, enum `PostStatus`                                  | `ModerationManager`, `ReportModal`                                 |
| Quản trị & báo cáo           | `AdminStatsController`, `FeedbackReportController`, `AuditLogger`                                                          | `/admin`: `AdminDashboard`, `AuditLogPanel`, `SystemDishesManager` |

### 2.5. Mô hình dữ liệu (ERD)

```mermaid
erDiagram
  users ||--o{ community_posts : "viết (author_id)"
  users |o--o{ community_posts : "duyệt (reviewed_by)"
  users ||--o{ community_comments : "bình luận"
  users ||--o{ moderation_reports : "báo cáo (reporter_id)"
  users |o--o{ moderation_reports : "xử lý (reviewed_by)"
  users |o--o{ community_topics : "tạo (created_by)"
  users ||--o{ user_dish_interactions : "tương tác"
  users ||--o{ user_eaten_dishes : "ghi nhật ký"
  users ||--o{ user_allergy_ingredients : "khai báo dị ứng"
  users ||--o{ feedback_reports : "góp ý (author_id)"
  users |o--o{ feedback_reports : "xử lý (resolved_by)"
  users |o--o{ audit_logs : "thực hiện (actor_id)"
  community_topics ||--o{ community_posts : "chứa"
  community_posts ||--o{ community_comments : "có"
  community_comments |o--o{ community_comments : "trả lời (parent_comment_id)"
  system_dishes ||--o{ system_dish_ingredients : "gồm"
  nutrition_ingredients ||--o{ system_dish_ingredients : "có trong"
  nutrition_ingredients ||--o{ user_allergy_ingredients : "gây dị ứng"
  system_dishes ||--o{ user_dish_interactions : "được tương tác"
  system_dishes ||--o{ user_eaten_dishes : "được ăn"

  users {
    int id PK
    varchar email UK "255"
    varchar password_hash "255, bcrypt"
    varchar display_name "100"
    varchar avatar_url "500, null"
    varchar role "USER | MODERATOR | ADMIN, mặc định USER"
    varchar status "ACTIVE | DISABLED | BANNED, mặc định ACTIVE"
    timestamp created_at
    timestamp updated_at
  }
  community_topics {
    int id PK
    varchar title
    varchar slug UK
    text description "null"
    varchar cover_image "null"
    int created_by FK "null"
    int post_count "chỉ đếm bài PUBLISHED"
  }
  community_posts {
    int id PK
    int topic_id FK
    int author_id FK
    varchar title "255"
    text story "null"
    int servings "mặc định 1"
    varchar cook_time "50, null"
    json ingredients_json
    json steps_json "các bước, kèm ảnh"
    varchar status "PENDING | PUBLISHED | HIDDEN | DELETED"
    int reviewed_by FK "null"
    timestamp reviewed_at "null"
    varchar reject_reason "500, null"
    timestamp created_at
  }
  community_comments {
    int id PK
    int post_id FK
    int user_id FK
    int parent_comment_id FK "null"
    text content
    json image_url "ảnh Cooksnap, null"
    varchar status "PUBLISHED | HIDDEN | DELETED"
  }
  moderation_reports {
    int id PK
    int reporter_id FK
    varchar target_type "POST | COMMENT"
    int target_id "id bài hoặc bình luận"
    varchar reason "100"
    text description "null"
    varchar status "PENDING | RESOLVED | DISMISSED"
    int reviewed_by FK "null"
  }
  audit_logs {
    int id PK
    int actor_id FK "null = hệ thống"
    varchar action "60"
    varchar target_type "40"
    int target_id "null"
    json meta "null"
    varchar ip_address "45"
    timestamp created_at
  }
  system_dishes {
    int id PK
    varchar title
    varchar slug UK
    varchar image_url "null"
    text instructions
    decimal total_calo "8,2"
    smallint cook_time_minutes "null"
    int favourite_count
    varchar source_url "null"
  }
  nutrition_ingredients {
    int id PK
    varchar name
    decimal calo_per_100g "8,2"
    decimal refuse_rate "5,2 – tỉ lệ thải bỏ %"
  }
  system_dish_ingredients {
    int dish_id PK, FK
    int ingredient_id PK, FK
    varchar quantity_display "100"
    decimal weight_in_grams "8,2"
  }
  user_allergy_ingredients {
    int user_id PK, FK
    int ingredient_id PK, FK
  }
  user_dish_interactions {
    int user_id PK, FK
    int dish_id PK, FK
    varchar interaction_type PK "FAVOURITE | DISLIKE | ALLERGY"
    timestamp created_at
  }
  user_eaten_dishes {
    int id PK
    int user_id FK
    int dish_id FK
    datetime eaten_at
    enum meal_session "BREAKFAST | LUNCH | DINNER | SNACK"
    varchar note "500, null"
  }
  feedback_reports {
    int id PK
    int author_id FK
    varchar type "ERROR | COMMENT, mặc định ERROR"
    varchar status "PENDING | RESOLVED"
    varchar title "null"
    text content
    int resolved_by FK "null"
    timestamp resolved_at "null"
  }
```

_(Hình 2.3 – ERD của 13 bảng nghiệp vụ.)_

**Quy mô dữ liệu thực tế** (CSDL production, ngày 05/12/2026, sau khi chạy migration và tạo 3 tài khoản mẫu):

| Bảng                       | Số dòng                               | Bảng                                    | Số dòng                      |
| -------------------------- | ------------------------------------- | --------------------------------------- | ---------------------------- |
| `system_dishes`            | 2.540                                 | `community_comments`                    | 58                           |
| `system_dish_ingredients`  | 8.327                                 | `community_posts`                       | 37 (32 PUBLISHED, 5 PENDING) |
| `nutrition_ingredients`    | 32                                    | `moderation_reports`                    | 12 (6 RESOLVED, 6 PENDING)   |
| `users`                    | 135 (102 USER, 32 ADMIN, 1 MODERATOR) | `community_topics`                      | 11                           |
| `user_dish_interactions`   | 28                                    | `audit_logs`                            | 10                           |
| `user_allergy_ingredients` | 11                                    | `user_eaten_dishes`, `feedback_reports` | 2, 0                         |

Ngoài 13 bảng nghiệp vụ, CSDL có các bảng hạ tầng của Laravel:

- `cache`, `cache_locks`: lưu refresh token và cache danh sách món;
- `jobs`, `job_batches`, `failed_jobs`;
- `sessions`, `password_reset_tokens`: tạo theo mặc định nhưng không dùng, vì hệ thống xác thực bằng JWT;
- `migrations`.

**Giải thích các quan hệ và ràng buộc quan trọng:**

- **`community_posts`** là trung tâm của luồng nghiệp vụ chính.
  - Mỗi bài thuộc một chủ đề (`topic_id`, `ON DELETE CASCADE`) và một tác giả (`author_id`, `CASCADE`).
  - `reviewed_by` trỏ tới người duyệt hoặc từ chối (`SET NULL` khi tài khoản đó bị xóa).
  - Chỉ mục `(status, created_at)` phục vụ hàng chờ duyệt và danh sách công khai.
  - Cột `status` trong CSDL có giá trị mặc định `PUBLISHED` (thiết lập từ trước khi có luồng duyệt). Ứng dụng luôn ghi trạng thái tường minh khi tạo bài, nên giá trị mặc định này không được dùng.
- **`moderation_reports`** là quan hệ đa hình: `target_type` + `target_id` trỏ tới bài viết _hoặc_ bình luận, nên không có khóa ngoại cho `target_id`. Chỉ mục `(target_type, target_id)` phục vụ đếm số người báo cáo khi xét tự ẩn. Ràng buộc unique `moderation_reports_reporter_target_unique (reporter_id, target_type, target_id)` (migration `2026_12_05_000001`, áp dụng trên production ngày 05/12/2026) chặn báo cáo trùng kể cả khi hai request gửi đồng thời. Khi áp dụng, migration đã dọn 10 báo cáo trùng còn sót từ dữ liệu thử ngày 19/10/2026 (cùng một người báo cáo một bài 3 lần, đều đã `RESOLVED`).
- **`audit_logs`** ghi lại mọi thao tác của luồng chính. `actor_id` là `NULL` với hành động tự động của hệ thống (tự ẩn) và được đặt `SET NULL` khi xóa tài khoản để giữ lịch sử. Bảng này không có `updated_at`: nhật ký chỉ được thêm, không sửa.
- **`community_comments`** tự tham chiếu qua `parent_comment_id` (trả lời bình luận, `CASCADE`). Bình luận bị xóa khi bài bị xóa.
- **`system_dish_ingredients`** (khóa chính `dish_id, ingredient_id`) nối N–N món và nguyên liệu. Calo của món được tính ở server: `Σ khối lượng × (1 − tỉ lệ thải bỏ) × calo/100 g`. Hiện bảng `nutrition_ingredients` có 32 nguyên liệu, và 8.327 dòng định lượng của 2.540 món đều tham chiếu tới các nguyên liệu này.
- **`user_dish_interactions`** có khóa chính ba cột, nên mỗi người có tối đa một tương tác mỗi loại với một món. `user_allergy_ingredients` là bảng nối N–N người dùng – nguyên liệu, dùng để loại món nguy hiểm ngay trong truy vấn.
- **Ràng buộc chỉ có ở tầng ứng dụng:** `users.display_name` không có chỉ mục unique trong CSDL; tính duy nhất được kiểm tra bằng rule `unique` khi đăng ký và cập nhật hồ sơ (chỉ `email` là unique ở CSDL).

### 2.6. Luồng nghiệp vụ chính: kiểm duyệt công thức cộng đồng

**Tổng quan:** _USER gửi công thức → chờ duyệt → ADMIN duyệt hoặc từ chối → bài được duyệt mới công khai → người dùng báo cáo vi phạm → ADMIN xử lý → mọi thao tác được ghi nhật ký._

Luồng này đi qua đủ ba tầng: giao diện (`/cong-dong/tao-mon`, `/cong-dong/bai-viet/[id]`, `/admin`), API Laravel (`CommunityPostController`, `ModerationController`, `ModerationService`) và CSDL (`community_posts`, `moderation_reports`, `audit_logs`).

```mermaid
flowchart TD
  subgraph U[USER]
    A1[1. Gửi công thức<br/>/cong-dong/tao-mon]
    A5[5. Báo cáo vi phạm<br/>nút Báo cáo trên bài viết]
  end
  subgraph SYS[Hệ thống]
    S2[2. Bài ở trạng thái PENDING<br/>chỉ tác giả và ADMIN xem được]
    S4[4. Bài PUBLISHED<br/>hiện ở Cộng đồng, cho bình luận và báo cáo]
    S5{≥ 3 người khác nhau<br/>báo cáo?}
    S5H[Tự ẩn: HIDDEN]
    LOG[(7. audit_logs)]
  end
  subgraph AD[ADMIN – /admin → Kiểm duyệt]
    D3{3. Món chờ duyệt:<br/>Duyệt hay Từ chối?}
    R3[Từ chối: DELETED + lý do<br/>tác giả xem trong Hồ sơ]
    D6{6. Báo cáo vi phạm:<br/>xử lý thế nào?}
    X1[Bỏ qua: báo cáo → DISMISSED]
    X2[Xóa nội dung: xóa vĩnh viễn,<br/>các báo cáo → RESOLVED]
    X3[Khóa tài khoản: xóa nội dung,<br/>tác giả → BANNED]
  end
  A1 -->|POST /api/community/posts| S2
  S2 --> D3
  D3 -->|Duyệt| S4
  D3 -->|Từ chối| R3
  S4 --> A5
  A5 -->|POST /api/moderation/reports| S5
  S5 -->|Có| S5H --> D6
  S5 -->|Chưa| D6
  D6 --> X1 & X2 & X3
  A1 -. POST_SUBMITTED .-> LOG
  D3 -. POST_APPROVED / POST_REJECTED .-> LOG
  S5H -. POST_AUTO_HIDDEN .-> LOG
  X1 -. REPORT_DISMISS .-> LOG
  X2 -. POST_DELETED, REPORT_DELETE_TARGET .-> LOG
  X3 -. USER_BANNED, REPORT_BAN_USER .-> LOG
```

_(Hình 2.4 – Luồng nghiệp vụ chính theo vai trò.)_

#### Bước 1 – USER gửi công thức

|                   |                                                                                                                                                                                                                                        |
| ----------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Giao diện         | `/cong-dong/tao-mon`: chọn chủ đề, nhập tiêu đề, câu chuyện, khẩu phần, thời gian nấu, danh sách nguyên liệu, các bước (mỗi bước có thể kèm ảnh). Form kiểm tra sơ bộ trước khi gửi                                                    |
| API               | Ảnh từng bước: `POST /api/upload/image` (đăng nhập, ảnh jpeg/png/webp/gif/avif < 5 MB, 20 lần/phút), lưu vào thư mục `foods/u{userId}` trên Cloudinary. Bài viết: `POST /api/community/posts` (middleware `throttle:20,1`, `jwt.auth`) |
| Kiểm tra ở server | `StoreCommunityPostRequest`: chủ đề phải tồn tại; tiêu đề 3–255 ký tự; 1–60 nguyên liệu; 1–40 bước; ảnh bước là URL http/https. Sai → `422` kèm lỗi theo trường                                                                        |
| Xử lý             | `CommunityPostController@store`: `author_id` lấy từ token (bỏ qua giá trị client gửi); `status = PENDING`. Riêng bài do ADMIN/MODERATOR đăng được xuất bản ngay và tăng `post_count` của chủ đề                                        |
| CSDL              | Thêm 1 dòng `community_posts` (status `PENDING`)                                                                                                                                                                                       |
| Nhật ký           | `POST_SUBMITTED` (bài của ADMIN: `POST_PUBLISHED`)                                                                                                                                                                                     |
| Phản hồi          | `201`, toast "Đã gửi công thức, bài viết đang chờ kiểm duyệt.", chuyển tới trang bài viết                                                                                                                                              |

#### Bước 2 – Chờ duyệt

- Bài `PENDING` **không** xuất hiện trong `GET /api/community/posts` (danh sách công khai chỉ lấy `PUBLISHED`).
- `GET /api/community/posts/{id}`: `CommunityPostPolicy::view` chỉ cho tác giả và ban quản trị xem. Người khác nhận `404`, để không lộ việc bài tồn tại. Trang bài viết của tác giả hiển thị banner "đang chờ kiểm duyệt".
- Trong **Hồ sơ → Bài viết**, bài có nhãn "Chờ duyệt".
- Bài đang chờ **không** nhận bình luận (`404`) và **không** báo cáo được (`404`).

#### Bước 3 – ADMIN duyệt hoặc từ chối

|                                                                  | Duyệt                                                                                                                                  | Từ chối                                                                                                                                                               |
| ---------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Giao diện                                                        | `/admin` → Kiểm duyệt → **Món chờ duyệt** (`GET /api/moderation/posts?status=PENDING`), xem nội dung, bấm **Duyệt món** → hộp xác nhận | Bấm **Từ chối** → hộp xác nhận → nhập lý do (có thể để trống, tối đa 500 ký tự)                                                                                       |
| API                                                              | `POST /api/moderation/posts/{id}/approve`                                                                                              | `POST /api/moderation/posts/{id}/reject` `{reason}`                                                                                                                   |
| Phân quyền                                                       | `jwt.auth` + `role:ADMIN,MODERATOR` → USER nhận `403`                                                                                  | như bên trái                                                                                                                                                          |
| Quy tắc                                                          | Chỉ chuyển được nếu `PostStatus::canTransitionTo(PUBLISHED)`; bài không ở trạng thái chờ → `409`                                       | Chỉ từ chối bài `PENDING`; ngược lại → `409`                                                                                                                          |
| Xử lý (`ModerationService::transitionPost`, trong 1 transaction) | `status = PUBLISHED`, `reviewed_by`, `reviewed_at`; `post_count` của chủ đề +1                                                         | `status = DELETED` (xóa mềm), lưu `reject_reason`, `reviewed_by`, `reviewed_at`; sau khi commit, xóa ảnh các bước trên Cloudinary (chỉ ảnh trong thư mục của tác giả) |
| Nhật ký                                                          | `POST_APPROVED` (`meta`: from/to)                                                                                                      | `POST_REJECTED` (`meta`: lý do, from/to)                                                                                                                              |
| Kết quả với tác giả                                              | Bài hiện công khai                                                                                                                     | Hồ sơ hiển thị nhãn "Bị từ chối / đã xóa" kèm lý do; người khác không xem được bài                                                                                    |

#### Bước 4 – Bài được duyệt mới công khai

Chỉ bài `PUBLISHED` mới:

- xuất hiện ở trang Cộng đồng (tìm kiếm theo tiêu đề, câu chuyện, nguyên liệu; lọc theo chủ đề; sắp xếp mới nhất hoặc phổ biến; phân trang);
- được tính vào `post_count` của chủ đề;
- nhận bình luận và ảnh Cooksnap;
- được báo cáo vi phạm.

#### Bước 5 – Người dùng báo cáo vi phạm

|                                             |                                                                                                                                                                                                                                 |
| ------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Giao diện                                   | Trang bài viết → **Báo cáo** → chọn 1 trong 5 lý do (Spam / Quảng cáo; Ngôn từ đả kích / Thù địch; Nội dung không liên quan đến ẩm thực; Hình ảnh phản cảm; Công thức nguy hiểm / Độc hại) + mô tả. Bình luận cũng báo cáo được |
| API                                         | `POST /api/moderation/reports` `{target_type: POST\|COMMENT, target_id, reason, description}` (`jwt.auth`, `throttle:20,1`)                                                                                                     |
| Quy tắc (`ModerationService::submitReport`) | Nội dung phải đang công khai (ngược lại `404`); không tự báo cáo nội dung của mình (`422`); mỗi người chỉ báo cáo một nội dung một lần (`409`)                                                                                  |
| Xử lý                                       | Trong 1 transaction: thêm báo cáo `PENDING`; đếm số **người báo cáo khác nhau** của nội dung (không tính báo cáo đã bị bỏ qua). Nếu **≥ 3** thì nội dung tự chuyển `HIDDEN` và `post_count` −1                                  |
| Nhật ký                                     | Khi tự ẩn: `POST_AUTO_HIDDEN` / `COMMENT_AUTO_HIDDEN`, `actor_id = NULL` (hệ thống thực hiện)                                                                                                                                   |
| Phản hồi                                    | `201` kèm `auto_hidden: true/false`                                                                                                                                                                                             |

#### Bước 6 – ADMIN xử lý

`/admin` → Kiểm duyệt → **Báo cáo vi phạm** (`GET /api/moderation/reports?status=PENDING`). Hàng chờ hiển thị tiêu đề hoặc nội dung bị báo cáo, lý do, người báo cáo; nội dung bị báo cáo nhiều nhất xếp lên đầu. Mỗi báo cáo gọi `POST /api/moderation/reports/{id}/resolve` `{action}`:

| Nút trên giao diện | `action`        | Xử lý (`ModerationService::resolveReport`, 1 transaction)                                                                                                                                              | Nhật ký                                                    |
| ------------------ | --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------- |
| **Bỏ qua**         | `DISMISS`       | Chỉ báo cáo này → `DISMISSED`; nội dung giữ nguyên                                                                                                                                                     | `REPORT_DISMISS`                                           |
| **Xóa nội dung**   | `DELETE_TARGET` | Xóa vĩnh viễn bài (kèm bình luận) hoặc bình luận (kèm trả lời); dọn ảnh của chủ sở hữu sau commit; mọi báo cáo `PENDING` của nội dung đó → `RESOLVED`                                                  | `POST_DELETED` / `COMMENT_DELETED`, `REPORT_DELETE_TARGET` |
| **Khóa tài khoản** | `BAN_USER`      | Chỉ ADMIN (MODERATOR → `403`); không khóa được tài khoản ban quản trị (`422`). Xóa nội dung như trên, tác giả → `BANNED`, thu hồi mọi refresh token; access token cũ bị từ chối ngay ở request kế tiếp | `USER_BANNED`, `REPORT_BAN_USER`                           |
| _(chỉ qua API)_    | `RESOLVE`       | Xác nhận vi phạm, đóng các báo cáo `PENDING` của nội dung, không xóa                                                                                                                                   | `REPORT_RESOLVE`                                           |

Báo cáo đã xử lý thì không xử lý lại được (`409`). Ngoài hàng chờ báo cáo, ở tab **Quản lý bài viết** ADMIN còn có thể:

- **Ẩn bài** (`PUBLISHED → HIDDEN`, `POST_HIDDEN`);
- **Hiện lại** bài đang ẩn (`HIDDEN → PUBLISHED`, `POST_APPROVED`);
- **Sửa** nội dung bài (`POST_UPDATED`, kèm danh sách trường đã đổi);
- **Xóa** bài (`POST_DELETED`).

#### Bước 7 – Nhật ký thao tác

- Mọi bước trên ghi một dòng `audit_logs` gồm người thực hiện, hành động, đối tượng, `meta` (JSON: trạng thái trước/sau, lý do, danh sách trường đã sửa…), địa chỉ IP và thời điểm. Với các thao tác kiểm duyệt (duyệt, từ chối, ẩn, tự ẩn, xử lý báo cáo), việc ghi nhật ký nằm **trong cùng transaction** với thay đổi dữ liệu, nên thao tác bị hủy thì nhật ký cũng không được ghi, và ngược lại.
- ADMIN xem ở `/admin` → **Nhật ký** (`GET /api/admin/audit-logs`, chỉ ADMIN): lọc theo loại hành động, phân trang, nhãn tiếng Việt cho từng hành động.
- Dashboard (`GET /api/admin/stats`) hiển thị 10 thao tác gần nhất và chuỗi số liệu duyệt / từ chối / báo cáo theo ngày.

#### Sơ đồ trạng thái

```mermaid
stateDiagram-v2
  [*] --> PENDING: USER gửi công thức
  [*] --> PUBLISHED: ADMIN đăng bài
  PENDING --> PUBLISHED: ADMIN duyệt (POST_APPROVED)
  PENDING --> DELETED: ADMIN từ chối + lý do (POST_REJECTED)
  PUBLISHED --> HIDDEN: ≥3 người báo cáo (POST_AUTO_HIDDEN) hoặc ADMIN ẩn (POST_HIDDEN)
  HIDDEN --> PUBLISHED: ADMIN hiện lại (POST_APPROVED)
  PUBLISHED --> [*]: Xóa vĩnh viễn (POST_DELETED)
  HIDDEN --> [*]: Xóa vĩnh viễn (POST_DELETED)
  DELETED --> [*]
```

_(Hình 2.5 – Trạng thái bài viết, khai báo trong `PostStatus::allowedTransitions()`. "Xóa vĩnh viễn" gồm: tác giả tự xóa, ADMIN xóa ở Quản lý bài viết, hoặc xử lý báo cáo bằng Xóa nội dung / Khóa tài khoản.)_

```mermaid
stateDiagram-v2
  [*] --> PENDING: USER báo cáo
  PENDING --> DISMISSED: Bỏ qua (chỉ báo cáo này)
  PENDING --> RESOLVED: Xóa nội dung / Khóa tài khoản / Xác nhận (mọi báo cáo PENDING của cùng nội dung)
  PENDING --> RESOLVED: Nội dung bị xóa theo đường khác
  DISMISSED --> [*]
  RESOLVED --> [*]
```

_(Hình 2.6 – Trạng thái báo cáo vi phạm.)_

#### Sơ đồ tuần tự

```mermaid
sequenceDiagram
  autonumber
  actor U as USER
  participant FE as Next.js (trình duyệt)
  participant MW as Middleware (throttle, jwt.auth, role)
  participant C as Controller
  participant S as ModerationService
  participant DB as MySQL
  actor A as ADMIN

  U->>FE: Điền form tạo món, bấm Đăng
  FE->>MW: POST /api/community/posts + Bearer JWT
  MW->>C: Token hợp lệ, tài khoản ACTIVE (ngược lại 401)
  C->>C: StoreCommunityPostRequest (sai → 422)
  C->>DB: INSERT community_posts (PENDING, author_id từ token)
  C->>DB: INSERT audit_logs (POST_SUBMITTED)
  C-->>FE: 201 {status: PENDING}
  A->>FE: /admin → Món chờ duyệt → Duyệt món
  FE->>MW: POST /api/moderation/posts/{id}/approve
  MW->>C: role ADMIN/MODERATOR (USER → 403)
  C->>S: approvePost(post, admin)
  S->>S: canTransitionTo(PUBLISHED)? (không → 409)
  S->>DB: Transaction: UPDATE status, reviewed_by → post_count + 1 → INSERT audit_logs (POST_APPROVED)
  S-->>FE: 200 {status: PUBLISHED}
```

_(Hình 2.7 – Gửi công thức và duyệt.)_

```mermaid
sequenceDiagram
  autonumber
  actor R as USER (người báo cáo)
  participant FE as Next.js
  participant C as ModerationController
  participant S as ModerationService
  participant DB as MySQL
  actor A as ADMIN

  R->>FE: Bài viết → Báo cáo → chọn lý do
  FE->>C: POST /api/moderation/reports
  C->>S: submitReport(reporter, POST, id, reason)
  S->>DB: Bài đang PUBLISHED? Không phải bài của mình? Chưa báo cáo?
  S->>DB: Transaction: INSERT moderation_reports (PENDING) → đếm người báo cáo khác nhau
  alt từ 3 người trở lên
    S->>DB: UPDATE community_posts → HIDDEN, post_count − 1, INSERT audit_logs (POST_AUTO_HIDDEN)
  end
  S-->>FE: 201 {auto_hidden}
  A->>FE: /admin → Báo cáo vi phạm → Khóa tài khoản
  FE->>C: POST /api/moderation/reports/{id}/resolve {action: BAN_USER}
  C->>S: resolveReport(report, admin, BAN_USER)
  S->>S: Báo cáo còn PENDING? Người xử lý là ADMIN? Tác giả không phải ban quản trị?
  S->>DB: Transaction: xóa bài + bình luận → users.status = BANNED → thu hồi refresh token → báo cáo của bài → RESOLVED → INSERT audit_logs (POST_DELETED, USER_BANNED, REPORT_BAN_USER)
  S-->>FE: 200
```

_(Hình 2.8 – Báo cáo vi phạm và xử lý.)_

**Minh chứng luồng chạy trên hệ thống thật** (CSDL production ngày 05/12/2026):

- `community_posts`: 5 bài `PENDING` đang chờ duyệt, 32 bài `PUBLISHED`.
- `moderation_reports`: 12 báo cáo (6 `RESOLVED`, 6 `PENDING`; 10 bài viết, 2 bình luận).
- `audit_logs`: có `POST_SUBMITTED`, `POST_APPROVED`, `POST_PUBLISHED`, `POST_DELETED`. Nhật ký kiểm toán được triển khai từ 02/12/2026, nên các thao tác trước thời điểm này không có trong nhật ký.

### 2.7. Tổ chức Model – View – Controller và các lớp bổ sung

| Thành phần     | Vị trí                                           | Trách nhiệm                                                                                                                                                                                    |
| -------------- | ------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Model**      | `server/app/Models` (Eloquent)                   | Ánh xạ bảng, quan hệ, ép kiểu (enum, JSON, datetime), `$fillable` chống gán hàng loạt                                                                                                          |
| **View**       | Ứng dụng Next.js (`client/`) và `Http/Resources` | API trả JSON. `JsonResource` định dạng dữ liệu, không lộ trường nhạy cảm (`password_hash`). Next.js hiển thị giao diện                                                                         |
| **Controller** | `server/app/Http/Controllers/Api`                | Nhận request đã qua middleware và validation, gọi Service/Model, trả Resource và mã HTTP                                                                                                       |
| Middleware     | `server/app/Http/Middleware`                     | `JwtAuth`, `OptionalJwtAuth` (xác thực), `CheckRole`, `CheckOwner` (phân quyền), `throttle` (giới hạn tần suất)                                                                                |
| Form Request   | `server/app/Http/Requests`                       | Kiểm tra dữ liệu phía server (kiểu, phạm vi, định dạng, tồn tại), thông báo lỗi tiếng Việt                                                                                                     |
| Policy         | `server/app/Policies/CommunityPostPolicy.php`    | Quyền xem/xóa trên từng bài viết cụ thể                                                                                                                                                        |
| **Service**    | `server/app/Services`                            | Nghiệp vụ dùng chung hoặc phức tạp: `ModerationService` (máy trạng thái, transaction, audit), `JwtService`, `DishQueryService`, `NutritionCalculator`, `AuditLogger`, `CloudinaryImageCleaner` |
| Enum           | `server/app/Enums`                               | Tập giá trị hợp lệ và chuyển trạng thái (`PostStatus::canTransitionTo`)                                                                                                                        |
| Exception      | `BusinessRuleViolation`                          | Lỗi vi phạm quy tắc nghiệp vụ → JSON với mã 409/422/403/404                                                                                                                                    |

Nhóm tách Service khỏi Controller vì luồng kiểm duyệt được gọi từ nhiều nơi: duyệt, từ chối, ẩn, xử lý báo cáo, tác giả tự xóa. Đặt quy tắc ở một chỗ giúp tránh lệch logic và dễ kiểm thử.

### 2.8. Quyết định UI/UX

- **Ra quyết định nhanh và vui:** Gacha mở gói và Tinder vuốt thẻ là trải nghiệm trung tâm, kế thừa từ giai đoạn 1. Mỗi thẻ là flashcard hai mặt (món ăn / dinh dưỡng).
- **Gợi ý theo thời điểm và giao diện sáng/tối:** gợi ý món ưu tiên theo buổi ăn hiện tại, do server tính theo giờ Việt Nam (`DishQueryService::currentSession`: sáng 5–10h, trưa 10–14h, xế 14–17h, tối). Giao diện có chế độ sáng, tối hoặc theo hệ điều hành (giai đoạn 1 dùng 4 theme theo buổi; giai đoạn 2 rút gọn để dễ đọc và nhất quán). Màu sắc dựa trên brand guideline của nhóm (task [9]).
- **Trạng thái rõ ràng:** skeleton khi tải; trạng thái rỗng; toast cho thành công/lỗi; lỗi từ server được chuẩn hóa sang tiếng Việt (`lib/errorMapping.ts`); banner trên bài viết cho biết trạng thái PENDING/HIDDEN/DELETED; badge trạng thái bài trong hồ sơ.
- **Form:** có nhãn, kiểm tra phía client để phản hồi sớm (`lib/validation.ts`), nhưng server vẫn kiểm tra lại toàn bộ.
- **Responsive và hiệu năng:** Tailwind breakpoints, số cột lưới món thay đổi theo kích thước màn hình; menu và dialog thích ứng mobile. Ở giai đoạn 1 lưới món dùng virtual scroll (`react-window`) vì toàn bộ dữ liệu nằm ở client. Ở giai đoạn 2 dữ liệu được phân trang ở server, giao diện tải thêm theo trang (nút "Tải thêm"), nên không cần ảo hóa nữa. Có hỗ trợ PWA (manifest, service worker).
- **Nhất quán:** dùng thành phần shadcn/ui làm design system; hộp xác nhận dùng chung (`ConfirmContext`) cho các thao tác phá hủy.

---

## CHƯƠNG 3. CÀI ĐẶT VÀ QUÁ TRÌNH PHÁT TRIỂN

### 3.1. Bộ công nghệ

| Tầng         | Công nghệ                                               | Lý do chọn                                                                                      |
| ------------ | ------------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| Backend      | PHP 8.3, Laravel 13                                     | Đúng yêu cầu môn học (PHP, MVC). Hệ sinh thái đầy đủ: ORM, validation, middleware, policy, test |
| CSDL         | MySQL (Aiven)                                           | CSDL quan hệ theo yêu cầu, có dịch vụ cloud miễn phí cho demo                                   |
| Frontend     | Next.js 15, React 19, TypeScript, Tailwind 4, shadcn/ui | Kế thừa giai đoạn 1; kiểu tĩnh giúp khớp hợp đồng API                                           |
| Kiểm thử     | Pest 4 (SQLite in-memory), Vitest + Testing Library     | Chạy nhanh, độc lập CSDL thật, chạy được trên CI                                                |
| Tài liệu API | l5-swagger (OpenAPI attributes trong controller)        | Swagger UI tại `/api/documentation`                                                             |
| Triển khai   | Docker trên Render, Vercel, Cloudinary, GitHub Actions  | Miễn phí cho sinh viên, có HTTPS, CI/CD                                                         |

### 3.2. Cấu trúc mã nguồn

```
client/                     Next.js – chỉ giao diện
  src/api/                  apiClient (đính kèm JWT, tự làm mới token) + endpoints + types
  src/app/                  các trang: admin, cong-dong, mon-an, nhat-ky, profile, mini-games, tinder, tai-nguyen, huong-dan
  src/components/           theo module: admin, auth, community, food, gacha, tinder, home, layout, ui (shadcn)
  src/context/              AuthContext, ConfirmContext, GameSettingsContext, TimeThemeContext
  src/lib/                  validation, errorMapping, foodAdapter, foodFilter, dishNutrition (có test)
server/                     Laravel REST API
  app/Http/Controllers/Api  16 controller REST (có chú thích OpenAPI)
  app/Http/Middleware       JwtAuth, OptionalJwtAuth, CheckRole, CheckOwner
  app/Http/Requests         Form Request kiểm tra dữ liệu
  app/Http/Resources        định dạng JSON trả về
  app/Services              tầng nghiệp vụ
  app/Enums, app/Policies, app/Models
  database/migrations       lược đồ CSDL
  database/seeders          tài khoản demo, kho món (catalog.json.gz), dữ liệu cộng đồng
  tests/Feature             test luồng nghiệp vụ
.github/workflows           ci-server.yml, ci-client.yml, deploy-client.yml
docs/                       báo cáo, minh chứng kiểm thử, AI log, kịch bản trình bày
```

### 3.3. Các quyết định kỹ thuật chính

| #   | Quyết định                                                                                                          | Lý do / đánh đổi                                                                                                                                                                                                                                                                                              |
| --- | ------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| D1  | **JWT (HS256) tự cài đặt trong `JwtService`** thay cho session + cookie                                             | Frontend (Vercel) và backend (Render) khác domain. Token gửi qua header `Authorization` nên không bị tấn công CSRF và không phụ thuộc cookie bên thứ ba. Đánh đổi: phải tự quản lý thu hồi token. Mỗi request kiểm tra lại trạng thái tài khoản, nên tài khoản bị khóa mất quyền ngay cả khi còn access token |
| D2  | **Access token chỉ giữ trong bộ nhớ; refresh token xoay vòng** (token cũ còn hiệu lực 60 giây)                      | Giảm rủi ro khi bị XSS: không còn access token trong localStorage. Token bị lộ nhanh chóng mất tác dụng. Thời gian ân hạn tránh việc nhiều tab làm mới cùng lúc thì đăng xuất lẫn nhau                                                                                                                        |
| D3  | **Máy trạng thái trong enum `PostStatus`** + `ModerationService`                                                    | Quy tắc chuyển trạng thái nằm ở một chỗ, chuyển sai trả 409. Thao tác chạy trong transaction và ghi nhật ký kiểm toán                                                                                                                                                                                         |
| D4  | **Từ chối là xóa mềm** (giữ bản ghi + `reject_reason`); tác giả tự xóa là xóa vĩnh viễn                             | Tác giả biết lý do bị từ chối và ban quản trị còn bằng chứng; tôn trọng quyền xóa dữ liệu của tác giả                                                                                                                                                                                                         |
| D5  | **Ảnh lưu theo thư mục người dùng** `foods/u{id}/`; chỉ xóa ảnh của đúng chủ sở hữu                                 | Ngăn việc dán URL ảnh của người khác vào bài mình rồi xóa bài để xóa ảnh của họ                                                                                                                                                                                                                               |
| D6  | **Ràng buộc unique ở CSDL** cho báo cáo vi phạm                                                                     | Kiểm tra ở tầng ứng dụng không đủ khi có request đồng thời                                                                                                                                                                                                                                                    |
| D7  | **Tính calo và thời gian nấu ở server**                                                                             | Client không thể gửi số liệu sai; công thức nhất quán                                                                                                                                                                                                                                                         |
| D8  | **Tìm kiếm có/không dấu** bằng `REGEXP_LIKE` + collation `utf8mb4_0900_ai_ci`/`as_ci` (MySQL), LIKE khi chạy SQLite | Người Việt hay gõ không dấu; từ khóa luôn được truyền qua tham số (binding)                                                                                                                                                                                                                                   |
| D9  | **Cache danh sách món cho khách** (180 giây, có số phiên bản)                                                       | Danh sách món là trang được truy cập nhiều nhất. Không cache kết quả đã cá nhân hóa theo dị ứng                                                                                                                                                                                                               |
| D10 | **Gom số liệu dashboard theo ngày trong PHP**                                                                       | Không phụ thuộc hàm ngày tháng riêng của MySQL/SQLite, nên test chạy được trên SQLite                                                                                                                                                                                                                         |
| D11 | **Handler lỗi tập trung** trong `bootstrap/app.php`                                                                 | Khi `APP_DEBUG=false`, API không trả stack trace hay câu SQL; lỗi nghiệp vụ trả JSON thống nhất                                                                                                                                                                                                               |

### 3.4. Quá trình hiện thực hóa các chức năng chính

1. **Giai đoạn 1 – Mini project** (repo `IS207-R11/mini-project`): phân tích (user story, khảo sát, xác định đề tài, sơ đồ CSDL, brand guideline); khung Next.js 15 + shadcn/ui, gacha, flashcard, trang tài nguyên với virtual scroll, trang tài liệu nguồn dữ liệu, giao diện theo brand guideline, mini-game. Dữ liệu dạng JSON tĩnh.
2. **Dựng server và CSDL** (task [12]): Laravel trong Docker, MySQL trên Aiven, cấu hình CORS và proxy cho Render.
3. **Tái cấu trúc sang kiến trúc ba tầng:** chuyển dữ liệu từ JSON vào MySQL (seeder `catalog.json.gz` khoảng 2.500 món), bỏ toàn bộ truy cập dữ liệu ở frontend, xây REST API và `apiClient`.
4. **Xác thực và phân quyền:** đăng ký/đăng nhập, mật khẩu mạnh, ba vai trò, middleware `role`/`owner`, đổi mật khẩu (thu hồi mọi refresh token).
5. **Cá nhân hóa:** dị ứng, yêu thích/không thích, loại món không an toàn trong mọi truy vấn; nhật ký ăn uống.
6. **Cộng đồng và kiểm duyệt:** chủ đề, bài viết công thức (ảnh từng bước), bình luận/Cooksnap, báo cáo, tự ẩn, hàng chờ duyệt, xử lý báo cáo, khóa tài khoản.
7. **Quản trị và báo cáo:** quản lý người dùng (tìm kiếm mờ), món hệ thống, góp ý, dashboard, nhật ký kiểm toán.
8. **Gia cố bảo mật và hoàn thiện** (12/2026): rà soát theo mục 3.7. Khôi phục bước chờ duyệt bị mất khi chỉnh UI, ẩn chi tiết lỗi upload, xóa ảnh theo chủ sở hữu, ràng buộc unique cho báo cáo, xoay vòng token, bổ sung nhật ký kiểm toán cho thao tác ẩn/sửa bài.

### 3.5. Các trường hợp tiêu biểu trong Nhật ký sử dụng AI

Nhật ký đầy đủ: `docs/ai-development-log.md`. Ba trường hợp tiêu biểu:

- **Phát hiện luồng duyệt bài bị đứt** (12/2026): AI rà soát dự án theo `report-requirement.md`, chạy bộ test và phát hiện bài mới được tạo thẳng ở trạng thái `PUBLISHED` (2 test fail). Hệ quả là hàng chờ duyệt luôn rỗng và các số liệu duyệt/từ chối trên dashboard luôn bằng 0. Nhóm _quyết định_ khôi phục `PENDING` và chọn phương án xóa mềm khi từ chối (thay vì xóa cứng), sau khi so sánh hai phương án AI đưa ra.
- **Lựa chọn cách lưu token:** AI chỉ ra rằng cookie HttpOnly sẽ thành cookie bên thứ ba do frontend và backend khác domain, nên dễ bị trình duyệt chặn. Nhóm _chọn_ phương án giữ access token trong bộ nhớ và xoay vòng refresh token, chấp nhận refresh token vẫn nằm trong localStorage.
- **Test bắt lỗi trong mã do AI viết:** khi sửa lỗ hổng xóa ảnh, AI dùng arrow function (`fn`) trong PHP. Arrow function bắt biến theo giá trị nên ảnh Cooksnap không được gom để dọn. Test `PostImageCleanupTest` mới viết đã phát hiện lỗi này và mã được sửa trước khi hợp nhất. Đây là minh chứng cho nguyên tắc "không chấp nhận kết quả AI khi chưa có kiểm chứng".

---

## CHƯƠNG 4. KIỂM THỬ, BẢO MẬT VÀ VẬN HÀNH

### 4.1. Kế hoạch kiểm thử

| Cấp độ                       | Công cụ                                           | Phạm vi                                                                                                                                                                                                                     |
| ---------------------------- | ------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Feature test backend         | Pest 4, SQLite in-memory, factory                 | Luồng nghiệp vụ, phân quyền, validation, trường hợp biên                                                                                                                                                                    |
| Unit/component test frontend | Vitest, Testing Library                           | Hàm tiện ích (validation, lọc, chuyển đổi dữ liệu, ánh xạ lỗi), component (thẻ Tinder, phân trang, hộp mật khẩu…)                                                                                                           |
| Phân tích tĩnh               | Laravel Pint, ESLint, TypeScript `tsc`            | Định dạng và lỗi kiểu                                                                                                                                                                                                       |
| CI                           | GitHub Actions                                    | Trên mỗi Pull Request có thay đổi trong `server/` hoặc `client/`: backend (Pint, migrate --seed, Pest); client (kiểm tra kiến trúc, lint, test, build). Ngoài ra nhóm chạy cùng các lệnh này ở máy local trước khi đẩy code |
| Thủ công                     | Trình duyệt desktop/mobile (DevTools), Swagger UI | Kịch bản luồng nghiệp vụ, giao diện thích ứng. Đợt 1 (task [14], cả nhóm); đợt 2 (task [15], Minh Anh và Giáng Trân thiết kế kịch bản và thực hiện; Bảo và Quân sửa lỗi ở task [16])                                        |

### 4.2. Kết quả kiểm thử

Chạy ngày 05/12/2026 trên nhánh `main`:

| Bộ kiểm thử                      | Kết quả                                |
| -------------------------------- | -------------------------------------- |
| Backend `php artisan test`       | **101/101 pass** (390 assertion, chạy lại 06/12/2026) |
| Backend `vendor/bin/pint --test` | Pass                                   |
| Frontend `vitest run`            | **82/82 pass** (16 tệp)                |
| Frontend `tsc --noEmit`          | Pass                                   |
| Frontend `eslint .`              | 0 lỗi (36 cảnh báo: import không dùng) |

Danh sách test case chi tiết, ma trận hợp lệ / không hợp lệ / biên / phân quyền và nhật ký lỗi: xem `docs/test-evidence.md`.

### 4.3. Test case tiêu biểu cho luồng nghiệp vụ chính

| ID    | Kịch bản                                              | Loại                      | Kết quả mong đợi                                                           | Test tự động                                                    |
| ----- | ----------------------------------------------------- | ------------------------- | -------------------------------------------------------------------------- | --------------------------------------------------------------- |
| TC-01 | USER đăng bài hợp lệ                                  | Hợp lệ                    | 201, status PENDING, không có trong danh sách công khai                    | `a user submits a valid post which waits for review…`           |
| TC-02 | Client gửi `author_id`, `status` giả                  | Bảo mật                   | Bị bỏ qua: tác giả lấy từ token, status vẫn PENDING                        | `the author id is always taken from the token…`                 |
| TC-03 | Thiếu bước nấu / chủ đề không tồn tại                 | Không hợp lệ              | 422 kèm lỗi theo trường                                                    | `posting without steps or with an unknown topic is rejected`    |
| TC-04 | USER gọi API kiểm duyệt                               | Phân quyền                | 403                                                                        | `regular users cannot use moderation endpoints`                 |
| TC-05 | Người kiểm duyệt duyệt bài PENDING                    | Hợp lệ                    | PUBLISHED, post_count +1, có audit                                         | `a moderator approves a pending post`                           |
| TC-06 | Duyệt bài đã PUBLISHED/DELETED                        | Trạng thái không cho phép | 409, bộ đếm không đổi                                                      | `approving a post that is not pending is refused…`              |
| TC-07 | Người kiểm duyệt từ chối kèm lý do; tác giả xem hồ sơ | Hợp lệ                    | DELETED, giữ lý do; hồ sơ hiển thị lý do                                   | `a moderator rejects…`, `the author sees the rejection reason…` |
| TC-08 | Một người báo cáo 3 lần                               | Trùng lặp                 | Lần 2, 3 trả 409; chỉ 1 bản ghi                                            | `the same user cannot report the same post more than once`      |
| TC-09 | Ghi trùng báo cáo trực tiếp vào CSDL                  | Đồng thời                 | Ràng buộc unique chặn                                                      | `the database rejects a duplicate report from the same user`    |
| TC-10 | 3 người khác nhau báo cáo                             | Biên (ngưỡng)             | Bài tự ẩn HIDDEN, auto_hidden = true                                       | `three distinct reporters automatically hide the post`          |
| TC-11 | Khóa tác giả qua báo cáo                              | Phân quyền                | ADMIN khóa được, token cũ mất hiệu lực; vai trò MODERATOR bị từ chối (403) | `moderators cannot ban users but admins can…`                   |
| TC-12 | Khóa tài khoản ban quản trị qua báo cáo               | Quy tắc                   | 422                                                                        | `staff accounts cannot be banned through reports`               |

### 4.4. Các lỗi quan trọng đã phát hiện và xử lý

Mã G là lỗi giai đoạn 1 (mini project), mã L là lỗi giai đoạn 2 (project chính). Nhật ký đầy đủ có ngày và người phát hiện ở `docs/test-evidence.md` mục 4.

| #   | Lỗi | Nguyên nhân | Cách xử lý | Minh chứng |
| --- | --- | --- | --- | --- |
| G1 | Ảnh món ăn bị méo, biến dạng khi hiển thị (Task 6) | Script AI cắt sprite sai tỉ lệ khung hình (aspect ratio) | Điều chỉnh chiều cao khung, cắt lại theo tỉ lệ, kiểm tra lại danh sách ID trước khi lưu | Kiểm tra thủ công trên local; mục 4.1 của báo cáo mini project |
| G2 | Giật, lag khi chuyển tab Tài nguyên và đổi ngôn ngữ dù đã dùng react-window (Task 7) | AI chỉ đặt virtual scroll ở khung ngoài; `useState` + `onLoad` gây 15–20 lần render thừa mỗi thẻ; sắp xếp tạo `localeCompare` liên tục | Bỏ state `isImageLoaded` (dùng CSS và skeleton), dùng `Intl.Collator` tĩnh, thêm `will-change: transform`, khởi tạo `columnCount` sớm | Kiểm tra trên browser; mục 4.1 của báo cáo mini project |
| G3 | Gọi API trên Render báo *Failed to fetch* (CORS), URL bị chuyển hướng dấu "/" (Task 11) | Apache chuyển hướng sau proxy; cấu hình CORS thiếu route `/api` | Sửa cấu hình, xóa cache trình duyệt, gọi lại API qua Swagger và curl (`78c3868`, `ccadea1`) | Swagger và curl; commit `78c3868`, `ccadea1` |
| G4 | Mật khẩu đăng ký không được kiểm tra độ mạnh (Task 11) | Chưa có rule ở cả FE và BE | Rule `Password::min(8)->letters()->mixedCase()->numbers()->symbols()` ở BE và `lib/validation.ts` ở FE | Tạo tài khoản qua Swagger và giao diện; TC-BE-01 của báo cáo mini project |
| G5 | Nguy cơ lộ API key trong tài liệu và mã nguồn (Task 8) | Khóa thật trong file `get-name.py` có nguy cơ bị đưa vào trang tài liệu | Thay khóa bằng "..." hoặc tên biến môi trường; rà soát toàn bộ tệp tài liệu và log | TC-SEC-01 của báo cáo mini project |
| L1 | Bài mới xuất bản ngay, bỏ qua kiểm duyệt; 2 test fail | `status` đặt cứng là PUBLISHED | Khôi phục PENDING cho USER (`3232fa2`) | commit `3232fa2`; `CommunityModerationTest` |
| L2 | Pint báo sai định dạng; bước Pint của CI backend sẽ thất bại | Migration `add_cook_time_minutes` chưa định dạng | Chạy Pint | `vendor/bin/pint --test` |
| L3 | Lý do từ chối không bao giờ đến được tác giả | Từ chối xóa cứng bản ghi | Đổi sang xóa mềm (DELETED + `reject_reason`) | TC-07 |
| L4 | API upload lộ thông báo lỗi nội bộ và tên biến môi trường | Trả `$e->getMessage()` cho client | Ghi log phía server, trả thông báo chung | `UploadController` |
| L5 | Có thể xóa ảnh Cloudinary của người khác | Dọn mọi URL ảnh có trong bài | Thư mục theo người dùng + kiểm tra chủ sở hữu | `PostImageCleanupTest` |
| L6 | Ảnh Cooksnap không được dọn sau khi sửa L5 | Arrow function trong PHP bắt biến theo giá trị | Đổi sang vòng `foreach` | `PostImageCleanupTest` |
| L7 | Có thể tạo báo cáo trùng khi gửi đồng thời | Không có ràng buộc unique ở CSDL | Thêm unique index và bắt `UniqueConstraintViolationException` | TC-08, TC-09 |
| L8 | Ẩn/sửa bài không ghi nhật ký kiểm toán | Logic nằm trong controller | Chuyển vào `ModerationService` | Test `…hides a published post and the action is audited` |
| L9 | Lỗi giao diện tìm được khi kiểm thử thủ công (task [15]) | Hiển thị, bố cục trên các màn hình | Sửa ở task [16] | commit `fa2636b`, `c101bdb`, `2e400bb`; mục 3 của `test-evidence.md` |
| L10 | URL frontend cũ `angi-chi.vercel.app` trả `DEPLOYMENT_NOT_FOUND` | Đổi project/domain trên Vercel | Chuyển sang `is207r11-main-project.vercel.app`; CORS preflight từ domain mới trả đúng `Access-Control-Allow-Origin` | Kiểm tra CORS preflight |

### 4.5. Biện pháp bảo mật đã áp dụng

| Nhóm kiểm soát (mục 3.7) | Biện pháp trong AnGi                                                                                                                                                                                                                                                 | Minh chứng                                       |
| ------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------ |
| Xác thực / phiên         | Mật khẩu băm bằng `Hash::make` (bcrypt, 12 vòng); chính sách mật khẩu mạnh; JWT HS256 so sánh chữ ký bằng `hash_equals`; access token 1 giờ, chỉ trong bộ nhớ; refresh token xoay vòng, thu hồi khi đăng xuất, đổi mật khẩu, bị khóa; giới hạn 10 lần đăng nhập/phút | `AuthController`, `JwtService`, `AuthTest`       |
| Phân quyền               | Kiểm tra ở server bằng middleware `role`/`owner`, Policy và kiểm tra chủ sở hữu (trả 404 với tài nguyên riêng tư); kiểm tra lại trạng thái tài khoản ở mỗi request                                                                                                   | `routes/api.php`, `UserManagementTest`, `MeTest` |
| Kiểm tra dữ liệu đầu vào | Form Request: kiểu, độ dài, phạm vi, enum, `exists`, định dạng URL; file ảnh: MIME, kích thước < 5 MB, chặn SVG                                                                                                                                                      | `app/Http/Requests`, `UploadImageTest`           |
| SQL Injection            | Eloquent/Query Builder có binding; `whereRaw` đều dùng tham số `?`, tên collation là hằng                                                                                                                                                                            | `DishQueryService`                               |
| XSS                      | React tự escape đầu ra; không chèn HTML do người dùng cung cấp (`dangerouslySetInnerHTML` chỉ dùng cho script tĩnh và JSON-LD do hệ thống tạo); access token không lưu trong localStorage                                                                            | `client/src/app/layout.tsx`                      |
| CSRF                     | Xác thực bằng header Bearer, không dựa vào cookie phiên, nên không bị tấn công CSRF. CORS giới hạn origin bằng `CORS_ALLOWED_ORIGINS`                                                                                                                                | `config/cors.php`                                |
| Thông tin bí mật         | `.env` không commit, có `.env.example`; rà soát lịch sử git không thấy khóa thật; secret CI nằm trong GitHub Secrets                                                                                                                                                 | `.gitignore`, workflows                          |
| Xử lý lỗi an toàn        | Handler trả thông báo chung khi `APP_DEBUG=false`; lỗi upload chỉ ghi vào log                                                                                                                                                                                        | `bootstrap/app.php`                              |
| Lưu vết (Audit)          | `audit_logs` ghi duyệt, từ chối, ẩn, sửa, tự ẩn, xóa bài/bình luận, khóa, đổi vai trò/trạng thái, đặt lại mật khẩu, xóa tài khoản, tạo/xóa món, xử lý góp ý; ADMIN xem và lọc được                                                                                   | `AuditLogger`, `AuditLogPanel`                   |
| Chống lạm dụng           | `throttle` cho đăng nhập, đăng ký, làm mới token, đăng bài, bình luận, báo cáo, upload                                                                                                                                                                               | `routes/api.php`                                 |

### 4.6. Môi trường cài đặt và vận hành

- **Local:** hướng dẫn trong `README.md` (PHP 8.3 + Composer, Node 20, MySQL hoặc SQLite). Seeder tạo tài khoản demo và dữ liệu mẫu; seeder từ chối chạy khi `APP_ENV=production`.
- **Triển khai trực tuyến:**

```mermaid
flowchart LR
  PR[Pull Request vào main] --> CI1[ci-server.yml<br/>Pint · migrate --seed · Pest]
  PR --> CI2[ci-client.yml<br/>kiến trúc · lint · test · build]
  Push[Push lên main] --> CD[deploy-client.yml<br/>vercel build → deploy --prod]
  CD --> V[Vercel: is207r11-main-project.vercel.app]
  Push --> R[Render: build Docker từ server/]
  R --> E[docker-entrypoint: sinh Swagger, cache config/route/view]
  E --> API[API /api] --> Aiven[(MySQL 8.4 Aiven, SSL)]
  API --> Cld[Cloudinary]
  Ops[Thủ công: php artisan migrate --force] -.-> Aiven
```

_(Hình 4.1 – Kiến trúc triển khai và CI/CD.)_

- URL frontend: https://is207r11-main-project.vercel.app. URL backend: https://is207r11-main-project.onrender.com/api (Swagger: `/api/documentation`). Backend đã cấu hình CORS cho domain frontend.
- **Lưu ý vận hành:** entrypoint không tự chạy migration, nên sau khi deploy bản có migration mới phải chạy `php artisan migrate --force` (Render Shell). Ngày 05/12/2026 đã chạy `php artisan migrate --force` trên CSDL production: 19/19 migration ở trạng thái _Ran_. Ba tài khoản mẫu (ADMIN, MODERATOR, USER, Phụ lục A) được tạo trực tiếp trên production; nhóm không chạy cả seeder để tránh nạp trùng kho món và dữ liệu cộng đồng. Đã kiểm tra: cả 3 tài khoản đăng nhập được qua API production; USER gọi API kiểm duyệt và nhật ký nhận `403`, còn ADMIN nhận `200`. Gói miễn phí của Render tạm ngủ khi không có truy cập, nên request đầu tiên có thể chậm khoảng 30–60 giây. Phương án dự phòng khi demo: chạy local và dùng video demo.

---

## CHƯƠNG 5. QUẢN LÝ DỰ ÁN

### 5.1. Bản điều lệ dự án (Project Charter)

| Mục                 | Nội dung                                                                                                                                                                                                           |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Tên dự án           | AnGi — Ứng dụng web gợi ý món ăn và cộng đồng chia sẻ công thức có kiểm duyệt                                                                                                                                      |
| Nhà tài trợ / GV    | ThS. Tạ Việt Phương — môn IS207.R11                                                                                                                                                                                |
| Quản lý dự án       | Cao Thái Bảo (nhóm trưởng)                                                                                                                                                                                         |
| Mục tiêu            | Ứng dụng web ba tầng có luồng kiểm duyệt hoàn chỉnh, bảo mật cơ bản, kiểm thử tự động, triển khai trực tuyến                                                                                                       |
| Phạm vi             | Như Đề cương mục 3                                                                                                                                                                                                 |
| Sản phẩm bàn giao   | Mã nguồn, README, migration + seed, báo cáo, slide, minh chứng kiểm thử, AI log, Project Hub, URL triển khai, video demo                                                                                           |
| Thời gian           | 08/09/2026 – 06/12/2026 (theo board)                                                                                                                                                                               |
| Ràng buộc           | Backend bắt buộc PHP; dịch vụ miễn phí (Render, Vercel, Aiven); nhóm 4 thành viên vừa học vừa làm                                                                                                                  |
| Rủi ro chính        | Dịch vụ miễn phí ngủ hoặc gỡ deploy → chuẩn bị demo local và video; mã do AI sinh sai → bắt buộc test và review; công việc không thể hiện trong mã (BA, kiểm thử) → giao task qua issue và lưu minh chứng tài liệu |
| Tiêu chí thành công | Luồng kiểm duyệt chạy đầu–cuối; toàn bộ test tự động pass; đáp ứng các mục 3.6–3.10 của hướng dẫn                                                                                                                  |

### 5.2. Danh sách công việc (backlog)

Toàn bộ công việc được quản lý trên GitHub Projects (https://github.com/orgs/IS207-R11/projects/1). Mỗi task là một issue đánh số `[n]`, có người phụ trách, ngày bắt đầu và hạn chót. Bảng đầy đủ trích từ board: `docs/project-board.md`.

| Task | Nội dung                                                                                                                                                       | Phụ trách                                          | Bắt đầu – Hạn | Minh chứng                         |
| ---- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------- | ------------- | ---------------------------------- |
| [1]  | Setup project hub                                                                                                                                              | Cao Thái Bảo                                       | 08/09 – 12/09 | `.github` #1                       |
| [2]  | User stories + khảo sát ứng dụng (mini: bảng user story; main: bối cảnh, khảo sát và so sánh hệ thống tương tự, mục tiêu, phạm vi, persona, các bên liên quan) | Vũ Lê Minh Anh                                     | 12/09 – 19/09 | `.github` #3                       |
| [3]  | Vẽ sơ đồ database                                                                                                                                              | Bùi Phan Giáng Trân                                | 12/09 – 19/09 | `.github` #4                       |
| [4]  | Thu thập dữ liệu hình ảnh, phân loại món theo thời gian trong ngày                                                                                             | Cao Thái Bảo                                       | 12/09 – 19/09 | `.github` #5                       |
| [5]  | Tạo trang landing page (Next.js, gacha, flashcard, i18n)                                                                                                       | Võ Minh Quân                                       | 12/09 – 19/09 | mini-project #1, PR #2             |
| [6]  | Tích hợp dữ liệu vào web                                                                                                                                       | Cao Thái Bảo                                       | 15/09 – 19/09 | mini-project #3, PR #4             |
| [7]  | Tối ưu hóa hiển thị giao diện (virtual scroll, skeleton)                                                                                                       | Vũ Lê Minh Anh                                     | 16/09 – 19/09 | mini-project #5, nhánh `task/7`    |
| [8]  | Tạo trang Tài liệu (nguồn dữ liệu, flow, SEO)                                                                                                                  | Bùi Phan Giáng Trân                                | 23/09 – 26/09 | mini-project #6, nhánh `task/8`    |
| [9]  | Tạo Brand guideline (tên, logo, màu, font, câu chuyện thương hiệu)                                                                                             | Bùi Phan Giáng Trân                                | 19/09 – 26/09 | `.github` #8                       |
| [10] | Xác định đề tài nhóm (nhu cầu thị trường, khách hàng mục tiêu, đối thủ, tầm nhìn)                                                                              | Vũ Lê Minh Anh                                     | 21/09 – 26/09 | `.github` #9                       |
| [11] | Sửa lại giao diện theo brand guideline (so sánh 2 công cụ AI)                                                                                                  | Cao Thái Bảo                                       | 28/09 – 03/10 | mini-project #7, nhánh `task/11/*` |
| [12] | Thành lập server và database                                                                                                                                   | Cao Thái Bảo                                       | 21/09 – 03/10 | main-project #1                    |
| [13] | Lên ý tưởng và triển khai mini-game                                                                                                                            | Trân, Bảo, Minh Anh                                | 27/09 – 10/10 | mini-project #9, PR #8             |
| [14] | Kiểm thử hệ thống (đợt 1)                                                                                                                                      | Cả 4 thành viên                                    | 28/09 – 11/10 | main-project #2                    |
| [15] | Kiểm thử hệ thống (đợt 2, thủ công theo kịch bản)                                                                                                              | Trân, Minh Anh                                     | 05/10 – 06/12 | main-project #3                    |
| [16] | Giải quyết các lỗi trong kiểm thử hệ thống                                                                                                                     | Bảo, Quân                                          | 05/10 – 06/12 | main-project #4                    |
| [17] | Viết báo cáo                                                                                                                                                   | Cao Thái Bảo (tổng hợp), cả nhóm đóng góp nội dung | 05/12 – 06/12 | main-project #5                    |

Phần phát triển chức năng của giai đoạn 2 (tái cấu trúc ba tầng, xác thực, kho món, cộng đồng, kiểm duyệt, quản trị) do Bảo và Quân lập trình. Song song với đó, Minh Anh và Trân phân tích yêu cầu và kiểm thử trong khuôn khổ task [2], [3], [14], [15]. Tiến độ phần lập trình được ghi nhận qua lịch sử commit của repo `main-project`.

### 5.3. Các giai đoạn và mốc tiến độ

| Mốc                                                    | Thời gian         | Kết quả                                                                                                                                       | Thành viên tham gia |
| ------------------------------------------------------ | ----------------- | --------------------------------------------------------------------------------------------------------------------------------------------- | ------------------- |
| Sprint 1 – Khởi động và phân tích                      | 08/09 – 19/09     | Project hub; user story, khảo sát; sơ đồ CSDL; dữ liệu và hình ảnh; landing page; tích hợp dữ liệu; tối ưu hiển thị                           | Cả 4                |
| Sprint 2 – Định hình sản phẩm                          | 19/09 – 03/10     | Xác định đề tài; brand guideline; trang tài liệu; giao diện theo brand guideline; dựng server và CSDL                                         | Cả 4                |
| Sprint 3 – Mini-game, kiểm thử đợt 1, nộp mini project | 27/09 – 11/10     | Mini-game; kiểm thử hệ thống đợt 1; nộp mini project                                                                                          | Cả 4                |
| Sprint 4 – Phát triển project chính                    | 05/10 – 04/11     | Tái cấu trúc ba tầng, xác thực, cộng đồng, kho món chuẩn hóa, luồng duyệt bài; kiểm thử song song (task [15])                                 | Cả 4                |
| Sprint 5 – Hoàn thiện                                  | 05/11 – 06/12     | Gia cố bảo mật, kiểm thử đợt 2, sửa lỗi, báo cáo                                                                                              | Cả 4                |
| **Checkpoint 1** – thiết kế                            | Sẵn sàng từ 28/09 | Mô tả bài toán, user story, khảo sát, sơ đồ CSDL, brand guideline, backlog trên GitHub Projects (task [2], [3], [9], [10] đóng ngày 16–28/09) | Cả 4                |
| **Checkpoint 2** – phát triển                          | Sẵn sàng từ 04/11 | Luồng duyệt công thức chạy trên Laravel API (commit `75d14b8`); lịch sử Git; AI log                                                           | Cả 4                |
| **Final**                                              | 06/12             | Hệ thống triển khai trực tuyến, đã kiểm thử, gia cố bảo mật; báo cáo, minh chứng kiểm thử, AI log (hạn chót task [15]–[17])                   | Cả 4                |

### 5.4. Quy trình Git và minh chứng đóng góp

- **Tổ chức:** GitHub Organization `IS207-R11` làm Project Hub. Gồm repo `.github` (task chung: phân tích, thiết kế, thương hiệu), `mini-project`, `main-project` và GitHub Projects.
- **Quy trình:** mỗi task là một issue `[n]` có người phụ trách, ngày bắt đầu và hạn chót → tạo nhánh `task/<n>` → commit → Pull Request → reviewer chạy `npm ci && npm run lint && npm run build` (FE) hoặc `pint --test && php artisan test` (BE) → hợp nhất. Ở giai đoạn 1 có các PR #2, #4, #8; PR #2 được Copilot review tự động.
- **Minh chứng theo vai trò:**
  - _Lập trình_ (Bảo, Quân): commit và PR trên `mini-project`, `main-project`.
  - _Phân tích nghiệp vụ và thiết kế_ (Minh Anh, Trân): issue `.github` #3, #4, #8, #9 cùng tài liệu đi kèm (bảng user story và AI log trên Google Sheets, tài liệu đề tài trên Google Docs, sơ đồ CSDL, brand guideline trên Canva).
  - _Kiểm thử_ (Minh Anh, Trân; cả nhóm ở đợt 1): issue [14], [15], kịch bản và kết quả trong `docs/test-evidence.md`.
  - Riêng ở giai đoạn 1, Minh Anh và Trân cũng có commit mã nguồn (task [7], [8], [13]).
- **Lưu ý về số commit:** số commit phản ánh cách _phân vai_, không phản ánh _tỉ lệ đóng góp_. Công việc BA, thiết kế và kiểm thử nằm trên issue và tài liệu, không nằm trong mã nguồn.
- **Điểm cần cải thiện:** ở giai đoạn 2, nhiều thay đổi mã nguồn được đẩy thẳng lên `main` thay vì qua Pull Request. Workflow CI chỉ kích hoạt trên Pull Request, nên các thay đổi này không được CI kiểm tra tự động (workflow deploy frontend vẫn chạy trên mỗi lần push). Nhóm rút kinh nghiệm: bật bảo vệ nhánh `main`, bắt buộc PR có ít nhất một người review và CI phải pass trước khi hợp nhất.

### 5.5. Phân công và đánh giá thành viên

Bốn thành viên **đóng góp như nhau (mỗi người 25%)** và tham gia đầy đủ ở mọi giai đoạn: khởi động, phân tích – thiết kế, phát triển, kiểm thử, báo cáo. Nhóm phân vai theo thế mạnh: **Bảo và Quân lập trình chính**; **Minh Anh và Giáng Trân giữ vai trò BA (phân tích nghiệp vụ) và kiểm thử chính**.

| Thành viên          | Vai trò chính                                  | Công việc tiêu biểu                                                                                                                                                                                                                  | Tỉ lệ đóng góp |
| ------------------- | ---------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------- |
| Cao Thái Bảo        | Nhóm trưởng; lập trình chính (backend, DevOps) | Project hub [1]; dữ liệu và hình ảnh [4]; tích hợp dữ liệu [6]; giao diện theo brand guideline [11]; server và CSDL [12]; mini-game [13]; Laravel API, xác thực JWT, CI/CD, triển khai, bảo mật; sửa lỗi [16]; tổng hợp báo cáo [17] | 25%            |
| Võ Minh Quân        | Lập trình chính (frontend, full-stack)         | Landing page [5]; giao diện chính; kho món chuẩn hóa; cộng đồng; luồng admin duyệt món, đồng bộ ảnh, hộp xác nhận; nhật ký món đã ăn; kiểm thử đợt 1 [14]; sửa lỗi [16]                                                              | 25%            |
| Vũ Lê Minh Anh      | BA và kiểm thử chính                           | User story, khảo sát và so sánh hệ thống tương tự, persona [2]; xác định đề tài [10]; tối ưu hiển thị [7]; mini-game [13]; kiểm thử hệ thống đợt 1–2 [14], [15]                                                                      | 25%            |
| Bùi Phan Giáng Trân | BA và kiểm thử chính                           | Sơ đồ CSDL [3]; brand guideline [9]; trang Tài liệu [8]; mini-game [13]; kiểm thử hệ thống đợt 1–2 [14], [15]                                                                                                                        | 25%            |

Chi tiết phần việc và câu hỏi phản biện cho từng thành viên: `docs/scripts.md`.

**Đánh giá tiến độ:** các task đều hoàn thành trong hoặc sát hạn chót trên board. Phần gia cố bảo mật và tài liệu dồn vào cuối kỳ; lần sau nhóm sẽ phân bổ sớm hơn.

---

## CHƯƠNG 6. KẾT QUẢ VÀ KẾT LUẬN

### 6.1. Kết quả đạt được

| Yêu cầu (hướng dẫn)                      | Mức đáp ứng                                                                                                                                                                                            |
| ---------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 3.4 Công nghệ (PHP backend, MySQL, MVC)  | Đạt: Laravel 13, MySQL, Next.js chỉ làm giao diện                                                                                                                                                      |
| 3.5 Kiến trúc tối thiểu                  | Đạt: sơ đồ kiến trúc, module, ERD, luồng xử lý, MVC + Service (Chương 2)                                                                                                                               |
| Xác thực & phân quyền                    | Đạt: JWT, 3 vai trò, kiểm tra ở server                                                                                                                                                                 |
| Quản lý dữ liệu (CRUD + validate server) | Đạt phần lớn: nhật ký ăn uống và người dùng đủ CRUD; món hệ thống thiếu chức năng _sửa_                                                                                                                |
| Tìm kiếm / lọc / phân trang              | Đạt: món ăn, bài viết, người dùng, góp ý, nhật ký kiểm toán                                                                                                                                            |
| Luồng nghiệp vụ chính                    | Đạt: kiểm duyệt nhiều trạng thái, nhiều quy tắc, có audit                                                                                                                                              |
| Quản trị                                 | Đạt: trang `/admin`                                                                                                                                                                                    |
| Báo cáo / dashboard                      | Đạt: dashboard thống kê theo ngày                                                                                                                                                                      |
| Xử lý lỗi, responsive                    | Đạt: thông báo tiếng Việt, trạng thái tải/rỗng/lỗi, giao diện thích ứng                                                                                                                                |
| 3.7 Bảo mật cơ bản                       | Đạt (bảng 4.5)                                                                                                                                                                                         |
| 3.8 Kiểm thử                             | Đạt: 101 + 82 test tự động (hợp lệ, không hợp lệ, biên, phân quyền); kiểm thử thủ công theo kịch bản; kiểm tra phân quyền trên production. CI được cấu hình nhưng chỉ chạy trên Pull Request (mục 5.4) |
| 3.9 Triển khai                           | Đạt: frontend https://is207r11-main-project.vercel.app (deploy tự động khi push), backend Docker trên Render, CSDL Aiven; README đủ hướng dẫn cài đặt, tài khoản demo, URL                             |

### 6.2. So sánh với hệ thống tương tự

So với Món Ngon Mỗi Ngày, AnGi thêm cá nhân hóa (dị ứng, không thích) và yếu tố giải trí. So với Cookpad, AnGi có quy trình kiểm duyệt trước khi xuất bản và cơ chế tự ẩn theo ngưỡng báo cáo. So với MyFitnessPal, AnGi gắn nhật ký calo với kho món Việt. Hạn chế: quy mô dữ liệu và cộng đồng còn nhỏ, chưa có ứng dụng di động gốc (mới có PWA).

### 6.3. Ưu điểm

- Nghiệp vụ tập trung ở backend, ranh giới frontend/backend rõ ràng và có công cụ ép buộc (luật ESLint, bước kiểm tra kiến trúc trong CI).
- Luồng kiểm duyệt có máy trạng thái tường minh, transaction, audit; kiểm thử đủ các trường hợp hợp lệ, không hợp lệ, biên và phân quyền.
- Bảo mật cơ bản được thực hiện và có test làm minh chứng.
- Có deploy tự động, Swagger, dữ liệu thật quy mô 2.540 món.

### 6.4. Hạn chế

- Chưa có chức năng sửa món hệ thống. Tác giả chưa sửa được bài của mình, chỉ quản trị viên sửa được.
- Bỏ qua báo cáo không tự mở lại nội dung đã bị tự ẩn; quản trị viên phải hiện lại bài thủ công.
- Xóa món hệ thống sẽ xóa luôn nhật ký ăn uống liên quan của người dùng; nên đổi sang xóa mềm.
- Refresh token vẫn nằm trong localStorage, do frontend và backend khác domain.
- Quy trình PR/review chưa được duy trì đều đặn ở giai đoạn 2; vì CI chỉ chạy trên PR nên các commit đẩy thẳng lên `main` không được kiểm tra tự động.
- Thư mục `client/public` còn tệp font Extenda (bản trial) và ảnh tham khảo giao diện không còn được dùng; nên gỡ khỏi bản triển khai để tránh vấn đề giấy phép.

### 6.5. Bài học rút ra

- Test tự động chỉ là "lưới an toàn" khi được chạy: thay đổi UI làm mất bước chờ duyệt đã có test bao phủ, nhưng commit được đẩy thẳng lên `main` nên CI (chỉ chạy trên PR) không được kích hoạt. Lỗi chỉ được phát hiện khi chạy bộ test trong đợt rà soát. Quy trình PR bắt buộc kèm CI sẽ chặn được lỗi này ngay từ đầu.
- AI tăng tốc đáng kể nhưng có thể sinh lỗi tinh vi (ví dụ arrow function trong PHP). Phải đọc hiểu, chạy test và chịu trách nhiệm về kết quả.
- Ràng buộc quan trọng nên đặt ở CSDL (unique, khóa ngoại), không chỉ ở tầng ứng dụng.
- Triển khai trên dịch vụ miễn phí cần có phương án dự phòng.

### 6.6. Hướng phát triển

- Chức năng sửa món hệ thống; cho tác giả sửa bài (đưa bài về PENDING); chức năng kháng nghị khi bị từ chối.
- Gợi ý món dựa trên lịch sử ăn uống và tương tác (lọc cộng tác).
- Thông báo (email/in-app) khi bài được duyệt hoặc bị từ chối.
- Đưa frontend và backend về chung domain để dùng cookie HttpOnly cho refresh token.
- Giám sát hệ thống (uptime, log tập trung), sao lưu CSDL định kỳ, phân tích sử dụng (analytics).

---

## TÀI LIỆU THAM KHẢO

_(Trình bày theo chuẩn IEEE.)_

[1] Laravel, "Laravel 13.x Documentation." [Online]. Available: https://laravel.com/docs

[2] Vercel, "Next.js Documentation." [Online]. Available: https://nextjs.org/docs

[3] M. Jones, J. Bradley, and N. Sakimura, "JSON Web Token (JWT)," RFC 7519, IETF, May 2015.

[4] OWASP Foundation, "OWASP Top 10: 2021." [Online]. Available: https://owasp.org/Top10/

[5] OWASP Foundation, "OWASP Cheat Sheet Series – Authentication, Cross-Site Request Forgery Prevention, JSON Web Token for Java." [Online]. Available: https://cheatsheetseries.owasp.org/

[6] Ajinomoto Việt Nam, "Món Ngon Mỗi Ngày." [Online]. Available: https://www.monngonmoingay.com (truy cập ngày 05/12/2026)

[7] Viện Dinh dưỡng Quốc gia, _Bảng thành phần thực phẩm Việt Nam_. Hà Nội: NXB Y học, 2007.

[8] Pest PHP, "Pest Documentation." [Online]. Available: https://pestphp.com/docs

[9] Cloudinary, "Upload API Reference." [Online]. Available: https://cloudinary.com/documentation/image_upload_api_reference

[10] Render, "Deploy a Docker Image." [Online]. Available: https://render.com/docs

[11] Trường ĐH CNTT – Khoa HTTT, "Hướng dẫn thực hiện đồ án môn Phát triển ứng dụng Web (IS207)," 2026.

---

## PHỤ LỤC

### A. Tài khoản demo

Dùng được trên cả bản triển khai (https://is207r11-main-project.vercel.app, tạo ngày 05/12/2026) và môi trường local (`php artisan migrate --seed`):

| Vai trò   | Email           | Mật khẩu     | Ghi chú                                                                                  |
| --------- | --------------- | ------------ | ---------------------------------------------------------------------------------------- |
| ADMIN     | `admin@angi.vn` | `Admin@123`  | Kiểm duyệt (duyệt/từ chối, xử lý báo cáo, khóa tài khoản), quản trị, nhật ký thao tác    |
| MODERATOR | `mod@angi.vn`   | `Mod@12345`  | Vai trò API hỗ trợ: kiểm duyệt nhưng không khóa tài khoản qua báo cáo, không xem nhật ký |
| USER      | `user@angi.vn`  | `User@12345` | Gửi công thức, báo cáo vi phạm, hồ sơ, nhật ký ăn uống                                   |

Để thử bước tự ẩn (≥ 3 người báo cáo), tạo thêm tài khoản USER bằng chức năng Đăng ký.

### B. Danh sách API chính

| Phương thức         | Đường dẫn                                                                                                       | Quyền                                                    |
| ------------------- | --------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------- |
| POST                | `/api/auth/signup`, `/api/auth/signin`                                                                          | Công khai (10 lần/phút)                                  |
| POST                | `/api/auth/refresh-token` (30 lần/phút), `/api/auth/signout`                                                    | Có refresh token                                         |
| GET                 | `/api/system-dishes`, `/api/system-dishes/{dish}`                                                               | Công khai (cá nhân hóa nếu có token)                     |
| GET/POST            | `/api/mini-games/tinder`, `/api/mini-games/gacha`                                                               | Công khai (cá nhân hóa nếu có token)                     |
| GET                 | `/api/community/posts`, `/api/community/posts/{post}`                                                           | Công khai (bài chưa công khai: chỉ tác giả và ADMIN/MOD) |
| POST                | `/api/community/posts`, `/api/community/comments`, `/api/moderation/reports` (gửi báo cáo), `/api/upload/image` | Đã đăng nhập (20 lần/phút)                               |
| DELETE              | `/api/community/posts/{post}`                                                                                   | Tác giả hoặc MOD/ADMIN                                   |
| GET/POST/PUT/DELETE | `/api/me/profile`, `/api/me/allergies/{id}`, `/api/me/eaten…`                                                   | Chủ tài khoản                                            |
| GET, POST           | `GET /api/moderation/reports` (hàng chờ), `POST /api/moderation/reports/{id}/resolve`                           | ADMIN, MOD (`BAN_USER` chỉ ADMIN)                        |
| GET/PUT/POST        | `/api/moderation/posts…` (`approve`, `reject`, `hide`)                                                          | MOD, ADMIN                                               |
| GET/PUT/DELETE      | `/api/users…`                                                                                                   | ADMIN/MOD theo từng thao tác                             |
| POST/DELETE         | `/api/system-dishes`                                                                                            | ADMIN                                                    |
| GET                 | `/api/admin/stats`                                                                                              | MOD, ADMIN                                               |
| GET                 | `/api/admin/audit-logs`                                                                                         | ADMIN                                                    |

Đặc tả đầy đủ: Swagger UI tại `/api/documentation`.

### C. Tài liệu kèm theo

- `docs/test-evidence.md` — minh chứng kiểm thử, nhật ký lỗi.
- `docs/ai-development-log.md` — nhật ký sử dụng AI.
- `docs/project-board.md` — bảng 17 task trích từ GitHub Projects.
- `docs/scripts.md` — phân công, kịch bản demo, câu hỏi phản biện.
- `docs/slides-outline.md` — dàn ý slide trình bày.
- `docs/mini-project-report.pdf`, `docs/mini-project-slides.pdf` — tài liệu giai đoạn 1.
