# Sơ đồ của báo cáo

Ảnh tĩnh dùng trong `main-project-report.md`, bản DOCX và slide.

| Hình | Ảnh | Nguồn |
| ---- | --- | ----- |
| 2.1 Use case | `UC-diag.png` | Vẽ tay (draw.io) |
| 2.2 Kiến trúc | `fig-2-2-kien-truc.png` | `fig-2-2-kien-truc.mmd` |
| 2.3 ERD | `erd-diag.png` | Xuất từ công cụ quản trị CSDL |
| 2.4 Activity diagram luồng chính | `fig-2-4-activity.png` | `fig-2-4-activity.py` → `fig-2-4-activity.svg` |
| 2.5 Trạng thái bài viết | `fig-2-5-trang-thai-bai-viet.png` | `fig-2-5-trang-thai-bai-viet.mmd` |
| 2.6 Trạng thái báo cáo | `fig-2-6-trang-thai-bao-cao.png` | `fig-2-6-trang-thai-bao-cao.mmd` |
| 2.7 Tuần tự gửi và duyệt | `fig-2-7-tuan-tu-gui-duyet.png` | `fig-2-7-tuan-tu-gui-duyet.mmd` |
| 2.8 Tuần tự báo cáo và xử lý | `fig-2-8-tuan-tu-bao-cao.png` | `fig-2-8-tuan-tu-bao-cao.mmd` |
| 4.1 Triển khai và CI/CD | `fig-4-1-trien-khai-cicd.png` | `fig-4-1-trien-khai-cicd.mmd` |

## Vẽ lại

Mermaid (cần Node và Chrome):

```bash
npx -p @mermaid-js/mermaid-cli mmdc -i fig-2-7-tuan-tu-gui-duyet.mmd -o fig-2-7-tuan-tu-gui-duyet.png -w 1200 -s 2 -b white
```

Dùng `-w 1500` cho Hình 2.2 và 4.1, `-w 1200` cho Hình 2.7 và 2.8, mặc định cho Hình 2.5 và 2.6.

Activity diagram (Python, không cần thư viện ngoài):

```bash
python fig-2-4-activity.py
chrome --headless --hide-scrollbars --force-device-scale-factor=2 --window-size=1180,1420 --screenshot=fig-2-4-activity.png fig-2-4-activity.svg
```
