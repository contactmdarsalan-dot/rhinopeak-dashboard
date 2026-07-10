'use client';

import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { loginWithGoogleInBackend } from '@/lib/api';
import { languageName, uiText } from '@/lib/i18n';
import { useAppStore } from '@/lib/store';
import { LoginForm } from '@/components/auth/LoginForm';
import { RegisterForm } from '@/components/auth/RegisterForm';
import { PasswordResetForm } from '@/components/auth/PasswordResetForm';

declare global {
  interface Window {
    google?: {
      accounts: {
        id: {
          initialize: (config: { client_id: string; callback: (response: { credential: string }) => void; ux_mode?: string }) => void;
          renderButton: (parent: HTMLElement, options: { type?: string; theme?: string; size?: string; width?: number; text?: string; shape?: string }) => void;
        };
      };
    };
  }
}

type AuthMode = 'login' | 'register' | 'reset';



function Brand({ compact = false }: { compact?: boolean }) {
  const language = useAppStore(s => s.settings.language);
  return (
    <Link href="/" className="flex items-center gap-2" aria-label={`${uiText(language, 'RhinoKhata')} home`}>
      <img
        src="/rhinokhata_logo.png"
        alt="RhinoKhata Logo"
        style={{ height: compact ? 30 : 36, width: 'auto', objectFit: 'contain' }}
        className="object-contain"
      />
    </Link>
  );
}

function LanguageButton() {
  const { settings, setLanguage } = useAppStore();
  const next = settings.language === 'ne' ? 'en' : 'ne';
  const label = settings.language === 'ne' ? 'EN' : 'NE';
  return (
    <Button
      type="button"
      variant="ghost"
      size="sm"
      onClick={() => setLanguage(next)}
      data-label={label}
      aria-label={settings.language === 'ne' ? 'Switch to English' : 'Switch to Nepali'}
      title={languageName(settings.language)}
    >
      {label}
    </Button>
  );
}

interface GoogleSignInButtonProps {
  onSuccess: (idToken: string) => void;
  text?: 'signin_with' | 'signup_with';
}

function GoogleSignInButton({ onSuccess, text = 'signin_with' }: GoogleSignInButtonProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [gsiReady, setGsiReady] = useState(false);
  const onSuccessRef = useRef(onSuccess);
  const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;
  const apiBase = process.env.NEXT_PUBLIC_API_URL || '/api';
  const redirectUrl = `${apiBase}/auth/google/redirect`;

  const language = useAppStore(s => s.settings.language);
  const buttonLabel = text === 'signup_with' ? uiText(language, 'Sign up with Google') : uiText(language, 'Sign in with Google');

  useEffect(() => {
    onSuccessRef.current = onSuccess;
  }, [onSuccess]);

  useEffect(() => {
    if (!clientId) return;
    let active = true;

    const initGsi = (): boolean => {
      if (!window.google?.accounts?.id) return false;
      try {
        window.google.accounts.id.initialize({
          client_id: clientId,
          ux_mode: 'popup',
          callback: (response: { credential: string }) => {
            if (active && response.credential) {
              onSuccessRef.current(response.credential);
            }
          },
        });
        if (containerRef.current) {
          window.google.accounts.id.renderButton(containerRef.current, {
            type: 'standard', theme: 'outline', size: 'large',
            width: containerRef.current.clientWidth || 396,
            text, shape: 'rectangular',
          });
        }
        return true;
      } catch {
        return false;
      }
    };

    if (initGsi()) {
      setGsiReady(true);
      return () => { active = false; };
    }

    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.onload = () => { if (active && initGsi()) setGsiReady(true); };
    document.body.appendChild(script);

    return () => { active = false; };
  }, [text, clientId]);

  if (!clientId) {
    return (
      <div className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-muted)] p-4 text-center text-sm text-[var(--text-muted)]">
        {uiText(language, 'Google Sign-In is not configured.')}
      </div>
    );
  }

  return (
    <div className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-muted)] p-4 text-center">
      <a
        href={redirectUrl}
        className="inline-flex items-center justify-center gap-2 w-full rounded-xl border border-[var(--border-subtle)] bg-white px-4 py-3 text-sm font-medium text-[#1f2937] hover:bg-gray-50 transition-colors shadow-sm"
      >
        <svg className="h-5 w-5 flex-shrink-0" viewBox="0 0 24 24" fill="none">
          <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 01-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z" fill="#4285F4"/>
          <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
          <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
          <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
        </svg>
        {buttonLabel}
      </a>

      {gsiReady && (
        <div className="mt-2">
          <div className="relative flex items-center gap-2 mb-2">
            <span className="flex-1 h-px bg-[var(--border-subtle)]" />
            <span className="text-xs text-[var(--text-muted)]">{uiText(language, 'or use popup')}</span>
            <span className="flex-1 h-px bg-[var(--border-subtle)]" />
          </div>
          <div ref={containerRef} className="w-full flex justify-center" />
        </div>
      )}
    </div>
  );
}


interface AuthCardProps {
  mode: AuthMode;
  onModeChange: (mode: AuthMode) => void;
}

function AuthCard({ mode, onModeChange }: AuthCardProps) {
  const router = useRouter();
  const { completeAuth, markBackendOffline } = useAppStore();
  const language = useAppStore(s => s.settings.language);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const showGoogleOption = mode !== 'reset';

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const lang = useAppStore.getState().settings.language;
      const params = new URLSearchParams(window.location.search);
      const googleError = params.get('google_error');
      if (googleError) {
        const details = params.get('details');
        const detailMsg = details ? `: ${details}` : '';
        const messages: Record<string, string> = {
          auth_failed: `${uiText(lang, 'Google authentication failed')}${detailMsg}. ${uiText(lang, 'Please try again.')}`,
          invalid_state: uiText(lang, 'Google authentication state mismatch. Please try again.'),
          unverified_email: uiText(lang, 'Your Google account email is not verified.'),
          inactive_account: uiText(lang, 'Your account is inactive.'),
          account_exists_conflict: uiText(lang, 'An account with this email already exists.'),
        };
        setError(messages[googleError] || `${uiText(lang, 'Google authentication error')}: ${googleError}${detailMsg}`);
      }
    }
  }, []);

  const handleGoogleSuccess = async (idToken: string) => {
    setLoading(true);
    setError('');
    try {
      const response = await loginWithGoogleInBackend(idToken);
      const welcomeMsg = mode === 'register'
        ? uiText(language, 'Workspace created. Start by adding products, customers, and team roles.')
        : `${uiText(language, 'Welcome back')}, ${response.user.name}.`;
      completeAuth(response.user, response.session, response.bootstrap, welcomeMsg);
      const biz = response.bootstrap.businesses?.[0];
      const profileComplete = !!(biz?.category && biz.category !== 'General' && biz?.taxId && biz?.phone && biz?.address);
      router.push(profileComplete ? '/dashboard' : '/setup');
    } catch (caught) {
      const nextError = caught instanceof Error ? caught.message : `Google ${mode} failed.`;
      if (/fetch|network|failed/i.test(nextError)) markBackendOffline(nextError);
      setError(nextError);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-raised)] p-8 shadow-[var(--shadow-soft)]">
      <div className="flex items-center justify-center gap-2 mb-6">
        <button
          type="button"
          onClick={() => onModeChange('login')}
          className={`px-4 py-2 text-sm font-medium rounded-lg transition-colors ${
            mode === 'login'
              ? 'bg-[var(--accent)] text-white'
              : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
          }`}
        >
          {uiText(language, 'Log in')}
        </button>
        <button
          type="button"
          onClick={() => onModeChange('register')}
          className={`px-4 py-2 text-sm font-medium rounded-lg transition-colors ${
            mode === 'register'
              ? 'bg-[var(--accent)] text-white'
              : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
          }`}
        >
          {uiText(language, 'Register')}
        </button>
      </div>

      {mode === 'login' && (
        <LoginForm
          onSwitchToRegister={() => onModeChange('register')}
          onSwitchToReset={() => onModeChange('reset')}
        />
      )}
      {mode === 'register' && (
        <RegisterForm onSwitchToLogin={() => onModeChange('login')} />
      )}
      {mode === 'reset' && (
        <PasswordResetForm onBackToLogin={() => onModeChange('login')} />
      )}

      {showGoogleOption && (mode === 'login' || mode === 'register') && (
        <>
          <div className="relative my-6">
            <div className="absolute inset-0 flex items-center">
              <span className="w-full border-t border-[var(--border-subtle)]" />
            </div>
            <div className="relative flex justify-center text-xs uppercase">
              <span className="bg-[var(--surface-raised)] px-3 text-[var(--text-muted)]">{uiText(language, 'or continue with')}</span>
            </div>
          </div>
          <GoogleSignInButton
            text={mode === 'register' ? 'signup_with' : 'signin_with'}
            onSuccess={handleGoogleSuccess}
          />
        </>
      )}

      {error && (
        <div className="mt-5 rounded-xl border border-[var(--danger-bg)] bg-[var(--danger-bg)] p-4 text-sm text-[var(--danger-text)]">{error}</div>
      )}
    </div>
  );
}


export function AuthPage({ initialMode = 'login' }: { initialMode?: AuthMode }) {
  const language = useAppStore(s => s.settings.language);
  const [mode, setMode] = useState<AuthMode>(initialMode);

  return (
    <main className="rhinokhata-connect-public min-h-screen bg-[var(--surface-page)] text-[var(--text-primary)] flex items-center justify-center" style={{ colorScheme: 'only light' as unknown as React.CSSProperties['colorScheme'] }}>
      <div className="w-full max-w-[420px] px-5 py-12">
        <div className="flex items-center justify-between mb-8">
          <Brand compact />
          <LanguageButton />
        </div>

        <motion.div
          key={mode}
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35 }}
        >
          <AuthCard mode={mode} onModeChange={setMode} />
        </motion.div>

        {mode !== 'register' && (
          <p className="mt-6 text-xs leading-5 text-[var(--text-muted)] text-center">
            {uiText(language, 'Use RhinoKhata for real business records and customer operations.')}
          </p>
        )}
      </div>
    </main>
  );
}
