"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Image } from "@/components/ui/image";
import { useSelectedLayoutSegment } from "next/navigation";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faDesktop,
  faBars,
  faXmark,
  faCheck,
  faSun,
  faMoon,
  faPlus,
} from "@fortawesome/free-solid-svg-icons";
import { useTimeTheme } from "@/context/TimeThemeContext";
import type { ThemeMode } from "@/context/TimeThemeContext";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { UserNavMenu } from "@/components/auth/UserNavMenu";

const themeOptions: { mode: ThemeMode; label: string; icon: typeof faSun }[] = [
  { mode: "system", label: "Theo hệ thống", icon: faDesktop },
  { mode: "light", label: "Chế độ sáng", icon: faSun },
  { mode: "dark", label: "Chế độ tối", icon: faMoon },
];

export const Navbar: React.FC = () => {
  const segment = useSelectedLayoutSegment();
  const { themeMode, colorTheme, setThemeMode } = useTimeTheme();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navItems = [
    { href: "/", label: "Món chuẩn vị", active: segment === null },
    { href: "/cong-dong", label: "Cộng đồng", active: segment === "cong-dong" },
    { href: "/mini-games", label: "Gợi ý nhanh", active: segment === "mini-games" || segment === "tinder" },
    { href: "/tai-nguyen", label: "Tra cứu món", active: segment === "tai-nguyen" },
  ];

  return (
    <header className="sticky top-0 z-50 w-full border-b border-border bg-background/95 backdrop-blur-sm transition-colors duration-200">
      <div className="container mx-auto flex h-16 max-w-6xl items-center justify-between px-3.5 sm:px-6 gap-2 sm:gap-4">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-3 focus:z-50 focus:rounded-lg focus:bg-primary focus:px-3 focus:py-2 focus:text-sm focus:font-medium focus:text-primary-foreground"
        >
          Chuyển đến nội dung chính
        </a>

        {/* Brand Logo & Wordmark */}
        <Link
          href="/"
          className="flex items-center gap-2.5 group cursor-pointer shrink-0"
        >
          <Image
            src="/logos/main-logo.png"
            alt="Logo Ăn gì?"
            width={32}
            height={32}
            draggable={false}
            className="h-8 w-auto object-contain shrink-0 select-none"
            priority
          />
          <span className="font-heading font-bold text-xl tracking-tight text-foreground leading-none">
            Ăn gì<span className="text-primary">?</span>
          </span>
        </Link>

        {/* Desktop Nav Links — Editorial Hairline Active Indicator */}
        <nav aria-label="Điều hướng chính" className="hidden md:flex items-center gap-0.5 lg:gap-2 h-full min-w-0">
          {navItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              aria-current={item.active ? "page" : undefined}
              className={`relative h-full inline-flex items-center px-2.5 lg:px-3.5 text-sm font-medium whitespace-nowrap transition-colors duration-150 cursor-pointer ${
                item.active
                  ? "text-foreground font-semibold"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <span>{item.label}</span>
              {item.active && (
                <span className="absolute bottom-0 left-2.5 right-2.5 lg:left-3 lg:right-3 h-[2px] bg-primary" />
              )}
            </Link>
          ))}
        </nav>

        {/* Right Action Group — Single Solid Primary CTA + Clean Controls */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <Link
            href="/cong-dong/tao-mon"
            aria-label="Viết công thức"
            title="Viết công thức"
            className="inline-flex items-center justify-center gap-1.5 bg-primary hover:bg-primary/90 text-primary-foreground text-xs sm:text-sm font-semibold w-9 sm:w-auto sm:px-3 md:w-9 md:px-0 lg:w-auto lg:px-3.5 h-9 rounded-lg transition-all duration-150 active:translate-y-px whitespace-nowrap shrink-0"
          >
            <FontAwesomeIcon icon={faPlus} className="text-[11px]" />
            <span className="hidden sm:inline md:hidden lg:inline">Viết công thức</span>
          </Link>

          {/* Theme Mode Switcher */}
          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <Button
                  variant="outline"
                  size="icon"
                  className="size-9 rounded-lg border-border bg-card hover:bg-muted text-foreground cursor-pointer shrink-0"
                  title="Chế độ sáng / tối"
                  aria-label="Chọn chế độ sáng tối"
                >
                  <FontAwesomeIcon
                    icon={colorTheme === "dark" ? faMoon : faSun}
                    className="text-xs text-muted-foreground"
                  />
                </Button>
              }
            />
            <DropdownMenuContent
              align="end"
              className="w-48 bg-popover text-popover-foreground border border-border shadow-lg rounded-xl p-1.5 z-50"
            >
              <DropdownMenuLabel className="text-[11px] font-semibold text-muted-foreground px-2.5 py-1.5">
                Giao diện hiển thị
              </DropdownMenuLabel>
              {themeOptions.map((opt) => (
                <DropdownMenuItem
                  key={opt.mode}
                  onClick={() => setThemeMode(opt.mode)}
                  className="flex items-center justify-between text-xs font-medium rounded-lg cursor-pointer py-2 px-2.5"
                >
                  <div className="flex items-center gap-2.5">
                    <FontAwesomeIcon
                      icon={opt.icon}
                      className="text-muted-foreground text-xs w-3.5"
                    />
                    <span>{opt.label}</span>
                  </div>
                  {themeMode === opt.mode && (
                    <FontAwesomeIcon icon={faCheck} className="text-primary text-xs" />
                  )}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>

          <UserNavMenu />

          {/* Mobile Menu Toggle */}
          <Button
            variant="outline"
            size="icon"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="md:hidden rounded-lg size-9 border-border bg-card text-foreground cursor-pointer shrink-0"
            aria-label={mobileMenuOpen ? "Đóng menu điều hướng" : "Mở menu điều hướng"}
            aria-expanded={mobileMenuOpen}
          >
            <FontAwesomeIcon icon={mobileMenuOpen ? faXmark : faBars} className="text-sm" />
          </Button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-border bg-background/98 backdrop-blur-md px-4 py-4 space-y-4 max-h-[calc(100dvh-4rem)] overflow-y-auto shadow-lg">
          <div className="flex flex-col gap-1">
            {navItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileMenuOpen(false)}
                aria-current={item.active ? "page" : undefined}
                className={`px-3.5 py-2.5 text-sm font-medium rounded-lg transition-colors cursor-pointer ${
                  item.active
                    ? "bg-muted text-foreground font-semibold"
                    : "text-muted-foreground hover:bg-muted/60 hover:text-foreground"
                }`}
              >
                {item.label}
              </Link>
            ))}
            <Link
              href="/cong-dong/tao-mon"
              onClick={() => setMobileMenuOpen(false)}
              className="mt-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-lg bg-primary text-primary-foreground"
            >
              <FontAwesomeIcon icon={faPlus} className="text-xs" />
              <span>Viết công thức mới</span>
            </Link>
          </div>

          <div className="pt-3 border-t border-border space-y-1">
            <div className="px-3.5 pb-1 text-xs font-medium text-muted-foreground">
              Thông tin & Hướng dẫn
            </div>
            <Link
              href="/huong-dan/quy-dinh-dong-gop"
              onClick={() => setMobileMenuOpen(false)}
              className="block px-3.5 py-2 text-sm text-muted-foreground hover:text-foreground rounded-lg hover:bg-muted/60"
            >
              Quy định đóng góp
            </Link>
            <Link
              href="/huong-dan/dieu-khoan-su-dung"
              onClick={() => setMobileMenuOpen(false)}
              className="block px-3.5 py-2 text-sm text-muted-foreground hover:text-foreground rounded-lg hover:bg-muted/60"
            >
              Điều khoản sử dụng
            </Link>
            <Link
              href="/huong-dan/chinh-sach-bao-mat"
              onClick={() => setMobileMenuOpen(false)}
              className="block px-3.5 py-2 text-sm text-muted-foreground hover:text-foreground rounded-lg hover:bg-muted/60"
            >
              Chính sách bảo mật
            </Link>
          </div>
        </div>
      )}
    </header>
  );
};
