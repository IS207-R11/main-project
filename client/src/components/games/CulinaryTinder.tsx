'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { toast } from '@/components/ui/toast';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faFire,
  faSliders,
  faRotateRight,
  faClock,
  faLeaf,
  faTag,
  faUtensils,
  faFilter,
} from '@fortawesome/free-solid-svg-icons';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { TinderCardStack } from '@/components/tinder/TinderCardStack';
import { GameSettingsDialog } from '@/components/home/GameSettingsDialog';
import { useTimeTheme } from '@/context/TimeThemeContext';
import { useAuth } from '@/context/AuthContext';
import { mapSystemDishToFoodItem } from '@/lib/foodAdapter';
import { miniGamesApi } from '@/api';
import type { FoodItem, DietaryFilter, PriceFilter, SessionFilter, MealSession } from '@/types/food';

export const CulinaryTinder: React.FC = () => {
  const { recommendedSession } = useTimeTheme();
  const { isAuthenticated } = useAuth();

  // Settings State
  const [session, setSession] = useState<SessionFilter>('auto');
  const [diet, setDiet] = useState<DietaryFilter>('all');
  const [price, setPrice] = useState<PriceFilter>('all');
  const [maxDishes, setMaxDishes] = useState<number>(20);
  const [matchingCount, setMatchingCount] = useState<number>(0);
  const [settingsModalOpen, setSettingsModalOpen] = useState<boolean>(false);

  // Play Mode
  const [mode, setMode] = useState<'filter' | 'swiping'>('filter');
  const [foods, setFoods] = useState<FoodItem[]>([]);
  const [loading, setLoading] = useState<boolean>(false);

  const fetchTinderFoods = useCallback(async () => {
    try {
      setLoading(true);
      // Nếu đã đăng nhập, server tự loại món dị ứng / không thích dựa trên token.
      const data = await miniGamesApi.tinder({
        limit: Math.min(50, Math.max(1, maxDishes)),
        dietary: diet !== 'all' ? diet : undefined,
        session: session === 'all' ? undefined : session === 'auto' ? recommendedSession : session,
        price: price !== 'all' ? price : undefined,
      });

      const mapped = (data.data || []).map(mapSystemDishToFoodItem);
      setFoods(mapped);
      setMatchingCount(data.total || mapped.length);
      return mapped;
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Lỗi khi tải danh sách món ăn cho Tinder.');
      return [];
    } finally {
      setLoading(false);
    }
  }, [maxDishes, diet, session, price, recommendedSession]);

  useEffect(() => {
    fetchTinderFoods();
  }, [fetchTinderFoods, isAuthenticated]);

  const handleResetFilters = () => {
    setSession('auto');
    setDiet('all');
    setPrice('all');
    setMaxDishes(20);
  };

  const handleStartTinder = async () => {
    let currentDeck = foods;
    if (currentDeck.length === 0) {
      currentDeck = await fetchTinderFoods();
    }
    if (currentDeck.length === 0) {
      toast.warning('Không tìm thấy món ăn nào phù hợp với bộ lọc.');
      return;
    }
    // Shuffle deck
    const shuffled = [...currentDeck];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    setFoods(shuffled);
    setMode('swiping');
  };

  const sessionLabel =
    session === 'auto'
      ? `Tự động (${recommendedSession})`
      : session === 'all'
      ? 'Tất cả khung giờ'
      : session;

  const dietLabel =
    diet === 'veg' ? 'Chỉ món chay' : diet === 'meat' ? 'Chỉ món mặn' : 'Tất cả (Chay & Mặn)';

  const priceLabels: Record<string, string> = {
    all: 'Tất cả mức calo',
    under_50: '< 400 kcal (Eat clean)',
    '50_80': '400 – 550 kcal (Phổ thông)',
    '80_120': '> 550 kcal (Năng lượng cao)',
  };
  const priceLabel = priceLabels[price] ?? 'Tất cả mức calo';

  return (
    <div className="w-full max-w-5xl mx-auto space-y-6 select-none">
      {mode === 'filter' ? (
        <div className="space-y-6">
          {/* Main Filter & Settings Card */}
          <div className="p-4 sm:p-6 md:p-8 rounded-2xl bg-card border border-border shadow-xs space-y-6 sm:space-y-7">
            {/* Header */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-border pb-5">
              <div className="flex items-start sm:items-center gap-3.5">
                <div className="size-10 rounded-xl bg-primary/12 border border-primary/20 flex items-center justify-center text-primary shrink-0">
                  <FontAwesomeIcon icon={faFilter} className="text-sm" />
                </div>
                <div className="space-y-0.5">
                  <h2 className="font-heading text-xl font-semibold text-foreground">
                    Bộ lọc <span className="text-primary">Tinder ẩm thực</span>
                  </h2>
                  <p className="text-xs sm:text-sm text-muted-foreground">
                    Tùy chỉnh khẩu vị, mức năng lượng và khung giờ để tạo bộ bài quẹt món
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 self-start md:self-center shrink-0">
                <span className="text-xs font-medium px-3 h-9 inline-flex items-center rounded-lg bg-muted text-muted-foreground border border-border tabular-nums">
                  Khả dụng:&nbsp;<strong className="text-primary font-semibold">{matchingCount}</strong>&nbsp;món
                </span>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={handleResetFilters}
                  className="text-xs text-muted-foreground hover:text-foreground gap-1.5 cursor-pointer"
                  title="Đặt lại bộ lọc"
                >
                  <FontAwesomeIcon icon={faRotateRight} className="text-[11px]" />
                  <span>Mặc định</span>
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setSettingsModalOpen(true)}
                  className="text-xs font-semibold gap-1.5 cursor-pointer"
                  title="Cài đặt nâng cao"
                >
                  <FontAwesomeIcon icon={faSliders} className="text-[11px] text-primary" />
                  <span>Nâng cao</span>
                </Button>
              </div>
            </div>

            {/* Filter Selectors Grid — Spacious 2x2 so no option text ever clips */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-5">
              {/* 1. Khung giờ ăn */}
              <div className="space-y-2">
                <label className="text-xs font-semibold text-foreground/90 flex items-center gap-1.5">
                  <FontAwesomeIcon icon={faClock} className="text-amber-500 text-xs" />
                  <span>Khung giờ ăn</span>
                </label>
                <Select
                  value={session}
                  onValueChange={(val) => val && setSession(val as SessionFilter)}
                >
                  <SelectTrigger className="w-full h-10 rounded-lg bg-background border-input text-xs sm:text-sm font-medium">
                    <SelectValue>{sessionLabel}</SelectValue>
                  </SelectTrigger>
                  <SelectContent alignItemWithTrigger={false}>
                    <SelectItem value="auto">Tự động ({recommendedSession})</SelectItem>
                    <SelectItem value="Sáng sớm">Sáng sớm</SelectItem>
                    <SelectItem value="Giữa trưa">Giữa trưa</SelectItem>
                    <SelectItem value="Chiều">Chiều</SelectItem>
                    <SelectItem value="Tối">Tối</SelectItem>
                    <SelectItem value="all">Tất cả khung giờ</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* 2. Chế độ ăn */}
              <div className="space-y-2">
                <label className="text-xs font-semibold text-foreground/90 flex items-center gap-1.5">
                  <FontAwesomeIcon icon={faLeaf} className="text-emerald-500 text-xs" />
                  <span>Chế độ ăn</span>
                </label>
                <Select
                  value={diet}
                  onValueChange={(val) => val && setDiet(val as DietaryFilter)}
                >
                  <SelectTrigger className="w-full h-10 rounded-lg bg-background border-input text-xs sm:text-sm font-medium">
                    <SelectValue>{dietLabel}</SelectValue>
                  </SelectTrigger>
                  <SelectContent alignItemWithTrigger={false}>
                    <SelectItem value="all">Tất cả (Chay & Mặn)</SelectItem>
                    <SelectItem value="veg">Chỉ món chay</SelectItem>
                    <SelectItem value="meat">Chỉ món mặn</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* 3. Mức calo */}
              <div className="space-y-2">
                <label className="text-xs font-semibold text-foreground/90 flex items-center gap-1.5">
                  <FontAwesomeIcon icon={faTag} className="text-rose-500 text-xs" />
                  <span>Mức calo</span>
                </label>
                <Select
                  value={price}
                  onValueChange={(val) => val && setPrice(val as PriceFilter)}
                >
                  <SelectTrigger className="w-full h-10 rounded-lg bg-background border-input text-xs sm:text-sm font-medium">
                    <SelectValue>{priceLabel}</SelectValue>
                  </SelectTrigger>
                  <SelectContent alignItemWithTrigger={false}>
                    <SelectItem value="all">Tất cả mức calo</SelectItem>
                    <SelectItem value="under_50">&lt; 400 kcal (Eat clean)</SelectItem>
                    <SelectItem value="50_80">400 – 550 kcal (Phổ thông)</SelectItem>
                    <SelectItem value="80_120">&gt; 550 kcal (Năng lượng cao)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* 4. Số món trong bộ bài */}
              <div className="space-y-2">
                <label className="text-xs font-semibold text-foreground/90 flex items-center gap-1.5">
                  <FontAwesomeIcon icon={faUtensils} className="text-sky-500 text-xs" />
                  <span>Số món trong bộ bài</span>
                </label>
                <div className="grid grid-cols-3 gap-1 bg-muted p-1 rounded-lg border border-border h-10">
                  {[10, 20, 30].map((num) => (
                    <button
                      key={num}
                      type="button"
                      onClick={() => setMaxDishes(num)}
                      className={`text-xs font-semibold rounded-md transition-colors cursor-pointer tabular-nums ${
                        maxDishes === num
                          ? 'bg-primary text-primary-foreground shadow-2xs'
                          : 'text-muted-foreground hover:text-foreground'
                      }`}
                    >
                      {num} món
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Launch Tinder CTA */}
            <div className="pt-5 flex flex-col sm:flex-row items-center justify-between gap-4 border-t border-border">
              <p className="text-xs sm:text-sm text-muted-foreground text-center sm:text-left leading-relaxed">
                <strong className="text-foreground">Mẹo:</strong> Quẹt phải món bạn thích để chốt ngay, hoặc quẹt trái để xem tiếp.
              </p>

              <Button
                type="button"
                size="lg"
                onClick={handleStartTinder}
                disabled={loading}
                className="w-full sm:w-auto px-7 h-11 rounded-lg text-sm font-semibold bg-primary hover:bg-primary/90 text-primary-foreground gap-2 cursor-pointer shrink-0 tabular-nums"
              >
                <FontAwesomeIcon icon={faFire} className="text-sm" />
                <span>Bắt đầu quẹt Tinder ({matchingCount || foods.length})</span>
              </Button>
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <TinderCardStack
            foods={foods}
            onOpenFilters={() => setMode('filter')}
            onRestartAll={async () => {
              await fetchTinderFoods();
              handleStartTinder();
            }}
          />
        </div>
      )}

      {/* Advanced Settings Modal */}
      <GameSettingsDialog
        open={settingsModalOpen}
        onOpenChange={setSettingsModalOpen}
        activeTab="tinder"
      />
    </div>
  );
};
