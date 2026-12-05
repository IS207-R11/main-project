'use client';

import React, { useState } from 'react';
import { toast } from '@/components/ui/toast';
import { useAuth } from '@/context/AuthContext';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { Tabs, TabsContent } from '@/components/ui/tabs';
import { UnderlineTabs } from '@/components/ui/UnderlineTabs';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faCircleExclamation } from '@fortawesome/free-solid-svg-icons';
import { getPasswordErrors, validateUsername, validateEmail } from '@/lib/validation';
import { PasswordInput } from '@/components/ui/password-input';
import { formatApiError } from '@/lib/errorMapping';

export const AuthDialog: React.FC = () => {
  const { authModalOpen, authModalTab, closeAuthModal, openAuthModal, login, register } = useAuth();

  // Login form state
  const [loginUsername, setLoginUsername] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginLoading, setLoginLoading] = useState(false);

  // Register form state
  const [regUsername, setRegUsername] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirmPassword, setRegConfirmPassword] = useState('');
  const [regPasswordErrors, setRegPasswordErrors] = useState<string[]>([]);
  const [regLoading, setRegLoading] = useState(false);

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const trimmedLogin = loginUsername.trim();
    if (!trimmedLogin || !loginPassword.trim()) {
      toast.error('Vui lòng nhập đầy đủ tên đăng nhập và mật khẩu');
      return;
    }

    try {
      setLoginLoading(true);
      await login({ username: trimmedLogin, password: loginPassword });
      toast.success('Đăng nhập thành công!');
      setLoginUsername('');
      setLoginPassword('');
    } catch (err: unknown) {
      const errorMsg = formatApiError(err, 'Đăng nhập');
      toast.error(errorMsg);
    } finally {
      setLoginLoading(false);
    }
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const usernameError = validateUsername(regUsername);
    if (usernameError) {
      toast.error(usernameError);
      return;
    }

    const emailError = validateEmail(regEmail);
    if (emailError) {
      toast.error(emailError);
      return;
    }

    const pwdErrors = getPasswordErrors(regPassword);
    if (pwdErrors.length > 0) {
      setRegPasswordErrors(pwdErrors);
      toast.error('Mật khẩu chưa đạt yêu cầu');
      return;
    }

    if (regPassword !== regConfirmPassword) {
      toast.error('Mật khẩu xác nhận không khớp');
      return;
    }

    try {
      setRegLoading(true);
      await register({
        username: regUsername.trim(),
        email: regEmail.trim(),
        password: regPassword,
      });
      toast.success('Đăng ký tài khoản thành công!');
      setRegUsername('');
      setRegEmail('');
      setRegPassword('');
      setRegConfirmPassword('');
      setRegPasswordErrors([]);
    } catch (err: unknown) {
      const errObj = err as any;
      if (errObj?.errors?.password && Array.isArray(errObj.errors.password)) {
        setRegPasswordErrors(errObj.errors.password);
      }
      const errorMsg = formatApiError(err, 'Đăng ký');
      toast.error(errorMsg);
    } finally {
      setRegLoading(false);
    }
  };

  return (
    <Dialog open={authModalOpen} onOpenChange={(open) => !open && closeAuthModal()}>
      <DialogContent className="max-w-[440px]">
        <DialogHeader className="pr-7 space-y-1.5 text-left">
          <DialogTitle className="text-2xl">
            Tài khoản <span className="text-primary">Ăn gì?</span>
          </DialogTitle>
          <DialogDescription className="text-xs leading-relaxed">
            Đồng bộ lịch sử ăn uống, lưu món yêu thích và tự động lọc nguyên liệu dị ứng của bạn.
          </DialogDescription>
        </DialogHeader>

        <Tabs
          value={authModalTab}
          onValueChange={(val) => openAuthModal(val as 'login' | 'register')}
          className="w-full space-y-5"
        >
          <UnderlineTabs
            layoutId="auth-dialog-tab-indicator"
            align="full"
            tabs={[
              { value: 'login', label: 'Đăng nhập' },
              { value: 'register', label: 'Tạo tài khoản' },
            ]}
            activeTab={authModalTab}
            onChange={(val) => openAuthModal(val as 'login' | 'register')}
          />

          {/* SIGN IN TAB */}
          <TabsContent value="login" className="mt-0">
            <form onSubmit={handleLoginSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground block">
                  Tên đăng nhập hoặc email
                </label>
                <Input
                  type="text"
                  placeholder="Nhập username hoặc email..."
                  value={loginUsername}
                  onChange={(e) => setLoginUsername(e.target.value)}
                  disabled={loginLoading}
                  required
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-foreground">
                    Mật khẩu
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      toast.info(
                        'Vui lòng liên hệ Quản trị viên hoặc đăng nhập bằng tài khoản khác nếu bạn quên mật khẩu.'
                      );
                    }}
                    className="text-xs font-medium text-primary hover:underline cursor-pointer"
                  >
                    Quên mật khẩu?
                  </button>
                </div>
                <PasswordInput
                  placeholder="••••••••"
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  disabled={loginLoading}
                  required
                />
              </div>

              <Button
                type="submit"
                disabled={loginLoading}
                className="w-full font-semibold cursor-pointer"
              >
                {loginLoading ? (
                  <span className="flex items-center gap-2">
                    <Spinner />
                    <span>Đang đăng nhập...</span>
                  </span>
                ) : (
                  <span>Đăng nhập</span>
                )}
              </Button>

              <p className="text-center text-xs text-muted-foreground pt-1">
                Chưa có tài khoản?{' '}
                <button
                  type="button"
                  onClick={() => openAuthModal('register')}
                  className="font-semibold text-primary hover:underline cursor-pointer"
                >
                  Đăng ký mới
                </button>
              </p>
            </form>
          </TabsContent>

          {/* SIGN UP TAB */}
          <TabsContent value="register" className="mt-0">
            <form onSubmit={handleRegisterSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground block">
                  Tên đăng nhập <span className="text-destructive">*</span>
                </label>
                <Input
                  type="text"
                  placeholder="Không dấu, không khoảng trắng..."
                  value={regUsername}
                  onChange={(e) => setRegUsername(e.target.value)}
                  disabled={regLoading}
                  required
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground block">
                  Email <span className="text-destructive">*</span>
                </label>
                <Input
                  type="email"
                  placeholder="tenban@gmail.com"
                  value={regEmail}
                  onChange={(e) => setRegEmail(e.target.value)}
                  disabled={regLoading}
                  required
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground block">
                  Mật khẩu <span className="text-destructive">*</span>
                </label>
                <PasswordInput
                  placeholder="Tối thiểu 8 ký tự..."
                  value={regPassword}
                  onChange={(e) => {
                    const val = e.target.value;
                    setRegPassword(val);
                    if (regPasswordErrors.length > 0) {
                      setRegPasswordErrors(getPasswordErrors(val));
                    }
                  }}
                  disabled={regLoading}
                  required
                />
                <p className="text-[11px] text-muted-foreground">
                  Gồm ít nhất 8 ký tự, chữ hoa, chữ thường, số và ký tự đặc biệt.
                </p>

                {regPasswordErrors.length > 0 && (
                  <div className="border-l-2 border-destructive pl-3 py-1 text-destructive text-xs space-y-1">
                    <div className="font-semibold flex items-center gap-1.5">
                      <FontAwesomeIcon icon={faCircleExclamation} className="text-[11px]" />
                      <span>Mật khẩu chưa đạt yêu cầu:</span>
                    </div>
                    <ul className="list-disc list-inside space-y-0.5 text-[11px]">
                      {regPasswordErrors.map((errMsg, idx) => (
                        <li key={idx}>{errMsg}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground block">
                  Xác nhận mật khẩu <span className="text-destructive">*</span>
                </label>
                <PasswordInput
                  placeholder="Nhập lại mật khẩu..."
                  value={regConfirmPassword}
                  onChange={(e) => setRegConfirmPassword(e.target.value)}
                  disabled={regLoading}
                  required
                />
              </div>

              <Button
                type="submit"
                disabled={regLoading}
                className="w-full font-semibold cursor-pointer"
              >
                {regLoading ? (
                  <span className="flex items-center gap-2">
                    <Spinner />
                    <span>Đang tạo tài khoản...</span>
                  </span>
                ) : (
                  <span>Tạo tài khoản</span>
                )}
              </Button>

              <p className="text-center text-xs text-muted-foreground pt-1">
                Đã có tài khoản?{' '}
                <button
                  type="button"
                  onClick={() => openAuthModal('login')}
                  className="font-semibold text-primary hover:underline cursor-pointer"
                >
                  Đăng nhập
                </button>
              </p>
            </form>
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
};
