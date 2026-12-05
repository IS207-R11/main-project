"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Image } from "@/components/ui/image";
import { motion } from "framer-motion";
import confetti from "canvas-confetti";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faHeart,
  faStar,
  faRotate,
  faShareNodes,
} from "@fortawesome/free-solid-svg-icons";
import type { FoodItem, Rarity } from "@/types/food";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { stripFoodCode } from "@/lib/foodAdapter";

interface TinderMatchModalProps {
  food: FoodItem | null;
  isSuperMatch?: boolean;
  isOpen: boolean;
  onClose: () => void;
  onRestart: () => void;
  onChangeFilter?: () => void;
}

const rarityGlows: Record<Rarity, string> = {
  SSR: "border-amber-500/60",
  SR: "border-primary/60",
  UC: "border-emerald-500/60",
  C: "border-border",
};

export const TinderMatchModal: React.FC<TinderMatchModalProps> = ({
  food,
  isSuperMatch = false,
  isOpen,
  onClose,
  onRestart,
}) => {
  const router = useRouter();
  const [imgError, setImgError] = useState(false);

  // Trigger grand confetti celebration on open
  useEffect(() => {
    if (!isOpen || !food) return;

    const count = 200;
    const defaults = {
      origin: { y: 0.65 },
      zIndex: 9999,
    };

    function fire(particleRatio: number, opts: confetti.Options) {
      confetti({
        ...defaults,
        ...opts,
        particleCount: Math.floor(count * particleRatio),
      });
    }

    fire(0.25, {
      spread: 26,
      startVelocity: 55,
      colors: ["#10b981", "#f59e0b", "#ec4899", "#3b82f6"],
    });
    fire(0.2, {
      spread: 60,
      colors: ["#10b981", "#f43f5e", "#8b5cf6"],
    });
    fire(0.35, {
      spread: 100,
      decay: 0.91,
      scalar: 0.8,
    });
    fire(0.1, {
      spread: 120,
      startVelocity: 25,
      decay: 0.92,
      colors: ["#fbbf24", "#34d399", "#60a5fa"],
    });
    fire(0.1, {
      spread: 120,
      startVelocity: 45,
    });
  }, [isOpen, food]);

  if (!isOpen || !food) return null;

  const glowStyle = rarityGlows[food.rarity] || rarityGlows.C;
  const imageSrc = imgError || !food.imagePath
    ? "/logos/main-logo.png"
    : food.imagePath;
  const cleanDisplayName = stripFoodCode(food.name);

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent
        className={`max-h-[90dvh] h-auto overflow-y-auto custom-scrollbar rounded-2xl border ${glowStyle} bg-card text-card-foreground p-4 sm:p-6 shadow-2xl`}
      >
        <DialogHeader className="sr-only">
          <DialogTitle>
            {isSuperMatch ? "SUPER MATCH!" : "IT'S A MATCH!"} - {cleanDisplayName}
          </DialogTitle>
          <DialogDescription>
            {food.description}
          </DialogDescription>
        </DialogHeader>
          {/* Top Celebration Title */}
          <div className="text-center space-y-2 mb-4">
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ delay: 0.1, duration: 0.2 }}
              className="inline-flex items-center gap-2 px-3 py-1 rounded-lg bg-emerald-500/12 border border-emerald-500/30 text-emerald-600 dark:text-emerald-400 font-semibold text-xs tracking-wider uppercase"
            >
              <FontAwesomeIcon
                icon={isSuperMatch ? faStar : faHeart}
                className={isSuperMatch ? "text-amber-500" : "text-rose-500"}
              />
              <span>{isSuperMatch ? "SUPER MATCH!" : "IT'S A MATCH!"}</span>
            </motion.div>

            <h2 className="font-heading text-2xl sm:text-3xl font-bold text-foreground tracking-tight">
              Món ăn dành cho bạn hôm nay
            </h2>
            <p className="text-xs sm:text-sm text-muted-foreground max-w-sm mx-auto leading-relaxed">
              Bạn đã chốt món này để thưởng thức. Chúc bạn có một bữa ăn thật ngon miệng!
            </p>
          </div>

          {/* Matched Dish Card Display */}
          <div className="rounded-xl border border-border bg-background overflow-hidden mb-5">
            <div className="relative h-48 sm:h-56 w-full overflow-hidden bg-muted">
              <Image
                src={imageSrc}
                alt={cleanDisplayName}
                fill
                unoptimized
                sizes="(max-width: 640px) 100vw, 500px"
                onError={() => setImgError(true)}
                className="h-full w-full object-cover select-none"
              />

              {/* Subtle bottom gradient for title readability */}
              <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black/80 via-black/40 to-transparent pointer-events-none" />

              {/* Rarity & Status over image */}
              <div className="absolute top-3 left-3 right-3 flex items-center justify-between">
                <span className="px-2.5 py-0.5 text-[11px] font-semibold rounded-md bg-primary text-primary-foreground shadow-xs">
                  {food.rarity}
                </span>
                {food.status === "PENDING" && (
                  <Badge className="bg-amber-500 text-stone-950 text-[11px] font-semibold px-2.5 py-0.5 rounded-md">
                    Chờ duyệt
                  </Badge>
                )}
              </div>

              {/* Dish Name & Rarity at bottom of image */}
              <div className="absolute bottom-3 left-3 right-3 text-white">
                <h3 className="font-heading text-xl sm:text-2xl font-bold leading-tight">
                  {cleanDisplayName}
                </h3>
                <p className="text-xs text-amber-300 font-medium mt-0.5">
                  Hạng: {food.rarity}
                </p>
              </div>
            </div>

            {/* Description Details in Modal */}
            <div className="p-4">
              <div className="border-l-2 border-primary/70 pl-3.5 py-0.5 text-xs sm:text-sm text-muted-foreground leading-relaxed">
                <span className="font-semibold text-foreground block mb-1">Mô tả món ăn</span>
                {food.description && food.description.trim() !== ""
                  ? food.description
                  : "Món ăn ngon và hấp dẫn từ thực đơn hệ thống Ăn gì?."}
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="space-y-2.5">
            <div className="grid grid-cols-2 gap-2.5 items-stretch">
              <a
                href={`https://www.google.com/maps/search/${encodeURIComponent(`Quán ${cleanDisplayName}`)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="h-10 w-full rounded-lg text-xs font-semibold gap-2 px-3 border border-border bg-background hover:bg-muted text-foreground inline-flex items-center justify-center transition-colors cursor-pointer"
                title={`Tìm quán ${cleanDisplayName} trên Google Maps`}
              >
                <img
                  src="/other-images/googlemaps.webp"
                  alt="Google Maps"
                  className="w-4 h-4 object-contain shrink-0"
                  loading="lazy"
                />
                <span>Google Maps</span>
              </a>

              <a
                href={`https://www.youtube.com/results?search_query=${encodeURIComponent(`Công thức làm ${cleanDisplayName}`)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="h-10 w-full rounded-lg text-xs font-semibold gap-2 px-3 border border-border bg-background hover:bg-muted text-foreground inline-flex items-center justify-center transition-colors cursor-pointer"
                title={`Xem công thức nấu ${cleanDisplayName} trên YouTube`}
              >
                <img
                  src="/other-images/youtube.webp"
                  alt="YouTube"
                  className="w-4 h-4 object-contain shrink-0"
                  loading="lazy"
                />
                <span>YouTube</span>
              </a>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 items-stretch">
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  onClose();
                  router.push(`/tai-nguyen?search=${encodeURIComponent(cleanDisplayName)}`);
                }}
                className="h-10 w-full rounded-lg text-xs font-semibold gap-2 px-3 border-border bg-background hover:bg-muted text-foreground inline-flex items-center justify-center cursor-pointer"
                title="Khám phá món này trong Kho Tàng Món Ăn"
              >
                <FontAwesomeIcon icon={faShareNodes} className="text-xs text-primary" />
                <span>Chia Sẻ</span>
              </Button>

              <Button
                type="button"
                variant="default"
                onClick={onRestart}
                className="h-10 w-full rounded-lg text-xs font-semibold gap-2 px-3 bg-primary text-primary-foreground hover:bg-primary/90 inline-flex items-center justify-center cursor-pointer"
              >
                <FontAwesomeIcon icon={faRotate} className="text-xs" />
                <span>Chơi Lại</span>
              </Button>
            </div>
          </div>
      </DialogContent>
    </Dialog>
  );
};
