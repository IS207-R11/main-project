'use client';

import React, { useState, useEffect, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faFire, faDice } from '@fortawesome/free-solid-svg-icons';
import { Skeleton } from '@/components/ui/skeleton';
import { CulinaryTinder } from '@/components/games/CulinaryTinder';
import { CulinaryGacha } from '@/components/games/CulinaryGacha';

function MiniGamesContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const tabParam = searchParams.get('tab');

  const [activeTab, setActiveTab] = useState<'tinder' | 'gacha'>(
    tabParam === 'gacha' ? 'gacha' : 'tinder'
  );

  useEffect(() => {
    if (tabParam === 'tinder' || tabParam === 'gacha') {
      setActiveTab(tabParam);
    }
  }, [tabParam]);

  const handleTabChange = (tab: 'tinder' | 'gacha') => {
    setActiveTab(tab);
    router.replace(`/mini-games?tab=${tab}`, { scroll: false });
  };

  return (
    <div className="min-h-screen pb-24">
      {/* Editorial Page Header */}
      <section className="border-b border-border bg-card/75 backdrop-blur-sm py-7 sm:py-10 px-4 sm:px-6">
        <div className="container mx-auto max-w-5xl flex flex-col md:flex-row md:items-end justify-between gap-5 sm:gap-6">
          <div className="space-y-2 max-w-xl">
            <p className="text-xs font-semibold text-primary">Gợi ý thực đơn tương tác</p>
            <h1 className="font-heading text-2xl sm:text-4xl font-semibold tracking-tight text-foreground">
              Hôm nay bạn muốn <span className="text-primary">ăn gì?</span>
            </h1>
            <p className="text-sm text-muted-foreground leading-relaxed">
              Chọn nhanh theo khẩu vị từ kho công thức chuẩn vị Việt — tự động loại trừ 100% món chứa nguyên liệu bạn dị ứng.
            </p>
          </div>

          {/* Unified Segmented Switcher */}
          <div className="grid grid-cols-2 sm:inline-flex items-center p-1 rounded-xl bg-muted border border-border shrink-0 w-full sm:w-auto">
            <button
              type="button"
              onClick={() => handleTabChange('tinder')}
              className={`inline-flex items-center justify-center gap-2 px-3 sm:px-4 h-9 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                activeTab === 'tinder'
                  ? 'bg-primary text-primary-foreground shadow-xs'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              <FontAwesomeIcon icon={faFire} className="text-xs" />
              <span>Tinder quẹt món</span>
            </button>

            <button
              type="button"
              onClick={() => handleTabChange('gacha')}
              className={`inline-flex items-center justify-center gap-2 px-3 sm:px-4 h-9 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                activeTab === 'gacha'
                  ? 'bg-primary text-primary-foreground shadow-xs'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              <FontAwesomeIcon icon={faDice} className="text-xs" />
              <span>Gacha mở thẻ</span>
            </button>
          </div>
        </div>
      </section>

      {/* Main Game Stage */}
      <div className="container mx-auto max-w-5xl px-4 sm:px-6 pt-6 sm:pt-10">
        {activeTab === 'tinder' ? <CulinaryTinder /> : <CulinaryGacha />}
      </div>
    </div>
  );
}

export default function MiniGamesPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-background p-10 flex flex-col items-center justify-center space-y-4">
          <Skeleton className="h-10 w-48 rounded-lg" />
          <Skeleton className="h-6 w-96 rounded-lg" />
          <Skeleton className="h-80 w-full max-w-md rounded-xl" />
        </div>
      }
    >
      <MiniGamesContent />
    </Suspense>
  );
}
