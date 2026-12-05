"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Image } from "@/components/ui/image";
import { ReportModal } from "@/components/reports/ReportModal";

export const Footer: React.FC = () => {
  const [reportOpen, setReportOpen] = useState(false);

  return (
    <>
      <footer className="relative z-10 border-t border-border bg-card/65 backdrop-blur-xs py-10 sm:py-14 transition-colors duration-200 mt-auto">
        <div className="container mx-auto max-w-6xl px-4 sm:px-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-12 gap-8 sm:gap-10 pb-8 sm:pb-10">
            {/* Brand Story */}
            <div className="space-y-4 sm:col-span-2 md:col-span-6">
              <Link href="/" className="inline-flex items-center gap-3">
                <Image
                  src="/logos/main-logo.png"
                  alt="Logo Ăn gì?"
                  width={36}
                  height={36}
                  draggable={false}
                  className="h-9 w-auto object-contain shrink-0 select-none"
                />
                <span className="font-heading font-bold text-2xl text-foreground tracking-tight">
                  Ăn gì<span className="text-primary">?</span>
                </span>
              </Link>
              <p className="text-sm text-muted-foreground leading-relaxed max-w-md">
                Bắt đầu từ câu hỏi quen thuộc mỗi ngày: “Hôm nay ăn gì?”. Ăn gì? tổng hợp công thức chuẩn vị Việt, tính toán dinh dưỡng minh bạch và tự động lọc bỏ nguyên liệu gây dị ứng cho từng bữa cơm gia đình.
              </p>
            </div>

            {/* Navigation */}
            <div className="space-y-3.5 md:col-span-3">
              <h4 className="text-xs font-semibold text-foreground">
                Khám phá
              </h4>
              <ul className="space-y-2.5 text-sm text-muted-foreground">
                <li>
                  <Link href="/" className="hover:text-foreground transition-colors">
                    Món ngon chuẩn vị
                  </Link>
                </li>
                <li>
                  <Link href="/cong-dong" className="hover:text-foreground transition-colors">
                    Cộng đồng Bếp Việt
                  </Link>
                </li>
                <li>
                  <Link href="/mini-games" className="hover:text-foreground transition-colors">
                    Gợi ý nhanh (Tinder & Gacha)
                  </Link>
                </li>
                <li>
                  <Link href="/tai-nguyen" className="hover:text-foreground transition-colors">
                    Tra cứu kho món ăn
                  </Link>
                </li>
              </ul>
            </div>

            {/* Guides & Support */}
            <div className="space-y-3.5 md:col-span-3">
              <h4 className="text-xs font-semibold text-foreground">
                Thông tin & Hỗ trợ
              </h4>
              <ul className="space-y-2.5 text-sm text-muted-foreground">
                <li>
                  <Link href="/huong-dan/quy-dinh-dong-gop" className="hover:text-foreground transition-colors">
                    Quy định đóng góp
                  </Link>
                </li>
                <li>
                  <Link href="/huong-dan/dieu-khoan-su-dung" className="hover:text-foreground transition-colors">
                    Điều khoản sử dụng
                  </Link>
                </li>
                <li>
                  <Link href="/huong-dan/chinh-sach-bao-mat" className="hover:text-foreground transition-colors">
                    Chính sách bảo mật
                  </Link>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => setReportOpen(true)}
                    className="hover:text-primary transition-colors cursor-pointer text-sm text-muted-foreground text-left"
                  >
                    Góp ý & Báo lỗi
                  </button>
                </li>
              </ul>
            </div>
          </div>

          <div className="pt-6 border-t border-border flex flex-col sm:flex-row items-center justify-between text-center sm:text-left text-xs text-muted-foreground gap-2.5 sm:gap-3">
            <p>© 2026 Ăn gì? — Nền tảng gợi ý và tra cứu ẩm thực Việt.</p>
            <p>Mỗi bữa cơm ngon bắt đầu từ sự chọn lọc kỹ càng.</p>
          </div>
        </div>
      </footer>
      <ReportModal open={reportOpen} onOpenChange={setReportOpen} />
    </>
  );
};
