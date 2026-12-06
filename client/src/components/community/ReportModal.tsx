'use client';

import React, { useState } from 'react';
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
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faFlag } from '@fortawesome/free-solid-svg-icons';
import { moderationApi } from '@/api';

const VIOLATION_REASONS = [
  'Spam / Quảng cáo',
  'Ngôn từ đả kích / Thù địch',
  'Nội dung không liên quan đến ẩm thực',
  'Hình ảnh phản cảm',
  'Công thức nguy hiểm / Độc hại',
];

interface ReportModalProps {
  isOpen: boolean;
  onClose: () => void;
  targetType: 'POST' | 'COMMENT';
  targetId: number;
  targetTitle?: string;
}

export const ReportModal: React.FC<ReportModalProps> = ({
  isOpen,
  onClose,
  targetType,
  targetId,
  targetTitle,
}) => {
  const [selectedReason, setSelectedReason] = useState<string>(VIOLATION_REASONS[0]);
  const [description, setDescription] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // [Thuyết trình slide 8, 9] Gửi báo cáo vi phạm từ giao diện
  const handleSubmit = async () => {
    setIsSubmitting(true);
    try {
      const data = await moderationApi.report({
        target_type: targetType,
        target_id: targetId,
        reason: selectedReason,
        description: description.trim() || undefined,
      });
      toast.info(data.message || 'Báo cáo vi phạm đã được gửi đến ban quản trị.');
      onClose();
      setDescription('');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Lỗi khi gửi báo cáo.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader className="pr-7 space-y-2 text-left">
          <div className="flex items-center gap-2.5">
            <span className="size-8 rounded-lg bg-destructive/15 text-destructive flex items-center justify-center shrink-0">
              <FontAwesomeIcon icon={faFlag} className="text-xs" />
            </span>
            <DialogTitle>Báo cáo vi phạm</DialogTitle>
          </div>
          <DialogDescription className="text-xs leading-relaxed">
            Báo cáo {targetType === 'POST' ? 'bài viết' : 'bình luận'}{' '}
            {targetTitle ? <strong className="text-foreground">“{targetTitle}”</strong> : ''} vi phạm tiêu chuẩn cộng đồng.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-2">
            <Label className="text-xs font-semibold text-foreground">Lý do vi phạm</Label>
            <div className="space-y-1.5">
              {VIOLATION_REASONS.map((r) => (
                <label
                  key={r}
                  className={`flex items-center gap-2.5 px-3 py-2.5 rounded-lg border text-xs font-medium cursor-pointer transition-colors ${
                    selectedReason === r
                      ? 'border-primary bg-primary/10 text-foreground font-semibold'
                      : 'border-border bg-background hover:border-foreground/30 text-foreground'
                  }`}
                >
                  <input
                    type="radio"
                    name="reason"
                    checked={selectedReason === r}
                    onChange={() => setSelectedReason(r)}
                    className="accent-primary"
                  />
                  <span>{r}</span>
                </label>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs font-semibold text-foreground">Mô tả thêm (tùy chọn)</Label>
            <Textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Cung cấp thêm chi tiết để ban quản trị xử lý nhanh hơn..."
              rows={3}
              className="resize-none"
            />
          </div>
        </div>

        <DialogFooter>
          <Button type="button" variant="outline" size="sm" onClick={onClose} disabled={isSubmitting}>
            Hủy
          </Button>
          <Button
            type="button"
            size="sm"
            onClick={handleSubmit}
            disabled={isSubmitting}
            className="bg-destructive hover:bg-destructive/90 text-destructive-foreground font-semibold"
          >
            {isSubmitting ? 'Đang gửi...' : 'Gửi báo cáo'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
