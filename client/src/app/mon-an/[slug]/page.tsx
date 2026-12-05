'use client';

import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { toast } from '@/components/ui/toast';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faHeart as faHeartSolid,
  faFire,
  faClock,
  faUsers,
  faUtensils,
  faThumbsDown,
  faTriangleExclamation,
  faCheck,
  faLightbulb,
  faBowlRice,
  faArrowLeft,
  faShareNodes,
  faAppleWhole,
  faShieldHeart,
  faPlay,
  faPersonWalking,
  faPersonRunning,
  faBicycle,
  faCalculator,
  faPrint,
  faKitchenSet,
  faListCheck,
  faCircleInfo,
} from '@fortawesome/free-solid-svg-icons';
import { faHeart as faHeartRegular } from '@fortawesome/free-regular-svg-icons';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';

// Helper to parse preparation text into structured bullet sentences
function parsePreparationText(text: string) {
  if (!text) return { intro: '', bullets: [] as string[] };

  const rawLines = text
    .split(/\r?\n+/)
    .map((l) => l.trim())
    .filter(Boolean);

  let intro = '';
  const bullets: string[] = [];

  for (let i = 0; i < rawLines.length; i++) {
    const line = rawLines[i];
    // Check if the first line is an introductory sentence ending with ':'
    if (
      i === 0 &&
      line.endsWith(':') &&
      (line.toLowerCase().includes('sơ chế') ||
        line.toLowerCase().includes('tham khảo') ||
        line.toLowerCase().includes('chuẩn bị') ||
        line.toLowerCase().includes('nguyên liệu'))
    ) {
      intro = line;
      continue;
    }

    const clean = line.replace(/^[-*•–—\s]+/, '').trim();
    if (!clean) continue;

    // Split sentences inside each paragraph/line by sentence ends (. ! ?) followed by uppercase/digit
    const sentences = clean
      .split(/(?<=[.!?])\s+(?=[A-ZÀÁẢÃẠĂẮẰẲẴẶÂẤẦẨẪẬĐÈÉẺẼẸÊẾỀỂỄỆÌÍỈĨỊÒÓỎÕỌÔỐỒỔỖỘƠỚỜỞỠỢÙÚỦŨỤƯỨỪỬỮỰỲÝỶỸỴ\d])/)
      .map((s) => s.trim())
      .filter(Boolean);

    if (sentences.length > 0) {
      bullets.push(...sentences);
    } else {
      bullets.push(clean);
    }
  }

  return { intro, bullets };
}
import { AllergyActionModal } from '@/components/food/AllergyActionModal';
import { useAuth } from '@/context/AuthContext';
import { systemDishesApi } from '@/api';
import { formatDurationMinutes, parseServingsCount } from '@/lib/dishNutrition';

export default function DishDetailPage() {
  const params = useParams();
  const slug = params?.slug as string;
  const { isAuthenticated, openAuthModal } = useAuth();

  const [dish, setDish] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [isFavourited, setIsFavourited] = useState(false);
  const [favCount, setFavCount] = useState(0);
  const [isDisliked, setIsDisliked] = useState(false);
  const [allergyModalOpen, setAllergyModalOpen] = useState(false);
  const [checkedIngredients, setCheckedIngredients] = useState<Record<number, boolean>>({});
  const [showVideo, setShowVideo] = useState(false);

  const fetchDish = async () => {
    setLoading(true);
    try {
      const data = await systemDishesApi.get(slug);
      setDish(data.data);
      setIsFavourited(!!data.data.is_favourited);
      setFavCount(data.data.favourite_count || 0);
      setIsDisliked(!!data.data.is_disliked);
    } catch (err) {
      console.error(err);
      setDish(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (slug) fetchDish();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slug, isAuthenticated]);

  const requireLogin = (message: string): boolean => {
    if (isAuthenticated) return true;
    toast.info(message);
    openAuthModal('login');
    return false;
  };

  const toggleCheck = (idx: number) => {
    setCheckedIngredients((prev) => ({ ...prev, [idx]: !prev[idx] }));
  };

  const handleFavourite = async () => {
    if (!requireLogin('Đăng nhập để lưu món yêu thích nhé!')) return;
    const nextState = !isFavourited;
    setIsFavourited(nextState);
    setFavCount((c) => (nextState ? c + 1 : Math.max(0, c - 1)));

    try {
      const data = await systemDishesApi.toggleInteraction(dish.id, 'FAVOURITE');
      setIsFavourited(data.active);
    } catch (err) {
      setIsFavourited(!nextState);
      setFavCount((c) => (nextState ? c - 1 : c + 1));
      toast.error(err instanceof Error ? err.message : 'Lỗi kết nối.');
    }
  };

  const handleDislike = async () => {
    if (!requireLogin('Đăng nhập để AnGi ghi nhớ khẩu vị của bạn nhé!')) return;
    try {
      const data = await systemDishesApi.toggleInteraction(dish.id, 'DISLIKE');
      setIsDisliked(data.active);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Lỗi kết nối.');
    }
  };

  // Extract YouTube ID if video_url is present
  const youtubeEmbedUrl = useMemo(() => {
    const rawUrl = dish?.parsed_instructions?.video_url;
    if (!rawUrl) return null;
    const match = rawUrl.match(/(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=))([\w-]{11})/);
    return match ? `https://www.youtube.com/embed/${match[1]}?autoplay=1` : null;
  }, [dish]);

  if (loading) {
    return (
      <div className="container mx-auto max-w-4xl px-4 py-10 space-y-6">
        <Skeleton className="h-6 w-32 rounded-lg" />
        <Skeleton className="h-12 w-3/4 rounded-xl" />
        <Skeleton className="h-96 w-full rounded-3xl" />
        <Skeleton className="h-48 w-full rounded-3xl" />
      </div>
    );
  }

  if (!dish) {
    return (
      <div className="container mx-auto max-w-4xl px-4 py-20 text-center space-y-4">
        <h2 className="text-2xl font-bold">Không tìm thấy món ăn</h2>
        <Link href="/">
          <Button variant="outline" className="rounded-xl">
            <FontAwesomeIcon icon={faArrowLeft} className="mr-2" /> Quay về trang chủ
          </Button>
        </Link>
      </div>
    );
  }

  const parsed = dish.parsed_instructions || {};
  const servingsCount = parseServingsCount(parsed.servings);
  const servingsLabel = servingsCount ? `${servingsCount} người` : 'Chưa cập nhật';
  const timeBreakdown = dish.time_breakdown || {};
  const cookMinutes =
    dish.cook_time_minutes && Number(dish.cook_time_minutes) > 0
      ? Number(dish.cook_time_minutes)
      : timeBreakdown.cook_time_minutes || null;
  const cookTime = formatDurationMinutes(cookMinutes) || 'Chưa cập nhật';
  const waitTime = formatDurationMinutes(timeBreakdown.wait_time_minutes);
  const totalTime = formatDurationMinutes(timeBreakdown.total_time_minutes);
  const difficulty = parsed.difficulty || 'Chưa cập nhật';
  const totalCalo = Math.round(parseFloat(dish.total_calo) || 0);
  const caloPerServing = servingsCount ? Math.round(totalCalo / servingsCount) : null;
  const macroBaseCalo = caloPerServing ?? totalCalo;

  // Macro estimates (based on standard Vietnamese dietary distribution: 25% Protein, 28% Fat, 47% Carbs)
  const proteinGrams = Math.round((macroBaseCalo * 0.25) / 4);
  const fatGrams = Math.round((macroBaseCalo * 0.28) / 9);
  const carbsGrams = Math.round((macroBaseCalo * 0.47) / 4);
  const fiberGrams = Math.round(carbsGrams * 0.12) || 0;

  // Meal energy % based on standard 650 Kcal adult lunch/dinner
  const mealEnergyPercent = Math.min(100, Math.round((macroBaseCalo / 650) * 100));

  // Exercise burning estimates
  const walkMinutes = Math.round(macroBaseCalo / 4.5);
  const runMinutes = Math.round(macroBaseCalo / 9.5);
  const bikeMinutes = Math.round(macroBaseCalo / 7.2);

  // Unify Ingredients
  const ingredientsList: { name: string; amount: string; detail?: string }[] = [];
  if (Array.isArray(dish.ingredients) && dish.ingredients.length > 0) {
    dish.ingredients.forEach((ing: any) => {
      ingredientsList.push({
        name: ing.name,
        amount: ing.quantity_display || `${ing.weight_in_grams}g`,
      });
    });
  } else if (Array.isArray(parsed.ingredients) && parsed.ingredients.length > 0) {
    parsed.ingredients.forEach((line: string) => {
      const parts = line.split(/[\t:]+/).map((p) => p.trim()).filter(Boolean);
      if (parts.length >= 2) {
        ingredientsList.push({
          name: parts[0],
          amount: parts[1],
          detail: parts.slice(2).join(' '),
        });
      } else {
        ingredientsList.push({
          name: line.trim(),
          amount: '',
        });
      }
    });
  }

  // Unify Preparation
  const preparationText: string = parsed.preparation || parsed.so_che || '';
  const { intro: prepIntro, bullets: preparationBullets } = parsePreparationText(preparationText);

  // Unify Steps
  const rawSteps = parsed.steps || parsed.thuc_hien || [];
  const stepsList: { step: number; title: string; content: string }[] = [];
  if (Array.isArray(rawSteps)) {
    rawSteps.forEach((st: any, i: number) => {
      if (typeof st === 'string') {
        const colonIdx = st.indexOf(':');
        if (colonIdx > 0 && colonIdx < 30) {
          stepsList.push({
            step: i + 1,
            title: st.slice(0, colonIdx).trim(),
            content: st.slice(colonIdx + 1).trim(),
          });
        } else {
          stepsList.push({
            step: i + 1,
            title: `Bước ${i + 1}`,
            content: st.trim(),
          });
        }
      } else if (typeof st === 'object' && st !== null) {
        stepsList.push({
          step: st.step || i + 1,
          title: st.title || `Bước ${i + 1}`,
          content: st.content || st.text || '',
        });
      }
    });
  }

  // Unify Serving
  const servingText: string = parsed.serving || parsed.cach_dung || '';

  // Unify Chef Tips
  const tipsText: string = parsed.tips || parsed.mach_nho || parsed.expert_tip || '';

  return (
    <div className="min-h-screen pb-28">
      {/* Breadcrumb Navigation */}
      <div className="border-b border-border/80 bg-card/75 backdrop-blur-md sticky top-16 z-30">
        <div className="container mx-auto max-w-4xl px-4 py-2.5 sm:py-3 flex items-center justify-between gap-2 text-xs text-muted-foreground font-medium">
          <div className="flex items-center gap-1.5 sm:gap-2 min-w-0 overflow-hidden">
            <Link href="/" className="hover:text-primary transition-colors shrink-0">
              Trang Chủ
            </Link>
            <span className="shrink-0">/</span>
            <Link href="/tai-nguyen" className="hover:text-primary transition-colors shrink-0">
              Món Ăn
            </Link>
            <span className="shrink-0">/</span>
            <span className="text-foreground font-bold truncate">{dish.title}</span>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                navigator.clipboard?.writeText(window.location.href);
                toast.success('Đã sao chép liên kết công thức!');
              }}
              className="h-8 text-xs gap-1.5 rounded-lg hover:bg-muted"
            >
              <FontAwesomeIcon icon={faShareNodes} className="text-xs" />
              <span className="hidden sm:inline">Chia sẻ</span>
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => window.print()}
              className="h-8 text-xs gap-1.5 rounded-lg hover:bg-muted hidden sm:inline-flex"
            >
              <FontAwesomeIcon icon={faPrint} className="text-xs" />
              <span>In</span>
            </Button>
          </div>
        </div>
      </div>

      <div className="container mx-auto max-w-4xl px-4 sm:px-6 pt-8 space-y-8">
        {/* ================= 1. EDITORIAL HEADER & CLEAN METADATA ================= */}
        <header className="space-y-5">
          <p className="text-xs font-semibold text-primary">
            Công thức chuẩn hóa · Món Ngon Mỗi Ngày
          </p>

          <h1 className="font-heading text-2xl sm:text-4xl lg:text-5xl font-semibold tracking-tight text-foreground leading-[1.18] sm:leading-[1.15]">
            {dish.title}
          </h1>

          {/* Structured 4-Column Editorial Recipe Spec Bar — Scannable at a Glance */}
          <div className="grid grid-cols-2 sm:grid-cols-4 rounded-xl bg-card border border-border overflow-hidden tabular-nums">
            {/* 1. Khẩu phần */}
            <div className="p-3.5 sm:p-4 space-y-1 border-b border-r sm:border-b-0 border-border">
              <div className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                <FontAwesomeIcon icon={faUsers} className="text-sky-500 text-xs" />
                <span>Khẩu phần</span>
              </div>
              <p className="font-heading text-lg sm:text-xl font-semibold text-foreground leading-tight">
                {servingsLabel}
              </p>
              <p className="text-[11px] text-muted-foreground">
                Định lượng công thức
              </p>
            </div>

            {/* 2. Thời gian (gộp Tổng / Nấu / Ướp chờ gọn 1 ô) */}
            <div className="p-3.5 sm:p-4 space-y-1 border-b sm:border-b-0 sm:border-r border-border">
              <div className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                <FontAwesomeIcon icon={faClock} className="text-amber-500 text-xs" />
                <span>Thời gian</span>
              </div>
              <p className="font-heading text-lg sm:text-xl font-semibold text-foreground leading-tight">
                {waitTime && totalTime ? totalTime : cookTime}
              </p>
              <p className="text-[11px] text-muted-foreground">
                {waitTime ? `Nấu ${cookTime} · Chờ ${waitTime}` : 'Thời gian chế biến'}
              </p>
            </div>

            {/* 3. Độ khó */}
            <div className="p-3.5 sm:p-4 space-y-1 border-r border-border">
              <div className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                <span className="size-2 rounded-full bg-emerald-500 shrink-0" />
                <span>Độ khó</span>
              </div>
              <p className="font-heading text-lg sm:text-xl font-semibold text-foreground leading-tight">
                {difficulty}
              </p>
              <p className="text-[11px] text-muted-foreground">
                Mức độ thực hiện
              </p>
            </div>

            {/* 4. Năng lượng (gộp Tổng calo + 1 phần gọn 1 ô) */}
            <div className="p-3.5 sm:p-4 space-y-1">
              <div className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                <FontAwesomeIcon icon={faFire} className="text-rose-500 text-xs" />
                <span>Năng lượng</span>
              </div>
              <p className="font-heading text-lg sm:text-xl font-semibold text-primary leading-tight">
                {totalCalo > 0 ? `${totalCalo} kcal` : 'Chưa cập nhật'}
              </p>
              <p className="text-[11px] text-muted-foreground">
                {caloPerServing !== null ? `1 phần: ${caloPerServing} kcal` : 'Tổng năng lượng món'}
              </p>
            </div>
          </div>
        </header>

        {/* ================= 2. HERO IMAGE / VIDEO & ACTIONS ================= */}
        <div className="space-y-4">
          <div className="relative aspect-video w-full rounded-2xl overflow-hidden bg-muted border border-border">
            {showVideo && youtubeEmbedUrl ? (
              <iframe
                src={youtubeEmbedUrl}
                title={dish.title}
                className="w-full h-full border-0"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            ) : (
              <img
                src={dish.image_url || 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=1200&q=80'}
                alt={dish.title}
                className="h-full w-full object-cover"
              />
            )}

            {youtubeEmbedUrl && (
              <button
                type="button"
                onClick={() => setShowVideo(!showVideo)}
                className="absolute bottom-3 right-3 sm:bottom-4 sm:right-4 bg-[#141210]/85 hover:bg-[#141210] text-white px-3 sm:px-4 h-9 sm:h-10 rounded-lg backdrop-blur-sm border border-white/15 text-xs font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer"
              >
                <FontAwesomeIcon icon={faPlay} className="text-primary text-xs" />
                <span>{showVideo ? 'Xem ảnh món ăn' : 'Xem video hướng dẫn'}</span>
              </button>
            )}
          </div>

          {/* Action Row: Favourite, Dislike, Allergy */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3 p-3.5 sm:p-4 bg-card rounded-xl border border-border">
            <Button
              onClick={handleFavourite}
              className="w-full sm:w-auto gap-2 font-semibold text-xs sm:text-sm bg-primary hover:bg-primary/90 text-primary-foreground cursor-pointer tabular-nums"
            >
              <FontAwesomeIcon icon={isFavourited ? faHeartSolid : faHeartRegular} />
              <span>{isFavourited ? 'Đã lưu công thức' : 'Lưu công thức'}</span>
              <span className="ml-1 px-2 py-0.5 rounded-md bg-white/15 text-xs">
                {favCount}
              </span>
            </Button>

            <div className="grid grid-cols-2 sm:flex items-center gap-2 w-full sm:w-auto">
              <Button
                variant="outline"
                size="sm"
                onClick={handleDislike}
                className={`text-xs font-semibold gap-1.5 w-full sm:w-auto ${
                  isDisliked ? 'bg-destructive/10 border-destructive/40 text-destructive' : ''
                }`}
                title="Ẩn món này khỏi danh sách gợi ý của bạn"
              >
                <FontAwesomeIcon icon={faThumbsDown} className="text-xs" />
                <span>{isDisliked ? 'Đã không thích' : 'Không thích'}</span>
              </Button>

              <Button
                variant="outline"
                size="sm"
                onClick={() => requireLogin('Đăng nhập để lưu hồ sơ dị ứng nhé!') && setAllergyModalOpen(true)}
                className={`text-xs font-semibold gap-1.5 w-full sm:w-auto ${
                  dish.is_allergic ? 'bg-amber-500/10 border-amber-500/40 text-amber-600 dark:text-amber-400' : ''
                }`}
                title="Báo dị ứng để tự động loại trừ mọi món tương tự"
              >
                <FontAwesomeIcon icon={faTriangleExclamation} className="text-xs text-amber-500" />
                <span>Báo dị ứng</span>
              </Button>
            </div>
          </div>
        </div>

        {/* ================= 3. MÔ TẢ (DESCRIPTION) ================= */}
        {parsed.description && (
          <section className="bg-card p-5 sm:p-7 rounded-2xl border border-border space-y-3">
            <h2 className="font-heading text-lg font-semibold text-foreground">
              Mô tả <span className="text-primary">hương vị</span>
            </h2>
            <div className="text-sm sm:text-base text-muted-foreground leading-relaxed whitespace-pre-line border-l-2 border-primary pl-4 py-0.5 italic">
              {parsed.description}
            </div>
          </section>
        )}

        {/* ================= 4. NGUYÊN LIỆU (INGREDIENTS CHECKLIST) ================= */}
        <section className="bg-card p-5 sm:p-8 rounded-2xl border border-border space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between border-b border-border pb-4 gap-2">
            <div>
              <h2 className="font-heading text-xl sm:text-2xl font-semibold text-foreground">
                Nguyên liệu <span className="text-primary">chuẩn bị</span>
              </h2>
              <p className="text-xs text-muted-foreground mt-1">
                Định lượng cho khẩu phần <strong className="text-foreground">{servingsLabel}</strong> · Chạm vào từng dòng để đánh dấu đã mua
              </p>
            </div>
            <div className="inline-flex items-center gap-2 text-xs text-muted-foreground shrink-0">
              <FontAwesomeIcon icon={faCircleInfo} className="text-amber-500" />
              <span>
                <strong className="text-foreground">M</strong>: muỗng canh (~15ml) · <strong className="text-foreground">m</strong>: muỗng cafe (~5ml)
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {ingredientsList.map((ing, idx) => {
              const isChecked = !!checkedIngredients[idx];
              const isBigSpoon = Boolean(
                ing.amount &&
                (ing.amount.endsWith('M') || (ing.amount.includes('M') && !ing.amount.includes('m')))
              );
              const isSmallSpoon = Boolean(
                ing.amount &&
                (ing.amount.endsWith('m') || (ing.amount.includes('m') && !ing.amount.includes('ml') && !ing.amount.includes('muỗng')))
              );

              return (
                <div
                  key={idx}
                  onClick={() => toggleCheck(idx)}
                  className={`flex items-center justify-between px-3.5 py-3 rounded-xl border transition-colors cursor-pointer select-none ${
                    isChecked
                      ? 'bg-muted/35 border-border/60 text-muted-foreground line-through'
                      : 'bg-background border-border hover:border-foreground/30 text-foreground font-medium'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`size-5 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
                        isChecked ? 'bg-primary border-primary text-primary-foreground' : 'border-input bg-card'
                      }`}
                    >
                      {isChecked && <FontAwesomeIcon icon={faCheck} className="text-[10px]" />}
                    </div>
                    <span className="text-sm leading-snug">{ing.name}</span>
                  </div>
                  {ing.amount && (
                    <span
                      className={`text-xs font-semibold shrink-0 ml-3 tabular-nums ${
                        isBigSpoon
                          ? 'text-primary'
                          : isSmallSpoon
                          ? 'text-amber-600 dark:text-amber-400'
                          : 'text-muted-foreground'
                      }`}
                      title={
                        isBigSpoon
                          ? `${ing.amount}: M là muỗng canh (~15ml)`
                          : isSmallSpoon
                          ? `${ing.amount}: m là muỗng cafe (~5ml)`
                          : ing.amount
                      }
                    >
                      {ing.amount}
                    </span>
                  )}
                </div>
              );
            })}
          </div>

          {Array.isArray(dish.side_notes) && dish.side_notes.length > 0 && (
            <div className="pt-2 space-y-2">
              {dish.side_notes.map((note: { label: string; content: string }, i: number) => (
                <div
                  key={i}
                  className="border-l-2 border-primary/60 pl-3.5 py-1 text-xs space-x-1.5"
                >
                  <span className="font-semibold text-foreground">{note.label}:</span>
                  <span className="text-muted-foreground leading-relaxed">{note.content}</span>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* ================= 5. SƠ CHẾ (PREPARATION) ================= */}
        {(preparationBullets.length > 0 || preparationText) && (
          <section className="bg-card p-5 sm:p-8 rounded-2xl border border-border space-y-4">
            <div className="border-b border-border pb-3.5 flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-heading text-xl sm:text-2xl font-semibold text-foreground">
                Sơ chế & <span className="text-primary">ướp gia vị</span>
              </h2>
              {preparationBullets.length > 0 && (
                <span className="text-xs font-medium text-muted-foreground tabular-nums">
                  {preparationBullets.length} bước sơ chế
                </span>
              )}
            </div>

            {prepIntro && (
              <p className="text-sm italic text-muted-foreground border-l-2 border-border pl-3.5 py-0.5">
                {prepIntro}
              </p>
            )}

            {preparationBullets.length > 0 ? (
              <ul className="space-y-3">
                {preparationBullets.map((bullet, idx) => {
                  const colonIdx = bullet.indexOf(':');
                  const hasLabel =
                    colonIdx > 0 && colonIdx <= 35 && !bullet.slice(0, colonIdx).includes('http');
                  const label = hasLabel ? bullet.slice(0, colonIdx + 1) : '';
                  const body = hasLabel ? bullet.slice(colonIdx + 1).trim() : bullet;

                  return (
                    <li
                      key={idx}
                      className="flex items-start gap-3 text-sm sm:text-base text-foreground/90 leading-relaxed"
                    >
                      <span className="text-primary font-semibold select-none shrink-0 mt-0.5">–</span>
                      <div className="flex-1">
                        {hasLabel ? (
                          <>
                            <strong className="font-semibold text-foreground mr-1.5">{label}</strong>
                            <span className="text-muted-foreground">{body}</span>
                          </>
                        ) : (
                          <span>{bullet}</span>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <div className="text-sm sm:text-base text-muted-foreground leading-relaxed whitespace-pre-line">
                {preparationText}
              </div>
            )}
          </section>
        )}

        {/* ================= 6. THỰC HIỆN (COOKING STEPS) ================= */}
        {stepsList.length > 0 && (
          <section className="bg-card p-5 sm:p-8 rounded-2xl border border-border space-y-6">
            <div className="border-b border-border pb-3.5">
              <h2 className="font-heading text-xl sm:text-2xl font-semibold text-foreground">
                Các bước <span className="text-primary">thực hiện</span>
              </h2>
            </div>

            <div className="space-y-6">
              {stepsList.map((st, idx) => (
                <div key={idx} className="flex gap-4 sm:gap-5 items-start pb-6 border-b border-border/70 last:border-b-0 last:pb-0">
                  <div className="size-9 rounded-lg bg-primary text-primary-foreground font-semibold text-sm flex items-center justify-center shrink-0 tabular-nums mt-0.5">
                    {st.step}
                  </div>
                  <div className="space-y-1.5 flex-1">
                    <h3 className="font-heading font-semibold text-base sm:text-lg text-foreground">
                      {st.title}
                    </h3>
                    <p className="text-sm sm:text-base text-muted-foreground leading-relaxed whitespace-pre-line">
                      {st.content}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* ================= 7. CÁCH DÙNG (SERVING SUGGESTION) ================= */}
        {servingText && (
          <section className="bg-card p-5 sm:p-8 rounded-2xl border border-border space-y-3.5">
            <div className="border-b border-border pb-3">
              <h2 className="font-heading text-xl sm:text-2xl font-semibold text-foreground">
                Cách dùng & <span className="text-primary">trình bày</span>
              </h2>
            </div>
            <div className="text-sm sm:text-base text-muted-foreground leading-relaxed whitespace-pre-line">
              {servingText}
            </div>
          </section>
        )}

        {/* ================= 8. MÁCH NHỎ TỪ ĐẦU BẾP ================= */}
        {tipsText && (
          <section className="bg-card p-5 sm:p-8 rounded-2xl border border-border border-l-4 border-l-amber-500 space-y-3">
            <div className="flex items-center gap-2 text-amber-600 dark:text-amber-400 font-semibold text-sm">
              <FontAwesomeIcon icon={faLightbulb} />
              <span>Mách nhỏ từ đầu bếp</span>
            </div>
            <p className="text-sm sm:text-base text-foreground/90 leading-relaxed whitespace-pre-line">
              {tipsText}
            </p>
          </section>
        )}

        {/* ================= 9. BẢNG PHÂN TÍCH DINH DƯỠNG ================= */}
        <section className="bg-card p-5 sm:p-8 rounded-2xl border border-border space-y-6">
          <div className="border-b border-border pb-4 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="space-y-1">
              <p className="text-xs font-semibold text-primary">Tiêu chuẩn Viện Dinh Dưỡng Quốc Gia</p>
              <h2 className="font-heading text-xl sm:text-2xl font-semibold text-foreground">
                Phân tích <span className="text-primary">dinh dưỡng & năng lượng</span>
              </h2>
            </div>

            <div className="flex items-center gap-4 text-xs tabular-nums shrink-0">
              <div>
                <span className="text-muted-foreground block">Tổng món</span>
                <strong className="text-base font-semibold text-foreground">{totalCalo} kcal</strong>
              </div>
              <div className="h-8 w-px bg-border" />
              <div>
                <span className="text-muted-foreground block">1 khẩu phần</span>
                <strong className="text-base font-semibold text-primary">
                  {caloPerServing !== null ? `${caloPerServing} kcal` : 'Chưa cập nhật'}
                </strong>
              </div>
            </div>
          </div>

          {/* Macro Breakdown 4 Cards — Clean Top Accent Bar */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5 tabular-nums">
            <div className="p-4 rounded-xl bg-background border border-border border-t-2 border-t-rose-500 space-y-1">
              <span className="text-xs font-medium text-muted-foreground">Chất đạm (Protein)</span>
              <p className="font-heading text-2xl font-semibold text-foreground">{proteinGrams}g</p>
              <span className="text-[11px] text-muted-foreground">~25% năng lượng</span>
            </div>

            <div className="p-4 rounded-xl bg-background border border-border border-t-2 border-t-amber-500 space-y-1">
              <span className="text-xs font-medium text-muted-foreground">Chất béo (Fat)</span>
              <p className="font-heading text-2xl font-semibold text-foreground">{fatGrams}g</p>
              <span className="text-[11px] text-muted-foreground">~28% năng lượng</span>
            </div>

            <div className="p-4 rounded-xl bg-background border border-border border-t-2 border-t-sky-500 space-y-1">
              <span className="text-xs font-medium text-muted-foreground">Tinh bột (Carbs)</span>
              <p className="font-heading text-2xl font-semibold text-foreground">{carbsGrams}g</p>
              <span className="text-[11px] text-muted-foreground">~47% năng lượng</span>
            </div>

            <div className="p-4 rounded-xl bg-background border border-border border-t-2 border-t-emerald-500 space-y-1">
              <span className="text-xs font-medium text-muted-foreground">Chất xơ (Fiber)</span>
              <p className="font-heading text-2xl font-semibold text-foreground">{fiberGrams}g</p>
              <span className="text-[11px] text-muted-foreground">Hỗ trợ tiêu hóa</span>
            </div>
          </div>

          {/* Energy Progress Bar for 1 meal */}
          <div className="p-4 rounded-xl bg-background border border-border space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-1.5 text-xs font-semibold text-foreground tabular-nums">
              <span>Tỷ lệ trên 1 bữa chính tiêu chuẩn (650 kcal)</span>
              <span className="text-primary">{mealEnergyPercent}%</span>
            </div>
            <div className="w-full h-2.5 rounded-full bg-muted overflow-hidden">
              <div
                className="h-full rounded-full bg-primary transition-all duration-500"
                style={{ width: `${mealEnergyPercent}%` }}
              />
            </div>
            <p className="text-xs text-muted-foreground leading-relaxed">
              {mealEnergyPercent <= 60
                ? 'Món ăn thanh nhẹ, ít calo, phù hợp cho chế độ ăn kiêng, eat clean hoặc giữ dáng.'
                : mealEnergyPercent <= 100
                ? 'Mức năng lượng cân bằng cho bữa ăn chính đầy đủ dưỡng chất.'
                : 'Món ăn năng lượng dồi dào, phù hợp cho người vận động nhiều hoặc bữa ăn sum họp.'}
            </p>
          </div>

          {/* Detailed Ingredient Nutrition Table */}
          {dish.ingredients && dish.ingredients.length > 0 && (
            <div className="space-y-3">
              <h3 className="text-xs font-semibold text-muted-foreground">
                Chi tiết năng lượng từng nguyên liệu
              </h3>
              <div className="overflow-x-auto rounded-xl border border-border">
                <table className="w-full min-w-[520px] text-xs text-left tabular-nums">
                  <thead>
                    <tr className="border-b border-border text-muted-foreground font-semibold bg-muted/50">
                      <th className="py-2.5 px-3.5">Nguyên liệu</th>
                      <th className="py-2.5 px-3 text-center whitespace-nowrap">Khối lượng</th>
                      <th className="py-2.5 px-3 text-center whitespace-nowrap">Thải bỏ</th>
                      <th className="py-2.5 px-3 text-center whitespace-nowrap">Calo / 100g</th>
                      <th className="py-2.5 px-3.5 text-right whitespace-nowrap">Năng lượng</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/60">
                    {dish.ingredients.map((ing: any, i: number) => {
                      const hasWeight =
                        ing.weight_in_grams !== null &&
                        ing.weight_in_grams !== undefined &&
                        !ing.is_missing_weight &&
                        Number.isFinite(Number(ing.weight_in_grams));
                      const w = hasWeight ? Number(ing.weight_in_grams) : null;
                      const r = Number.isFinite(Number(ing.refuse_rate)) ? Number(ing.refuse_rate) : 0;
                      const n = Number.isFinite(Number(ing.calo_per_100g)) ? Number(ing.calo_per_100g) : 0;
                      const itemCalo =
                        w !== null ? Math.round(w * (1.0 - r / 100.0) * (n / 100.0) * 10) / 10 : null;
                      return (
                        <tr key={i} className="hover:bg-muted/30 transition-colors">
                          <td className="py-2.5 px-3.5 font-medium text-foreground">{ing.name}</td>
                          <td className="py-2.5 px-3 text-center text-muted-foreground">
                            {w !== null ? `${w}g` : <span className="italic opacity-70">Thiếu dữ liệu</span>}
                          </td>
                          <td className="py-2.5 px-3 text-center text-muted-foreground">{r}%</td>
                          <td className="py-2.5 px-3 text-center text-muted-foreground">{n} kcal</td>
                          <td className="py-2.5 px-3.5 text-right font-semibold text-foreground">
                            {itemCalo !== null ? (
                              `${itemCalo} kcal`
                            ) : (
                              <span className="italic font-normal text-muted-foreground/70">Thiếu dữ liệu</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                  <tfoot>
                    <tr className="border-t border-border font-semibold bg-muted/40">
                      <td colSpan={4} className="py-3 px-3.5 text-right text-foreground">Tổng năng lượng món ăn</td>
                      <td className="py-3 px-3.5 text-right text-sm text-primary">{totalCalo} kcal</td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </div>
          )}

          {/* Activity Burning Estimates */}
          <div className="space-y-3">
            <h3 className="text-xs font-semibold text-muted-foreground">
              Ước tính vận động tiêu hao {caloPerServing !== null ? `1 khẩu phần (${caloPerServing} kcal)` : `cả món (${totalCalo} kcal)`}
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 tabular-nums">
              <div className="flex items-center gap-3 p-3.5 rounded-xl bg-background border border-border">
                <div className="size-10 rounded-lg bg-primary/10 text-primary flex items-center justify-center text-base shrink-0">
                  <FontAwesomeIcon icon={faPersonWalking} />
                </div>
                <div>
                  <span className="text-xs text-muted-foreground block">Đi bộ nhanh</span>
                  <strong className="text-sm font-semibold text-foreground">{walkMinutes} phút</strong>
                </div>
              </div>

              <div className="flex items-center gap-3 p-3.5 rounded-xl bg-background border border-border">
                <div className="size-10 rounded-lg bg-amber-500/10 text-amber-500 flex items-center justify-center text-base shrink-0">
                  <FontAwesomeIcon icon={faPersonRunning} />
                </div>
                <div>
                  <span className="text-xs text-muted-foreground block">Chạy bộ vừa</span>
                  <strong className="text-sm font-semibold text-foreground">{runMinutes} phút</strong>
                </div>
              </div>

              <div className="flex items-center gap-3 p-3.5 rounded-xl bg-background border border-border">
                <div className="size-10 rounded-lg bg-sky-500/10 text-sky-500 flex items-center justify-center text-base shrink-0">
                  <FontAwesomeIcon icon={faBicycle} />
                </div>
                <div>
                  <span className="text-xs text-muted-foreground block">Đạp xe</span>
                  <strong className="text-sm font-semibold text-foreground">{bikeMinutes} phút</strong>
                </div>
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* Allergy Modal */}
      <AllergyActionModal
        isOpen={allergyModalOpen}
        onClose={() => setAllergyModalOpen(false)}
        dish={dish ? { ...dish, ingredients: dish.allergy_ingredients || dish.ingredients } : null}
        onConfirmSuccess={() => fetchDish()}
      />
    </div>
  );
}
