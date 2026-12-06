'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { toast } from '@/components/ui/toast';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faShieldHeart,
  faTriangleExclamation,
  faCheck,
  faHeart,
  faThumbsDown,
  faBan,
  faRotateLeft,
  faMagnifyingGlass,
  faXmark,
  faFire,
  faArrowRight,
  faPlus,
} from '@fortawesome/free-solid-svg-icons';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { meApi, nutritionIngredientsApi } from '@/api';

const normalizeVi = (text: string) =>
  text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/gi, 'd')
    .toLowerCase()
    .trim();

/** Hồ sơ dị ứng & sở thích món ăn của người đang đăng nhập. */
export const AllergyProfileTab: React.FC = () => {
  const [profileData, setProfileData] = useState<any>(null);
  const [allIngredients, setAllIngredients] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchIngredient, setSearchIngredient] = useState('');
  const [addingCustomAllergy, setAddingCustomAllergy] = useState(false);
  const [hiddenSubTab, setHiddenSubTab] = useState<'dislikes' | 'allergic'>('dislikes');
  const [pendingKeys, setPendingKeys] = useState<Record<string, boolean>>({});

  const loadData = async (showSpinner = true) => {
    if (showSpinner) setLoading(true);
    try {
      const [pData, iData] = await Promise.all([meApi.profile(), nutritionIngredientsApi.list()]);
      setProfileData(pData.data);
      setAllIngredients(iData.data || []);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Lỗi khi tải dữ liệu hồ sơ.');
    } finally {
      if (showSpinner) setLoading(false);
    }
  };

  useEffect(() => {
    loadData(true);
  }, []);

  const handleToggleAllergy = async (ingredientId: number, ingName: string) => {
    const key = `ing-${ingredientId}`;
    if (pendingKeys[key]) return;

    const prevAllergies = profileData?.allergies || [];
    const isAllergic = prevAllergies.some((a: any) => a.id === ingredientId);
    const ingObj = allIngredients.find((i: any) => i.id === ingredientId) || { id: ingredientId, name: ingName };

    setPendingKeys((prev) => ({ ...prev, [key]: true }));
    setProfileData((prev: any) => {
      if (!prev) return prev;
      const nextAllergies = isAllergic
        ? (prev.allergies || []).filter((a: any) => a.id !== ingredientId)
        : [...(prev.allergies || []), ingObj];
      return { ...prev, allergies: nextAllergies };
    });

    try {
      if (isAllergic) {
        await meApi.removeAllergy(ingredientId);
      } else {
        await meApi.addAllergy(ingredientId);
      }
    } catch (err) {
      setProfileData((prev: any) => (prev ? { ...prev, allergies: prevAllergies } : prev));
      toast.error(err instanceof Error ? err.message : 'Lỗi kết nối.');
    } finally {
      setPendingKeys((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
    }
  };

  const handleAddCustomAllergy = async () => {
    const clean = searchIngredient.trim();
    if (clean.length < 2 || addingCustomAllergy) return;

    setAddingCustomAllergy(true);
    try {
      const res = await meApi.addAllergyByName(clean);
      const created = res.data;
      setAllIngredients((prev) =>
        prev.some((i: any) => i.id === created.id) ? prev : [...prev, created].sort((a, b) => a.name.localeCompare(b.name, 'vi'))
      );
      setProfileData((prev: any) => {
        if (!prev) return prev;
        const already = (prev.allergies || []).some((a: any) => a.id === created.id);
        return already ? prev : { ...prev, allergies: [...(prev.allergies || []), created] };
      });
      setSearchIngredient('');
      toast.success(`Đã thêm "${created.name}" vào danh sách dị ứng!`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Không thể thêm nguyên liệu dị ứng.');
    } finally {
      setAddingCustomAllergy(false);
    }
  };

  const handleRemoveDishInteraction = async (dishId: number, type: 'FAVOURITE' | 'DISLIKE' | 'ALLERGY') => {
    const key = `${type}-${dishId}`;
    if (pendingKeys[key]) return;

    const fieldMap = {
      FAVOURITE: 'favourites',
      DISLIKE: 'dislikes',
      ALLERGY: 'allergic_dishes',
    } as const;
    const field = fieldMap[type];
    const prevList = profileData?.[field] || [];

    setPendingKeys((prev) => ({ ...prev, [key]: true }));
    setProfileData((prev: any) =>
      prev ? { ...prev, [field]: (prev[field] || []).filter((d: any) => d.id !== dishId) } : prev
    );

    try {
      await meApi.removeInteraction(dishId, type);
    } catch (err) {
      setProfileData((prev: any) => (prev ? { ...prev, [field]: prevList } : prev));
      toast.error(err instanceof Error ? err.message : 'Lỗi kết nối.');
    } finally {
      setPendingKeys((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-3 gap-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-20 rounded-xl" />
          ))}
        </div>
        <Skeleton className="h-64 w-full rounded-xl" />
        <Skeleton className="h-44 w-full rounded-xl" />
      </div>
    );
  }

  const allergicIngredients = profileData?.allergies || [];
  const allergicIngredientIds = allergicIngredients.map((a: any) => a.id);
  const favourites = profileData?.favourites || [];
  const dislikes = profileData?.dislikes || [];
  const allergicDishes = profileData?.allergic_dishes || [];
  const hiddenTotal = dislikes.length + allergicDishes.length;

  const normalizedSearch = normalizeVi(searchIngredient);
  const filteredAvailableIngredients = allIngredients.filter((ing: any) => {
    if (!normalizedSearch) return true;
    return normalizeVi(ing.name || '').includes(normalizedSearch);
  });

  const hasExactMatchInCatalog =
    normalizedSearch !== '' &&
    allIngredients.some((ing: any) => normalizeVi(ing.name || '') === normalizedSearch);

  const activeHiddenList = hiddenSubTab === 'dislikes' ? dislikes : allergicDishes;

  return (
    <div className="space-y-6">
      {/* ================= 0. QUICK OVERVIEW STRIP ================= */}
      <div className="grid grid-cols-3 rounded-xl bg-card border border-border divide-x divide-border tabular-nums overflow-hidden">
        <div className="p-3.5 sm:p-4 space-y-1">
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <FontAwesomeIcon icon={faShieldHeart} className="text-amber-500 text-xs shrink-0" />
            <span className="truncate">Nguyên liệu chặn</span>
          </div>
          <p className="font-heading text-xl sm:text-2xl font-semibold text-foreground">
            {allergicIngredients.length}
          </p>
        </div>

        <div className="p-3.5 sm:p-4 space-y-1">
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <FontAwesomeIcon icon={faHeart} className="text-rose-500 text-xs shrink-0" />
            <span className="truncate">Món yêu thích</span>
          </div>
          <p className="font-heading text-xl sm:text-2xl font-semibold text-foreground">
            {favourites.length}
          </p>
        </div>

        <div className="p-3.5 sm:p-4 space-y-1">
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <FontAwesomeIcon icon={faBan} className="text-muted-foreground text-xs shrink-0" />
            <span className="truncate">Món đã ẩn</span>
          </div>
          <p className="font-heading text-xl sm:text-2xl font-semibold text-foreground">
            {hiddenTotal}
          </p>
        </div>
      </div>

      {/* ================= 1. ALLERGY INGREDIENTS MANAGER ================= */}
      <section className="bg-card p-5 sm:p-6 rounded-xl border border-border space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 border-b border-border pb-4">
          <div className="space-y-1">
            <p className="text-xs font-semibold text-amber-600 dark:text-amber-400">An toàn thực đơn</p>
            <h3 className="font-heading text-xl font-semibold text-foreground">
              Bộ lọc <span className="text-primary">nguyên liệu dị ứng</span>
            </h3>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Mọi món ăn chứa các nguyên liệu dưới đây sẽ được tự động loại trừ khỏi tìm kiếm và Mini-games.
            </p>
          </div>
        </div>

        {/* Active Blocked Allergens */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-foreground">
              Đang chặn ({allergicIngredients.length})
            </span>
          </div>

          {allergicIngredients.length === 0 ? (
            <div className="px-3.5 py-3 rounded-lg bg-muted/40 border border-dashed border-border text-xs text-muted-foreground">
              Chưa có nguyên liệu nào bị chặn. Chọn từ danh mục chuẩn bên dưới để lọc tự động.
            </div>
          ) : (
            <div className="flex flex-wrap gap-2">
              {allergicIngredients.map((ing: any) => (
                <span
                  key={ing.id}
                  className="inline-flex items-center gap-2 bg-amber-500/12 border border-amber-500/35 text-amber-700 dark:text-amber-300 text-xs font-semibold pl-3 pr-2 py-1.5 rounded-lg"
                >
                  <FontAwesomeIcon icon={faTriangleExclamation} className="text-[10px]" />
                  <span>{ing.name}</span>
                  <button
                    type="button"
                    onClick={() => handleToggleAllergy(ing.id, ing.name)}
                    className="size-5 rounded-md hover:bg-amber-500/20 flex items-center justify-center text-xs transition-colors cursor-pointer"
                    title="Gỡ bỏ"
                    aria-label={`Gỡ dị ứng ${ing.name}`}
                  >
                    <FontAwesomeIcon icon={faXmark} className="text-[10px]" />
                  </button>
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Standard Nutrition Ingredient Picker */}
        <div className="pt-4 border-t border-border/80 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <span className="text-xs font-semibold text-foreground">
              Danh mục nguyên liệu chuẩn
            </span>
            <div className="relative w-full sm:max-w-xs">
              <FontAwesomeIcon
                icon={faMagnifyingGlass}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground text-xs pointer-events-none"
              />
              <input
                type="text"
                value={searchIngredient}
                onChange={(e) => setSearchIngredient(e.target.value)}
                placeholder="Tìm nguyên liệu (VD: tôm, cua, đậu...)"
                className="w-full h-9 pl-8.5 pr-8 bg-background border border-input rounded-lg text-xs font-medium text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
              />
              {searchIngredient && (
                <button
                  type="button"
                  onClick={() => setSearchIngredient('')}
                  aria-label="Xóa tìm kiếm nguyên liệu"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer"
                >
                  <FontAwesomeIcon icon={faXmark} className="text-xs" />
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2 max-h-60 overflow-y-auto custom-scrollbar pr-1">
            {filteredAvailableIngredients.map((ing: any) => {
              const isAllergic = allergicIngredientIds.includes(ing.id);
              return (
                <button
                  key={ing.id}
                  type="button"
                  onClick={() => handleToggleAllergy(ing.id, ing.name)}
                  aria-pressed={isAllergic}
                  className={`flex items-center gap-2.5 px-3 py-2.5 rounded-lg border text-xs transition-colors text-left cursor-pointer ${
                    isAllergic
                      ? 'bg-amber-500/10 border-amber-500/50 text-foreground font-semibold'
                      : 'bg-background border-border hover:border-foreground/30 text-foreground/90 font-medium'
                  }`}
                >
                  <span
                    className={`size-4 rounded border flex items-center justify-center shrink-0 transition-colors ${
                      isAllergic
                        ? 'bg-amber-500 border-amber-500 text-stone-950'
                        : 'border-input bg-card'
                    }`}
                  >
                    {isAllergic && <FontAwesomeIcon icon={faCheck} className="text-[9px]" />}
                  </span>
                  <span className="truncate">{ing.name}</span>
                </button>
              );
            })}
            {filteredAvailableIngredients.length === 0 && (
              <div className="col-span-full py-4 text-center space-y-2.5">
                <p className="text-xs text-muted-foreground">
                  Chưa có “{searchIngredient.trim()}” trong danh mục gợi ý sẵn.
                </p>
                {searchIngredient.trim().length >= 2 && (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={addingCustomAllergy}
                    onClick={handleAddCustomAllergy}
                    className="h-8 text-xs gap-1.5 border-amber-500/40 text-amber-600 dark:text-amber-400 hover:bg-amber-500/10 cursor-pointer"
                  >
                    <FontAwesomeIcon icon={faPlus} className="text-[10px]" />
                    <span>
                      {addingCustomAllergy
                        ? 'Đang thêm...'
                        : `Thêm “${searchIngredient.trim()}” vào danh sách chặn dị ứng`}
                    </span>
                  </Button>
                )}
              </div>
            )}
          </div>

          {searchIngredient.trim().length >= 2 &&
            filteredAvailableIngredients.length > 0 &&
            !hasExactMatchInCatalog && (
              <div className="flex justify-end pt-1">
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  disabled={addingCustomAllergy}
                  onClick={handleAddCustomAllergy}
                  className="h-7 px-2.5 text-xs gap-1.5 text-amber-600 dark:text-amber-400 hover:bg-amber-500/10 cursor-pointer"
                >
                  <FontAwesomeIcon icon={faPlus} className="text-[10px]" />
                  <span>
                    {addingCustomAllergy
                      ? 'Đang thêm...'
                      : `Chặn riêng “${searchIngredient.trim()}”`}
                  </span>
                </Button>
              </div>
            )}
        </div>
      </section>

      {/* ================= 2. MÓN ĂN YÊU THÍCH ================= */}
      <section className="bg-card p-5 sm:p-6 rounded-xl border border-border space-y-4">
        <div className="flex items-end justify-between gap-2 border-b border-border pb-3.5">
          <div className="space-y-0.5">
            <h3 className="font-heading text-xl font-semibold text-foreground">
              Món ăn <span className="text-primary">yêu thích</span>
            </h3>
            <p className="text-xs text-muted-foreground">
              Những công thức bạn đã thả tim để xem lại bất cứ lúc nào.
            </p>
          </div>
          <span className="text-xs font-semibold text-muted-foreground tabular-nums shrink-0">
            {favourites.length} món
          </span>
        </div>

        {favourites.length === 0 ? (
          <div className="text-center py-8 px-4 rounded-xl bg-muted/30 border border-dashed border-border space-y-2.5">
            <p className="text-xs text-muted-foreground">
              Bạn chưa lưu món ăn yêu thích nào. Hãy khám phá thực đơn và thả tim món hợp khẩu vị!
            </p>
            <Link
              href="/tai-nguyen"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:text-primary/80"
            >
              <span>Khám phá kho món ăn</span>
              <FontAwesomeIcon icon={faArrowRight} className="text-[10px]" />
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {favourites.map((dish: any) => (
              <div
                key={dish.id}
                className="group flex items-center gap-3.5 p-3 rounded-xl border border-border bg-background hover:border-foreground/25 transition-colors"
              >
                <Link href={`/mon-an/${dish.slug}`} className="size-15 rounded-lg overflow-hidden border border-border bg-muted shrink-0 block">
                  <img
                    src={
                      dish.image_url ||
                      'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=200&q=80'
                    }
                    alt={dish.title}
                    className="size-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                </Link>
                <div className="flex-1 min-w-0 space-y-1">
                  <Link href={`/mon-an/${dish.slug}`} className="block">
                    <h4 className="font-heading text-sm sm:text-[15px] font-semibold text-foreground group-hover:text-primary transition-colors line-clamp-1">
                      {dish.title}
                    </h4>
                  </Link>
                  <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground tabular-nums">
                    <FontAwesomeIcon icon={faFire} className="text-[10px] text-amber-500" />
                    <span>{dish.total_calo > 0 ? `${Math.round(dish.total_calo)} kcal` : 'Thiếu dữ liệu'}</span>
                  </span>
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  onClick={() => handleRemoveDishInteraction(dish.id, 'FAVOURITE')}
                  className="size-8 rounded-lg text-muted-foreground hover:text-destructive hover:bg-destructive/10 shrink-0 cursor-pointer"
                  title="Bỏ yêu thích"
                  aria-label={`Bỏ yêu thích ${dish.title}`}
                >
                  <FontAwesomeIcon icon={faXmark} className="text-xs" />
                </Button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* ================= 3. MÓN ĂN ĐÃ ẨN (SEGMENTED) ================= */}
      <section className="bg-card p-5 sm:p-6 rounded-xl border border-border space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-border pb-3.5">
          <div className="space-y-0.5">
            <h3 className="font-heading text-xl font-semibold text-foreground">
              Món ăn <span className="text-primary">đã ẩn</span>
            </h3>
            <p className="text-xs text-muted-foreground">
              Các món không xuất hiện trong gợi ý của bạn. Nhấn khôi phục nếu muốn xem lại.
            </p>
          </div>

          {/* Clean Segmented Toggle */}
          <div className="inline-flex items-center p-1 rounded-lg bg-muted/70 border border-border shrink-0 self-start sm:self-auto">
            <button
              type="button"
              onClick={() => setHiddenSubTab('dislikes')}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer inline-flex items-center gap-1.5 tabular-nums ${
                hiddenSubTab === 'dislikes'
                  ? 'bg-card text-foreground shadow-2xs border border-border/70'
                  : 'text-muted-foreground hover:text-foreground border border-transparent'
              }`}
            >
              <FontAwesomeIcon icon={faThumbsDown} className="text-[10px] text-sky-500" />
              <span>Không thích ({dislikes.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setHiddenSubTab('allergic')}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer inline-flex items-center gap-1.5 tabular-nums ${
                hiddenSubTab === 'allergic'
                  ? 'bg-card text-foreground shadow-2xs border border-border/70'
                  : 'text-muted-foreground hover:text-foreground border border-transparent'
              }`}
            >
              <FontAwesomeIcon icon={faTriangleExclamation} className="text-[10px] text-amber-500" />
              <span>Dị ứng ({allergicDishes.length})</span>
            </button>
          </div>
        </div>

        {activeHiddenList.length === 0 ? (
          <p className="text-xs text-muted-foreground py-4 text-center">
            {hiddenSubTab === 'dislikes'
              ? 'Bạn chưa đánh dấu không thích món ăn nào.'
              : 'Bạn chưa đánh dấu dị ứng riêng cho món ăn nào.'}
          </p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {activeHiddenList.map((d: any) => (
              <div
                key={d.id}
                className={`flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl border text-xs ${
                  hiddenSubTab === 'allergic'
                    ? 'border-amber-500/30 bg-amber-500/[0.05]'
                    : 'border-border bg-background'
                }`}
              >
                <span className="font-medium text-foreground truncate">{d.title}</span>
                <Button
                  type="button"
                  variant="outline"
                  size="xs"
                  onClick={() =>
                    handleRemoveDishInteraction(
                      d.id,
                      hiddenSubTab === 'allergic' ? 'ALLERGY' : 'DISLIKE'
                    )
                  }
                  className="rounded-lg shrink-0 text-xs font-semibold border-border hover:border-foreground/30 cursor-pointer gap-1.5"
                >
                  <FontAwesomeIcon icon={faRotateLeft} className="text-[10px] text-primary" />
                  <span>Khôi phục</span>
                </Button>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
