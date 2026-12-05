'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faMagnifyingGlass,
  faFire,
  faClock,
  faUsers,
  faPlus,
  faBookmark,
  faCamera,
  faFlag,
  faFilter,
  faFolderPlus,
  faAward,
  faUtensils,
  faXmark,
  faLayerGroup,
  faBowlRice,
  faBowlFood,
  faLeaf,
  faCookieBite,
  faAppleWhole,
  faFish,
  faMugHot,
  faFireFlameCurved,
  faRotateLeft,
} from '@fortawesome/free-solid-svg-icons';
import { ChevronDownIcon, CheckIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { ReportModal } from '@/components/community/ReportModal';
import { DataPagination } from '@/components/ui/data-pagination';
import { useAuth } from '@/context/AuthContext';
import { toast } from '@/components/ui/toast';
import { communityApi, ApiError } from '@/api';

function getTopicVisual(title: string) {
  const t = title.toLowerCase();
  if (t.includes('chay')) {
    return { icon: faLeaf, color: 'text-emerald-600 dark:text-emerald-400' };
  }
  if (t.includes('eat clean') || t.includes('giảm cân') || t.includes('kiêng') || t.includes('salad') || t.includes('dinh dưỡng')) {
    return { icon: faAppleWhole, color: 'text-teal-600 dark:text-teal-400' };
  }
  if (t.includes('phở') || t.includes('bún') || t.includes('mì') || t.includes('súp') || t.includes('canh') || t.includes('lẩu')) {
    return { icon: faBowlFood, color: 'text-orange-500' };
  }
  if (t.includes('ăn vặt') || t.includes('tráng miệng') || t.includes('bánh') || t.includes('chè')) {
    return { icon: faCookieBite, color: 'text-rose-500' };
  }
  if (t.includes('nhậu') || t.includes('tiệc') || t.includes('nướng')) {
    return { icon: faFireFlameCurved, color: 'text-red-500' };
  }
  if (t.includes('hải sản') || t.includes('cá') || t.includes('tôm')) {
    return { icon: faFish, color: 'text-sky-500' };
  }
  if (t.includes('uống') || t.includes('trà') || t.includes('cà phê') || t.includes('nước')) {
    return { icon: faMugHot, color: 'text-amber-600 dark:text-amber-400' };
  }
  if (t.includes('cơm') || t.includes('gia đình')) {
    return { icon: faBowlRice, color: 'text-amber-500' };
  }
  return { icon: faUtensils, color: 'text-primary' };
}

const EXCLUDE_GROUPS = [
  {
    id: 'seafood',
    label: 'Hải sản',
    items: [
      { value: 'tôm', label: 'Tôm' },
      { value: 'cua', label: 'Cua' },
      { value: 'mực', label: 'Mực' },
      { value: 'cá', label: 'Cá' },
      { value: 'nghêu', label: 'Nghêu' },
      { value: 'hàu', label: 'Hàu' },
      { value: 'hải sản', label: 'Hải sản' },
      { value: 'nước mắm', label: 'Nước mắm' },
    ],
  },
  {
    id: 'meat',
    label: 'Thịt & Trứng',
    items: [
      { value: 'thịt bò', label: 'Thịt bò' },
      { value: 'thịt heo', label: 'Thịt heo' },
      { value: 'thịt gà', label: 'Thịt gà' },
      { value: 'thịt vịt', label: 'Thịt vịt' },
      { value: 'trứng', label: 'Trứng' },
      { value: 'nội tạng', label: 'Nội tạng' },
      { value: 'mỡ', label: 'Mỡ heo' },
    ],
  },
  {
    id: 'spice',
    label: 'Gia vị',
    items: [
      { value: 'ớt', label: 'Ớt' },
      { value: 'hành', label: 'Hành' },
      { value: 'tỏi', label: 'Tỏi' },
      { value: 'ngò', label: 'Ngò rí' },
      { value: 'rau răm', label: 'Rau răm' },
      { value: 'mắm tôm', label: 'Mắm tôm' },
      { value: 'sả', label: 'Sả' },
      { value: 'gừng', label: 'Gừng' },
    ],
  },
  {
    id: 'dairy',
    label: 'Hạt & Sữa',
    items: [
      { value: 'đậu phộng', label: 'Đậu phộng' },
      { value: 'mè', label: 'Mè (vừng)' },
      { value: 'sữa', label: 'Sữa' },
      { value: 'phô mai', label: 'Phô mai' },
      { value: 'bơ', label: 'Bơ' },
      { value: 'đậu nành', label: 'Đậu nành' },
      { value: 'nấm', label: 'Nấm' },
      { value: 'bột mì', label: 'Bột mì' },
    ],
  },
] as const;

const EXCLUDE_LABEL_MAP: Record<string, string> = Object.fromEntries(
  EXCLUDE_GROUPS.flatMap((g) => g.items.map((i) => [i.value, i.label]))
);

type ServingsFilter = 'all' | '1-2' | '3-4' | '5+';
type CookTimeFilter = 'all' | '15' | '30' | '60' | '60+';

const SERVINGS_OPTIONS: { value: ServingsFilter; label: string }[] = [
  { value: 'all', label: 'Tất cả' },
  { value: '1-2', label: '1–2 người' },
  { value: '3-4', label: '3–4 người' },
  { value: '5+', label: '5+ người' },
];

const COOK_TIME_OPTIONS: { value: CookTimeFilter; label: string }[] = [
  { value: 'all', label: 'Tất cả' },
  { value: '15', label: '≤ 15 phút' },
  { value: '30', label: '≤ 30 phút' },
  { value: '60', label: '≤ 60 phút' },
  { value: '60+', label: '> 60 phút' },
];

function parseCookTimeMinutes(raw: string | null | undefined): number | null {
  if (!raw) return null;
  const s = raw.toLowerCase().trim();
  let total = 0;
  const hourMatch = s.match(/(\d+(?:[.,]\d+)?)\s*(?:giờ|tiếng|h)/);
  if (hourMatch) {
    total += parseFloat(hourMatch[1].replace(',', '.')) * 60;
  }
  const minMatch = s.match(/(\d+)\s*(?:phút|p\b|m\b)/);
  if (minMatch) {
    total += parseInt(minMatch[1], 10);
  }
  if (total === 0) {
    const plainNum = s.match(/(\d+)/);
    if (plainNum) total = parseInt(plainNum[1], 10);
  }
  return total > 0 ? Math.round(total) : null;
}

const POSTS_PER_PAGE = 6;

export default function CommunityPage() {
  const { isAuthenticated, openAuthModal } = useAuth();

  const requireLogin = (message: string): boolean => {
    if (isAuthenticated) return true;
    toast.info(message);
    openAuthModal('login');
    return false;
  };

  const [topics, setTopics] = useState<any[]>([]);
  const [selectedTopicId, setSelectedTopicId] = useState<number | null>(null);
  const [posts, setPosts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [search, setSearch] = useState('');
  const [servingsFilter, setServingsFilter] = useState<ServingsFilter>('all');
  const [cookTimeFilter, setCookTimeFilter] = useState<CookTimeFilter>('all');
  const [excludedTerms, setExcludedTerms] = useState<string[]>([]);
  const [excludeInput, setExcludeInput] = useState('');
  const [sort, setSort] = useState<'newest' | 'popular'>('newest');
  const [currentPage, setCurrentPage] = useState(1);
  const feedTopRef = useRef<HTMLDivElement>(null);

  const excludeParam = excludedTerms.join(',');

  const activeFiltersCount =
    (selectedTopicId !== null ? 1 : 0) +
    (servingsFilter !== 'all' ? 1 : 0) +
    (cookTimeFilter !== 'all' ? 1 : 0) +
    excludedTerms.length;

  const resetAllSidebarFilters = () => {
    setSelectedTopicId(null);
    setServingsFilter('all');
    setCookTimeFilter('all');
    setExcludedTerms([]);
    setExcludeInput('');
  };

  const selectedTopic = topics.find((t) => t.id === selectedTopicId) ?? null;
  const selectedTopicVisual = selectedTopic
    ? getTopicVisual(selectedTopic.title || '')
    : { icon: faLayerGroup, color: 'text-primary' };

  const servingsLabel =
    SERVINGS_OPTIONS.find((o) => o.value === servingsFilter)?.label ?? 'Tất cả';
  const cookTimeLabel =
    COOK_TIME_OPTIONS.find((o) => o.value === cookTimeFilter)?.label ?? 'Tất cả';

  const visiblePosts = posts.filter((post) => {
    // 1. Servings filter
    if (servingsFilter !== 'all') {
      const sv = Number(post.servings) || 0;
      if (servingsFilter === '1-2' && (sv < 1 || sv > 2)) return false;
      if (servingsFilter === '3-4' && (sv < 3 || sv > 4)) return false;
      if (servingsFilter === '5+' && sv < 5) return false;
    }

    // 2. Cook time filter
    if (cookTimeFilter !== 'all') {
      const mins = parseCookTimeMinutes(post.cook_time);
      if (mins === null) return false;
      if (cookTimeFilter === '15' && mins > 15) return false;
      if (cookTimeFilter === '30' && mins > 30) return false;
      if (cookTimeFilter === '60' && mins > 60) return false;
      if (cookTimeFilter === '60+' && mins <= 60) return false;
    }

    return true;
  });

  const totalPages = Math.max(1, Math.ceil(visiblePosts.length / POSTS_PER_PAGE));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedPosts = visiblePosts.slice(
    (safePage - 1) * POSTS_PER_PAGE,
    safePage * POSTS_PER_PAGE
  );

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
    feedTopRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  useEffect(() => {
    setCurrentPage(1);
  }, [selectedTopicId, sort, excludeParam, servingsFilter, cookTimeFilter, search]);

  const toggleExcludedTerm = (term: string) => {
    const clean = term.trim().toLowerCase();
    if (!clean) return;
    setExcludedTerms((prev) =>
      prev.includes(clean) ? prev.filter((t) => t !== clean) : [...prev, clean]
    );
  };

  const handleAddExcludeTerm = (e: React.FormEvent) => {
    e.preventDefault();
    const parts = excludeInput
      .split(',')
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean);
    if (parts.length === 0) return;
    setExcludedTerms((prev) => {
      const next = [...prev];
      for (const p of parts) {
        if (!next.includes(p)) next.push(p);
      }
      return next;
    });
    setExcludeInput('');
  };

  // Report Modal
  const [reportModalOpen, setReportModalOpen] = useState(false);
  const [reportTarget, setReportTarget] = useState<{ id: number; title: string }>({ id: 0, title: '' });

  // Create Topic Modal
  const [topicModalOpen, setTopicModalOpen] = useState(false);
  const [newTopicTitle, setNewTopicTitle] = useState('');
  const [newTopicDesc, setNewTopicDesc] = useState('');

  const fetchTopics = async () => {
    try {
      const data = await communityApi.listTopics();
      setTopics(data.data || []);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchPosts = async (searchOverride?: string) => {
    setLoading(true);
    try {
      const effectiveSearch = searchOverride !== undefined ? searchOverride : search;
      const data = await communityApi.listPosts({
        sort,
        limit: 50,
        topic_id: selectedTopicId ?? undefined,
        search: effectiveSearch.trim() || undefined,
        exclude: excludeParam || undefined,
      });
      setPosts(data.data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTopics();
  }, []);

  useEffect(() => {
    fetchPosts();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedTopicId, sort, excludeParam]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchPosts();
  };

  const handleCreateTopic = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTopicTitle.trim()) return;

    try {
      await communityApi.createTopic({
        title: newTopicTitle.trim(),
        description: newTopicDesc.trim() || undefined,
      });
      toast.success(`Đã tạo chủ đề "${newTopicTitle}" thành công!`);
      setTopicModalOpen(false);
      setNewTopicTitle('');
      setNewTopicDesc('');
      fetchTopics();
    } catch (err) {
      const suggested = (err instanceof ApiError ? (err.data as { suggested_topic?: { title: string } } | undefined) : undefined)
        ?.suggested_topic;
      if (err instanceof ApiError && err.status === 409 && suggested) {
        toast.warning(`Chủ đề tương tự "${suggested.title}" đã có sẵn. Hãy tham gia chia sẻ vào chủ đề này!`);
      } else {
        toast.error(err instanceof Error ? err.message : 'Lỗi khi tạo chủ đề.');
      }
    }
  };

  return (
    <div className="min-h-screen pb-20">
      {/* ================= EDITORIAL COMMUNITY HEADER & SEARCH ================= */}
      <section className="border-b border-border bg-card/75 backdrop-blur-sm">
        <div className="container mx-auto max-w-6xl px-4 sm:px-6 pt-6 sm:pt-8 pb-5 space-y-4 sm:space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="space-y-1">
              <p className="text-xs font-semibold text-primary">Cộng đồng Bếp Việt</p>
              <h1 className="font-heading text-2xl sm:text-4xl font-semibold tracking-tight text-foreground">
                Công thức chia sẻ từ <span className="text-primary">gian bếp thật</span>
              </h1>
            </div>

            <div className="grid grid-cols-2 sm:flex items-center gap-2.5 w-full sm:w-auto shrink-0">
              <Button
                variant="outline"
                size="sm"
                onClick={() => requireLogin('Đăng nhập để tạo chủ đề mới nhé!') && setTopicModalOpen(true)}
                className="rounded-lg h-9 px-3.5 text-xs font-semibold gap-1.5 border-border hover:bg-muted cursor-pointer w-full sm:w-auto"
              >
                <FontAwesomeIcon icon={faFolderPlus} className="text-muted-foreground text-xs" />
                <span>Tạo chủ đề</span>
              </Button>

              <Link href="/cong-dong/tao-mon" className="w-full sm:w-auto">
                <Button
                  size="sm"
                  className="rounded-lg h-9 px-4 text-xs font-semibold gap-1.5 bg-primary hover:bg-primary/90 text-primary-foreground active:translate-y-px cursor-pointer w-full sm:w-auto"
                >
                  <FontAwesomeIcon icon={faPlus} className="text-xs" />
                  <span>Viết món mới</span>
                </Button>
              </Link>
            </div>
          </div>

          <form
            onSubmit={handleSearchSubmit}
            className="flex items-center max-w-xl bg-background border border-input rounded-lg px-3.5 h-10 focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/15 transition-all"
          >
            <FontAwesomeIcon icon={faMagnifyingGlass} className="text-muted-foreground mr-2.5 text-xs" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm công thức cộng đồng (VD: sườn xào chua ngọt, phở bò...)"
              className="w-full bg-transparent text-sm font-medium focus:outline-none placeholder:text-muted-foreground"
            />
          </form>
        </div>
      </section>

      {/* ================= MAIN COMMUNITY CONTENT ================= */}
      <div className="container mx-auto max-w-6xl px-4 sm:px-6 pt-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* LEFT: Feed (8 cols) */}
          <div ref={feedTopRef} className="lg:col-span-8 space-y-6 scroll-mt-24">
            {/* Filter Tabs: Mới Nhất | Phổ Biến */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
              <div className="flex items-center gap-4">
                <button
                  onClick={() => setSort('newest')}
                  className={`text-sm font-extrabold pb-2 transition-colors relative cursor-pointer ${
                    sort === 'newest' ? 'text-primary' : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  Mới Nhất
                  {sort === 'newest' && (
                    <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-primary rounded-full" />
                  )}
                </button>
                <button
                  onClick={() => setSort('popular')}
                  className={`text-sm font-extrabold pb-2 transition-colors relative cursor-pointer ${
                    sort === 'popular' ? 'text-primary' : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  Phổ Biến Nhất
                  {sort === 'popular' && (
                    <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-primary rounded-full" />
                  )}
                </button>
              </div>

              <span className="text-xs text-muted-foreground font-semibold tabular-nums">
                {visiblePosts.length} công thức chia sẻ
              </span>
            </div>

            {/* Top 3 Featured Recipes (Editorial Numbered Ranks) */}
            {visiblePosts.length >= 3 && !search && activeFiltersCount === 0 && safePage === 1 && (
              <div className="bg-card p-5 rounded-xl border border-border space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="font-heading text-base font-semibold text-foreground">
                    Công thức nổi bật tuần này
                  </h2>
                  <span className="text-xs text-muted-foreground">Top 3</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  {visiblePosts.slice(0, 3).map((p, idx) => {
                    const firstStepImg = p.steps?.find((s: any) => Boolean(s?.image))?.image;
                    return (
                      <Link
                        key={p.id}
                        href={`/cong-dong/bai-viet/${p.id}`}
                        className="group block space-y-2.5"
                      >
                        <div className="relative aspect-[4/3] rounded-lg overflow-hidden bg-muted border border-border">
                          <img
                            src={firstStepImg || 'https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&w=400&q=80'}
                            alt={p.title}
                            className="h-full w-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                          />
                          <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded-md bg-card/95 border border-border text-[11px] font-semibold text-foreground tabular-nums">
                            0{idx + 1}
                          </span>
                        </div>
                        <p className="font-heading text-sm font-semibold text-foreground group-hover:text-primary transition-colors line-clamp-1">
                          {p.title}
                        </p>
                      </Link>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Post Feed List (Cookpad Style) */}
            {loading ? (
              <div className="space-y-4">
                {Array.from({ length: 4 }).map((_, i) => (
                  <Skeleton key={i} className="h-44 w-full rounded-2xl" />
                ))}
              </div>
            ) : visiblePosts.length === 0 ? (
              <div className="text-center py-14 bg-card rounded-xl border border-dashed border-border p-8 space-y-3">
                <FontAwesomeIcon icon={faUtensils} className="text-2xl text-muted-foreground/40" />
                <h3 className="font-heading text-lg font-semibold text-foreground">Chưa có công thức nào phù hợp</h3>
                <p className="text-xs text-muted-foreground max-w-sm mx-auto leading-relaxed">
                  {activeFiltersCount > 0
                    ? 'Thử nới lỏng bộ lọc khẩu phần, thời gian nấu hoặc nguyên liệu loại trừ nhé.'
                    : 'Hãy là người đầu tiên chia sẻ công thức nấu ăn của bạn cho cộng đồng.'}
                </p>
                {activeFiltersCount > 0 ? (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={resetAllSidebarFilters}
                    className="rounded-lg font-semibold text-xs mt-2 cursor-pointer gap-1.5"
                  >
                    <FontAwesomeIcon icon={faRotateLeft} className="text-[11px]" />
                    <span>Đặt lại bộ lọc</span>
                  </Button>
                ) : (
                  <Link href="/cong-dong/tao-mon">
                    <Button size="sm" className="rounded-lg font-semibold text-xs bg-primary text-primary-foreground mt-2 cursor-pointer">
                      + Viết công thức ngay
                    </Button>
                  </Link>
                )}
              </div>
            ) : (
              <div className="space-y-4">
                {paginatedPosts.map((post) => {
                  const cover =
                    post.steps?.find((s: any) => Boolean(s?.image))?.image ||
                    'https://monngonmoingay.com/wp-content/uploads/2015/08/Canh-chua-ca-loc-540-360.jpg';
                  const ingredientsSnippet = Array.isArray(post.ingredients) ? post.ingredients.slice(0, 4).join(', ') : '';

                  return (
                    <article
                      key={post.id}
                      className="group bg-card rounded-xl border border-border p-4 transition-all duration-150 hover:-translate-y-0.5 hover:border-foreground/20 flex flex-col sm:flex-row gap-4"
                    >
                      {/* Left Thumbnail */}
                      <Link
                        href={`/cong-dong/bai-viet/${post.id}`}
                        className="relative w-full sm:w-40 aspect-[4/3] sm:aspect-square rounded-lg overflow-hidden bg-muted shrink-0"
                      >
                        <img
                          src={cover}
                          alt={post.title}
                          className="h-full w-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                        />
                      </Link>

                      {/* Right Details */}
                      <div className="flex-1 min-w-0 flex flex-col justify-between gap-3">
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-semibold text-primary">
                              {post.topic_title || 'Món ngon gia đình'}
                            </span>

                            <button
                              onClick={() => {
                                if (!requireLogin('Đăng nhập để báo cáo vi phạm nhé!')) return;
                                setReportTarget({ id: post.id, title: post.title });
                                setReportModalOpen(true);
                              }}
                              className="text-muted-foreground hover:text-destructive text-xs transition-colors p-1 cursor-pointer"
                              title="Báo cáo vi phạm"
                              aria-label="Báo cáo vi phạm"
                            >
                              <FontAwesomeIcon icon={faFlag} className="text-[11px]" />
                            </button>
                          </div>

                          <Link href={`/cong-dong/bai-viet/${post.id}`}>
                            <h3 className="font-heading font-semibold text-lg text-foreground group-hover:text-primary transition-colors line-clamp-2 leading-snug">
                              {post.title}
                            </h3>
                          </Link>

                          {post.story && (
                            <p className="text-sm text-muted-foreground line-clamp-2 leading-relaxed">
                              {post.story}
                            </p>
                          )}

                          {ingredientsSnippet && (
                            <p className="text-xs text-muted-foreground line-clamp-1">
                              Nguyên liệu: {ingredientsSnippet}
                            </p>
                          )}
                        </div>

                        {/* Metadata row */}
                        <div className="pt-3 border-t border-border/80 flex flex-wrap items-center justify-between gap-2 text-xs text-foreground/90 tabular-nums">
                          <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1">
                            <span className="inline-flex items-center gap-1.5 font-medium">
                              <FontAwesomeIcon icon={faClock} className="text-[11px] text-amber-500" />
                              <span>{post.cook_time || '30 phút'}</span>
                            </span>
                            <span className="inline-flex items-center gap-1.5 font-medium">
                              <FontAwesomeIcon icon={faUsers} className="text-[11px] text-sky-500" />
                              <span>{post.servings} người</span>
                            </span>
                            {post.cooksnap_count > 0 && (
                              <span className="inline-flex items-center gap-1.5 font-medium">
                                <FontAwesomeIcon icon={faCamera} className="text-[11px] text-primary" />
                                <span>{post.cooksnap_count} ảnh thành phẩm</span>
                              </span>
                            )}
                          </div>

                          <div className="flex items-center gap-2 font-medium text-foreground">
                            <span className="size-6 rounded-full bg-muted border border-border text-foreground text-[11px] flex items-center justify-center font-semibold">
                              {post.author_name ? post.author_name.charAt(0).toUpperCase() : 'U'}
                            </span>
                            <span className="truncate max-w-[140px]">{post.author_name || 'Đầu bếp'}</span>
                          </div>
                        </div>
                      </div>
                    </article>
                  );
                })}

                <DataPagination
                  currentPage={safePage}
                  totalRecords={visiblePosts.length}
                  pageSize={POSTS_PER_PAGE}
                  onPageChange={handlePageChange}
                  isLoading={loading}
                  className="pt-4 border-t border-border"
                />
              </div>
            )}
          </div>

          {/* RIGHT: Single Compact Sticky Filter Card (4 cols) */}
          <aside className="lg:col-span-4 lg:sticky lg:top-20 self-start">
            <div className="bg-card p-4 sm:p-5 rounded-xl border border-border space-y-4">
              {/* Header */}
              <div className="flex items-center justify-between gap-2 pb-3 border-b border-border">
                <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
                  <FontAwesomeIcon icon={faFilter} className="text-primary text-xs" />
                  <span className="font-heading">Bộ lọc công thức</span>
                  {activeFiltersCount > 0 && (
                    <span className="text-[11px] font-sans font-semibold px-1.5 py-0.5 rounded-md bg-primary/12 text-primary tabular-nums">
                      {activeFiltersCount}
                    </span>
                  )}
                </div>
                {activeFiltersCount > 0 && (
                  <button
                    type="button"
                    onClick={resetAllSidebarFilters}
                    title="Đặt lại bộ lọc"
                    aria-label="Đặt lại bộ lọc"
                    className="size-7 rounded-md inline-flex items-center justify-center text-muted-foreground hover:text-destructive hover:bg-muted transition-colors cursor-pointer"
                  >
                    <FontAwesomeIcon icon={faRotateLeft} className="text-xs" />
                  </button>
                )}
              </div>

              {/* Row 0: Chủ đề */}
              <div className="space-y-1.5 min-w-0">
                <label className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                  <FontAwesomeIcon icon={faLayerGroup} className="text-primary text-[11px]" />
                  <span>Chủ đề</span>
                </label>
                <Select
                  value={selectedTopicId === null ? 'all' : String(selectedTopicId)}
                  onValueChange={(val) => {
                    if (!val || val === 'all') setSelectedTopicId(null);
                    else setSelectedTopicId(Number(val));
                  }}
                >
                  <SelectTrigger className="w-full h-9 rounded-lg bg-background border-input text-xs font-medium">
                    <SelectValue>
                      <span className="inline-flex items-center gap-2 min-w-0">
                        <FontAwesomeIcon
                          icon={selectedTopicVisual.icon}
                          className={`text-[11px] shrink-0 ${selectedTopicVisual.color}`}
                        />
                        <span className="truncate">
                          {selectedTopic ? selectedTopic.title : 'Tất cả chủ đề'}
                        </span>
                      </span>
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent alignItemWithTrigger={false}>
                    <SelectItem value="all">
                      <FontAwesomeIcon icon={faLayerGroup} className="text-primary text-[11px] shrink-0" />
                      <span>Tất cả chủ đề</span>
                    </SelectItem>
                    {topics.map((t) => {
                      const visual = getTopicVisual(t.title || '');
                      return (
                        <SelectItem key={t.id} value={String(t.id)}>
                          <FontAwesomeIcon icon={visual.icon} className={`text-[11px] shrink-0 ${visual.color}`} />
                          <span>{t.title}</span>
                          <span className="text-[11px] text-muted-foreground tabular-nums">({t.post_count})</span>
                        </SelectItem>
                      );
                    })}
                  </SelectContent>
                </Select>
              </div>

              {/* Row 1: Khẩu phần + Thời gian nấu (2 compact dropdowns side-by-side) */}
              <div className="grid grid-cols-2 gap-2.5">
                <div className="space-y-1.5 min-w-0">
                  <label className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                    <FontAwesomeIcon icon={faUsers} className="text-sky-500 text-[11px]" />
                    <span>Khẩu phần</span>
                  </label>
                  <Select
                    value={servingsFilter}
                    onValueChange={(val) => val && setServingsFilter(val as ServingsFilter)}
                  >
                    <SelectTrigger className="w-full h-9 rounded-lg bg-background border-input text-xs font-medium">
                      <SelectValue>{servingsLabel}</SelectValue>
                    </SelectTrigger>
                    <SelectContent alignItemWithTrigger={false}>
                      {SERVINGS_OPTIONS.map((opt) => (
                        <SelectItem key={opt.value} value={opt.value}>
                          {opt.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5 min-w-0">
                  <label className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                    <FontAwesomeIcon icon={faClock} className="text-amber-500 text-[11px]" />
                    <span>Thời gian</span>
                  </label>
                  <Select
                    value={cookTimeFilter}
                    onValueChange={(val) => val && setCookTimeFilter(val as CookTimeFilter)}
                  >
                    <SelectTrigger className="w-full h-9 rounded-lg bg-background border-input text-xs font-medium">
                      <SelectValue>{cookTimeLabel}</SelectValue>
                    </SelectTrigger>
                    <SelectContent alignItemWithTrigger={false}>
                      {COOK_TIME_OPTIONS.map((opt) => (
                        <SelectItem key={opt.value} value={opt.value}>
                          {opt.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {/* Row 2: Loại trừ nguyên liệu (Grouped Dropdown + Custom Input) */}
              <div className="space-y-2 pt-3 border-t border-border/80">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-foreground">
                    Loại trừ nguyên liệu
                  </span>
                  {excludedTerms.length > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        setExcludedTerms([]);
                        setExcludeInput('');
                      }}
                      title={`Xóa ${excludedTerms.length} nguyên liệu loại trừ`}
                      aria-label="Xóa tất cả nguyên liệu loại trừ"
                      className="size-6 rounded-md inline-flex items-center justify-center text-muted-foreground hover:text-destructive hover:bg-muted transition-colors cursor-pointer"
                    >
                      <FontAwesomeIcon icon={faXmark} className="text-xs" />
                    </button>
                  )}
                </div>

                {/* Multi-select Checkbox Popover (stays open on every click) */}
                <Popover>
                  <PopoverTrigger
                    render={
                      <button
                        type="button"
                        className="flex w-full h-9 items-center justify-between gap-2 rounded-lg border border-input bg-background px-3 text-xs font-medium transition-colors outline-none select-none cursor-pointer hover:border-foreground/25 focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
                      >
                        <span
                          className={`truncate ${
                            excludedTerms.length > 0 ? 'text-foreground' : 'text-muted-foreground'
                          }`}
                        >
                          {excludedTerms.length > 0
                            ? `Đã chọn ${excludedTerms.length} nguyên liệu`
                            : 'Chọn nhanh nguyên liệu muốn tránh...'}
                        </span>
                        <ChevronDownIcon className="size-4 text-muted-foreground shrink-0" />
                      </button>
                    }
                  />
                  <PopoverContent
                    align="start"
                    sideOffset={6}
                    className="w-(--anchor-width) min-w-56 p-1.5 rounded-xl bg-popover text-popover-foreground border border-border shadow-xl ring-1 ring-border gap-0"
                  >
                    <div className="max-h-72 overflow-y-auto custom-scrollbar space-y-1.5">
                      {EXCLUDE_GROUPS.map((group) => (
                        <div key={group.id} className="space-y-0.5">
                          <div className="px-2.5 pt-1.5 pb-1 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                            {group.label}
                          </div>
                          {group.items.map((item) => {
                            const isChecked = excludedTerms.includes(item.value);
                            return (
                              <button
                                key={item.value}
                                type="button"
                                role="checkbox"
                                aria-checked={isChecked}
                                onClick={() => toggleExcludedTerm(item.value)}
                                className={`flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs sm:text-sm font-medium transition-colors cursor-pointer text-left ${
                                  isChecked
                                    ? 'bg-accent text-accent-foreground'
                                    : 'text-popover-foreground hover:bg-accent/70'
                                }`}
                              >
                                <span
                                  className={`size-4 rounded-[4px] border flex items-center justify-center shrink-0 transition-colors ${
                                    isChecked
                                      ? 'bg-primary border-primary text-primary-foreground'
                                      : 'border-input bg-background'
                                  }`}
                                >
                                  {isChecked && <CheckIcon className="size-3 stroke-[2.5]" />}
                                </span>
                                <span className="truncate">{item.label}</span>
                              </button>
                            );
                          })}
                        </div>
                      ))}
                    </div>
                  </PopoverContent>
                </Popover>

                {/* Custom exclusion input */}
                <form onSubmit={handleAddExcludeTerm} className="flex items-center gap-2">
                  <input
                    type="text"
                    value={excludeInput}
                    onChange={(e) => setExcludeInput(e.target.value)}
                    placeholder="Hoặc nhập nguyên liệu khác..."
                    aria-label="Thêm nguyên liệu muốn loại trừ"
                    className="flex-1 min-w-0 h-9 bg-background text-foreground border border-input rounded-lg px-3 text-xs font-medium placeholder:text-muted-foreground focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
                  />
                  <Button
                    type="submit"
                    variant="outline"
                    size="icon-sm"
                    disabled={!excludeInput.trim()}
                    title="Thêm nguyên liệu loại trừ"
                    aria-label="Thêm nguyên liệu loại trừ"
                    className="size-9 rounded-lg border-border shrink-0 cursor-pointer"
                  >
                    <FontAwesomeIcon icon={faPlus} className="text-xs" />
                  </Button>
                </form>

                {/* Active Excluded Chips (only renders when non-empty) */}
                {excludedTerms.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {excludedTerms.map((term) => (
                      <button
                        key={term}
                        type="button"
                        onClick={() => toggleExcludedTerm(term)}
                        title={`Bỏ loại trừ ${EXCLUDE_LABEL_MAP[term] ?? term}`}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-primary text-primary-foreground text-xs font-semibold transition-colors hover:bg-primary/90 cursor-pointer"
                      >
                        <span>
                          {EXCLUDE_LABEL_MAP[term] ?? (term.charAt(0).toUpperCase() + term.slice(1))}
                        </span>
                        <FontAwesomeIcon icon={faXmark} className="text-[10px]" />
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Row 4: Từ khóa phổ biến (gộp gọn trong cùng 1 khung) */}
              <div className="space-y-2 pt-3 border-t border-border/80">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-foreground">
                    Từ khóa phổ biến
                  </span>
                  {search.trim() && (
                    <button
                      type="button"
                      onClick={() => {
                        setSearch('');
                        fetchPosts('');
                      }}
                      title="Bỏ lọc từ khóa"
                      aria-label="Bỏ lọc từ khóa"
                      className="size-6 rounded-md inline-flex items-center justify-center text-muted-foreground hover:text-destructive hover:bg-muted transition-colors cursor-pointer"
                    >
                      <FontAwesomeIcon icon={faXmark} className="text-xs" />
                    </button>
                  )}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {['Sườn xào chua ngọt', 'Phở tái lăn', 'Canh chua cá lóc', 'Thịt kho tàu', 'Salad bơ mè', 'Sườn kho thơm'].map((tag) => {
                    const isActive = search.trim().toLowerCase() === tag.toLowerCase();
                    return (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => {
                          const next = isActive ? '' : tag;
                          setSearch(next);
                          fetchPosts(next);
                        }}
                        className={`text-xs font-medium px-2.5 py-1 rounded-lg border transition-colors cursor-pointer ${
                          isActive
                            ? 'bg-primary text-primary-foreground border-primary font-semibold'
                            : 'bg-background hover:bg-muted text-muted-foreground hover:text-foreground border-border'
                        }`}
                      >
                        {tag}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </aside>
        </div>
      </div>

      {/* Modal: Create Topic (Unified shadcn Dialog) */}
      <Dialog open={topicModalOpen} onOpenChange={setTopicModalOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader className="pr-8 text-left space-y-1.5 pb-3 border-b border-border">
            <DialogTitle className="text-xl">Tạo chủ đề món ăn mới</DialogTitle>
            <DialogDescription className="text-xs leading-relaxed">
              Hệ thống tự động kiểm tra để tránh tạo trùng lặp với các chủ đề đã có.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreateTopic} className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground block">
                Tên chủ đề <span className="text-destructive">*</span>
              </label>
              <Input
                type="text"
                required
                value={newTopicTitle}
                onChange={(e) => setNewTopicTitle(e.target.value)}
                placeholder="VD: Món Cuốn Ba Miền, Chè Truyền Thống..."
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground block">
                Mô tả chủ đề (tùy chọn)
              </label>
              <textarea
                value={newTopicDesc}
                onChange={(e) => setNewTopicDesc(e.target.value)}
                placeholder="Mô tả ngắn gọn thể loại món ăn trong chủ đề này..."
                rows={3}
                className="w-full bg-background border border-input rounded-lg px-3.5 py-2.5 text-sm text-foreground placeholder:text-muted-foreground/75 focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 resize-none leading-relaxed"
              />
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setTopicModalOpen(false)}
              >
                Hủy
              </Button>
              <Button
                type="submit"
                size="sm"
                className="bg-primary hover:bg-primary/90 text-primary-foreground font-semibold cursor-pointer"
              >
                Tạo chủ đề
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Report Modal */}
      <ReportModal
        isOpen={reportModalOpen}
        onClose={() => setReportModalOpen(false)}
        targetType="POST"
        targetId={reportTarget.id}
        targetTitle={reportTarget.title}
      />
    </div>
  );
}

