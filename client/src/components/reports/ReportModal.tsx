'use client';

import React, { useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { feedbackApi } from '@/api';
import type { FeedbackType } from '@/api/types';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Spinner } from '@/components/ui/spinner';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faPaperPlane,
  faTriangleExclamation,
  faCommentDots,
  faCheck,
} from '@fortawesome/free-solid-svg-icons';

interface ReportModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export const ReportModal: React.FC<ReportModalProps> = ({ open, onOpenChange }) => {
  const { isAuthenticated, openAuthModal } = useAuth();
  const [type, setType] = useState<FeedbackType>('COMMENT');
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg(null);

    if (!isAuthenticated) {
      onOpenChange(false);
      openAuthModal('login');
      return;
    }

    if (content.trim().length < 10) {
      setMsg({ text: 'Nội dung góp ý/mô tả lỗi cần ít nhất 10 ký tự', type: 'error' });
      return;
    }

    try {
      setLoading(true);
      await feedbackApi.create({
        type,
        title: title.trim() || undefined,
        content: content.trim(),
      });
      setMsg({ text: 'Cảm ơn bạn! Phản hồi đã được gửi thành công.', type: 'success' });
      setTimeout(() => {
        setTitle('');
        setContent('');
        setMsg(null);
        onOpenChange(false);
      }, 1500);
    } catch (err: unknown) {
      setMsg({ text: err instanceof Error ? err.message : 'Lỗi gửi báo cáo', type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader className="pr-7 space-y-2 text-left">
          <div className="flex items-center gap-2.5">
            <span className="size-8 rounded-lg bg-primary/15 text-primary flex items-center justify-center shrink-0">
              <FontAwesomeIcon icon={faCommentDots} className="text-xs" />
            </span>
            <DialogTitle>Góp ý & Báo lỗi</DialogTitle>
          </div>
          <DialogDescription className="text-xs leading-relaxed">
            Ý kiến của bạn giúp chúng tôi cải thiện công thức và trải nghiệm mỗi ngày.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          {msg && (
            <div
              className={`border-l-2 pl-3 py-1 text-xs flex items-center gap-2 ${
                msg.type === 'success'
                  ? 'border-emerald-500 text-emerald-600 dark:text-emerald-400'
                  : 'border-destructive text-destructive'
              }`}
            >
              <FontAwesomeIcon icon={msg.type === 'success' ? faCheck : faTriangleExclamation} />
              <span>{msg.text}</span>
            </div>
          )}

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-foreground block">Loại phản hồi</label>
            <div className="grid grid-cols-2 gap-2 p-1 rounded-lg bg-muted border border-border">
              <button
                type="button"
                onClick={() => setType('COMMENT')}
                className={`h-8.5 px-3 rounded-md text-xs font-semibold transition-all cursor-pointer ${
                  type === 'COMMENT'
                    ? 'bg-card text-foreground shadow-2xs'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                Đóng góp ý kiến
              </button>
              <button
                type="button"
                onClick={() => setType('ERROR')}
                className={`h-8.5 px-3 rounded-md text-xs font-semibold transition-all cursor-pointer ${
                  type === 'ERROR'
                    ? 'bg-card text-destructive shadow-2xs'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                Báo lỗi ứng dụng
              </button>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-foreground block">Tiêu đề (tùy chọn)</label>
            <Input
              type="text"
              placeholder="Tóm tắt ngắn gọn nội dung..."
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-foreground block">
              Nội dung chi tiết <span className="text-destructive">*</span>
            </label>
            <Textarea
              rows={4}
              placeholder="Mô tả cụ thể sự cố hoặc đề xuất tính năng mới..."
              value={content}
              onChange={(e) => setContent(e.target.value)}
              required
            />
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onOpenChange(false)}
            >
              Hủy
            </Button>
            <Button type="submit" size="sm" disabled={loading} className="font-semibold gap-1.5">
              {loading ? (
                <Spinner />
              ) : (
                <>
                  <FontAwesomeIcon icon={faPaperPlane} className="text-xs" />
                  <span>Gửi phản hồi</span>
                </>
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};
