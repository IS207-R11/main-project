"use client";

import React, { useState, useEffect, useCallback, useRef } from "react";
import Link from "next/link";
import { useSearchParams, useRouter, usePathname } from "next/navigation";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faMagnifyingGlass,
  faXmark,
  faUtensils,
  faPlus,
  faRotate,
} from "@fortawesome/free-solid-svg-icons";
import { systemDishesApi } from "@/api";
import { MonNgonCard, MonNgonDish } from "@/components/food/MonNgonCard";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

const PAGE_SIZE = 24;

const NUTRITION_CATEGORIES = [
  { id: "all", label: "Tất Cả Món" },
  { id: "giam_mo", label: "🥗 Giảm Mỡ / Eat Clean (≤ 400 kcal)" },
  { id: "co_xuong", label: "💪 Cơ Xương (Giàu Đạm)" },
  { id: "bo_mau", label: "🥩 Bổ Máu (Giàu Sắt & Bò)" },
  { id: "tri_nao", label: "🧠 Trí Não (Omega 3 & Cá)" },
  { id: "quick", label: "⚡ Nấu Nhanh 15 Phút" },
] as const;

type CategoryId = (typeof NUTRITION_CATEGORIES)[number]["id"];

const isCategoryId = (value: string | null): value is CategoryId =>
  !!value && NUTRITION_CATEGORIES.some((c) => c.id === value);

/**
 * Kho món ăn chuẩn vị: tìm kiếm + lọc theo mục tiêu dinh dưỡng, đồng bộ với query string (?search=&category=).
 * Khi đã đăng nhập, server tự loại món chứa nguyên liệu dị ứng / món đã đánh dấu không thích.
 */
export const ResourcesExplorer: React.FC = () => {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const { isAuthenticated } = useAuth();

  const urlSearch = searchParams.get("search") || searchParams.get("q") || "";
  const rawCategory = searchParams.get("category");
  const urlCategory: CategoryId = isCategoryId(rawCategory) ? rawCategory : "all";

  const [searchQuery, setSearchQuery] = useState(urlSearch);
  const [debouncedSearch, setDebouncedSearch] = useState(urlSearch.trim());
  const [category, setCategory] = useState<CategoryId>(urlCategory);
  const [dishes, setDishes] = useState<MonNgonDish[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const requestId = useRef(0);

  // Đồng bộ khi URL đổi (back/forward, điều hướng từ nơi khác)
  useEffect(() => {
    setSearchQuery(urlSearch);
    setDebouncedSearch(urlSearch.trim());
  }, [urlSearch]);

  useEffect(() => {
    setCategory(urlCategory);
  }, [urlCategory]);

  // Debounce ô tìm kiếm và ghi bộ lọc lên URL
  useEffect(() => {
    const timer = setTimeout(() => {
      const keyword = searchQuery.trim();
      setDebouncedSearch(keyword);

      const params = new URLSearchParams();
      if (keyword) params.set("search", keyword);
      if (category !== "all") params.set("category", category);
      const next = params.toString() ? `${pathname}?${params.toString()}` : pathname;
      const current = searchParams.toString() ? `${pathname}?${searchParams.toString()}` : pathname;
      if (next !== current) {
        router.replace(next, { scroll: false });
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [searchQuery, category, pathname, router, searchParams]);

  const fetchFirstPage = useCallback(async () => {
    const id = ++requestId.current;
    setLoading(true);
    setError(null);
    try {
      const data = await systemDishesApi.list({
        limit: PAGE_SIZE,
        offset: 0,
        search: debouncedSearch || undefined,
        category: category !== "all" ? category : undefined,
      });
      if (id !== requestId.current) return; // bỏ kết quả của request cũ
      setDishes(data.data as MonNgonDish[]);
      setTotal(data.total);
    } catch (err) {
      if (id !== requestId.current) return;
      setDishes([]);
      setTotal(0);
      setError(err instanceof Error ? err.message : "Không thể tải danh sách món ăn.");
    } finally {
      if (id === requestId.current) setLoading(false);
    }
  }, [debouncedSearch, category]);

  useEffect(() => {
    fetchFirstPage();
  }, [fetchFirstPage, isAuthenticated]);

  const loadMore = async () => {
    if (loadingMore || dishes.length >= total) return;
    setLoadingMore(true);
    try {
      const data = await systemDishesApi.list({
        limit: PAGE_SIZE,
        offset: dishes.length,
        search: debouncedSearch || undefined,
        category: category !== "all" ? category : undefined,
      });
      setDishes((prev) => {
        const seen = new Set(prev.map((d) => d.id));
        return [...prev, ...(data.data as MonNgonDish[]).filter((d) => !seen.has(d.id))];
      });
      setTotal(data.total);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không thể tải thêm món ăn.");
    } finally {
      setLoadingMore(false);
    }
  };

  return (
    <div className="space-y-6 min-h-[calc(100vh-14rem)]">
      <div className="p-5 rounded-3xl bg-card border border-border shadow-md space-y-4">
        <div className="flex flex-col sm:flex-row items-center gap-3">
          <div className="relative w-full">
            <FontAwesomeIcon
              icon={faMagnifyingGlass}
              className="absolute left-4 top-1/2 -translate-y-1/2 text-primary text-sm"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Tìm kiếm món chuẩn vị (VD: Canh chua, Bò kho, Gà hấp...)"
              aria-label="Tìm kiếm món ăn"
              className="w-full pl-11 pr-10 py-3 bg-background border border-border text-foreground text-sm rounded-2xl focus:ring-2 focus:ring-primary focus:outline-hidden transition-all shadow-xs placeholder:text-muted-foreground"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery("")}
                aria-label="Xóa từ khóa"
                className="absolute right-4 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer"
              >
                <FontAwesomeIcon icon={faXmark} className="text-sm" />
              </button>
            )}
          </div>
          <div className="flex items-center gap-2 w-full sm:w-auto shrink-0">
            <Button
              variant="outline"
              size="sm"
              onClick={fetchFirstPage}
              disabled={loading}
              className="rounded-2xl h-11 px-4 text-xs font-bold gap-1.5 cursor-pointer"
            >
              <FontAwesomeIcon icon={faRotate} className={loading ? "animate-spin" : ""} />
              <span>Làm Mới</span>
            </Button>
            <Link href="/cong-dong/tao-mon" className="w-full sm:w-auto">
              <Button className="rounded-2xl h-11 px-5 text-xs font-bold gap-2 shadow-md cursor-pointer w-full">
                <FontAwesomeIcon icon={faPlus} />
                <span>Đóng Góp Công Thức</span>
              </Button>
            </Link>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-border/60">
          <span className="text-xs font-bold text-muted-foreground mr-1">Mục tiêu dinh dưỡng:</span>
          {NUTRITION_CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              onClick={() => setCategory(cat.id)}
              aria-pressed={category === cat.id}
              className={`px-3 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer ${
                category === cat.id
                  ? "bg-primary text-primary-foreground shadow-xs"
                  : "bg-muted/70 hover:bg-muted text-muted-foreground hover:text-foreground"
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>

        <div className="text-xs text-muted-foreground font-semibold">
          {loading ? "Đang tải..." : (
            <>
              Tìm thấy <strong>{total.toLocaleString("vi-VN")}</strong> món ăn
            </>
          )}
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-80 rounded-2xl bg-card border border-border p-4 space-y-3">
              <Skeleton className="w-full h-44 rounded-xl" />
              <Skeleton className="h-4 w-3/4 rounded-md" />
              <Skeleton className="h-3 w-1/2 rounded-md" />
            </div>
          ))}
        </div>
      ) : error ? (
        <div className="py-16 text-center space-y-3 rounded-3xl bg-card border border-dashed border-destructive/40 p-8">
          <h3 className="text-base text-foreground font-bold">Không tải được danh sách món ăn</h3>
          <p className="text-xs text-muted-foreground">{error}</p>
          <Button variant="outline" size="sm" onClick={fetchFirstPage} className="rounded-full text-xs font-bold">
            Thử lại
          </Button>
        </div>
      ) : dishes.length === 0 ? (
        <div className="py-20 text-center space-y-4 rounded-3xl bg-card border border-dashed border-border p-8">
          <div className="w-16 h-16 mx-auto rounded-3xl bg-muted flex items-center justify-center text-muted-foreground text-2xl">
            <FontAwesomeIcon icon={faUtensils} />
          </div>
          <h3 className="text-lg text-foreground font-bold">Chưa tìm thấy món ăn phù hợp</h3>
          <p className="text-xs text-muted-foreground max-w-sm mx-auto leading-relaxed">
            Món ăn có thể đã được ẩn do bạn đánh dấu dị ứng nguyên liệu, hoặc chưa có trong danh mục.
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {dishes.map((dish) => (
              <MonNgonCard
                key={dish.id}
                dish={dish}
                onDismiss={(id) => {
                  setDishes((prev) => prev.filter((d) => d.id !== id));
                  setTotal((prev) => Math.max(0, prev - 1));
                }}
              />
            ))}
          </div>

          {dishes.length < total && (
            <div className="pt-6 text-center">
              <Button
                variant="outline"
                onClick={loadMore}
                disabled={loadingMore}
                className="rounded-full px-8 py-3 text-xs font-black border-primary/40 text-primary hover:bg-primary hover:text-white transition-all shadow-sm cursor-pointer"
              >
                <FontAwesomeIcon icon={faRotate} className={`mr-2 ${loadingMore ? "animate-spin" : ""}`} />
                <span>
                  {loadingMore
                    ? "Đang tải thêm món ngon..."
                    : `Xem Thêm ${PAGE_SIZE} Món Ngon (Còn lại ${(total - dishes.length).toLocaleString("vi-VN")} món)`}
                </span>
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
