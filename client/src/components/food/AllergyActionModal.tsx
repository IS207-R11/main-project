'use client';

import React, { useState, useEffect } from 'react';
import { toast } from '@/components/ui/toast';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faTriangleExclamation } from '@fortawesome/free-solid-svg-icons';
import { systemDishesApi } from '@/api';

interface IngredientItem {
  /** null với nguyên liệu suy luận từ văn bản công thức (không thể lưu làm dị ứng). */
  ingredient_id?: number | null;
  name: string;
}

interface AllergyActionModalProps {
  isOpen: boolean;
  onClose: () => void;
  dish: {
    id: number;
    title: string;
    image_url?: string | null;
    ingredients?: IngredientItem[];
    allergy_ingredients?: IngredientItem[];
  } | null;
  onConfirmSuccess: () => void;
}

export const AllergyActionModal: React.FC<AllergyActionModalProps> = ({
  isOpen,
  onClose,
  dish,
  onConfirmSuccess,
}) => {
  const [selectedKeys, setSelectedKeys] = useState<string[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen) {
      setSelectedKeys([]);
    }
  }, [isOpen, dish?.id]);

  if (!dish) return null;

  const sourceIngredients =
    dish.allergy_ingredients && dish.allergy_ingredients.length > 0
      ? dish.allergy_ingredients
      : dish.ingredients ?? [];

  const selectableIngredients: (IngredientItem & { key: string })[] = [];
  const seenKeys = new Set<string>();
  for (const ing of sourceIngredients) {
    const cleanName = (ing.name || '').trim();
    if (!cleanName) continue;
    const key = cleanName.toLowerCase();
    if (seenKeys.has(key)) continue;
    seenKeys.add(key);
    selectableIngredients.push({ ...ing, name: cleanName, key });
  }

  const toggleIngredient = (key: string) => {
    setSelectedKeys((prev) =>
      prev.includes(key) ? prev.filter((item) => item !== key) : [...prev, key]
    );
  };

  const handleConfirm = async () => {
    setIsSubmitting(true);
    try {
      const chosen = selectableIngredients.filter((ing) => selectedKeys.includes(ing.key));
      const selectedIds = chosen
        .filter((ing): ing is IngredientItem & { ingredient_id: number; key: string } => typeof ing.ingredient_id === 'number')
        .map((ing) => ing.ingredient_id);
      const selectedNames = chosen
        .filter((ing) => typeof ing.ingredient_id !== 'number')
        .map((ing) => ing.name);

      await systemDishesApi.toggleInteraction(
        dish.id,
        'ALLERGY',
        selectedIds.length > 0 ? selectedIds : undefined,
        selectedNames.length > 0 ? selectedNames : undefined
      );

      const totalSelected = selectedIds.length + selectedNames.length;
      if (totalSelected > 0) {
        toast.warning(
          `Đã chặn món "${dish.title}" và lưu ${totalSelected} nguyên liệu vào Hồ sơ dị ứng!`
        );
      } else {
        toast.info(`Đã đưa món "${dish.title}" vào danh sách món dị ứng cá nhân.`);
      }
      onConfirmSuccess();
      onClose();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Lỗi khi lưu dị ứng.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader className="pr-7 space-y-2 text-left">
          <div className="flex items-center gap-2.5">
            <span className="size-8 rounded-lg bg-amber-500/15 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
              <FontAwesomeIcon icon={faTriangleExclamation} className="text-sm" />
            </span>
            <DialogTitle>Đánh dấu dị ứng món ăn</DialogTitle>
          </div>
          <DialogDescription className="text-sm leading-relaxed">
            Bạn muốn tránh món <strong className="text-foreground font-semibold">“{dish.title}”</strong>?
          </DialogDescription>
        </DialogHeader>

        {/* Ingredient Selection — flat section without box-in-box nesting */}
        <div className="space-y-3">
          <div className="space-y-1">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-foreground">
                Chọn nguyên liệu gây dị ứng (tùy chọn)
              </span>
              {selectedKeys.length > 0 && (
                <span className="text-xs font-semibold text-primary tabular-nums">
                  Đã chọn {selectedKeys.length}
                </span>
              )}
            </div>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Hệ thống sẽ lưu vào Hồ sơ dị ứng và tự động ẩn các món khác chứa nguyên liệu đã chọn.
            </p>
          </div>

          {selectableIngredients.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-60 overflow-y-auto pr-1 custom-scrollbar">
              {selectableIngredients.map((ing) => {
                const checked = selectedKeys.includes(ing.key);
                return (
                  <label
                    key={ing.key}
                    className={`flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer select-none ${
                      checked
                        ? 'bg-primary/10 border-primary text-foreground font-semibold'
                        : 'bg-background border-border hover:border-foreground/30 text-foreground'
                    }`}
                  >
                    <Checkbox
                      checked={checked}
                      onCheckedChange={() => toggleIngredient(ing.key)}
                      className="size-4 shrink-0"
                    />
                    <span className="truncate" title={ing.name}>{ing.name}</span>
                  </label>
                );
              })}
            </div>
          ) : (
            <p className="text-xs text-muted-foreground italic py-1">
              Món này chưa có chi tiết danh sách nguyên liệu — hệ thống sẽ ẩn riêng món này.
            </p>
          )}

          {/* Quiet left-accent note instead of loud boxed alert */}
          <p className="border-l-2 border-destructive/60 pl-3 py-0.5 text-xs text-muted-foreground leading-relaxed">
            Món này sẽ được ẩn khỏi trang Tra cứu và Gợi ý nhanh. Bạn luôn có thể gỡ bỏ lại trong{' '}
            <span className="font-medium text-foreground">Hồ sơ cá nhân</span>.
          </p>
        </div>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onClose}
            disabled={isSubmitting}
          >
            Hủy
          </Button>
          <Button
            type="button"
            size="sm"
            onClick={handleConfirm}
            disabled={isSubmitting}
            className="bg-primary hover:bg-primary/90 text-primary-foreground font-semibold"
          >
            {isSubmitting ? 'Đang lưu...' : 'Xác nhận dị ứng'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
