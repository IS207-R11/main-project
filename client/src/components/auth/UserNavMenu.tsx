'use client';

import React from 'react';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faArrowRightToBracket,
  faUser,
  faBookOpen,
  faShieldHalved,
  faRightFromBracket,
} from '@fortawesome/free-solid-svg-icons';

export const UserNavMenu: React.FC = () => {
  const { user, isAuthenticated, isLoading, isAdmin, isModerator, openAuthModal, logout } = useAuth();

  if (isLoading) {
    return (
      <div className="size-9 rounded-lg bg-muted/60 animate-pulse" />
    );
  }

  if (!isAuthenticated || !user) {
    return (
      <Button
        variant="outline"
        size="sm"
        onClick={() => openAuthModal('login')}
        className="h-9 px-3 rounded-lg font-semibold text-xs gap-1.5 border-border bg-card hover:bg-muted text-foreground cursor-pointer shrink-0"
      >
        <FontAwesomeIcon icon={faArrowRightToBracket} className="text-primary text-xs" />
        <span className="hidden sm:inline">Đăng nhập</span>
      </Button>
    );
  }

  const roleColor =
    user.role === 'ADMIN'
      ? 'text-primary bg-primary/10 border-primary/25'
      : user.role === 'MODERATOR'
        ? 'text-amber-600 dark:text-amber-400 bg-amber-500/10 border-amber-500/25'
        : 'text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 border-emerald-500/25';

  const initial = user.username ? user.username.charAt(0).toUpperCase() : 'U';

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <button
            type="button"
            className="flex items-center gap-2 h-9 px-1.5 rounded-lg border border-transparent hover:border-border hover:bg-muted/70 transition-colors cursor-pointer outline-none"
          >
            <Avatar className="size-7 rounded-md border border-border">
              {user.avatar_url && (
                <AvatarImage
                  src={user.avatar_url}
                  alt={user.username}
                  className="rounded-md object-cover"
                />
              )}
              <AvatarFallback className="rounded-md bg-primary/12 text-primary font-semibold text-xs">
                {initial}
              </AvatarFallback>
            </Avatar>
            <span className="text-xs font-semibold text-foreground hidden lg:inline-block max-w-[96px] truncate pr-1">
              {user.username}
            </span>
          </button>
        }
      />

      <DropdownMenuContent
        align="end"
        className="w-56 p-1.5 rounded-xl bg-popover text-popover-foreground border border-border shadow-xl"
      >
        <DropdownMenuLabel className="px-2.5 py-2 space-y-1">
          <div className="flex items-center justify-between gap-2">
            <span className="font-semibold text-sm text-foreground truncate">{user.username}</span>
            <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-md border shrink-0 ${roleColor}`}>
              {user.role}
            </span>
          </div>
          {user.email && (
            <p className="text-[11px] font-normal text-muted-foreground truncate">{user.email}</p>
          )}
        </DropdownMenuLabel>

        <DropdownMenuSeparator />

        <DropdownMenuItem
          render={
            <Link
              href="/profile"
              className="w-full flex items-center gap-2.5 px-2.5 py-2 text-xs font-medium rounded-lg cursor-pointer"
            />
          }
        >
          <FontAwesomeIcon icon={faUser} className="text-sky-500 text-xs w-3.5 shrink-0" />
          <span>Hồ sơ cá nhân</span>
        </DropdownMenuItem>

        <DropdownMenuItem
          render={
            <Link
              href="/nhat-ky"
              className="w-full flex items-center gap-2.5 px-2.5 py-2 text-xs font-medium rounded-lg cursor-pointer"
            />
          }
        >
          <FontAwesomeIcon icon={faBookOpen} className="text-amber-500 text-xs w-3.5 shrink-0" />
          <span>Nhật ký ăn uống</span>
        </DropdownMenuItem>

        {(isAdmin || isModerator) && (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              render={
                <Link
                  href="/admin"
                  className="w-full flex items-center gap-2.5 px-2.5 py-2 text-xs font-semibold text-primary rounded-lg cursor-pointer"
                />
              }
            >
              <FontAwesomeIcon icon={faShieldHalved} className="text-primary text-xs w-3.5 shrink-0" />
              <span>Cổng Quản Trị</span>
            </DropdownMenuItem>
          </>
        )}

        <DropdownMenuSeparator />

        <DropdownMenuItem
          onClick={async () => {
            await logout();
          }}
          className="w-full flex items-center gap-2.5 px-2.5 py-2 text-xs font-medium text-destructive focus:text-destructive rounded-lg cursor-pointer"
        >
          <FontAwesomeIcon icon={faRightFromBracket} className="text-xs w-3.5 shrink-0" />
          <span>Đăng xuất</span>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
};
