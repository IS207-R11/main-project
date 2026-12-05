'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { toast } from '@/components/ui/toast';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faHeart as faHeartSolid,
  faThumbsDown,
  faTriangleExclamation,
  faArrowRight,
  faFire,
  faClock,
  faUsers,
  faGaugeSimple,
} from '@fortawesome/free-solid-svg-icons';
import { faHeart as faHeartRegular } from '@fortawesome/free-regular-svg-icons';
import { AllergyActionModal } from './AllergyActionModal';
import { systemDishesApi } from '@/api';
import { useAuth } from '@/context/AuthContext';
import { formatDurationMinutes, parseServingsCount } from '@/lib/dishNutrition';

export interface MonNgonDish {
  id: number;
  title: string;
  slug: string;
  image_url: string | null;
  instructions: string;
  total_calo: number;
  cook_time_minutes?: number | null;
  favourite_count: number;
  source_url?: string | null;
  is_favourited?: boolean;
  is_disliked?: boolean;
  is_allergic?: boolean;
  ingredients?: { ingredient_id?: number | null; name: string }[];
  parsed_instructions?: {
    prep_time?: string;
    cook_time?: string;
    servings?: number | string;
    difficulty?: string;
    description?: string;
  };
}

interface MonNgonCardProps {
  dish: MonNgonDish;
  onInteractionChange?: () => void;
  onDismiss?: (dishId: number) => void;
}

export const MonNgonCard: React.FC<MonNgonCardProps> = ({ dish, onInteractionChange, onDismiss }) => {
  const { isAuthenticated, openAuthModal } = useAuth();
  const [isFavourited, setIsFavourited] = useState<boolean>(!!dish.is_favourited);
  const [favCount, setFavCount] = useState<number>(dish.favourite_count || 0);
  const [allergyModalOpen, setAllergyModalOpen] = useState(false);
  const [isDisliked] = useState<boolean>(!!dish.is_disliked);
  const [isDismissed, setIsDismissed] = useState<boolean>(false);

  const parsed = dish.parsed_instructions || {};
  const parsedServings = parseServingsCount(parsed.servings);
  const servings = parsedServings ? `${parsedServings} người` : 'Chưa cập nhật';
  const rawCookMatch = String(parsed.cook_time || '').match(/(\d+)/);
  const rawCookMin = rawCookMatch ? parseInt(rawCookMatch[1], 10) : 0;
  const effectiveCookMin =
    dish.cook_time_minutes && Number(dish.cook_time_minutes) > 0
      ? Number(dish.cook_time_minutes)
      : rawCookMin > 0
      ? rawCookMin
      : null;
  const cookTime = formatDurationMinutes(effectiveCookMin) || 'Chưa cập nhật';
  const difficulty = parsed.difficulty || 'Chưa cập nhật';

  const handleFavourite = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isAuthenticated) {
      toast.info('Đăng nhập để lưu món yêu thích nhé!');
      openAuthModal('login');
      return;
    }

    const nextState = !isFavourited;
    setIsFavourited(nextState);
    setFavCount((c) => (nextState ? c + 1 : Math.max(0, c - 1)));

    try {
      const data = await systemDishesApi.toggleInteraction(dish.id, 'FAVOURITE');
      setIsFavourited(data.active);
      onInteractionChange?.();
    } catch (err) {
      setIsFavourited(!nextState);
      setFavCount((c) => (nextState ? c - 1 : c + 1));
      toast.error(err instanceof Error ? err.message : 'Lỗi kết nối khi cập nhật yêu thích.');
    }
  };

  const handleDislike = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isAuthenticated) {
      toast.info('Đăng nhập để AnGi ghi nhớ món bạn không thích nhé!');
      openAuthModal('login');
      return;
    }

    setIsDismissed(true);
    onDismiss?.(dish.id);

    try {
      await systemDishesApi.toggleInteraction(dish.id, 'DISLIKE');
    } catch (err) {
      setIsDismissed(false);
      toast.error(err instanceof Error ? err.message : 'Không thể lưu trạng thái không thích.');
    }
  };

  if (isDismissed) {
    return null;
  }

  const kcalText = dish.total_calo > 0 ? `${Math.round(dish.total_calo)} kcal` : 'Thiếu dữ liệu';

  return (
    <>
      <article className="group relative flex flex-col bg-card rounded-xl border border-border overflow-hidden transition-all duration-200 hover:-translate-y-0.5 hover:border-foreground/20">
        {/* Clean Dish Photograph — zero badge clutter over food */}
        <div className="relative aspect-[4/3] w-full overflow-hidden bg-muted">
          <Link href={`/mon-an/${dish.slug}`} className="block h-full w-full">
            <img
              src={dish.image_url || 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=600&q=80'}
              alt={dish.title}
              className="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]"
              loading="lazy"
            />
          </Link>

          {/* Kcal pill cleanly tucked at bottom-left of photo */}
          <div className="absolute bottom-2.5 left-2.5 pointer-events-none">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#141210]/85 backdrop-blur-sm border border-white/10 text-amber-300 text-xs font-semibold tabular-nums shadow-xs">
              <FontAwesomeIcon icon={faFire} className="text-[11px] text-amber-400" />
              <span>{kcalText}</span>
            </span>
          </div>

          <button
            type="button"
            onClick={handleFavourite}
            aria-label={isFavourited ? `Bỏ yêu thích ${dish.title}` : `Lưu ${dish.title} vào yêu thích`}
            title={`Lưu vào món yêu thích (${favCount})`}
            className="absolute top-3 right-3 h-8 px-2.5 rounded-full bg-card/95 border border-border/80 inline-flex items-center gap-1.5 text-xs font-semibold tabular-nums shadow-xs hover:scale-105 active:scale-95 transition-all cursor-pointer"
          >
            <FontAwesomeIcon
              icon={isFavourited ? faHeartSolid : faHeartRegular}
              className={`text-xs transition-colors ${isFavourited ? 'text-primary' : 'text-muted-foreground hover:text-primary'}`}
            />
            {favCount > 0 && <span className="text-foreground/90">{favCount}</span>}
          </button>
        </div>

        {/* Content Body */}
        <div className="flex flex-1 flex-col p-4 justify-between gap-3.5">
          <div className="space-y-2.5">
            <Link href={`/mon-an/${dish.slug}`} className="block">
              <h3 className="font-heading font-bold text-lg sm:text-[19px] text-foreground group-hover:text-primary transition-colors line-clamp-2 leading-snug">
                {dish.title}
              </h3>
            </Link>

            {/* Distinct colored icons with crisp neutral text */}
            <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1 text-xs tabular-nums text-foreground/90">
              <span className="inline-flex items-center gap-1.5 font-medium">
                <FontAwesomeIcon icon={faClock} className="text-[11px] text-amber-500" />
                <span>{cookTime}</span>
              </span>

              <span className="inline-flex items-center gap-1.5 font-medium">
                <FontAwesomeIcon icon={faUsers} className="text-[11px] text-sky-500" />
                <span>{servings}</span>
              </span>

              {difficulty !== 'Chưa cập nhật' && (
                <span className="inline-flex items-center gap-1.5 font-medium">
                  <FontAwesomeIcon icon={faGaugeSimple} className="text-[11px] text-emerald-500" />
                  <span>{difficulty}</span>
                </span>
              )}
            </div>
          </div>

          {/* Quiet Action Hairline */}
          <div className="pt-3 border-t border-border/80 flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handleDislike}
                aria-label="Không thích món này"
                className={`size-8 rounded-lg border flex items-center justify-center text-xs transition-colors cursor-pointer ${
                  isDisliked
                    ? 'bg-primary/10 border-primary/40 text-primary'
                    : 'border-border hover:bg-muted text-muted-foreground hover:text-foreground'
                }`}
                title="Không thích món này (Riêng tư)"
              >
                <FontAwesomeIcon icon={faThumbsDown} className="text-[11px]" />
              </button>

              <button
                type="button"
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setAllergyModalOpen(true);
                }}
                aria-label="Báo dị ứng món này"
                className={`size-8 rounded-lg border flex items-center justify-center text-xs transition-colors cursor-pointer ${
                  dish.is_allergic
                    ? 'bg-amber-500/10 border-amber-500/40 text-amber-600'
                    : 'border-border hover:bg-muted text-muted-foreground hover:text-amber-600'
                }`}
                title="Báo dị ứng món này (Riêng tư)"
              >
                <FontAwesomeIcon icon={faTriangleExclamation} className="text-[11px]" />
              </button>
            </div>

            <Link
              href={`/mon-an/${dish.slug}`}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:text-primary/80 editorial-link"
            >
              <span>Xem công thức</span>
              <FontAwesomeIcon
                icon={faArrowRight}
                className="text-[10px] transition-transform duration-150 group-hover:translate-x-0.5"
              />
            </Link>
          </div>
        </div>
      </article>

      <AllergyActionModal
        isOpen={allergyModalOpen}
        onClose={() => setAllergyModalOpen(false)}
        dish={dish}
        onConfirmSuccess={() => {
          setIsDismissed(true);
          onDismiss?.(dish.id);
        }}
      />
    </>
  );
};
