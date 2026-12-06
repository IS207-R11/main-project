'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { toast } from '@/components/ui/toast';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faArrowLeft,
  faPlus,
  faTrash,
  faUtensils,
  faCamera,
  faFloppyDisk,
  faSpinner,
  faXmark,
} from '@fortawesome/free-solid-svg-icons';
import imageCompression from 'browser-image-compression';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useAuth } from '@/context/AuthContext';
import { communityApi, uploadApi } from '@/api';

export default function CreateRecipePage() {
  const router = useRouter();
  const { isAuthenticated, isLoading: authLoading, openAuthModal } = useAuth();

  const [topics, setTopics] = useState<any[]>([]);
  const [topicId, setTopicId] = useState<number>(1);
  const [title, setTitle] = useState('');
  const [story, setStory] = useState('');
  const [servings, setServings] = useState<number>(4);
  const [cookTime, setCookTime] = useState('30 phút');

  // Ingredients: free text items
  const [ingredients, setIngredients] = useState<string[]>([
    '500g thịt hoặc nguyên liệu chính',
    'Gia vị: muối, đường, hạt nêm, tiêu',
  ]);

  // Steps: numbered items with optional image
  const [steps, setSteps] = useState<{ step: number; text: string; image: string }[]>([
    { step: 1, text: 'Sơ chế nguyên liệu sạch sẽ và chuẩn bị sẵn sàng.', image: '' },
    { step: 2, text: 'Bắt đầu chế biến trên bếp với lửa vừa.', image: '' },
  ]);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [uploadingSteps, setUploadingSteps] = useState<Record<number, boolean>>({});

  useEffect(() => {
    communityApi
      .listTopics()
      .then((data) => {
        if (data.data.length > 0) {
          setTopics(data.data);
          setTopicId(data.data[0].id);
        }
      })
      .catch(() => toast.error('Không tải được danh sách chủ đề.'));
  }, []);

  // Đăng bài yêu cầu đăng nhập: mời đăng nhập ngay khi vào trang.
  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      openAuthModal('login');
    }
  }, [authLoading, isAuthenticated, openAuthModal]);

  const addIngredient = () => {
    setIngredients([...ingredients, '']);
  };

  const updateIngredient = (index: number, val: string) => {
    const next = [...ingredients];
    next[index] = val;
    setIngredients(next);
  };

  const removeIngredient = (index: number) => {
    setIngredients(ingredients.filter((_, i) => i !== index));
  };

  const addStep = () => {
    setSteps([...steps, { step: steps.length + 1, text: '', image: '' }]);
  };

  const updateStep = (index: number, field: 'text' | 'image', val: string) => {
    const next = [...steps];
    next[index][field] = val;
    setSteps(next);
  };

  const removeStep = (index: number) => {
    const next = steps.filter((_, i) => i !== index).map((s, idx) => ({ ...s, step: idx + 1 }));
    setSteps(next);
  };

  const handleStepImageUpload = async (index: number, e: React.ChangeEvent<HTMLInputElement>) => {
    const rawFile = e.target.files?.[0];
    e.target.value = '';
    if (!rawFile) return;

    if (!isAuthenticated) {
      toast.info('Vui lòng đăng nhập để tải ảnh lên.');
      openAuthModal('login');
      return;
    }

    if (!rawFile.type.startsWith('image/')) {
      toast.error('Vui lòng chọn tệp hình ảnh hợp lệ (JPG, PNG, WEBP, GIF).');
      return;
    }

    setUploadingSteps((prev) => ({ ...prev, [index]: true }));
    try {
      let fileToUpload: File = rawFile;
      if (rawFile.size > 1.5 * 1024 * 1024) {
        fileToUpload = await imageCompression(rawFile, {
          maxSizeMB: 1.5,
          maxWidthOrHeight: 1600,
          useWebWorker: true,
        });
      }

      if (fileToUpload.size >= 5 * 1024 * 1024) {
        toast.error('Ảnh vượt quá giới hạn 5MB. Vui lòng chọn ảnh nhỏ hơn.');
        return;
      }

      const res = await uploadApi.uploadImage(fileToUpload);
      const uploadedUrl = res.data?.secure_url || res.data?.url || '';
      if (!uploadedUrl) {
        throw new Error('Không nhận được đường dẫn ảnh từ Cloudinary.');
      }
      updateStep(index, 'image', uploadedUrl);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Lỗi khi tải ảnh lên Cloudinary.');
    } finally {
      setUploadingSteps((prev) => ({ ...prev, [index]: false }));
    }
  };

  // [Thuyết trình slide 8, 9] Form tạo công thức: kiểm tra sơ bộ, gửi lên API, chuyển sang trạng thái chờ duyệt
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      toast.error('Vui lòng nhập tiêu đề món ăn.');
      return;
    }

    const filteredIngredients = ingredients.filter((item) => item.trim());
    if (filteredIngredients.length === 0) {
      toast.error('Vui lòng thêm ít nhất một nguyên liệu.');
      return;
    }

    const filteredSteps = steps.filter((s) => s.text.trim());
    if (filteredSteps.length === 0) {
      toast.error('Vui lòng nhập ít nhất một bước thực hiện.');
      return;
    }

    if (!isAuthenticated) {
      toast.info('Đăng nhập để chia sẻ công thức nhé!');
      openAuthModal('login');
      return;
    }

    setIsSubmitting(true);
    try {
      const data = await communityApi.createPost({
        topic_id: topicId,
        title: title.trim(),
        story: story.trim() || undefined,
        servings: servings || 2,
        cook_time: cookTime || '30 phút',
        ingredients: filteredIngredients,
        steps: filteredSteps.map((s) => ({ text: s.text.trim(), image: s.image.trim() || null })),
      });
      // Bài của người dùng thường chờ kiểm duyệt; server trả thông báo phù hợp với trạng thái bài.
      toast.success(data.message || 'Đã gửi công thức thành công!');
      router.push(`/cong-dong/bai-viet/${data.data.id}`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Lỗi khi đăng bài.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen pb-24">
      {/* Top Breadcrumb */}
      <div className="border-b border-border bg-card/75 backdrop-blur-sm">
        <div className="container mx-auto max-w-3xl px-4 sm:px-6 py-3.5 flex items-center justify-between text-xs font-medium">
          <Link href="/cong-dong" className="text-muted-foreground hover:text-foreground inline-flex items-center gap-1.5 transition-colors">
            <FontAwesomeIcon icon={faArrowLeft} />
            <span>Quay lại Cộng đồng</span>
          </Link>
          <span className="text-foreground font-semibold">Chia sẻ công thức mới</span>
        </div>
      </div>

      <div className="container mx-auto max-w-3xl px-4 sm:px-6 pt-6 sm:pt-8">
        <form onSubmit={handleSubmit} className="space-y-5 sm:space-y-6">
          {/* Header Card */}
          <div className="bg-card p-4 sm:p-8 rounded-2xl border border-border space-y-5">
            <div className="space-y-1 border-b border-border pb-4">
              <p className="text-xs font-semibold text-primary">Cộng đồng Bếp Việt</p>
              <h1 className="font-heading text-2xl sm:text-3xl font-semibold text-foreground">
                Viết công thức mới
              </h1>
              <p className="text-xs text-muted-foreground">
                Công thức sẽ được xuất bản ngay sau khi gửi. Điền đầy đủ nguyên liệu và các bước để mọi người dễ nấu theo.
              </p>
            </div>

            {/* Title */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground block">
                Tên món ăn <span className="text-destructive">*</span>
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="VD: Sườn non kho thơm đậm đà, chuẩn vị mẹ nấu..."
                className="w-full h-11 bg-background border border-input rounded-lg px-3.5 text-base font-semibold text-foreground placeholder:text-muted-foreground/75 focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all"
              />
            </div>

            {/* Topic & Specs */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground block">Chủ đề</label>
                <Select
                  value={String(topicId)}
                  onValueChange={(val) => {
                    if (val) setTopicId(Number(val));
                  }}
                >
                  <SelectTrigger className="w-full h-10 rounded-lg bg-background border-input text-sm font-medium">
                    <SelectValue placeholder="Chọn chủ đề">
                      {topics.find((t) => t.id === topicId)?.title || 'Chọn chủ đề'}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent alignItemWithTrigger={false}>
                    {topics.map((t) => (
                      <SelectItem key={t.id} value={String(t.id)}>
                        {t.title}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground block">Khẩu phần (người)</label>
                <input
                  type="number"
                  min={1}
                  max={20}
                  value={servings}
                  onChange={(e) => setServings(Number(e.target.value))}
                  className="w-full h-10 bg-background border border-input rounded-lg px-3.5 text-sm font-medium text-foreground tabular-nums focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground block">Thời gian nấu</label>
                <input
                  type="text"
                  value={cookTime}
                  onChange={(e) => setCookTime(e.target.value)}
                  placeholder="VD: 30 phút, 1 tiếng..."
                  className="w-full h-10 bg-background border border-input rounded-lg px-3.5 text-sm font-medium text-foreground placeholder:text-muted-foreground/75 focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all"
                />
              </div>
            </div>

            {/* Story */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground block">
                Câu chuyện hoặc mẹo nhỏ (tùy chọn)
              </label>
              <textarea
                value={story}
                onChange={(e) => setStory(e.target.value)}
                placeholder="Chia sẻ lý do bạn thích món này, hoặc mẹo nhỏ giúp nấu ngon hơn..."
                rows={3}
                className="w-full bg-background border border-input rounded-lg px-3.5 py-2.5 text-sm text-foreground placeholder:text-muted-foreground/75 focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 resize-none leading-relaxed transition-all"
              />
            </div>
          </div>

          {/* Ingredients Section */}
          <div className="bg-card p-4 sm:p-8 rounded-2xl border border-border space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3.5">
              <div>
                <h2 className="font-heading font-semibold text-lg text-foreground">
                  Nguyên liệu <span className="text-destructive">*</span>
                </h2>
                <p className="text-xs text-muted-foreground">Mỗi dòng một nguyên liệu kèm định lượng</p>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={addIngredient}
                className="gap-1.5 font-semibold"
              >
                <FontAwesomeIcon icon={faPlus} className="text-xs" />
                <span>Thêm dòng</span>
              </Button>
            </div>

            <div className="space-y-2.5">
              {ingredients.map((ing, idx) => (
                <div key={idx} className="flex items-center gap-2.5">
                  <span className="w-6 text-xs font-semibold text-muted-foreground text-right tabular-nums shrink-0">
                    {idx + 1}.
                  </span>
                  <input
                    type="text"
                    value={ing}
                    onChange={(e) => updateIngredient(idx, e.target.value)}
                    placeholder="VD: 300g thịt bắp bò, 2 muỗng cà phê đường..."
                    className="w-full h-10 bg-background border border-input rounded-lg px-3.5 text-sm text-foreground placeholder:text-muted-foreground/75 focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all"
                  />
                  {ingredients.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeIngredient(idx)}
                      aria-label={`Xóa nguyên liệu ${idx + 1}`}
                      className="size-9 rounded-lg text-muted-foreground hover:text-destructive hover:bg-destructive/10 flex items-center justify-center shrink-0 transition-colors cursor-pointer"
                    >
                      <FontAwesomeIcon icon={faTrash} className="text-xs" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Steps Section */}
          <div className="bg-card p-4 sm:p-8 rounded-2xl border border-border space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3.5">
              <div>
                <h2 className="font-heading font-semibold text-lg text-foreground">
                  Các bước thực hiện <span className="text-destructive">*</span>
                </h2>
                <p className="text-xs text-muted-foreground">Mô tả rõ từng bước, có thể đính kèm ảnh chụp thực tế</p>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={addStep}
                className="gap-1.5 font-semibold"
              >
                <FontAwesomeIcon icon={faPlus} className="text-xs" />
                <span>Thêm bước</span>
              </Button>
            </div>

            <div className="space-y-5">
              {steps.map((st, idx) => (
                <div key={idx} className="space-y-3 pb-5 border-b border-border last:border-b-0 last:pb-0">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-primary tabular-nums">
                      Bước {st.step}
                    </span>
                    {steps.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeStep(idx)}
                        aria-label={`Xóa bước ${st.step}`}
                        className="text-xs text-muted-foreground hover:text-destructive px-2 py-1 rounded-md hover:bg-destructive/10 transition-colors cursor-pointer"
                      >
                        <FontAwesomeIcon icon={faTrash} />
                      </button>
                    )}
                  </div>

                  <textarea
                    value={st.text}
                    onChange={(e) => updateStep(idx, 'text', e.target.value)}
                    placeholder={`Mô tả chi tiết bước ${st.step}...`}
                    rows={3}
                    className="w-full bg-background border border-input rounded-lg px-3.5 py-2.5 text-sm text-foreground placeholder:text-muted-foreground/75 focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 resize-none leading-relaxed transition-all"
                  />

                  <div className="space-y-2.5">
                    {st.image ? (
                      <div className="relative inline-block">
                        <img
                          src={st.image}
                          alt={`Ảnh minh họa bước ${st.step}`}
                          className="max-h-44 rounded-lg object-cover border border-border"
                        />
                        <button
                          type="button"
                          onClick={() => updateStep(idx, 'image', '')}
                          aria-label={`Xóa ảnh bước ${st.step}`}
                          className="absolute -top-2 -right-2 size-6 rounded-full bg-destructive text-white flex items-center justify-center shadow-sm hover:brightness-110 cursor-pointer"
                          title="Xóa ảnh"
                        >
                          <FontAwesomeIcon icon={faXmark} className="text-[10px]" />
                        </button>
                      </div>
                    ) : null}

                    <div className="flex flex-wrap items-center gap-3">
                      <label
                        className={`inline-flex items-center gap-2 px-3.5 h-9 rounded-lg border border-border bg-background hover:bg-muted text-xs font-semibold text-foreground transition-colors ${
                          uploadingSteps[idx] ? 'opacity-60 pointer-events-none' : 'cursor-pointer'
                        }`}
                      >
                        <FontAwesomeIcon
                          icon={uploadingSteps[idx] ? faSpinner : faCamera}
                          className={`text-primary text-xs ${uploadingSteps[idx] ? 'animate-spin' : ''}`}
                        />
                        <span>
                          {uploadingSteps[idx]
                            ? 'Đang tải ảnh lên...'
                            : st.image
                            ? 'Đổi ảnh minh họa'
                            : 'Tải ảnh minh họa (tùy chọn)'}
                        </span>
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
                          disabled={Boolean(uploadingSteps[idx])}
                          onChange={(e) => handleStepImageUpload(idx, e)}
                          className="hidden"
                        />
                      </label>
                      <span className="text-xs text-muted-foreground">
                        JPG, PNG, WEBP · tối đa 5MB
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Submit Row */}
          <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-2.5 sm:gap-3 pt-1">
            <Link href="/cong-dong" className="w-full sm:w-auto">
              <Button type="button" variant="outline" className="w-full sm:w-auto">
                Hủy
              </Button>
            </Link>
            <Button
              type="submit"
              disabled={isSubmitting || Object.values(uploadingSteps).some(Boolean)}
              className="w-full sm:w-auto px-6 font-semibold bg-primary hover:bg-primary/90 text-primary-foreground"
            >
              <FontAwesomeIcon icon={faFloppyDisk} className="text-xs" />
              <span>{isSubmitting ? 'Đang đăng...' : 'Đăng công thức'}</span>
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}

