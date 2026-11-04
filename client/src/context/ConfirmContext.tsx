'use client';

import React, { createContext, useContext, useState, useCallback } from 'react';
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogFooter,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faTriangleExclamation,
  faQuestionCircle,
} from '@fortawesome/free-solid-svg-icons';

export interface ConfirmDialogOptions {
  title?: string;
  description: string;
  confirmText?: string;
  cancelText?: string;
  variant?: 'destructive' | 'default' | 'warning';
  icon?: any;
}

interface ConfirmContextType {
  confirm: (options: ConfirmDialogOptions | string) => Promise<boolean>;
}

const ConfirmContext = createContext<ConfirmContextType | undefined>(undefined);

export function ConfirmProvider({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const [options, setOptions] = useState<ConfirmDialogOptions>({
    title: 'Xác nhận thao tác',
    description: '',
    confirmText: 'Đồng ý',
    cancelText: 'Hủy bỏ',
    variant: 'default',
  });
  const [resolver, setResolver] = useState<((value: boolean) => void) | null>(null);

  const confirm = useCallback((opts: ConfirmDialogOptions | string): Promise<boolean> => {
    return new Promise((resolve) => {
      if (typeof opts === 'string') {
        const isDelete =
          opts.toLowerCase().includes('xóa') ||
          opts.toLowerCase().includes('khóa') ||
          opts.toLowerCase().includes('từ chối');
        setOptions({
          title: isDelete ? 'Xác nhận xử lý' : 'Xác nhận thao tác',
          description: opts,
          confirmText: isDelete ? 'Xác nhận' : 'Đồng ý',
          cancelText: 'Hủy bỏ',
          variant: isDelete ? 'destructive' : 'default',
        });
      } else {
        setOptions({
          title: opts.title || (opts.variant === 'destructive' ? 'Cảnh báo thao tác' : 'Xác nhận'),
          description: opts.description,
          confirmText: opts.confirmText || 'Đồng ý',
          cancelText: opts.cancelText || 'Hủy bỏ',
          variant: opts.variant || 'default',
          icon: opts.icon,
        });
      }
      setResolver(() => resolve);
      setOpen(true);
    });
  }, []);

  const handleCancel = () => {
    setOpen(false);
    if (resolver) resolver(false);
  };

  const handleConfirm = () => {
    setOpen(false);
    if (resolver) resolver(true);
  };

  const isDestructive = options.variant === 'destructive';

  return (
    <ConfirmContext.Provider value={{ confirm }}>
      {children}
      <AlertDialog open={open} onOpenChange={(isOpen) => !isOpen && handleCancel()}>
        <AlertDialogContent className="max-w-md rounded-3xl border border-border bg-card p-6 shadow-2xl backdrop-blur-md">
          <AlertDialogHeader className="space-y-3 text-left">
            <div className="flex items-center gap-3">
              <div
                className={`flex size-11 shrink-0 items-center justify-center rounded-2xl ${
                  isDestructive
                    ? 'bg-destructive/15 text-destructive'
                    : 'bg-primary/15 text-primary'
                }`}
              >
                <FontAwesomeIcon
                  icon={
                    options.icon ||
                    (isDestructive ? faTriangleExclamation : faQuestionCircle)
                  }
                  className="text-lg"
                />
              </div>
              <AlertDialogTitle className="text-base font-extrabold text-foreground tracking-tight">
                {options.title}
              </AlertDialogTitle>
            </div>
            <AlertDialogDescription className="text-sm font-medium text-muted-foreground leading-relaxed pt-1">
              {options.description}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="mt-5 flex-row items-center justify-end gap-2.5 pt-3 border-t border-border">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleCancel}
              className="h-9 px-4 rounded-xl text-xs font-bold hover:bg-muted cursor-pointer"
            >
              {options.cancelText}
            </Button>
            <Button
              type="button"
              size="sm"
              variant={isDestructive ? 'destructive' : 'default'}
              onClick={handleConfirm}
              className={`h-9 px-5 rounded-xl text-xs font-extrabold shadow-sm cursor-pointer ${
                !isDestructive
                  ? 'bg-primary hover:bg-primary/90 text-primary-foreground'
                  : 'bg-destructive hover:bg-destructive/90 text-destructive-foreground'
              }`}
            >
              {options.confirmText}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </ConfirmContext.Provider>
  );
}

export function useConfirm() {
  const context = useContext(ConfirmContext);
  if (!context) {
    throw new Error('useConfirm must be used within a ConfirmProvider');
  }
  return context;
}
