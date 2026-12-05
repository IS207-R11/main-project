"use client";

import React, { useState, useEffect, useCallback, useRef } from "react";
import { useSearchParams, useRouter, usePathname } from "next/navigation";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faMagnifyingGlass,
  faXmark,
  faUtensils,
  faRotate,
  faRotateLeft,
  faLayerGroup,
  faFire,
  faBone,
  faDroplet,
  faBrain,
  faBolt,
  faAppleWhole,
  faShieldHeart,
  faLeaf,
  faClock,
  faArrowDownWideShort,
} from "@fortawesome/free-solid-svg-icons";
import { systemDishesApi } from "@/api";
import { MonNgonCard, MonNgonDish } from "@/components/food/MonNgonCard";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const PAGE_SIZE = 24;

const NUTRITION_CATEGORIES = [
  { id: "all", label: "Tất cả món", icon: faLayerGroup },
  { id: "giam_mo", label: "Giảm mỡ / Eat clean (≤ 400 kcal)", icon: faFire },
  { id: "co_xuong", label: "Cơ xương (Giàu đạm)", icon: faBone },
  { id: "bo_mau", label: "Bổ máu (Giàu sắt)", icon: faDroplet },
  { id: "tri_nao", label: "Trí não (Omega 3 & cá)", icon: faBrain },
  { id: "gan", label: "Gan khỏe (Thanh nhiệt)", icon: faAppleWhole },
  { id: "than", label: "Thận khỏe (Ít natri)", icon: faShieldHeart },
  { id: "quick", label: "Nấu nhanh 15 phút", icon: faBolt },
] as const;

type DietaryFilter = "all" | "veg" | "meat";
type SessionFilter = "all" | "breakfast" | "lunch" | "snack" | "dinner";
type CookTimeFilter = "all" | "15" | "30" | "60";
type CaloBandFilter = "all" | "under_400" | "400_600" | "over_600";
type SortFilter = "popular" | "newest" | "calo_asc" | "quickest";

const DIETARY_OPTIONS: { value: DietaryFilter; label: string }[] = [
  { value: "all", label: "Tất cả" },
  { value: "meat", label: "Món mặn" },
  { value: "veg", label: "Món chay" },
];

const SESSION_OPTIONS: { value: SessionFilter; label: string }[] = [
  { value: "all", label: "Tất cả buổi" },
  { value: "breakfast", label: "Bữa sáng" },
  { value: "lunch", label: "Bữa trưa" },
  { value: "snack", label: "Ăn vặt / Chiều" },
  { value: "dinner", label: "Bữa tối" },
];

const COOK_TIME_OPTIONS: { value: CookTimeFilter; label: string }[] = [
  { value: "all", label: "Tất cả" },
  { value: "15", label: "≤ 15 phút" },
  { value: "30", label: "≤ 30 phút" },
  { value: "60", label: "≤ 60 phút" },
];

const CALO_OPTIONS: { value: CaloBandFilter; label: string }[] = [
  { value: "all", label: "Tất cả" },
  { value: "under_400", label: "≤ 400 kcal" },
  { value: "400_600", label: "400 – 600 kcal" },
  { value: "over_600", label: "> 600 kcal" },
];

const SORT_OPTIONS: { value: SortFilter; label: string }[] = [
  { value: "popular", label: "Phổ biến nhất" },
  { value: "newest", label: "Mới nhất" },
  { value: "calo_asc", label: "Ít calo nhất" },
  { value: "quickest", label: "Nấu nhanh nhất" },
];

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
  const [dietary, setDietary] = useState<DietaryFilter>("all");
  const [session, setSession] = useState<SessionFilter>("all");
  const [maxCookTime, setMaxCookTime] = useState<CookTimeFilter>("all");
  const [caloBand, setCaloBand] = useState<CaloBandFilter>("all");
  const [sort, setSort] = useState<SortFilter>("popular");
  const [dishes, setDishes] = useState<MonNgonDish[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const requestId = useRef(0);

  const hasActiveFilters =
    category !== "all" ||
    dietary !== "all" ||
    session !== "all" ||
    maxCookTime !== "all" ||
    caloBand !== "all" ||
    sort !== "popular" ||
    debouncedSearch !== "";

  const resetAllFilters = () => {
    setSearchQuery("");
    setDebouncedSearch("");
    setCategory("all");
    setDietary("all");
    setSession("all");
    setMaxCookTime("all");
    setCaloBand("all");
    setSort("popular");
  };

  const buildApiParams = useCallback(
    (offset: number) => ({
      limit: PAGE_SIZE,
      offset,
      search: debouncedSearch || undefined,
      category: category !== "all" ? category : undefined,
      ...(dietary !== "all" ? { dietary } : {}),
      ...(session !== "all" ? { session } : {}),
      ...(maxCookTime !== "all" ? { max_cook_time: Number(maxCookTime) } : {}),
      ...(caloBand !== "all" ? { calo_band: caloBand } : {}),
      ...(sort !== "popular" ? { sort } : {}),
    }),
    [debouncedSearch, category, dietary, session, maxCookTime, caloBand, sort]
  );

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
      const data = await systemDishesApi.list(buildApiParams(0));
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
  }, [buildApiParams]);

  useEffect(() => {
    fetchFirstPage();
  }, [fetchFirstPage, isAuthenticated]);

  const loadMore = async () => {
    if (loadingMore || dishes.length >= total) return;
    setLoadingMore(true);
    try {
      const data = await systemDishesApi.list(buildApiParams(dishes.length));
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
      <div className="p-4 sm:p-5 rounded-xl bg-card border border-border space-y-4">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <div className="relative w-full min-w-0">
            <FontAwesomeIcon
              icon={faMagnifyingGlass}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground text-sm"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Tìm kiếm món chuẩn vị (VD: Canh chua, Bò kho...)"
              aria-label="Tìm kiếm món ăn"
              className="w-full pl-10 pr-10 h-11 bg-background border border-input text-foreground text-sm rounded-lg focus:border-primary focus:ring-2 focus:ring-primary/15 focus:outline-hidden transition-all placeholder:text-muted-foreground"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery("")}
                aria-label="Xóa từ khóa"
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer"
              >
                <FontAwesomeIcon icon={faXmark} className="text-sm" />
              </button>
            )}
          </div>
          <Button
            type="button"
            variant="outline"
            size="icon"
            onClick={resetAllFilters}
            disabled={!hasActiveFilters || loading}
            title="Đặt lại bộ lọc"
            aria-label="Đặt lại bộ lọc"
            className="rounded-lg size-11 border-border cursor-pointer shrink-0"
          >
            <FontAwesomeIcon icon={faRotateLeft} className="text-sm" />
          </Button>
        </div>

        {/* Mục tiêu dinh dưỡng (đồng bộ 1 màu primary) */}
        <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-border">
          <span className="text-xs font-semibold text-muted-foreground mr-1 shrink-0">Mục tiêu:</span>
          {NUTRITION_CATEGORIES.map((cat) => {
            const isActive = category === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setCategory(cat.id)}
                aria-pressed={isActive}
                className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer shrink-0 whitespace-nowrap ${
                  isActive
                    ? "bg-primary text-primary-foreground border-primary"
                    : "bg-background border-border hover:border-foreground/30 text-muted-foreground hover:text-foreground"
                }`}
              >
                <FontAwesomeIcon
                  icon={cat.icon}
                  className={`text-xs ${isActive ? "text-primary-foreground" : "text-primary"}`}
                />
                <span>{cat.label}</span>
              </button>
            );
          })}
        </div>

        {/* Bộ lọc chi tiết (đồng bộ 1 màu primary) */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5 pt-3 border-t border-border">
          <div className="space-y-1.5 min-w-0">
            <label className="text-xs font-semibold text-foreground flex items-center gap-1.5">
              <FontAwesomeIcon icon={faLeaf} className="text-primary text-[11px]" />
              <span>Chế độ ăn</span>
            </label>
            <Select value={dietary} onValueChange={(v) => v && setDietary(v as DietaryFilter)}>
              <SelectTrigger className="w-full h-9 rounded-lg bg-background border-input text-xs font-medium">
                <SelectValue>{DIETARY_OPTIONS.find((o) => o.value === dietary)?.label}</SelectValue>
              </SelectTrigger>
              <SelectContent alignItemWithTrigger={false}>
                {DIETARY_OPTIONS.map((opt) => (
                  <SelectItem key={opt.value} value={opt.value}>
                    {opt.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5 min-w-0">
            <label className="text-xs font-semibold text-foreground flex items-center gap-1.5">
              <FontAwesomeIcon icon={faUtensils} className="text-primary text-[11px]" />
              <span>Buổi ăn</span>
            </label>
            <Select value={session} onValueChange={(v) => v && setSession(v as SessionFilter)}>
              <SelectTrigger className="w-full h-9 rounded-lg bg-background border-input text-xs font-medium">
                <SelectValue>{SESSION_OPTIONS.find((o) => o.value === session)?.label}</SelectValue>
              </SelectTrigger>
              <SelectContent alignItemWithTrigger={false}>
                {SESSION_OPTIONS.map((opt) => (
                  <SelectItem key={opt.value} value={opt.value}>
                    {opt.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5 min-w-0">
            <label className="text-xs font-semibold text-foreground flex items-center gap-1.5">
              <FontAwesomeIcon icon={faClock} className="text-primary text-[11px]" />
              <span>Thời gian</span>
            </label>
            <Select value={maxCookTime} onValueChange={(v) => v && setMaxCookTime(v as CookTimeFilter)}>
              <SelectTrigger className="w-full h-9 rounded-lg bg-background border-input text-xs font-medium">
                <SelectValue>{COOK_TIME_OPTIONS.find((o) => o.value === maxCookTime)?.label}</SelectValue>
              </SelectTrigger>
              <SelectContent alignItemWithTrigger={false}>
                {COOK_TIME_OPTIONS.map((opt) => (
                  <SelectItem key={opt.value} value={opt.value}>
                    {opt.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5 min-w-0">
            <label className="text-xs font-semibold text-foreground flex items-center gap-1.5">
              <FontAwesomeIcon icon={faFire} className="text-primary text-[11px]" />
              <span>Năng lượng</span>
            </label>
            <Select value={caloBand} onValueChange={(v) => v && setCaloBand(v as CaloBandFilter)}>
              <SelectTrigger className="w-full h-9 rounded-lg bg-background border-input text-xs font-medium">
                <SelectValue>{CALO_OPTIONS.find((o) => o.value === caloBand)?.label}</SelectValue>
              </SelectTrigger>
              <SelectContent alignItemWithTrigger={false}>
                {CALO_OPTIONS.map((opt) => (
                  <SelectItem key={opt.value} value={opt.value}>
                    {opt.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5 min-w-0 col-span-2 sm:col-span-1">
            <label className="text-xs font-semibold text-foreground flex items-center gap-1.5">
              <FontAwesomeIcon icon={faArrowDownWideShort} className="text-primary text-[11px]" />
              <span>Sắp xếp</span>
            </label>
            <Select value={sort} onValueChange={(v) => v && setSort(v as SortFilter)}>
              <SelectTrigger className="w-full h-9 rounded-lg bg-background border-input text-xs font-medium">
                <SelectValue>{SORT_OPTIONS.find((o) => o.value === sort)?.label}</SelectValue>
              </SelectTrigger>
              <SelectContent alignItemWithTrigger={false}>
                {SORT_OPTIONS.map((opt) => (
                  <SelectItem key={opt.value} value={opt.value}>
                    {opt.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="text-xs text-muted-foreground font-medium tabular-nums">
          {loading ? "Đang tải..." : (
            <>
              Tìm thấy <strong className="text-foreground">{total.toLocaleString("vi-VN")}</strong> món ăn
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
                className="w-full sm:w-auto rounded-lg px-5 sm:px-7 h-auto min-h-11 py-2.5 text-sm font-semibold border-border text-foreground hover:border-foreground/40 hover:bg-muted transition-all cursor-pointer tabular-nums whitespace-normal"
              >
                <FontAwesomeIcon icon={faRotate} className={`mr-2 text-xs shrink-0 ${loadingMore ? "animate-spin" : ""}`} />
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
