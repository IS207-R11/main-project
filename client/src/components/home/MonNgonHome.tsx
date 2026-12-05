'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faMagnifyingGlass,
  faFire,
  faUtensils,
  faArrowRight,
  faDroplet,
  faBrain,
  faBone,
  faShieldHeart,
  faAppleWhole,
  faRotate,
  faXmark,
} from '@fortawesome/free-solid-svg-icons';
import { MonNgonCard, type MonNgonDish } from '@/components/food/MonNgonCard';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/context/AuthContext';
import { systemDishesApi } from '@/api';

const QUICK_TAGS = [
  'Món Chay',
  'Thực Đơn Hàng Ngày',
  'Ăn Kiêng',
  'Thực Đơn Dinh Dưỡng',
  'Ăn Vặt',
  'Món Tiệc',
  '20/10',
];

const NUTRITION_CATEGORIES = [
  {
    id: 'bo_mau',
    label: 'Bổ máu',
    desc: 'Giàu sắt & vitamin',
    icon: faDroplet,
    iconBox: 'bg-rose-500/12 text-rose-600 dark:text-rose-400 border-rose-500/25',
    activeCard: 'border-rose-500/70 bg-rose-500/[0.08]',
    activeIcon: 'bg-rose-600 text-white border-rose-600',
    hoverCard: 'hover:border-rose-500/40',
  },
  {
    id: 'giam_mo',
    label: 'Giảm mỡ thừa',
    desc: 'Eat clean dưới 400 kcal',
    icon: faFire,
    iconBox: 'bg-orange-500/12 text-orange-600 dark:text-orange-400 border-orange-500/25',
    activeCard: 'border-orange-500/70 bg-orange-500/[0.08]',
    activeIcon: 'bg-orange-600 text-white border-orange-600',
    hoverCard: 'hover:border-orange-500/40',
  },
  {
    id: 'tri_nao',
    label: 'Hỗ trợ trí não',
    desc: 'Omega-3 & dưỡng chất',
    icon: faBrain,
    iconBox: 'bg-sky-500/12 text-sky-600 dark:text-sky-400 border-sky-500/25',
    activeCard: 'border-sky-500/70 bg-sky-500/[0.08]',
    activeIcon: 'bg-sky-600 text-white border-sky-600',
    hoverCard: 'hover:border-sky-500/40',
  },
  {
    id: 'gan',
    label: 'Hỗ trợ gan khỏe',
    desc: 'Thanh nhiệt giải độc',
    icon: faAppleWhole,
    iconBox: 'bg-emerald-500/12 text-emerald-600 dark:text-emerald-400 border-emerald-500/25',
    activeCard: 'border-emerald-500/70 bg-emerald-500/[0.08]',
    activeIcon: 'bg-emerald-600 text-white border-emerald-600',
    hoverCard: 'hover:border-emerald-500/40',
  },
  {
    id: 'than',
    label: 'Hỗ trợ thận khỏe',
    desc: 'Cân bằng natri khoáng',
    icon: faShieldHeart,
    iconBox: 'bg-teal-500/12 text-teal-600 dark:text-teal-400 border-teal-500/25',
    activeCard: 'border-teal-500/70 bg-teal-500/[0.08]',
    activeIcon: 'bg-teal-600 text-white border-teal-600',
    hoverCard: 'hover:border-teal-500/40',
  },
  {
    id: 'co_xuong',
    label: 'Xây dựng cơ xương',
    desc: 'Giàu đạm & canxi',
    icon: faBone,
    iconBox: 'bg-amber-500/12 text-amber-600 dark:text-amber-400 border-amber-500/25',
    activeCard: 'border-amber-500/70 bg-amber-500/[0.08]',
    activeIcon: 'bg-amber-600 text-white border-amber-600',
    hoverCard: 'hover:border-amber-500/40',
  },
];

const TIPS_ITEMS = [
  { num: '01', title: 'Cảm hứng từ đầu bếp', desc: 'Bí quyết nêm gia vị cân bằng 5 vị chua, cay, mặn, ngọt chuẩn nhà hàng ngay tại gian bếp nhà.' },
  { num: '02', title: 'Mẹo hay nấu chuẩn', desc: 'Cách sơ chế lươn sạch nhớt và khử mùi tanh cá lóc gọn nhẹ, giữ trọn vị ngọt tự nhiên.' },
  { num: '03', title: 'Thưởng thức dinh dưỡng', desc: 'Bảng quy đổi khẩu phần và năng lượng theo chuẩn Viện Dinh Dưỡng Quốc Gia cho bữa cơm gia đình.' },
  { num: '04', title: 'Từ điển ẩm thực Việt', desc: 'Phân biệt các loại rau thơm và gia vị truyền thống đặc trưng của ba miền Bắc – Trung – Nam.' },
];

export const MonNgonHome: React.FC = () => {
  const { isAuthenticated } = useAuth();

  const [dishes, setDishes] = useState<MonNgonDish[]>([]);
  const [trendingDishes, setTrendingDishes] = useState<MonNgonDish[]>([]);
  const [totalDishes, setTotalDishes] = useState<number>(2540);
  const [loading, setLoading] = useState(true);
  const [loadingTrending, setLoadingTrending] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [searchKeyword, setSearchKeyword] = useState('');
  const [activeCategory, setActiveCategory] = useState<string>('');

  const fetchTrending = async (silent = false) => {
    if (!silent) setLoadingTrending(true);
    try {
      const data = await systemDishesApi.list({
        limit: 4,
        offset: 0,
        sort: 'popular',
      });
      setTrendingDishes(data.data || []);
    } catch (err) {
      console.error(err);
    } finally {
      if (!silent) setLoadingTrending(false);
    }
  };

  const fetchDishes = async (cat = activeCategory, keyword = searchKeyword) => {
    setLoading(true);
    try {
      const data = await systemDishesApi.list({
        limit: 12,
        offset: 0,
        sort: 'newest',
        category: cat || undefined,
        search: keyword.trim() || undefined,
      });
      setDishes(data.data || []);
      setTotalDishes(data.total);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const loadMoreDishes = async () => {
    if (loadingMore || dishes.length >= totalDishes) return;
    setLoadingMore(true);
    try {
      const data = await systemDishesApi.list({
        limit: 12,
        offset: dishes.length,
        sort: 'newest',
        category: activeCategory || undefined,
        search: searchKeyword.trim() || undefined,
      });
      setDishes((prev) => [...prev, ...data.data]);
      setTotalDishes(data.total);
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingMore(false);
    }
  };

  useEffect(() => {
    fetchTrending();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAuthenticated]);

  useEffect(() => {
    fetchDishes();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeCategory, isAuthenticated]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchDishes(activeCategory, searchKeyword);
  };

  const handleQuickTagClick = (tag: string) => {
    setSearchKeyword(tag);
    fetchDishes(activeCategory, tag);
  };

  const handleCategorySelect = (catId: string) => {
    const nextCat = activeCategory === catId ? '' : catId;
    setActiveCategory(nextCat);
  };

  const handleDismissDish = (dishId: number) => {
    setDishes((prev) => prev.filter((d) => d.id !== dishId));
    setTrendingDishes((prev) => prev.filter((d) => d.id !== dishId));
    setTotalDishes((prev) => Math.max(0, prev - 1));
  };

  const heroDishes = (trendingDishes.length > 0 ? trendingDishes : dishes)
    .filter((d) => Boolean(d.image_url))
    .slice(0, 3);
  const activeCategoryObj = NUTRITION_CATEGORIES.find((c) => c.id === activeCategory);

  return (
    <div className="w-full space-y-14 sm:space-y-20 lg:space-y-24 pb-14 sm:pb-20">
      {/* ================= 1. EDITORIAL SPLIT HERO ================= */}
      <section className="editorial-enter pt-2 sm:pt-8 pb-8 sm:pb-12 border-b border-border">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 sm:gap-10 lg:gap-12 items-center">
          {/* Left: Clear editorial copy + search */}
          <div className="lg:col-span-7 space-y-5 sm:space-y-6 min-w-0">
            <p className="text-xs font-semibold text-muted-foreground tabular-nums">
              {totalDishes > 0 ? totalDishes.toLocaleString('vi-VN') : '2.540'} công thức chuẩn hóa · Viện Dinh Dưỡng Quốc Gia
            </p>

            <h1 className="font-heading text-[28px] sm:text-4xl md:text-5xl lg:text-[54px] font-semibold tracking-tight leading-[1.15] sm:leading-[1.12] text-foreground">
              Hôm nay ăn gì? Thực đơn <span className="text-primary">chuẩn vị Việt</span> mỗi ngày.
            </h1>

            <p className="text-sm sm:text-base text-muted-foreground max-w-xl leading-relaxed">
              Tra cứu công thức chi tiết theo khẩu phần, định lượng năng lượng rõ ràng và tự động lọc bỏ nguyên liệu gây dị ứng theo hồ sơ của riêng bạn.
            </p>

            {/* Hairline Search Form */}
            <form
              onSubmit={handleSearchSubmit}
              className="flex items-center max-w-xl bg-card rounded-xl p-1.5 border border-input focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/15 transition-all"
            >
              <div className="pl-2.5 sm:pl-3.5 pr-1.5 sm:pr-2 text-muted-foreground shrink-0">
                <FontAwesomeIcon icon={faMagnifyingGlass} className="text-sm" />
              </div>
              <input
                type="text"
                value={searchKeyword}
                onChange={(e) => setSearchKeyword(e.target.value)}
                placeholder="Tìm món ăn hoặc nguyên liệu..."
                aria-label="Tìm công thức món ăn"
                className="w-full min-w-0 bg-transparent text-foreground placeholder:text-muted-foreground/75 text-sm font-medium focus:outline-none px-1 sm:px-1.5 h-10"
              />
              {searchKeyword && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchKeyword('');
                    fetchDishes(activeCategory, '');
                  }}
                  aria-label="Xóa từ khóa tìm kiếm"
                  className="text-muted-foreground hover:text-foreground px-2 text-xs transition-colors cursor-pointer shrink-0"
                >
                  <FontAwesomeIcon icon={faXmark} />
                </button>
              )}
              <Button
                type="submit"
                className="bg-primary hover:bg-primary/90 text-primary-foreground font-semibold text-xs sm:text-sm px-3.5 sm:px-5 h-10 rounded-lg shrink-0 transition-all active:translate-y-px cursor-pointer"
              >
                Tìm kiếm
              </Button>
            </form>

            {/* Subtle Quick Tags — horizontally scrollable on narrow phones, wrapped on sm+ */}
            <div className="flex sm:flex-wrap items-center gap-2 pt-1 overflow-x-auto no-scrollbar pb-1 sm:pb-0 -mx-1 px-1 sm:mx-0 sm:px-0">
              <span className="text-xs font-medium text-muted-foreground mr-1 shrink-0">Gợi ý nhanh:</span>
              {QUICK_TAGS.map((tag) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => handleQuickTagClick(tag)}
                  className={`text-xs font-medium px-3 py-1.5 rounded-lg border transition-colors cursor-pointer shrink-0 whitespace-nowrap ${
                    searchKeyword === tag
                      ? 'bg-primary text-primary-foreground border-primary'
                      : 'bg-card border-border text-muted-foreground hover:text-foreground hover:border-foreground/30'
                  }`}
                >
                  {tag}
                </button>
              ))}
            </div>
          </div>

          {/* Right: Real Dish Photography Mosaic (no captions or stickers over photos) */}
          <div className="lg:col-span-5">
            {loading || heroDishes.length === 0 ? (
              <div className="grid grid-cols-12 gap-2.5 sm:gap-3 h-[230px] sm:h-[340px] lg:h-[400px]">
                <div className="col-span-8 h-full rounded-xl bg-muted animate-pulse" />
                <div className="col-span-4 flex flex-col gap-2.5 sm:gap-3 h-full">
                  <div className="flex-1 rounded-xl bg-muted animate-pulse" />
                  <div className="flex-1 rounded-xl bg-muted animate-pulse" />
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-12 gap-2.5 sm:gap-3 h-[230px] sm:h-[340px] lg:h-[400px]">
                <Link
                  href={`/mon-an/${heroDishes[0].slug}`}
                  className="group col-span-8 h-full rounded-xl overflow-hidden bg-muted border border-border block"
                  aria-label={heroDishes[0].title}
                >
                  <img
                    src={heroDishes[0].image_url!}
                    alt={heroDishes[0].title}
                    className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                  />
                </Link>
                <div className="col-span-4 flex flex-col gap-3 h-full">
                  {heroDishes.slice(1, 3).map((dish) => (
                    <Link
                      key={dish.id}
                      href={`/mon-an/${dish.slug}`}
                      className="group flex-1 rounded-xl overflow-hidden bg-muted border border-border block min-h-0"
                      aria-label={dish.title}
                    >
                      <img
                        src={dish.image_url!}
                        alt={dish.title}
                        className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                      />
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* ================= 2. MÓN NGON XU HƯỚNG ================= */}
      <section className="space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-border pb-4">
          <div className="space-y-1">
            <p className="text-xs font-semibold text-primary">Được yêu thích nhất</p>
            <h2 className="font-heading text-2xl sm:text-3xl font-semibold tracking-tight text-foreground">
              Món ngon <span className="text-primary">xu hướng</span>
            </h2>
          </div>
          <Link
            href="/tai-nguyen"
            className="text-sm font-semibold text-foreground hover:text-primary inline-flex items-center gap-2 transition-colors group editorial-link w-fit"
          >
            <span>Xem tất cả công thức</span>
            <FontAwesomeIcon
              icon={faArrowRight}
              className="text-xs transition-transform duration-150 group-hover:translate-x-0.5"
            />
          </Link>
        </div>

        {loadingTrending ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-80 rounded-xl bg-muted animate-pulse" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {trendingDishes.map((dish) => (
              <MonNgonCard
                key={dish.id}
                dish={dish}
                onDismiss={handleDismissDish}
                onInteractionChange={() => fetchTrending(true)}
              />
            ))}
          </div>
        )}
      </section>

      {/* ================= 3. MÓN NGON MỚI RA LÒ ================= */}
      <section className="space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-border pb-4">
          <div className="space-y-1">
            <p className="text-xs font-semibold text-muted-foreground">Cập nhật liên tục</p>
            <h2 className="font-heading text-2xl sm:text-3xl font-semibold tracking-tight text-foreground">
              Món ngon <span className="text-primary">mới ra lò</span>
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {(activeCategoryObj || searchKeyword.trim()) && (
              <button
                type="button"
                onClick={() => {
                  setActiveCategory('');
                  setSearchKeyword('');
                  fetchDishes('', '');
                }}
                className="inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-lg bg-muted text-foreground hover:bg-muted/80 transition-colors cursor-pointer"
              >
                <span>
                  Đang lọc: {activeCategoryObj?.label || searchKeyword.trim()}
                </span>
                <FontAwesomeIcon icon={faXmark} className="text-[10px]" />
              </button>
            )}
            <p className="text-xs text-muted-foreground">
              Đã tự động loại bỏ nguyên liệu dị ứng của bạn
            </p>
          </div>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="h-84 rounded-xl bg-muted animate-pulse" />
            ))}
          </div>
        ) : dishes.length === 0 ? (
          <div className="text-center py-16 bg-card rounded-xl border border-dashed border-border px-6 space-y-3">
            <FontAwesomeIcon icon={faUtensils} className="text-2xl text-muted-foreground/50" />
            <h3 className="font-heading text-lg font-semibold text-foreground">Không tìm thấy món ăn phù hợp</h3>
            <p className="text-sm text-muted-foreground max-w-md mx-auto">
              Thử đổi từ khóa tìm kiếm hoặc kiểm tra lại bộ lọc dị ứng trong hồ sơ cá nhân.
            </p>
          </div>
        ) : (
          <div className="space-y-8">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {dishes.map((dish) => (
                <MonNgonCard
                  key={dish.id}
                  dish={dish}
                  onDismiss={handleDismissDish}
                  onInteractionChange={() => fetchTrending(true)}
                />
              ))}
            </div>

            {dishes.length < totalDishes && (
              <div className="pt-2 text-center">
                <Button
                  variant="outline"
                  onClick={loadMoreDishes}
                  disabled={loadingMore}
                  className="w-full sm:w-auto rounded-lg px-5 sm:px-7 h-auto min-h-11 py-2.5 text-sm font-semibold border-border text-foreground hover:border-foreground/40 hover:bg-muted transition-all cursor-pointer tabular-nums whitespace-normal"
                >
                  <FontAwesomeIcon icon={faRotate} className={`mr-2 text-xs shrink-0 ${loadingMore ? 'animate-spin' : ''}`} />
                  <span>
                    {loadingMore
                      ? 'Đang tải thêm món ngon...'
                      : `Xem thêm 12 món ngon (còn ${(totalDishes - dishes.length).toLocaleString('vi-VN')} món)`}
                  </span>
                </Button>
              </div>
            )}
          </div>
        )}
      </section>

      {/* ================= 4. CONTRASTING EDITORIAL BAND: GỢI Ý TRONG 30 GIÂY ================= */}
      <section className="rounded-2xl bg-[#1E1916] text-[#F5EFE8] dark:bg-[#221E1B] border border-[#312A25] p-6 sm:p-10 lg:p-14">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-4">
            <p className="text-xs font-semibold text-[#E88A6B]">
              Chọn bữa ăn trong 30 giây
            </p>
            <h2 className="font-heading text-2xl sm:text-4xl font-semibold tracking-tight leading-tight text-[#FAF7F2]">
              Phân vân hôm nay ăn gì? Để <span className="text-[#F07A5B]">thẻ gợi ý</span> chọn giúp bạn.
            </h2>
            <p className="text-sm sm:text-base text-[#C4B8AE] leading-relaxed max-w-xl">
              Quẹt thẻ theo khẩu vị như Tinder hoặc mở gói thẻ Gacha ngẫu nhiên. Toàn bộ món chứa nguyên liệu bạn dị ứng được loại trừ tự động.
            </p>
          </div>

          <div className="lg:col-span-5 flex flex-col sm:flex-row lg:flex-col xl:flex-row gap-3 lg:justify-end">
            <Link href="/mini-games?tab=tinder" className="w-full sm:w-auto">
              <Button className="w-full sm:w-auto bg-primary hover:bg-primary/90 text-primary-foreground font-semibold text-sm px-6 h-11 rounded-lg transition-all active:translate-y-px cursor-pointer">
                Quẹt món Tinder
              </Button>
            </Link>
            <Link href="/mini-games?tab=gacha" className="w-full sm:w-auto">
              <Button
                variant="outline"
                className="w-full sm:w-auto bg-transparent hover:bg-white/10 text-[#FAF7F2] border-white/25 font-semibold text-sm px-6 h-11 rounded-lg transition-all active:translate-y-px cursor-pointer"
              >
                Mở gói thẻ Gacha
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* ================= 5. THỰC ĐƠN DINH DƯỠNG (UNIFIED MONOCHROME/TERRACOTTA SYSTEM) ================= */}
      <section className="space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-border pb-4">
          <div className="space-y-1">
            <p className="text-xs font-semibold text-primary">Tiêu chuẩn Viện Dinh Dưỡng</p>
            <h2 className="font-heading text-2xl sm:text-3xl font-semibold tracking-tight text-foreground">
              Thực đơn theo <span className="text-primary">mục tiêu sức khỏe</span>
            </h2>
          </div>
          <p className="text-sm text-muted-foreground">
            Chọn một mục tiêu để lọc trực tiếp danh sách món phía trên
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 sm:gap-4">
          {NUTRITION_CATEGORIES.map((cat) => {
            const isSelected = activeCategory === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => handleCategorySelect(cat.id)}
                aria-pressed={isSelected}
                className={`flex flex-col items-start text-left p-3.5 sm:p-4 rounded-xl border transition-all duration-150 cursor-pointer hover:-translate-y-0.5 ${
                  isSelected
                    ? cat.activeCard
                    : `border-border bg-card ${cat.hoverCard}`
                }`}
              >
                <div
                  className={`size-10 rounded-lg border flex items-center justify-center text-base mb-3.5 transition-colors ${
                    isSelected ? cat.activeIcon : cat.iconBox
                  }`}
                >
                  <FontAwesomeIcon icon={cat.icon} />
                </div>
                <span className="font-semibold text-sm text-foreground leading-snug">{cat.label}</span>
                <span className="text-xs text-muted-foreground mt-1 leading-relaxed">{cat.desc}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* ================= 6. MÁCH NHỎ TỪ ĐẦU BẾP ================= */}
      <section className="space-y-8">
        <div className="border-b border-border pb-4 space-y-1">
          <p className="text-xs font-semibold text-muted-foreground">Kinh nghiệm gian bếp</p>
          <h2 className="font-heading text-2xl sm:text-3xl font-semibold tracking-tight text-foreground">
            Mách nhỏ từ <span className="text-primary">đầu bếp</span>
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {TIPS_ITEMS.map((tip) => (
            <div
              key={tip.num}
              className="bg-card p-6 rounded-xl border border-border space-y-3.5"
            >
              <span className="font-heading text-2xl font-semibold text-primary/80 tabular-nums block">
                {tip.num}
              </span>
              <h3 className="font-heading font-semibold text-lg text-foreground leading-snug">
                {tip.title}
              </h3>
              <p className="text-sm text-muted-foreground leading-relaxed">
                {tip.desc}
              </p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
