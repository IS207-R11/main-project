"use client";

import React, { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useGameSettings } from "@/context/GameSettingsContext";
import { systemDishesApi } from "@/api";
import { RotateCcw, Check, Search, Minus, Plus } from "lucide-react";
import {
  DietaryType,
  MealSessionType,
  isFoodMatchingFilter,
} from "@/lib/foodFilter";

/** Món có thể chọn vào bộ món riêng của mini-game (id = id món hệ thống). */
interface FoodOption {
  food_id: number;
  name: string;
  description?: string;
}

interface GameSettingsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  activeTab: "gacha" | "tinder";
}

export const GameSettingsDialog: React.FC<GameSettingsDialogProps> = ({
  open,
  onOpenChange,
  activeTab,
}) => {
  const {
    gachaSettings,
    tinderSettings,
    updateGachaSettings,
    updateTinderSettings,
    resetGachaSettings,
    resetTinderSettings,
  } = useGameSettings();

  const [availableFoods, setAvailableFoods] = useState<FoodOption[]>([]);
  const [foodSearch, setFoodSearch] = useState("");
  const [showFoodPicker, setShowFoodPicker] = useState(false);

  useEffect(() => {
    if (open && availableFoods.length === 0) {
      systemDishesApi
        .list({ limit: 100 })
        .then((res) => {
          setAvailableFoods(
            res.data.map((d) => ({
              food_id: d.id,
              name: d.title,
              description: d.parsed_instructions?.description,
            }))
          );
        })
        .catch(() => {});
    }
  }, [open, availableFoods.length]);

  const isGacha = activeTab === "gacha";

  const currentDietary: DietaryType =
    (isGacha ? gachaSettings.dietary : tinderSettings.dietary) || "all";
  const currentAllergies: string[] =
    (isGacha ? gachaSettings.allergies : tinderSettings.allergies) || [];
  const currentMealSession: MealSessionType =
    (isGacha ? gachaSettings.mealSession : tinderSettings.mealSession) || "all";
  const selectedFoodSet = isGacha
    ? gachaSettings.foodSet
    : tinderSettings.foodSet;
  const excludedCount = isGacha
    ? gachaSettings.numberOfExcludedEaten
    : tinderSettings.numberOfExcludedEaten;
  const excludeOrder = isGacha
    ? gachaSettings.typeOfExcludedEaten
    : tinderSettings.typeOfExcludedEaten;
  const excludePrevious = isGacha
    ? gachaSettings.excludedGachaSet
    : tinderSettings.excludedGachaSet;

  const setExcludedCount = (next: number) => {
    const clean = Math.max(0, Math.min(200, Math.floor(next) || 0));
    if (isGacha) {
      updateGachaSettings({ numberOfExcludedEaten: clean });
    } else {
      updateTinderSettings({ numberOfExcludedEaten: clean });
    }
  };

  const toggleFoodInSet = (foodId: number) => {
    if (isGacha) {
      const current = gachaSettings.foodSet;
      const next = current.includes(foodId)
        ? current.filter((id) => id !== foodId)
        : [...current, foodId];
      updateGachaSettings({ foodSet: next });
    } else {
      const current = tinderSettings.foodSet;
      const next = current.includes(foodId)
        ? current.filter((id) => id !== foodId)
        : [...current, foodId];
      updateTinderSettings({ foodSet: next });
    }
  };

  const clearFoodSet = () => {
    if (isGacha) {
      updateGachaSettings({ foodSet: [] });
    } else {
      updateTinderSettings({ foodSet: [] });
    }
  };

  const matchingFoodsCount =
    availableFoods.length > 0
      ? availableFoods.filter((f) =>
          isFoodMatchingFilter(f, {
            dietary: currentDietary,
            allergies: currentAllergies,
            mealSession: currentMealSession,
          })
        ).length
      : 0;

  const filteredFoods = availableFoods.filter((f) =>
    f.name.toLowerCase().includes(foodSearch.toLowerCase())
  );

  const excludeOrderLabel =
    excludeOrder === "newest"
      ? "Mới ăn gần nhất"
      : excludeOrder === "oldest"
      ? "Đã ăn từ lâu"
      : "Chọn ngẫu nhiên";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader className="pr-8 text-left space-y-1.5 pb-4 border-b border-border">
          <DialogTitle className="text-xl">
            {isGacha ? "Tùy chỉnh vòng quay" : "Tùy chỉnh quẹt món"}
          </DialogTitle>
          <DialogDescription className="text-xs leading-relaxed tabular-nums">
            {availableFoods.length > 0
              ? `Hiện có ${matchingFoodsCount.toLocaleString("vi-VN")} món phù hợp để đưa vào gợi ý.`
              : "Tùy chỉnh số lượng món, quy tắc loại trừ lịch sử và giới hạn thực đơn."}
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-5">
          {/* 1. Số lượng món mỗi lượt (Tinder only) */}
          {!isGacha && (
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between gap-2">
                <label className="text-xs font-semibold text-foreground">
                  Số lượng món mỗi lượt
                </label>
                <span className="text-xs font-semibold text-primary tabular-nums">
                  {tinderSettings.numberOfResult} món
                </span>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  aria-label="Giảm số lượng món"
                  onClick={() =>
                    updateTinderSettings({
                      numberOfResult: Math.max(1, tinderSettings.numberOfResult - 1),
                    })
                  }
                >
                  <Minus className="size-3.5" />
                </Button>
                <Input
                  type="text"
                  inputMode="numeric"
                  value={String(tinderSettings.numberOfResult)}
                  onChange={(e) => {
                    const digits = e.target.value.replace(/\D/g, "");
                    const val = Math.max(1, Math.min(50, parseInt(digits, 10) || 1));
                    updateTinderSettings({ numberOfResult: val });
                  }}
                  className="text-center font-semibold tabular-nums"
                />
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  aria-label="Tăng số lượng món"
                  onClick={() =>
                    updateTinderSettings({
                      numberOfResult: Math.min(50, tinderSettings.numberOfResult + 1),
                    })
                  }
                >
                  <Plus className="size-3.5" />
                </Button>
              </div>
              <p className="text-xs text-muted-foreground">
                Số thẻ món ăn xuất hiện trong mỗi bộ quẹt (từ 1 đến 50 món).
              </p>
            </div>
          )}

          {/* 2. Bỏ qua món đã ăn — clean stepper without leading-zero bug */}
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between gap-2">
              <label className="text-xs font-semibold text-foreground">
                Bỏ qua món đã ăn
              </label>
              <span className="text-xs font-medium text-muted-foreground tabular-nums">
                {excludedCount > 0 ? `${excludedCount} món` : "Không bỏ qua"}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="icon"
                aria-label="Giảm số món bỏ qua"
                disabled={excludedCount <= 0}
                onClick={() => setExcludedCount(excludedCount - 1)}
              >
                <Minus className="size-3.5" />
              </Button>
              <Input
                type="text"
                inputMode="numeric"
                value={excludedCount === 0 ? "" : String(excludedCount)}
                onChange={(e) => {
                  const digits = e.target.value.replace(/\D/g, "");
                  setExcludedCount(digits ? parseInt(digits, 10) : 0);
                }}
                placeholder="0"
                className="text-center font-semibold tabular-nums"
              />
              <Button
                type="button"
                variant="outline"
                size="icon"
                aria-label="Tăng số món bỏ qua"
                onClick={() => setExcludedCount(excludedCount + 1)}
              >
                <Plus className="size-3.5" />
              </Button>
            </div>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Số món trong lịch sử ăn uống bạn muốn tạm ẩn đi để đổi vị.
            </p>
          </div>

          {/* 3. Thứ tự bỏ qua món đã ăn */}
          {excludedCount > 0 && (
            <div className="flex flex-col gap-2">
              <label className="text-xs font-semibold text-foreground">
                Thứ tự bỏ qua món đã ăn
              </label>
              <Select
                value={excludeOrder}
                onValueChange={(val) => {
                  if (!val) return;
                  const v = val as "newest" | "oldest" | "random";
                  if (isGacha) {
                    updateGachaSettings({ typeOfExcludedEaten: v });
                  } else {
                    updateTinderSettings({ typeOfExcludedEaten: v });
                  }
                }}
              >
                <SelectTrigger className="w-full h-10 rounded-lg bg-background border-input text-sm font-medium">
                  <SelectValue placeholder="Chọn thứ tự bỏ qua...">
                    {excludeOrderLabel}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent alignItemWithTrigger={false}>
                  <SelectItem value="newest">Mới ăn gần nhất</SelectItem>
                  <SelectItem value="oldest">Đã ăn từ lâu</SelectItem>
                  <SelectItem value="random">Chọn ngẫu nhiên</SelectItem>
                </SelectContent>
              </Select>
            </div>
          )}

          {/* 4. Ẩn món từng quay trúng */}
          <label
            htmlFor="excludeGachaToggle"
            className={`flex items-start gap-3 p-3.5 rounded-xl border transition-colors cursor-pointer select-none ${
              excludePrevious
                ? "border-primary/50 bg-primary/[0.06]"
                : "border-border bg-background hover:border-foreground/25"
            }`}
          >
            <input
              id="excludeGachaToggle"
              type="checkbox"
              checked={excludePrevious}
              onChange={(e) => {
                const val = e.target.checked;
                if (isGacha) {
                  updateGachaSettings({ excludedGachaSet: val });
                } else {
                  updateTinderSettings({ excludedGachaSet: val });
                }
              }}
              className="size-4 mt-0.5 rounded border-input text-primary focus:ring-primary cursor-pointer accent-primary shrink-0"
            />
            <div className="flex flex-col gap-0.5">
              <span className="text-xs font-semibold text-foreground">
                Ẩn món từng quay trúng
              </span>
              <span className="text-xs text-muted-foreground leading-relaxed">
                Không gợi ý lại những món bạn đã từng quay ra trong các lần trước.
              </span>
            </div>
          </label>

          {/* 5. Giới hạn món cụ thể */}
          <div className="flex flex-col gap-3 pt-4 border-t border-border">
            <div className="flex items-center justify-between gap-3">
              <div className="flex flex-col gap-0.5">
                <span className="text-xs font-semibold text-foreground">
                  Giới hạn món cụ thể
                </span>
                <span className="text-xs text-muted-foreground tabular-nums">
                  {selectedFoodSet.length > 0
                    ? `Đã chọn ${selectedFoodSet.length} món`
                    : "Đang chọn từ tất cả món ăn"}
                </span>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {selectedFoodSet.length > 0 && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="xs"
                    onClick={clearFoodSet}
                    className="text-muted-foreground hover:text-destructive"
                  >
                    Xóa chọn
                  </Button>
                )}
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setShowFoodPicker(!showFoodPicker)}
                  className="text-xs font-semibold"
                >
                  {showFoodPicker ? "Thu gọn" : "Chọn món"}
                </Button>
              </div>
            </div>

            {showFoodPicker && (
              <div className="flex flex-col gap-3 pt-1">
                <div className="relative">
                  <Search className="size-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" />
                  <Input
                    type="text"
                    value={foodSearch}
                    onChange={(e) => setFoodSearch(e.target.value)}
                    placeholder="Tìm tên món..."
                    className="h-9 pl-9 text-xs"
                  />
                </div>
                <div className="max-h-44 overflow-y-auto custom-scrollbar flex flex-wrap gap-2 pr-1">
                  {filteredFoods.map((f) => {
                    const isSelected = selectedFoodSet.includes(f.food_id);
                    return (
                      <button
                        key={f.food_id}
                        type="button"
                        onClick={() => toggleFoodInSet(f.food_id)}
                        className={`text-xs px-3 py-1.5 rounded-lg border transition-colors cursor-pointer inline-flex items-center gap-1.5 ${
                          isSelected
                            ? "bg-primary text-primary-foreground border-primary font-semibold"
                            : "bg-background border-border text-foreground hover:border-foreground/30"
                        }`}
                      >
                        {isSelected && <Check className="size-3.5 shrink-0" />}
                        <span>{f.name}</span>
                      </button>
                    );
                  })}
                  {filteredFoods.length === 0 && (
                    <span className="text-xs text-muted-foreground py-2">
                      Không tìm thấy món ăn phù hợp.
                    </span>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        <DialogFooter className="sm:justify-between">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={isGacha ? resetGachaSettings : resetTinderSettings}
            className="text-xs text-muted-foreground hover:text-foreground gap-1.5"
          >
            <RotateCcw className="size-3.5" />
            <span>Mặc định</span>
          </Button>

          <Button
            type="button"
            size="sm"
            onClick={() => onOpenChange(false)}
            className="px-5 text-xs font-semibold bg-primary text-primary-foreground hover:bg-primary/90 cursor-pointer"
          >
            Hoàn tất
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
