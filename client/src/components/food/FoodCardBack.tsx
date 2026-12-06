"use client";

import React from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faRotate,
  faHeart,
  faThumbsDown,
  faUtensils,
} from "@fortawesome/free-solid-svg-icons";
import type { FoodItem, Rarity } from "@/types/food";
import { stripFoodCode } from "@/lib/foodAdapter";
import { getCardRarityStyle } from "./rarityStyles";

interface FoodCardBackProps {
  food?: FoodItem | null;
  rarity?: Rarity;
  onFlip?: (e?: React.MouseEvent) => void;
  className?: string;
  size?: "sm" | "lg" | "auto";
}

export const FoodCardBack: React.FC<FoodCardBackProps> = ({
  food,
  rarity = food?.rarity || "C",
  onFlip,
  className = "",
  size = "auto",
}) => {
  const style = getCardRarityStyle(rarity);

  const handleClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    onFlip?.(e);
  };

  const isLarge = size === "lg";
  const cleanName = food ? stripFoodCode(food.name) || food.name : "Món ăn";

  return (
    <div
      onClick={handleClick}
      className={`relative w-full h-full select-none cursor-pointer rounded-2xl border ${style.border} border-t-4 ${style.topBar} bg-card dark:bg-[#1f1c1a] text-card-foreground flex flex-col justify-between p-5 sm:p-6 overflow-hidden shadow-lg transition-colors duration-200 ${className}`}
    >
      {/* 1. Editorial Header Hairline */}
      <div className="flex items-center justify-between gap-2 border-b border-border pb-3">
        <span className="text-xs font-semibold text-muted-foreground">
          Thông Tin Món Ăn
        </span>
        <span
          className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 text-[11px] rounded-md ${style.badge}`}
        >
          <span>{rarity}</span>
          <span className="opacity-75">· {style.label}</span>
        </span>
      </div>

      {/* 2. Main Editorial Content */}
      <div className="flex-1 flex flex-col justify-between gap-4 py-4 overflow-hidden">
        {/* Dish Title & Meta */}
        <div className="space-y-1">
          <h3
            className={`font-heading ${
              isLarge ? "text-2xl sm:text-[26px]" : "text-lg sm:text-xl"
            } font-bold text-foreground leading-snug line-clamp-2`}
          >
            {cleanName}
          </h3>
          <p className={`text-xs font-medium ${style.text}`}>
            Hạng {rarity} · {style.label}
            {food?.status === "PENDING" ? " · Chờ duyệt" : ""}
          </p>
        </div>

        {/* Description — Editorial Left Rule, Zero Nested Glass Box */}
        <div className="border-l-2 border-primary/70 pl-3.5 py-0.5 space-y-1">
          <span className="text-[11px] font-semibold text-muted-foreground block">
            Mô tả hương vị
          </span>
          <p
            className={`${
              isLarge ? "text-xs sm:text-sm line-clamp-4" : "text-xs line-clamp-3"
            } text-foreground/85 leading-relaxed`}
          >
            {food?.description && food.description.trim() !== ""
              ? food.description
              : "Món ăn chuẩn vị Việt trong kho công thức Ăn gì?."}
          </p>
        </div>

        {/* Community Metrics — Clean Hairline Divider Strip */}
        {food && (
          <div className="grid grid-cols-3 divide-x divide-border border-y border-border py-3 text-center tabular-nums">
            <div className="flex flex-col items-center gap-1 px-1">
              <FontAwesomeIcon icon={faHeart} className="text-xs text-rose-500" />
              <span className="text-[11px] text-muted-foreground">Yêu thích</span>
              <span className="text-xs font-semibold text-foreground">
                {food.favorites_count ?? 0} lượt
              </span>
            </div>

            <div className="flex flex-col items-center gap-1 px-1">
              <FontAwesomeIcon icon={faThumbsDown} className="text-xs text-sky-500" />
              <span className="text-[11px] text-muted-foreground">Không thích</span>
              <span className="text-xs font-semibold text-foreground">
                {food.hated_count ?? 0} lượt
              </span>
            </div>

            <div className="flex flex-col items-center gap-1 px-1">
              <FontAwesomeIcon icon={faUtensils} className="text-xs text-emerald-500" />
              <span className="text-[11px] text-muted-foreground">Đã ăn</span>
              <span className="text-xs font-semibold text-foreground">
                {food.eaten_count ?? 0} lần
              </span>
            </div>
          </div>
        )}

        {/* External Links — Real Full-Colour Icons on Clean Neutral Surface */}
        <div className="grid grid-cols-2 gap-2.5" onClick={(e) => e.stopPropagation()}>
          <a
            href={`https://www.google.com/maps/search/${encodeURIComponent(`Quán ${cleanName}`)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="h-9 px-3 rounded-lg bg-background hover:bg-muted border border-border hover:border-foreground/25 text-foreground flex items-center justify-center gap-2 text-xs font-semibold transition-colors"
            title={`Tìm quán ${cleanName} trên Google Maps`}
          >
            <img
              src="/other-images/googlemaps.webp"
              alt="Google Maps"
              className="w-4 h-4 object-contain shrink-0"
            />
            <span className="truncate">Tìm Quán</span>
          </a>

          <a
            href={`https://www.youtube.com/results?search_query=${encodeURIComponent(
              `Công thức làm ${cleanName}`
            )}`}
            target="_blank"
            rel="noopener noreferrer"
            className="h-9 px-3 rounded-lg bg-background hover:bg-muted border border-border hover:border-foreground/25 text-foreground flex items-center justify-center gap-2 text-xs font-semibold transition-colors"
            title={`Xem công thức nấu ${cleanName} trên YouTube`}
          >
            <img
              src="/other-images/youtube.webp"
              alt="YouTube"
              className="w-4 h-4 object-contain shrink-0"
            />
            <span className="truncate">Công Thức</span>
          </a>
        </div>
      </div>

      {/* 3. Footer Flip Trigger */}
      <div className="pt-3 border-t border-border flex items-center justify-center">
        <button
          type="button"
          onClick={handleClick}
          className="inline-flex items-center gap-1.5 px-3.5 h-8 rounded-lg border border-border bg-background hover:bg-muted text-foreground text-xs font-semibold transition-colors cursor-pointer"
          title="Lật lại mặt trước"
        >
          <FontAwesomeIcon icon={faRotate} className="text-[11px] text-primary" />
          <span>Lật lại mặt trước</span>
        </button>
      </div>
    </div>
  );
};
