import type { Rarity } from "@/types/food";

export interface CardRarityStyle {
  label: string;
  badge: string;
  border: string;
  topBar: string;
  glow: string;
  ring: string;
  text: string;
  accentBg: string;
  backGlow: string;
  innerBorder: string;
  cornerAccent: string;
}

/**
 * Editorial culinary rarity palette (anti-slop: zero neon glows, zero violet/lavender).
 * SSR: Antique Gold · SR: Culinary Terracotta/Crimson · UC: Botanical Emerald · C: Warm Stone
 */
export const cardRarityStyles: Record<Rarity, CardRarityStyle> = {
  SSR: {
    label: "Đặc sản",
    badge: "bg-amber-500 text-stone-950 font-semibold border border-amber-400/50",
    border: "border-amber-500/55 hover:border-amber-500/80",
    topBar: "border-t-amber-500",
    glow: "shadow-lg",
    ring: "ring-1 ring-amber-500/25",
    text: "text-amber-600 dark:text-amber-400",
    accentBg: "bg-amber-500/10",
    backGlow: "shadow-lg",
    innerBorder: "border-amber-500/30",
    cornerAccent: "text-amber-500",
  },
  SR: {
    label: "Nổi bật",
    badge: "bg-primary text-primary-foreground font-semibold border border-primary/40",
    border: "border-primary/50 hover:border-primary/80",
    topBar: "border-t-primary",
    glow: "shadow-lg",
    ring: "ring-1 ring-primary/25",
    text: "text-primary",
    accentBg: "bg-primary/10",
    backGlow: "shadow-lg",
    innerBorder: "border-primary/30",
    cornerAccent: "text-primary",
  },
  UC: {
    label: "Phổ biến",
    badge: "bg-emerald-600 text-white font-semibold border border-emerald-500/40",
    border: "border-emerald-500/45 hover:border-emerald-500/75",
    topBar: "border-t-emerald-500",
    glow: "shadow-md",
    ring: "ring-1 ring-emerald-500/20",
    text: "text-emerald-600 dark:text-emerald-400",
    accentBg: "bg-emerald-500/10",
    backGlow: "shadow-md",
    innerBorder: "border-emerald-500/25",
    cornerAccent: "text-emerald-500",
  },
  C: {
    label: "Quen thuộc",
    badge: "bg-stone-700 text-stone-100 font-semibold border border-stone-600/50",
    border: "border-border hover:border-foreground/30",
    topBar: "border-t-stone-500",
    glow: "shadow-md",
    ring: "ring-1 ring-border",
    text: "text-muted-foreground",
    accentBg: "bg-muted",
    backGlow: "shadow-md",
    innerBorder: "border-border",
    cornerAccent: "text-muted-foreground",
  },
};

export const getCardRarityStyle = (rarity?: Rarity): CardRarityStyle => {
  if (!rarity || !cardRarityStyles[rarity]) {
    return cardRarityStyles.C;
  }
  return cardRarityStyles[rarity];
};
