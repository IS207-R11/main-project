# -*- coding: utf-8 -*-
"""Vẽ Hình 2.4 – activity diagram (UML) có làn USER / Hệ thống / ADMIN.

Chạy:  python fig-2-4-activity.py  -> sinh fig-2-4-activity.svg cạnh file này.
Xuất PNG: mở SVG bằng Chrome headless (xem docs/charts/README.md).
"""
import os
from xml.sax.saxutils import escape

HERE = os.path.dirname(os.path.abspath(__file__))
FONT = "Segoe UI, Arial, sans-serif"
INK = "#0e1423"
LANE_BG = ["#f7f5f0", "#ffffff", "#f7f5f0"]

# Làn: (tên, x bắt đầu, x kết thúc)
LANES = [("USER", 0, 280), ("Hệ thống", 280, 900), ("ADMIN", 900, 1180)]
W, H = 1180, 1420
HEAD = 44
XU, XS, XR, XA = 140, 440, 740, 1040  # tâm cột: USER, hệ thống (trái/phải), ADMIN

nodes = {}


def act(key, x, y, lines, w=None):
    w = w or max(len(l) for l in lines) * 7.3 + 30
    h = len(lines) * 18 + 22
    nodes[key] = dict(kind="act", x=x, y=y, w=w, h=h, lines=lines)


def dec(key, x, y, lines=(), w=None, h=None):
    if lines:
        w = w or max(len(l) for l in lines) * 7.4 + 60
        h = h or len(lines) * 18 + 44
    else:
        w, h = 34, 34
    nodes[key] = dict(kind="dec", x=x, y=y, w=w, h=h, lines=list(lines))


def start(key, x, y):
    nodes[key] = dict(kind="start", x=x, y=y, w=24, h=24)


def final(key, x, y):
    nodes[key] = dict(kind="final", x=x, y=y, w=28, h=28)


def port(key, side):
    n = nodes[key]
    return {
        "t": (n["x"], n["y"] - n["h"] / 2),
        "b": (n["x"], n["y"] + n["h"] / 2),
        "l": (n["x"] - n["w"] / 2, n["y"]),
        "r": (n["x"] + n["w"] / 2, n["y"]),
    }[side]


# ---------- Nút ----------
start("start", XU, 82)
act("U1", XU, 160, ["Điền form và gửi công thức", "/cong-dong/tao-mon"])
act("S1", XS, 160, ["Kiểm tra dữ liệu", "StoreCommunityPostRequest"])
dec("DV", XS, 262, ["Hợp lệ?"])
act("U2", XU, 262, ["Sửa lại dữ liệu"])
act("S2", XS, 362, ["Lưu bài PENDING", "ghi POST_SUBMITTED"])
act("A1", XA, 362, ["Xem Món chờ duyệt"])
dec("DA", XA, 462, ["Duyệt hay", "từ chối?"])
act("S4", XS, 462, ["Chuyển PUBLISHED, post_count + 1", "ghi POST_APPROVED"])
act("A2", XA, 572, ["Nhập lý do từ chối"])
act("S3", XR, 572, ["Chuyển DELETED, lưu lý do", "ghi POST_REJECTED"])
dec("DR", XS, 572, ["Có người", "báo cáo?"])
act("U3", XU, 572, ["Báo cáo vi phạm", "chọn 1 trong 5 lý do"])
final("F1", XR, 662)
act("S5", XS, 742, ["Kiểm tra quy tắc", "lưu báo cáo PENDING"])
dec("D3", XS, 842, ["≥ 3 người báo cáo", "khác nhau?"])
act("S6", XR, 842, ["Tự ẩn bài: HIDDEN", "ghi POST_AUTO_HIDDEN"])
dec("M1", XR, 942)
act("A3", XA, 942, ["Xem hàng chờ", "Báo cáo vi phạm"])
dec("DX", XA, 1040, ["Cách xử lý?"])
act("X1", 380, 1192, ["Báo cáo → DISMISSED", "ghi REPORT_DISMISS"], w=188)
act("X2", 590, 1192, ["Xóa bài, báo cáo →", "RESOLVED; ghi", "POST_DELETED,", "REPORT_DELETE_TARGET"], w=196)
act("X3", 800, 1192, ["Xóa bài, tác giả →", "BANNED, thu hồi token,", "báo cáo → RESOLVED; ghi", "USER_BANNED,", "REPORT_BAN_USER"], w=192)
dec("M2", 590, 1306)
final("F2", 590, 1376)

# ---------- Cạnh: (từ, cạnh ra, tới, cạnh vào, điểm gấp, nhãn, vị trí nhãn) ----------
edges = [
    ("start", "b", "U1", "t", [], None, None),
    ("U1", "r", "S1", "l", [], None, None),
    ("S1", "b", "DV", "t", [], None, None),
    ("DV", "l", "U2", "r", [], "[không] 422", (XS - 140, 250)),
    ("U2", "t", "U1", "b", [], None, None),
    ("DV", "b", "S2", "t", [], "[có]", (XS + 22, 312)),
    ("S2", "r", "A1", "l", [], None, None),
    ("A1", "b", "DA", "t", [], None, None),
    ("DA", "l", "S4", "r", [], "[duyệt]", (XR + 60, 450)),
    ("DA", "b", "A2", "t", [], "[từ chối]", (XA + 40, 528)),
    ("A2", "l", "S3", "r", [], None, None),
    ("S3", "b", "F1", "t", [], None, None),
    ("S4", "b", "DR", "t", [], None, None),
    ("DR", "l", "U3", "r", [], "[có]", (XS - 110, 560)),
    ("DR", "b", "F1", "l", [(XS, 662)], "[không]", (XS + 34, 630)),
    ("U3", "b", "S5", "l", [(XU, 742)], None, None),
    ("S5", "b", "D3", "t", [], None, None),
    ("D3", "r", "S6", "l", [], "[có]", (XS + 145, 830)),
    ("D3", "b", "M1", "l", [(XS, 942)], "[chưa]", (XS + 30, 912)),
    ("S6", "b", "M1", "t", [], None, None),
    ("M1", "r", "A3", "l", [], None, None),
    ("A3", "b", "DX", "t", [], None, None),
    ("DX", "l", "X1", "t", [(380, 1040)], "[Bỏ qua]", (380 + 42, 1118)),
    ("DX", "b", "X2", "t", [(XA, 1072), (590, 1072)], "[Xóa nội dung]", (590 + 60, 1100)),
    ("DX", "b", "X3", "t", [(XA, 1072), (800, 1072)], "[Khóa tài khoản]", (800 - 70, 1100)),
    ("X1", "b", "M2", "l", [(380, 1306)], None, None),
    ("X2", "b", "M2", "t", [], None, None),
    ("X3", "b", "M2", "r", [(800, 1306)], None, None),
    ("M2", "b", "F2", "t", [], None, None),
]


def text_block(x, y, lines, size=13, weight="normal"):
    n = len(lines)
    out = []
    for i, l in enumerate(lines):
        ty = y + (i - (n - 1) / 2) * 18 + 4.5
        out.append(f'<text x="{x:.1f}" y="{ty:.1f}" font-size="{size}" font-weight="{weight}" '
                   f'text-anchor="middle" fill="{INK}">{escape(l)}</text>')
    return "".join(out)


svg = [f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}" '
       f'font-family="{FONT}">',
       '<defs><marker id="arr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="9" markerHeight="9" '
       f'orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="{INK}"/></marker></defs>',
       f'<rect width="{W}" height="{H}" fill="#ffffff"/>']

for i, (name, x0, x1) in enumerate(LANES):
    svg.append(f'<rect x="{x0}" y="0" width="{x1 - x0}" height="{H}" fill="{LANE_BG[i]}" stroke="{INK}" stroke-width="1.5"/>')
    svg.append(f'<rect x="{x0}" y="0" width="{x1 - x0}" height="{HEAD}" fill="#ece8df" stroke="{INK}" stroke-width="1.5"/>')
    svg.append(text_block((x0 + x1) / 2, HEAD / 2, [name], size=17, weight="bold"))

for a, sa, b, sb, via, label, lpos in edges:
    pts = [port(a, sa)] + via + [port(b, sb)]
    d = " ".join(f"{'M' if i == 0 else 'L'}{x:.1f},{y:.1f}" for i, (x, y) in enumerate(pts))
    svg.append(f'<path d="{d}" fill="none" stroke="{INK}" stroke-width="1.5" marker-end="url(#arr)"/>')
    if label:
        lx, ly = lpos
        tw = len(label) * 7.2 + 10
        svg.append(f'<rect x="{lx - tw / 2:.1f}" y="{ly - 10:.1f}" width="{tw:.1f}" height="20" rx="4" fill="#ffffff" opacity="0.95"/>')
        svg.append(f'<text x="{lx:.1f}" y="{ly + 4.5:.1f}" font-size="12.5" font-style="italic" text-anchor="middle" fill="#a8361d">{escape(label)}</text>')

for k, n in nodes.items():
    x, y, w, h = n["x"], n["y"], n["w"], n["h"]
    if n["kind"] == "act":
        svg.append(f'<rect x="{x - w / 2:.1f}" y="{y - h / 2:.1f}" width="{w:.1f}" height="{h:.1f}" rx="14" '
                   f'fill="#ffffff" stroke="{INK}" stroke-width="1.6"/>')
        svg.append(text_block(x, y, n["lines"]))
    elif n["kind"] == "dec":
        pts = f"{x},{y - h / 2} {x + w / 2},{y} {x},{y + h / 2} {x - w / 2},{y}"
        svg.append(f'<polygon points="{pts}" fill="#fff4d6" stroke="{INK}" stroke-width="1.6"/>')
        if n["lines"]:
            svg.append(text_block(x, y, n["lines"], size=12.5))
    elif n["kind"] == "start":
        svg.append(f'<circle cx="{x}" cy="{y}" r="12" fill="{INK}"/>')
    elif n["kind"] == "final":
        svg.append(f'<circle cx="{x}" cy="{y}" r="14" fill="#ffffff" stroke="{INK}" stroke-width="2"/>')
        svg.append(f'<circle cx="{x}" cy="{y}" r="8" fill="{INK}"/>')

svg.append("</svg>")
out = os.path.join(HERE, "fig-2-4-activity.svg")
open(out, "w", encoding="utf-8").write("\n".join(svg))
print("saved", out)
