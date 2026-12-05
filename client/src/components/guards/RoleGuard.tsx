'use client';

import React from 'react';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import { UserRole } from '@/api/types';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faShieldHalved, faArrowRightToBracket, faHouse } from '@fortawesome/free-solid-svg-icons';

interface RoleGuardProps {
  allowedRoles: UserRole[];
  children: React.ReactNode;
}

export const RoleGuard: React.FC<RoleGuardProps> = ({ allowedRoles, children }) => {
  const { user, isAuthenticated, isLoading, openAuthModal } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-[50vh] flex items-center justify-center p-6">
        <div className="w-full max-w-md p-6 rounded-2xl bg-card border border-border space-y-4">
          <div className="flex items-center gap-3">
            <Skeleton className="size-10 rounded-xl" />
            <div className="space-y-1.5 flex-1">
              <Skeleton className="h-5 w-32" />
              <Skeleton className="h-3 w-48" />
            </div>
          </div>
          <Skeleton className="h-20 w-full rounded-xl" />
        </div>
      </div>
    );
  }

  if (!isAuthenticated || !user) {
    return (
      <div className="container mx-auto max-w-md py-20 px-4">
        <div className="p-6 sm:p-8 rounded-2xl bg-card border border-border text-center space-y-4">
          <div className="size-12 rounded-xl bg-primary/12 border border-primary/25 flex items-center justify-center mx-auto text-primary text-lg">
            <FontAwesomeIcon icon={faShieldHalved} />
          </div>
          <div className="space-y-1.5">
            <h2 className="font-heading text-xl font-semibold text-foreground">Yêu cầu xác thực</h2>
            <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
              Khu vực quản trị yêu cầu tài khoản có quyền quản trị viên hoặc điều hành viên.
            </p>
          </div>
          <Button onClick={() => openAuthModal('login')} className="font-semibold gap-2 cursor-pointer">
            <FontAwesomeIcon icon={faArrowRightToBracket} className="text-xs" />
            <span>Đăng nhập</span>
          </Button>
        </div>
      </div>
    );
  }

  if (!allowedRoles.includes(user.role)) {
    return (
      <div className="container mx-auto max-w-md py-20 px-4">
        <div className="p-6 sm:p-8 rounded-2xl bg-card border border-border text-center space-y-4">
          <div className="size-12 rounded-xl bg-destructive/12 border border-destructive/25 flex items-center justify-center mx-auto text-destructive text-lg">
            <FontAwesomeIcon icon={faShieldHalved} />
          </div>
          <div className="space-y-1.5">
            <h2 className="font-heading text-xl font-semibold text-foreground">Không có quyền truy cập</h2>
            <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
              Tài khoản <strong className="text-foreground">{user.username}</strong> không có thẩm quyền truy cập khu vực quản trị này.
            </p>
          </div>
          <Button variant="outline" render={<Link href="/" className="gap-2 font-semibold" />}>
            <FontAwesomeIcon icon={faHouse} className="text-xs" />
            <span>Trở về trang chủ</span>
          </Button>
        </div>
      </div>
    );
  }

  return <>{children}</>;
};
