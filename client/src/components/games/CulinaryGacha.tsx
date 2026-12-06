'use client';

import React, { useState, useMemo, useCallback } from 'react';
import Link from 'next/link';
import { toast } from '@/components/ui/toast';
import { motion, AnimatePresence } from 'framer-motion';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faFire,
  faUtensils,
  faHeart,
  faTriangleExclamation,
  faRotate,
  faArrowLeft,
  faGift,
  faSun,
  faLeaf,
  faBowlRice,
  faDice,
  faSliders,
  faFilter,
  faCheck,
  faStar,
  faArrowRight,
} from '@fortawesome/free-solid-svg-icons';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { BoosterPack, GachaVortex, RevealAnimation } from '@/components/gacha';
import { GameSettingsDialog } from '@/components/home/GameSettingsDialog';
import { AllergyActionModal } from '@/components/food/AllergyActionModal';
import { useAuth } from '@/context/AuthContext';
import { useGameSettings } from '@/context/GameSettingsContext';
import { miniGamesApi, systemDishesApi } from '@/api';
import { getCardRarityStyle } from '@/components/food/rarityStyles';
import type { Rarity, DietaryFilter, PriceFilter, SessionFilter } from '@/types/food';

const PACK_THEMES = [
  {
    id: 'random',
    label: 'Ngẫu Nhiên Hôm Nay Ăn Gì',
    desc: 'Bất ngờ theo khẩu vị yêu thích',
    icon: faDice,
    iconBox: 'bg-sky-500/12 text-sky-600 dark:text-sky-400 border-sky-500/25',
    activeIcon: 'bg-sky-600 text-white border-sky-600',
    activeCard: 'border-sky-500/70 bg-sky-500/[0.08]',
    hoverCard: 'hover:border-sky-500/40',
  },
  {
    id: 'breakfast',
    label: 'Bữa Sáng Nhanh Gọn',
    desc: 'Dưới 15 phút, đủ năng lượng',
    icon: faSun,
    iconBox: 'bg-amber-500/12 text-amber-600 dark:text-amber-400 border-amber-500/25',
    activeIcon: 'bg-amber-500 text-white border-amber-500',
    activeCard: 'border-amber-500/70 bg-amber-500/[0.08]',
    hoverCard: 'hover:border-amber-500/40',
  },
  {
    id: 'clean_eat',
    label: 'Eat Clean Dưới 400 Kcal',
    desc: 'Ít calo, thanh đạm, thon gọn',
    icon: faLeaf,
    iconBox: 'bg-emerald-500/12 text-emerald-600 dark:text-emerald-400 border-emerald-500/25',
    activeIcon: 'bg-emerald-600 text-white border-emerald-600',
    activeCard: 'border-emerald-500/70 bg-emerald-500/[0.08]',
    hoverCard: 'hover:border-emerald-500/40',
  },
  {
    id: 'family',
    label: 'Bữa Tối Gia Đình',
    desc: 'Món mặn, món canh ấm cúng',
    icon: faBowlRice,
    iconBox: 'bg-rose-500/12 text-rose-600 dark:text-rose-400 border-rose-500/25',
    activeIcon: 'bg-rose-600 text-white border-rose-600',
    activeCard: 'border-rose-500/70 bg-rose-500/[0.08]',
    hoverCard: 'hover:border-rose-500/40',
  },
];

type GachaState = 'pack' | 'vortex' | 'opening' | 'revealed';

export const CulinaryGacha: React.FC = () => {
  const { isAuthenticated, openAuthModal } = useAuth();
  const { gachaSettings } = useGameSettings();

  // Settings State
  const [selectedPack, setSelectedPack] = useState('random');
  const [dishCount, setDishCount] = useState<number>(3);
  const [selectedDiet, setSelectedDiet] = useState<DietaryFilter>('all');
  const [selectedPrice, setSelectedPrice] = useState<PriceFilter>('all');
  const [selectedSession, setSelectedSession] = useState<SessionFilter>('auto');
  const [settingsModalOpen, setSettingsModalOpen] = useState(false);

  // Gacha Stage State
  const [gachaState, setGachaState] = useState<GachaState>('pack');
  const [isOpening, setIsOpening] = useState(false);
  const [cards, setCards] = useState<any[]>([]);
  const [flippedCards, setFlippedCards] = useState<Record<number, boolean>>({});
  const [highestRarity, setHighestRarity] = useState<Rarity>('C');
  const [activeAllergyDish, setActiveAllergyDish] = useState<any>(null);
  const [allergyModalOpen, setAllergyModalOpen] = useState(false);

  const handleStartGacha = async () => {
    try {
      setIsOpening(true);
      setGachaState('vortex');
      setCards([]);
      setFlippedCards({});

      const minVortexDuration = 1800;
      const vortexTimer = new Promise((resolve) => setTimeout(resolve, minVortexDuration));

      const resPromise = miniGamesApi.gacha({
        pack_type: selectedPack,
        dish_count: Math.min(10, Math.max(1, dishCount)),
        dietary: selectedDiet !== 'all' ? selectedDiet : gachaSettings.dietary,
        session: selectedSession,
        price: selectedPrice,
      });

      const [data] = await Promise.all([resPromise, vortexTimer]);

      if (Array.isArray(data.data) && data.data.length > 0) {
        const fetchedCards = data.data;

        // Compute highest rarity based on favourite_count
        let topRarity: Rarity = 'C';
        for (const c of fetchedCards) {
          const fav = c.favourite_count || 0;
          let r: Rarity = 'C';
          if (fav >= 120) r = 'SSR';
          else if (fav >= 70) r = 'SR';
          else if (fav >= 30) r = 'UC';

          if (r === 'SSR') {
            topRarity = 'SSR';
            break;
          } else if (r === 'SR') {
            topRarity = 'SR';
          } else if (r === 'UC' && topRarity === 'C') {
            topRarity = 'UC';
          }
        }

        setHighestRarity(topRarity);
        setCards(fetchedCards);
        setGachaState('opening');
      } else {
        toast.error('Không tìm thấy món ăn phù hợp với bộ lọc hiện tại.');
        setGachaState('pack');
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Lỗi kết nối khi mở gói thẻ bài.');
      setGachaState('pack');
    } finally {
      setIsOpening(false);
    }
  };

  const handleRevealFinished = useCallback(() => {
    setGachaState('revealed');
  }, []);

  const handleResetToPack = useCallback(() => {
    setGachaState('pack');
    setCards([]);
    setFlippedCards({});
  }, []);

  const handleFlipCard = (index: number) => {
    setFlippedCards((prev) => ({ ...prev, [index]: true }));
  };

  const handleFlipAll = () => {
    const allFlipped: Record<number, boolean> = {};
    cards.forEach((_, i) => {
      allFlipped[i] = true;
    });
    setFlippedCards(allFlipped);
  };

  const handleFavourite = async (dish: any) => {
    if (!isAuthenticated) {
      toast.info('Đăng nhập để lưu món yêu thích nhé!');
      openAuthModal('login');
      return;
    }
    try {
      const res = await systemDishesApi.toggleInteraction(dish.id, 'FAVOURITE');
      toast.success(res.active ? `Đã lưu "${dish.title}" vào mục yêu thích!` : `Đã bỏ yêu thích "${dish.title}".`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Lỗi kết nối.');
    }
  };

  const handleOpenAllergy = (dish: any) => {
    if (!isAuthenticated) {
      toast.info('Đăng nhập để lưu hồ sơ dị ứng nhé!');
      openAuthModal('login');
      return;
    }
    setActiveAllergyDish(dish);
    setAllergyModalOpen(true);
  };

  const gachaDietLabel =
    selectedDiet === 'veg' ? 'Chỉ món chay' : selectedDiet === 'meat' ? 'Chỉ món mặn' : 'Tất cả chế độ';

  const gachaPriceLabels: Record<string, string> = {
    all: 'Tất cả mức calo',
    under_50: '< 400 kcal (Eat clean)',
    '50_80': '400 – 550 kcal (Tiêu chuẩn)',
    '80_120': '> 550 kcal (Năng lượng cao)',
  };
  const gachaPriceLabel = gachaPriceLabels[selectedPrice] ?? 'Tất cả mức calo';

  const gachaSessionLabel =
    selectedSession === 'auto'
      ? 'Tự động theo giờ'
      : selectedSession === 'all'
      ? 'Tất cả khung giờ'
      : selectedSession;

  return (
    <div className="max-w-5xl mx-auto space-y-8 select-none">
      {/* ================= 1. GACHA VORTEX ANIMATION STAGE ================= */}
      {gachaState === 'vortex' && (
        <GachaVortex onCancel={() => setGachaState('pack')} />
      )}

      {/* ================= 2. REVEAL ANIMATION STAGE ================= */}
      {gachaState === 'opening' && (
        <RevealAnimation
          highestRarity={highestRarity}
          onFinish={handleRevealFinished}
          foodName={cards.length === 1 ? cards[0]?.title : undefined}
        />
      )}

      {/* ================= 3. SETTINGS & BOOSTER PACK VIEW ================= */}
      {gachaState !== 'revealed' && (
        <div className="space-y-6">
          {/* Settings Control Panel */}
          <div className="p-4 sm:p-6 md:p-8 rounded-2xl bg-card border border-border shadow-xs space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border pb-4">
              <div className="flex items-center gap-3">
                <div className="size-9 rounded-xl bg-amber-500/12 border border-amber-500/20 flex items-center justify-center text-amber-500 shrink-0">
                  <FontAwesomeIcon icon={faFilter} className="text-sm" />
                </div>
                <div>
                  <h2 className="font-heading text-xl font-semibold text-foreground">
                    Bộ lọc <span className="text-primary">Gacha ẩm thực</span>
                  </h2>
                  <p className="text-xs text-muted-foreground">
                    Chọn số lượng thẻ rút, khẩu vị và chủ đề gói quà
                  </p>
                </div>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setSettingsModalOpen(true)}
                className="text-xs font-semibold gap-1.5 cursor-pointer self-start sm:self-auto"
              >
                <FontAwesomeIcon icon={faSliders} className="text-xs text-primary" />
                <span>Cài đặt nâng cao</span>
              </Button>
            </div>

            {/* Quick Filter Selectors — Spacious 2x2 so no option text ever clips */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-5">
              {/* Number of dishes */}
              <div className="space-y-2">
                <label className="text-xs font-semibold text-foreground/90 block">Số thẻ rút</label>
                <div className="grid grid-cols-3 gap-1 bg-muted p-1 rounded-lg border border-border h-10">
                  {[1, 3, 5].map((cnt) => (
                    <button
                      key={cnt}
                      type="button"
                      onClick={() => setDishCount(cnt)}
                      className={`text-xs font-semibold rounded-md transition-colors cursor-pointer tabular-nums ${
                        dishCount === cnt
                          ? 'bg-primary text-primary-foreground shadow-2xs'
                          : 'text-muted-foreground hover:text-foreground'
                      }`}
                    >
                      {cnt} món
                    </button>
                  ))}
                </div>
              </div>

              {/* Dietary Filter */}
              <div className="space-y-2">
                <label className="text-xs font-semibold text-foreground/90 block">Chế độ ăn</label>
                <Select
                  value={selectedDiet}
                  onValueChange={(val) => val && setSelectedDiet(val as DietaryFilter)}
                >
                  <SelectTrigger className="w-full h-10 rounded-lg bg-background border-input text-xs sm:text-sm font-medium">
                    <SelectValue>{gachaDietLabel}</SelectValue>
                  </SelectTrigger>
                  <SelectContent alignItemWithTrigger={false}>
                    <SelectItem value="all">Tất cả chế độ</SelectItem>
                    <SelectItem value="veg">Chỉ món chay</SelectItem>
                    <SelectItem value="meat">Chỉ món mặn</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Price / Calo */}
              <div className="space-y-2">
                <label className="text-xs font-semibold text-foreground/90 block">Mức calo</label>
                <Select
                  value={selectedPrice}
                  onValueChange={(val) => val && setSelectedPrice(val as PriceFilter)}
                >
                  <SelectTrigger className="w-full h-10 rounded-lg bg-background border-input text-xs sm:text-sm font-medium">
                    <SelectValue>{gachaPriceLabel}</SelectValue>
                  </SelectTrigger>
                  <SelectContent alignItemWithTrigger={false}>
                    <SelectItem value="all">Tất cả mức calo</SelectItem>
                    <SelectItem value="under_50">&lt; 400 kcal (Eat clean)</SelectItem>
                    <SelectItem value="50_80">400 – 550 kcal (Tiêu chuẩn)</SelectItem>
                    <SelectItem value="80_120">&gt; 550 kcal (Năng lượng cao)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Meal Session */}
              <div className="space-y-2">
                <label className="text-xs font-semibold text-foreground/90 block">Khung giờ ăn</label>
                <Select
                  value={selectedSession}
                  onValueChange={(val) => val && setSelectedSession(val as SessionFilter)}
                >
                  <SelectTrigger className="w-full h-10 rounded-lg bg-background border-input text-xs sm:text-sm font-medium">
                    <SelectValue>{gachaSessionLabel}</SelectValue>
                  </SelectTrigger>
                  <SelectContent alignItemWithTrigger={false}>
                    <SelectItem value="auto">Tự động theo giờ</SelectItem>
                    <SelectItem value="Sáng sớm">Sáng sớm</SelectItem>
                    <SelectItem value="Giữa trưa">Giữa trưa</SelectItem>
                    <SelectItem value="Chiều">Chiều</SelectItem>
                    <SelectItem value="Tối">Tối</SelectItem>
                    <SelectItem value="all">Tất cả khung giờ</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Pack Themes Grid */}
            <div className="pt-4 border-t border-border space-y-3">
              <label className="text-xs font-semibold text-foreground/90 block">
                Chủ đề gói thẻ gợi ý
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                {PACK_THEMES.map((pack) => {
                  const isSelected = selectedPack === pack.id;
                  return (
                    <button
                      key={pack.id}
                      type="button"
                      onClick={() => setSelectedPack(pack.id)}
                      aria-pressed={isSelected}
                      className={`relative p-4 rounded-xl border text-left transition-all duration-150 cursor-pointer hover:-translate-y-0.5 flex flex-col justify-between gap-2 ${
                        isSelected
                          ? pack.activeCard
                          : `border-border bg-background ${pack.hoverCard}`
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        <div
                          className={`size-9 rounded-lg border flex items-center justify-center text-sm shrink-0 transition-colors ${
                            isSelected ? pack.activeIcon : pack.iconBox
                          }`}
                        >
                          <FontAwesomeIcon icon={pack.icon} />
                        </div>
                        <h4 className="font-semibold text-xs text-foreground leading-snug line-clamp-2">
                          {pack.label}
                        </h4>
                      </div>
                      <p className="text-xs text-muted-foreground leading-relaxed line-clamp-2">
                        {pack.desc}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Booster Pack Animated Container */}
          <div className="py-2 flex flex-col items-center justify-center">
            <BoosterPack
              onOpen={handleStartGacha}
              count={dishCount}
              isOpening={isOpening}
            />
          </div>
        </div>
      )}

      {/* ================= 4. REVEALED CARDS RESULTS ================= */}
      {gachaState === 'revealed' && cards.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="space-y-6"
        >
          {/* Header Action Bar */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 p-4 sm:p-5 rounded-2xl bg-card border border-border shadow-xs">
            <div>
              <div className="flex items-center gap-2 text-amber-500 font-semibold text-xs">
                <FontAwesomeIcon icon={faStar} />
                <span>Gợi ý thành công ({cards.length} thẻ món)</span>
              </div>
              <h3 className="font-heading text-lg sm:text-2xl font-semibold text-foreground mt-0.5">
                Mở gói món ăn hoàn tất
              </h3>
              <p className="text-xs text-muted-foreground">
                Chạm vào từng thẻ bài để lật mở công thức và dinh dưỡng
              </p>
            </div>

            <div className="grid grid-cols-2 sm:flex items-center gap-2 w-full sm:w-auto sm:justify-end">
              <Button
                variant="outline"
                size="sm"
                onClick={handleFlipAll}
                className="text-xs font-semibold rounded-lg h-9 w-full sm:w-auto"
              >
                Lật mở tất cả
              </Button>
              <Button
                onClick={handleResetToPack}
                className="text-xs font-semibold rounded-lg h-9 bg-primary hover:bg-primary/90 text-primary-foreground gap-1.5 cursor-pointer w-full sm:w-auto"
              >
                <FontAwesomeIcon icon={faArrowLeft} />
                <span>Mở gói khác</span>
              </Button>
            </div>
          </div>

          {/* Cards Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
            {cards.map((dish, idx) => {
              const isFlipped = !!flippedCards[idx];
              const fav = dish.favourite_count || 0;
              let rarity: Rarity = 'C';
              if (fav >= 120) rarity = 'SSR';
              else if (fav >= 70) rarity = 'SR';
              else if (fav >= 30) rarity = 'UC';

              const rarityStyle = getCardRarityStyle(rarity);

              if (!isFlipped) {
                return (
                  <motion.button
                    key={idx}
                    type="button"
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: idx * 0.08 }}
                    onClick={() => handleFlipCard(idx)}
                    className={`group relative aspect-[3/4] max-w-[330px] sm:max-w-none mx-auto w-full max-h-[400px] rounded-xl bg-card border ${rarityStyle.border} border-t-4 ${rarityStyle.topBar} p-5 flex flex-col justify-between text-left cursor-pointer transition-all duration-200 hover:-translate-y-1 shadow-sm hover:shadow-md`}
                  >
                    {/* Subtle architectural inner frame */}
                    <div
                      className={`pointer-events-none absolute inset-3 rounded-lg border ${rarityStyle.innerBorder} opacity-60`}
                    />

                    {/* Top Row: Index + Rank Tag */}
                    <div className="relative z-10 flex items-center justify-between gap-2">
                      <span className="font-heading text-sm font-semibold text-muted-foreground tabular-nums">
                        {String(idx + 1).padStart(2, '0')} / {String(cards.length).padStart(2, '0')}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-[11px] ${rarityStyle.badge}`}
                      >
                        <span>{rarity}</span>
                        <span className="opacity-75">· {rarityStyle.label}</span>
                      </span>
                    </div>

                    {/* Center Editorial Seal */}
                    <div className="relative z-10 flex flex-col items-center text-center gap-3.5 my-auto px-2">
                      <div
                        className={`size-16 rounded-2xl border ${rarityStyle.innerBorder} ${rarityStyle.accentBg} flex items-center justify-center transition-transform duration-200 group-hover:scale-105`}
                      >
                        <FontAwesomeIcon icon={faUtensils} className={`text-xl ${rarityStyle.text}`} />
                      </div>
                      <div className="space-y-1">
                        <h4 className="font-heading text-xl font-bold text-foreground">
                          Thẻ món #{idx + 1}
                        </h4>
                        <p className="text-xs text-muted-foreground">
                          Chạm để lật mở công thức
                        </p>
                      </div>
                    </div>

                    {/* Bottom Hairline Cue */}
                    <div className="relative z-10 pt-3 border-t border-border/80 flex items-center justify-between text-xs font-semibold text-muted-foreground group-hover:text-primary transition-colors">
                      <span>Lật mở thẻ</span>
                      <FontAwesomeIcon
                        icon={faRotate}
                        className="text-[11px] transition-transform duration-300 group-hover:rotate-90"
                      />
                    </div>
                  </motion.button>
                );
              }

              const kcalText =
                dish.total_calo > 0 ? `${Math.round(dish.total_calo)} kcal` : 'Thiếu dữ liệu';

              return (
                <motion.article
                  key={idx}
                  initial={{ opacity: 0, rotateY: 90 }}
                  animate={{ opacity: 1, rotateY: 0 }}
                  transition={{ duration: 0.3 }}
                  className={`group max-w-[330px] sm:max-w-none mx-auto w-full rounded-xl bg-card border ${rarityStyle.border} overflow-hidden flex flex-col justify-between transition-all duration-200 hover:-translate-y-0.5`}
                >
                  {/* Clean Dish Photograph — consistent with MonNgonCard */}
                  <div className="relative aspect-[4/3] w-full overflow-hidden bg-muted shrink-0">
                    <Link href={`/mon-an/${dish.slug}`} className="block h-full w-full">
                      <img
                        src={
                          dish.image_url ||
                          'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=600&q=80'
                        }
                        alt={dish.title}
                        className="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]"
                      />
                    </Link>

                    {/* Top-left crisp Rank tag */}
                    <div className="absolute top-2.5 left-2.5 pointer-events-none">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded-md text-[11px] shadow-xs ${rarityStyle.badge}`}
                      >
                        {rarity}
                      </span>
                    </div>

                    {/* Bottom-left Kcal pill */}
                    <div className="absolute bottom-2.5 left-2.5 pointer-events-none">
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#141210]/85 backdrop-blur-sm border border-white/10 text-amber-300 text-xs font-semibold tabular-nums shadow-xs">
                        <FontAwesomeIcon icon={faFire} className="text-[11px] text-amber-400" />
                        <span>{kcalText}</span>
                      </span>
                    </div>
                  </div>

                  {/* Content Body */}
                  <div className="p-4 flex-1 flex flex-col justify-between gap-3.5">
                    <div className="space-y-1.5">
                      <Link href={`/mon-an/${dish.slug}`} className="block">
                        <h4 className="font-heading font-bold text-lg text-foreground group-hover:text-primary transition-colors line-clamp-2 leading-snug">
                          {dish.title}
                        </h4>
                      </Link>
                      <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed">
                        {dish.parsed_instructions?.description || dish.instructions}
                      </p>
                    </div>

                    <div className="pt-3 border-t border-border/80 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleFavourite(dish)}
                          className="size-8 rounded-lg border border-border text-muted-foreground hover:text-rose-500 hover:bg-muted flex items-center justify-center text-xs transition-colors cursor-pointer"
                          title="Lưu yêu thích"
                          aria-label="Lưu yêu thích"
                        >
                          <FontAwesomeIcon icon={faHeart} className="text-[11px]" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleOpenAllergy(dish)}
                          className="size-8 rounded-lg border border-border text-muted-foreground hover:text-amber-600 hover:bg-muted flex items-center justify-center text-xs transition-colors cursor-pointer"
                          title="Báo dị ứng"
                          aria-label="Báo dị ứng"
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
                </motion.article>
              );
            })}
          </div>
        </motion.div>
      )}

      {/* Advanced Game Settings Modal */}
      <GameSettingsDialog
        open={settingsModalOpen}
        onOpenChange={setSettingsModalOpen}
        activeTab="gacha"
      />

      {/* Allergy Modal */}
      <AllergyActionModal
        isOpen={allergyModalOpen}
        onClose={() => setAllergyModalOpen(false)}
        dish={activeAllergyDish}
        onConfirmSuccess={() => {}}
      />
    </div>
  );
};
