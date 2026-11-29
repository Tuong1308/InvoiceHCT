import React, { useState } from 'react';
import { supabase, isSupabaseConfigured } from '../../lib/supabase';
import { Store, Loader2, AlertCircle } from 'lucide-react';

interface LoginPageProps {
  onLoginSuccess: () => void;
}

export const LoginPage: React.FC<LoginPageProps> = ({ onLoginSuccess }) => {
  const [email, setEmail] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setErrorMsg(null);

    try {
      if (isSupabaseConfigured && supabase) {
        const { error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password: password,
        });
        if (error) throw error;
      } else {
        // Local mode session persistence
        localStorage.setItem('pos_auth_session', JSON.stringify({ email: email.trim(), loggedAt: Date.now() }));
      }
      onLoginSuccess();
    } catch (err: any) {
      setErrorMsg(err.message || 'Email hoặc mật khẩu không chính xác');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-canvas flex items-center justify-center p-4">
      <div className="w-full max-w-sm bg-surface rounded-[6px] border border-line overflow-hidden">
        {/* Header */}
        <div className="px-6 pt-6 pb-5 border-b border-line flex items-center gap-3">
          <div className="w-10 h-10 bg-brand rounded-[6px] flex items-center justify-center shrink-0">
            <Store className="w-5 h-5 text-brand-ink" />
          </div>
          <div>
            <h1 className="text-base font-semibold text-ink leading-tight">
              Đăng nhập hệ thống POS
            </h1>
            <p className="text-xs text-ink-muted mt-0.5">
              Bán hàng tại quầy
            </p>
          </div>
        </div>

        {/* Login Form */}
        <form onSubmit={handleLogin} className="p-6 space-y-4">
          <div>
            <label className="block text-xs font-medium text-ink mb-1.5">
              Email cửa hàng
            </label>
            <input
              type="email"
              required
              placeholder="vd: tiemhct@pos.vn"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full min-h-[44px] px-3.5 py-2 bg-surface border border-line-strong rounded-[6px] text-sm text-ink placeholder:text-ink-muted focus:outline-none focus:border-brand transition-colors duration-150"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-ink mb-1.5">
              Mật khẩu
            </label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full min-h-[44px] px-3.5 py-2 bg-surface border border-line-strong rounded-[6px] text-sm text-ink focus:outline-none focus:border-brand transition-colors duration-150"
            />
          </div>

          {errorMsg && (
            <div className="p-3 bg-danger-soft border border-danger/30 rounded-[6px] flex items-center gap-2 text-danger text-xs font-medium">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={isLoading}
            className="w-full min-h-[48px] py-2.5 bg-brand hover:bg-brand-hover text-brand-ink font-semibold rounded-[6px] transition-colors duration-150 flex items-center justify-center gap-2 text-sm disabled:opacity-50 cursor-pointer"
          >
            {isLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
            <span>Đăng nhập</span>
          </button>
        </form>
      </div>
    </div>
  );
};

