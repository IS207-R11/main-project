'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { toast } from 'react-toastify';
import { useAuth } from '@/context/AuthContext';
import { useConfirm } from '@/context/ConfirmContext';
import { meApi, systemDishesApi } from '@/api';
import type { EatenEntry, MealSessionCode } from '@/api/types';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Spinner } from '@/components/ui/spinner';
import { Skeleton } from '@/components/ui/skeleton';
import { Image } from '@/components/ui/image';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faBookOpen,
  faUtensils,
  faPlus,
  faTrashCan,
  faClock,
  faPencil,
  faFire,
  faArrowRightToBracket,
  faCalendarDays,
} from '@fortawesome/free-solid-svg-icons';

const MEAL_SESSIONS: { value: MealSessionCode; label: string }[] = [
  { value: 'BREAKFAST', label: 'Bữa sáng' },
  { value: 'LUNCH', label: 'Bữa trưa' },
  { value: 'DINNER', label: 'Bữa tối' },
  { value: 'SNACK', label: 'Ăn vặt' },
];

const sessionLabel = (value: MealSessionCode) => MEAL_SESSIONS.find((s) => s.value === value)?.label ?? value;

/** Gợi ý bữa theo giờ hiện tại. */
const guessSession = (): MealSessionCode => {
  const hour = new Date().getHours();
  if (hour < 10) return 'BREAKFAST';
  if (hour < 15) return 'LUNCH';
  if (hour < 21) return 'DINNER';
  return 'SNACK';
};

const toDateInput = (date: Date) => {
  const offset = date.getTimezoneOffset() * 60000;
  return new Date(date.getTime() - offset).toISOString().slice(0, 10);
};

interface DishOption {
  id: number;
  title: string;
  total_calo: number;
}

const PAGE_SIZE = 15;

export default function DiaryPage() {
  const { user, isAuthenticated, isLoading: authLoading, openAuthModal } = useAuth();
  const { confirm } = useConfirm();

  const [entries, setEntries] = useState<EatenEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [actionId, setActionId] = useState<number | null>(null);
  const [totalCount, setTotalCount] = useState(0);
  const [totalCalo, setTotalCalo] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);

  // Bộ lọc khoảng ngày (mặc định 7 ngày gần nhất)
  const [fromDate, setFromDate] = useState(() => toDateInput(new Date(Date.now() - 6 * 86400000)));
  const [toDate, setToDate] = useState(() => toDateInput(new Date()));

  // Form thêm/sửa
  const [recordModalOpen, setRecordModalOpen] = useState(false);
  const [editItem, setEditItem] = useState<EatenEntry | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [dishOptions, setDishOptions] = useState<DishOption[]>([]);
  const [selectedDish, setSelectedDish] = useState<DishOption | null>(null);
  const [mealSession, setMealSession] = useState<MealSessionCode>(guessSession());
  const [note, setNote] = useState('');
  const [formSaving, setFormSaving] = useState(false);

  const loadEntries = useCallback(async () => {
    if (!isAuthenticated) return;
    try {
      setLoading(true);
      const res = await meApi.listEaten({
        from: fromDate || undefined,
        to: toDate || undefined,
        page: currentPage,
        per_page: PAGE_SIZE,
      });
      setEntries(res.data);
      setTotalCount(res.total);
      setTotalCalo(res.total_calo);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Không tải được nhật ký ăn uống');
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated, fromDate, toDate, currentPage]);

  useEffect(() => {
    loadEntries();
  }, [loadEntries]);

  // Tìm món trong kho món chuẩn vị
  useEffect(() => {
    if (!searchQuery.trim()) {
      setDishOptions([]);
      return;
    }
    const timeout = setTimeout(async () => {
      try {
        const res = await systemDishesApi.list({ search: searchQuery.trim(), limit: 8 });
        setDishOptions(res.data.map((d) => ({ id: d.id, title: d.title, total_calo: d.total_calo })));
      } catch {
        setDishOptions([]);
      }
    }, 250);
    return () => clearTimeout(timeout);
  }, [searchQuery]);

  const handleOpenCreateModal = () => {
    setEditItem(null);
    setSelectedDish(null);
    setSearchQuery('');
    setNote('');
    setMealSession(guessSession());
    setRecordModalOpen(true);
  };

  const handleOpenEditModal = (item: EatenEntry) => {
    setEditItem(item);
    setSelectedDish(
      item.dish
        ? { id: item.dish.id, title: item.dish.title, total_calo: item.dish.total_calo }
        : { id: item.dish_id, title: `Món #${item.dish_id}`, total_calo: 0 }
    );
    setSearchQuery('');
    setNote(item.note || '');
    setMealSession(item.meal_session);
    setRecordModalOpen(true);
  };

  const handleSubmitForm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDish) {
      toast.error('Vui lòng chọn một món ăn từ danh sách tìm kiếm');
      return;
    }

    try {
      setFormSaving(true);
      const payload = { dish_id: selectedDish.id, meal_session: mealSession, note: note.trim() || null };
      if (editItem) {
        await meApi.updateEaten(editItem.id, payload);
      } else {
        await meApi.addEaten(payload);
      }
      setRecordModalOpen(false);
      toast.success(editItem ? 'Cập nhật nhật ký bữa ăn thành công!' : 'Đã thêm món vào nhật ký ăn uống!');
      await loadEntries();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Lỗi khi lưu thông tin món ăn');
    } finally {
      setFormSaving(false);
    }
  };

  const handleDelete = async (id: number) => {
    const ok = await confirm({
      title: 'Xóa bữa ăn',
      description: 'Bạn có chắc chắn muốn xóa bản ghi bữa ăn này khỏi nhật ký?',
      confirmText: 'Xóa bản ghi',
      variant: 'destructive',
    });
    if (!ok) return;
    setActionId(id);
    try {
      await meApi.deleteEaten(id);
      toast.success('Đã xóa món ăn khỏi nhật ký!');
      await loadEntries();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Lỗi khi xóa bản ghi nhật ký');
    } finally {
      setActionId(null);
    }
  };

  if (authLoading) {
    return (
      <div className="min-h-[calc(100vh-4rem)] py-10 px-4 sm:px-6">
        <div className="container mx-auto max-w-4xl space-y-4">
          <Skeleton className="h-24 w-full rounded-3xl" />
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-20 w-full rounded-2xl" />
          ))}
        </div>
      </div>
    );
  }

  if (!isAuthenticated || !user) {
    return (
      <div className="container mx-auto max-w-lg py-20 px-4 text-center space-y-4">
        <div className="size-16 rounded-full bg-secondary/15 flex items-center justify-center mx-auto text-secondary text-2xl">
          <FontAwesomeIcon icon={faBookOpen} />
        </div>
        <h1 className="text-2xl font-extrabold text-foreground">Nhật Ký Ăn Uống</h1>
        <p className="text-sm text-muted-foreground">
          Đăng nhập để ghi chép các món ăn hằng ngày, theo dõi lượng calo và xem lại lịch sử ăn uống của bạn.
        </p>
        <Button onClick={() => openAuthModal('login')} className="font-bold gap-2">
          <FontAwesomeIcon icon={faArrowRightToBracket} />
          <span>Đăng Nhập Ngay</span>
        </Button>
      </div>
    );
  }

  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));

  return (
    <div className="min-h-[calc(100vh-4rem)] py-10 px-4 sm:px-6">
      <div className="container mx-auto max-w-4xl space-y-8">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-6 rounded-3xl bg-card border border-border shadow-md">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <FontAwesomeIcon icon={faBookOpen} className="text-secondary text-xl" />
              <h1 className="text-2xl font-black text-foreground">Nhật Ký Ăn Uống</h1>
            </div>
            <p className="text-xs text-muted-foreground">Ghi nhận các món bạn đã ăn và theo dõi tổng năng lượng nạp vào.</p>
          </div>
          <Button onClick={handleOpenCreateModal} className="font-bold gap-1.5 rounded-full cursor-pointer shadow-md">
            <FontAwesomeIcon icon={faPlus} className="text-xs" />
            <span>Ghi Món Vừa Ăn</span>
          </Button>
        </div>

        {/* Bộ lọc khoảng ngày + tổng quan */}
        <div className="flex flex-col md:flex-row gap-3 md:items-end justify-between bg-card p-4 rounded-2xl border border-border">
          <div className="flex flex-wrap items-end gap-3">
            <label className="space-y-1 text-xs font-semibold text-foreground">
              <span className="flex items-center gap-1.5">
                <FontAwesomeIcon icon={faCalendarDays} className="text-muted-foreground" /> Từ ngày
              </span>
              <Input
                type="date"
                value={fromDate}
                max={toDate || undefined}
                onChange={(e) => {
                  setFromDate(e.target.value);
                  setCurrentPage(1);
                }}
                className="text-xs w-40"
              />
            </label>
            <label className="space-y-1 text-xs font-semibold text-foreground">
              <span>Đến ngày</span>
              <Input
                type="date"
                value={toDate}
                min={fromDate || undefined}
                onChange={(e) => {
                  setToDate(e.target.value);
                  setCurrentPage(1);
                }}
                className="text-xs w-40"
              />
            </label>
          </div>
          <div className="flex gap-3 text-xs">
            <div className="px-4 py-2 rounded-xl bg-muted/60 border border-border">
              <div className="text-muted-foreground">Số bữa</div>
              <div className="text-lg font-black text-foreground">{totalCount}</div>
            </div>
            <div className="px-4 py-2 rounded-xl bg-orange-500/10 border border-orange-500/20">
              <div className="text-muted-foreground flex items-center gap-1">
                <FontAwesomeIcon icon={faFire} className="text-orange-500" /> Tổng năng lượng
              </div>
              <div className="text-lg font-black text-foreground">{Math.round(totalCalo).toLocaleString('vi-VN')} kcal</div>
            </div>
          </div>
        </div>

        <Dialog open={recordModalOpen} onOpenChange={setRecordModalOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle className="text-lg font-bold">
                {editItem ? 'Chỉnh Sửa Bữa Ăn' : 'Ghi Nhận Món Vừa Ăn'}
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground">
                Chọn món trong kho Món Ngon Chuẩn Vị để AnGi tính năng lượng giúp bạn.
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleSubmitForm} className="space-y-4 mt-2">
              <div className="space-y-1 relative">
                <label className="text-xs font-semibold text-foreground">Chọn món ăn *</label>
                {selectedDish ? (
                  <div className="flex items-center justify-between p-2.5 rounded-xl border border-secondary bg-secondary/10">
                    <span className="text-xs font-bold text-foreground">
                      {selectedDish.title}
                      {selectedDish.total_calo > 0 && (
                        <span className="ml-2 font-normal text-muted-foreground">~{Math.round(selectedDish.total_calo)} kcal</span>
                      )}
                    </span>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => setSelectedDish(null)}
                      className="text-xs h-6 px-2 text-destructive"
                    >
                      Đổi món
                    </Button>
                  </div>
                ) : (
                  <>
                    <Input
                      type="text"
                      placeholder="Gõ tên món để tìm (Canh chua, Bò kho, Gà hấp...)"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                    />
                    {dishOptions.length > 0 && (
                      <div className="absolute top-full left-0 right-0 z-20 mt-1 bg-popover border border-border rounded-xl shadow-lg p-1 max-h-48 overflow-y-auto">
                        {dishOptions.map((opt) => (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => {
                              setSelectedDish(opt);
                              setDishOptions([]);
                            }}
                            className="w-full text-left px-3 py-2 text-xs rounded-lg hover:bg-muted font-medium cursor-pointer transition-colors flex justify-between gap-2"
                          >
                            <span>{opt.title}</span>
                            <span className="text-muted-foreground">{Math.round(opt.total_calo)} kcal</span>
                          </button>
                        ))}
                      </div>
                    )}
                  </>
                )}
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-foreground">Bữa ăn *</label>
                <div className="grid grid-cols-4 gap-2">
                  {MEAL_SESSIONS.map((s) => (
                    <button
                      key={s.value}
                      type="button"
                      onClick={() => setMealSession(s.value)}
                      aria-pressed={mealSession === s.value}
                      className={`py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                        mealSession === s.value
                          ? 'bg-primary text-primary-foreground border-primary'
                          : 'bg-muted/50 border-border text-muted-foreground hover:text-foreground'
                      }`}
                    >
                      {s.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-foreground">Ghi chú (tùy chọn)</label>
                <Input
                  type="text"
                  maxLength={500}
                  placeholder="Ví dụ: Ăn trưa cùng đồng nghiệp, hơi mặn..."
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <Button type="button" variant="outline" onClick={() => setRecordModalOpen(false)}>
                  Hủy
                </Button>
                <Button type="submit" disabled={formSaving} className="font-bold">
                  {formSaving ? <Spinner /> : editItem ? 'Cập Nhật' : 'Lưu Ghi Nhận'}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>

        {loading ? (
          <div className="space-y-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-20 w-full rounded-2xl" />
            ))}
          </div>
        ) : entries.length === 0 ? (
          <div className="text-center py-16 p-8 rounded-3xl bg-card border border-border space-y-3">
            <div className="size-12 rounded-full bg-muted flex items-center justify-center mx-auto text-muted-foreground">
              <FontAwesomeIcon icon={faUtensils} />
            </div>
            <h3 className="font-bold text-base text-foreground">Chưa có bữa ăn nào trong khoảng thời gian này</h3>
            <p className="text-xs text-muted-foreground max-w-sm mx-auto">
              Ghi lại các món bạn ăn hôm nay để theo dõi năng lượng nạp vào mỗi ngày!
            </p>
            <Button onClick={handleOpenCreateModal} size="sm" className="font-bold mt-2">
              <FontAwesomeIcon icon={faPlus} className="mr-1.5" />
              Ghi Món Ăn
            </Button>
          </div>
        ) : (
          <div className="space-y-3">
            {entries.map((item) => {
              if (actionId === item.id) {
                return <Skeleton key={item.id} className="h-20 w-full rounded-2xl" />;
              }
              const title = item.dish?.title || `Món ăn #${item.dish_id}`;

              return (
                <div
                  key={item.id}
                  className="p-4 sm:p-5 rounded-2xl bg-card border border-border shadow-xs hover:border-secondary/40 transition-all flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
                >
                  <div className="flex items-start gap-4">
                    <Image
                      src={item.dish?.image_url}
                      alt={title}
                      className="w-14 h-14 rounded-xl object-cover border border-border shrink-0"
                    />
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        {item.dish ? (
                          <Link href={`/mon-an/${item.dish.slug}`} className="font-bold text-sm text-foreground hover:text-primary">
                            {title}
                          </Link>
                        ) : (
                          <h4 className="font-bold text-sm text-foreground">{title}</h4>
                        )}
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-secondary/15 text-secondary">
                          {sessionLabel(item.meal_session)}
                        </span>
                        <span className="text-[10px] text-muted-foreground flex items-center gap-1">
                          <FontAwesomeIcon icon={faClock} className="text-[9px]" />
                          {new Date(item.eaten_at).toLocaleString('vi-VN')}
                        </span>
                        {item.dish && (
                          <span className="text-[10px] text-orange-600 font-semibold">
                            {Math.round(item.dish.total_calo)} kcal
                          </span>
                        )}
                      </div>
                      {item.note ? (
                        <p className="text-xs text-muted-foreground italic">&ldquo;{item.note}&rdquo;</p>
                      ) : (
                        <p className="text-[11px] text-muted-foreground/60">Không có ghi chú</p>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 self-end sm:self-center">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleOpenEditModal(item)}
                      className="rounded-full h-8 w-8 p-0 text-muted-foreground hover:text-foreground hover:bg-muted"
                      title="Sửa bữa ăn"
                    >
                      <FontAwesomeIcon icon={faPencil} className="text-xs" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleDelete(item.id)}
                      className="text-destructive hover:bg-destructive/10 rounded-full h-8 w-8 p-0 cursor-pointer"
                      title="Xóa mục này"
                    >
                      <FontAwesomeIcon icon={faTrashCan} className="text-xs" />
                    </Button>
                  </div>
                </div>
              );
            })}

            {totalCount > PAGE_SIZE && (
              <div className="flex justify-between items-center pt-4">
                <span className="text-xs text-muted-foreground">
                  Trang {currentPage} / {totalPages}
                </span>
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" disabled={currentPage <= 1} onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}>
                    Trang trước
                  </Button>
                  <Button variant="outline" size="sm" disabled={currentPage >= totalPages} onClick={() => setCurrentPage((p) => p + 1)}>
                    Trang sau
                  </Button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
