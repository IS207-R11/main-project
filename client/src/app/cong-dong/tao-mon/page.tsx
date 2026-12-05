'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { toast } from 'react-toastify';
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
      toast.success(`Đã tải ảnh cho Bước ${index + 1} lên thành công!`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Lỗi khi tải ảnh lên Cloudinary.');
    } finally {
      setUploadingSteps((prev) => ({ ...prev, [index]: false }));
    }
  };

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
      toast.success('Đã đăng công thức lên cộng đồng thành công!');
      router.push(`/cong-dong/bai-viet/${data.data.id}`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Lỗi khi đăng bài.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-background pb-24">
      {/* Top Breadcrumb */}
      <div className="border-b border-border bg-card/60 backdrop-blur-md">
        <div className="container mx-auto max-w-3xl px-4 py-3 flex items-center justify-between text-xs font-semibold">
          <Link href="/cong-dong" className="text-muted-foreground hover:text-foreground flex items-center gap-1.5">
            <FontAwesomeIcon icon={faArrowLeft} />
            <span>Quay lại Cộng Đồng</span>
          </Link>
          <span className="text-foreground font-bold">Chia Sẻ Công Thức Mới</span>
        </div>
      </div>

      <div className="container mx-auto max-w-3xl px-4 pt-8">
        <form onSubmit={handleSubmit} className="space-y-8">
          {/* Header Card */}
          <div className="bg-card p-6 sm:p-8 rounded-3xl border border-border shadow-xs space-y-5">
            <div className="flex items-center gap-2 text-primary font-black text-xs uppercase tracking-wider">
              <FontAwesomeIcon icon={faUtensils} />
              <span>Đăng Công Thức Lên Cộng Đồng Bếp Việt</span>
            </div>

            {/* Title */}
            <div className="space-y-1.5">
              <label className="text-xs font-extrabold text-foreground">
                Tên Món Ăn Của Bạn (*):
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="VD: Sườn non kho thơm đậm đà, chuẩn vị mẹ nấu..."
                className="w-full bg-muted/40 border border-border rounded-2xl px-4 py-3 text-base font-bold focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
              />
            </div>

            {/* Topic & Specs */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-foreground">Chọn Chủ Đề:</label>
                <select
                  value={topicId}
                  onChange={(e) => setTopicId(Number(e.target.value))}
                  className="w-full bg-muted/40 border border-border rounded-xl px-3 py-2 text-xs font-semibold focus:outline-none focus:border-primary"
                >
                  {topics.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.title}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-foreground">Khẩu Phần (Người):</label>
                <input
                  type="number"
                  min={1}
                  max={20}
                  value={servings}
                  onChange={(e) => setServings(Number(e.target.value))}
                  className="w-full bg-muted/40 border border-border rounded-xl px-3 py-2 text-xs font-semibold focus:outline-none focus:border-primary"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-foreground">Thời Gian Nấu:</label>
                <input
                  type="text"
                  value={cookTime}
                  onChange={(e) => setCookTime(e.target.value)}
                  placeholder="VD: 30 phút, 1 tiếng..."
                  className="w-full bg-muted/40 border border-border rounded-xl px-3 py-2 text-xs font-semibold focus:outline-none focus:border-primary"
                />
              </div>
            </div>

            {/* Story */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-foreground">
                Câu Chuyện / Cảm Hứng Về Món Này:
              </label>
              <textarea
                value={story}
                onChange={(e) => setStory(e.target.value)}
                placeholder="Chia sẻ lý do bạn thích món này, hoặc mẹo nhỏ giúp nấu ngon hơn..."
                rows={3}
                className="w-full bg-muted/40 border border-border rounded-2xl p-3.5 text-xs font-medium focus:outline-none focus:border-primary resize-none leading-relaxed"
              />
            </div>
          </div>

          {/* Ingredients Section */}
          <div className="bg-card p-6 sm:p-8 rounded-3xl border border-border shadow-xs space-y-4">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <h3 className="font-extrabold text-base text-foreground">Nguyên Liệu (*):</h3>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={addIngredient}
                className="rounded-xl text-xs font-bold gap-1 text-primary border-primary/30 hover:bg-primary/10"
              >
                <FontAwesomeIcon icon={faPlus} className="text-xs" />
                <span>Thêm Nguyên Liệu</span>
              </Button>
            </div>

            <div className="space-y-2.5">
              {ingredients.map((ing, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <span className="size-6 rounded-full bg-muted text-muted-foreground flex items-center justify-center text-xs font-bold shrink-0">
                    {idx + 1}
                  </span>
                  <input
                    type="text"
                    value={ing}
                    onChange={(e) => updateIngredient(idx, e.target.value)}
                    placeholder="VD: 300g thịt bắp bò, 2 muỗng cà phê đường..."
                    className="w-full bg-muted/40 border border-border rounded-xl px-3 py-2 text-xs font-medium focus:outline-none focus:border-primary"
                  />
                  {ingredients.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeIngredient(idx)}
                      className="size-8 rounded-xl text-muted-foreground hover:text-destructive flex items-center justify-center shrink-0 cursor-pointer"
                    >
                      <FontAwesomeIcon icon={faTrash} className="text-xs" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Steps Section */}
          <div className="bg-card p-6 sm:p-8 rounded-3xl border border-border shadow-xs space-y-4">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <h3 className="font-extrabold text-base text-foreground">Các Bước Thực Hiện (*):</h3>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={addStep}
                className="rounded-xl text-xs font-bold gap-1 text-primary border-primary/30 hover:bg-primary/10"
              >
                <FontAwesomeIcon icon={faPlus} className="text-xs" />
                <span>Thêm Bước</span>
              </Button>
            </div>

            <div className="space-y-5">
              {steps.map((st, idx) => (
                <div key={idx} className="bg-muted/30 p-4 rounded-2xl border border-border/80 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="font-black text-xs text-primary bg-primary/10 px-2.5 py-0.5 rounded-full">
                      Bước {st.step}
                    </span>
                    {steps.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeStep(idx)}
                        className="text-xs text-muted-foreground hover:text-destructive cursor-pointer"
                      >
                        <FontAwesomeIcon icon={faTrash} />
                      </button>
                    )}
                  </div>

                  <textarea
                    value={st.text}
                    onChange={(e) => updateStep(idx, 'text', e.target.value)}
                    placeholder={`Mô tả chi tiết bước ${st.step}...`}
                    rows={2}
                    className="w-full bg-card border border-border rounded-xl p-3 text-xs font-medium focus:outline-none focus:border-primary resize-none"
                  />

                  <div className="space-y-2.5">
                    {st.image ? (
                      <div className="relative inline-block">
                        <img
                          src={st.image}
                          alt={`Ảnh minh họa bước ${st.step}`}
                          className="max-h-44 rounded-2xl object-cover border border-border shadow-xs"
                        />
                        <button
                          type="button"
                          onClick={() => updateStep(idx, 'image', '')}
                          className="absolute -top-2 -right-2 size-6 rounded-full bg-destructive text-white flex items-center justify-center shadow-md hover:brightness-110 cursor-pointer"
                          title="Xóa ảnh"
                        >
                          <FontAwesomeIcon icon={faXmark} className="text-[10px]" />
                        </button>
                      </div>
                    ) : null}

                    <div className="flex items-center gap-2">
                      <label
                        className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-border bg-card hover:bg-muted text-xs font-bold text-foreground transition-colors ${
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
                      <span className="text-[11px] text-muted-foreground">
                        JPG, PNG, WEBP (tối đa 5MB)
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Submit Button */}
          <div className="flex justify-end gap-3 pt-2">
            <Link href="/cong-dong">
              <Button type="button" variant="outline" className="rounded-2xl text-xs font-bold">
                Hủy
              </Button>
            </Link>
            <Button
              type="submit"
              disabled={isSubmitting || Object.values(uploadingSteps).some(Boolean)}
              className="rounded-2xl text-xs font-black px-8 py-2.5 bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white shadow-md active:scale-95"
            >
              <FontAwesomeIcon icon={faFloppyDisk} className="mr-2" />
              {isSubmitting ? 'Đang Đăng...' : 'Đăng Công Thức Lên Cộng Đồng'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}

