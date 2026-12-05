"use client";

import React from "react";
import { Image } from "@/components/ui/image";
import { motion } from "framer-motion";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faWandMagicSparkles } from "@fortawesome/free-solid-svg-icons";
import { Button } from "@/components/ui/button";

interface BoosterPackProps {
  onOpen: () => void;
  isOpening?: boolean;
  count?: number;
}

export const BoosterPack: React.FC<BoosterPackProps> = ({
  onOpen,
  isOpening = false,
  count = 3,
}) => {
  return (
    <div className="flex flex-col items-center justify-center py-4 sm:py-6 select-none">
      {/* Tactile Editorial Collectible Pack (anti-slop: no neon glow aura or rainbow blur) */}
      <motion.div
        onClick={!isOpening ? onOpen : undefined}
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        whileHover={!isOpening ? { y: -4 } : {}}
        whileTap={!isOpening ? { scale: 0.99 } : {}}
        transition={{ duration: 0.25, ease: "easeOut" }}
        className={`relative w-64 sm:w-76 h-[360px] sm:h-[430px] rounded-2xl cursor-pointer transition-all duration-300 group ${
          isOpening ? "scale-95 opacity-50 pointer-events-none" : ""
        }`}
      >
        <div className="relative w-full h-full rounded-2xl overflow-hidden border border-border group-hover:border-primary/60 bg-card shadow-lg flex flex-col justify-between transition-colors">
          {/* Subtle Diagonal Sheen on Hover */}
          <div className="absolute -inset-full w-[200%] h-[200%] bg-gradient-to-r from-transparent via-white/10 to-transparent rotate-45 pointer-events-none group-hover:translate-x-full transition-transform duration-1000" />

          {/* Top Crimped Foil Seal */}
          <div className="h-6 w-full bg-muted/80 flex items-center justify-center border-b border-border relative">
            <div className="flex gap-1.5">
              {Array.from({ length: 14 }).map((_, i) => (
                <div key={i} className="w-2.5 h-1 bg-border rounded-xs" />
              ))}
            </div>
          </div>

          {/* Center Emblem & Editorial Copy */}
          <div className="relative flex-1 flex flex-col items-center justify-between p-6 text-center z-10">
            {/* Inner Architectural Hairline */}
            <div className="pointer-events-none absolute inset-3 rounded-xl border border-border/70" />

            <div className="relative z-10 w-full flex items-center justify-between text-[11px] font-semibold text-muted-foreground tabular-nums">
              <span>ĂN GÌ?</span>
              <span className="px-2 py-0.5 rounded-md bg-primary/10 text-primary border border-primary/25">
                {count} món
              </span>
            </div>

            <div className="relative z-10 flex flex-col items-center gap-4 my-auto">
              <Image
                src="/logos/main-logo.png"
                alt="Logo Ăn gì?"
                width={84}
                height={100}
                draggable={false}
                className="h-24 sm:h-28 w-auto object-contain select-none transition-transform duration-300 group-hover:scale-[1.03]"
              />

              <div className="space-y-1">
                <h3 className="font-heading text-xl sm:text-2xl font-bold tracking-tight text-foreground">
                  Gói gợi ý món ăn
                </h3>
                <p className="text-xs text-muted-foreground max-w-[210px] mx-auto leading-relaxed">
                  Chạm để rút ngẫu nhiên công thức hợp khẩu vị hôm nay
                </p>
              </div>
            </div>

            {/* Clean Rarity Key */}
            <div className="relative z-10 flex items-center gap-2 text-[11px] font-semibold text-muted-foreground pt-2 border-t border-border/70 w-full justify-center">
              <span className="text-amber-500">SSR</span>
              <span className="text-border">·</span>
              <span className="text-primary">SR</span>
              <span className="text-border">·</span>
              <span className="text-emerald-500">UC</span>
              <span className="text-border">·</span>
              <span className="text-muted-foreground">C</span>
            </div>
          </div>

          {/* Bottom Crimped Seal */}
          <div className="h-6 w-full bg-muted/80 flex items-center justify-center border-t border-border">
            <div className="flex gap-1.5">
              {Array.from({ length: 14 }).map((_, i) => (
                <div key={i} className="w-2.5 h-1 bg-border rounded-xs" />
              ))}
            </div>
          </div>
        </div>
      </motion.div>

      {/* Primary Action CTA */}
      <div className="mt-6">
        <Button
          size="lg"
          onClick={onOpen}
          disabled={isOpening}
          className="rounded-lg px-7 h-11 text-sm font-semibold bg-primary hover:bg-primary/90 text-primary-foreground gap-2 transition-all active:translate-y-px cursor-pointer"
        >
          <FontAwesomeIcon icon={faWandMagicSparkles} className="text-xs" />
          <span>{isOpening ? "Đang mở gói..." : "Mở gói khám phá ngay"}</span>
        </Button>
      </div>
    </div>
  );
};
