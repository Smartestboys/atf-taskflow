import React, { useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  CheckSquare,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  User as UserIcon,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import {
  getFriendlyAuthError,
  validateEmail,
  validatePassword,
} from '../lib/authErrors';

export type AuthMode = 'login' | 'register' | 'forgot';

interface AuthPageProps {
  mode: AuthMode;
  onModeChange: (nextMode: AuthMode) => void;
}

export function AuthPage({ mode, onModeChange }: AuthPageProps) {
  const { login, register, resetPassword } = useAuth();
  const isRegister = mode === 'register';
  const isForgot = mode === 'forgot';

  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const switchMode = (nextMode: AuthMode) => {
    setErrorMessage(null);
    setSuccessMessage(null);
    setPassword('');
    setConfirmPassword('');
    onModeChange(nextMode);
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    const emailErr = validateEmail(email);
    if (emailErr) {
      setErrorMessage(emailErr);
      return;
    }

    if (isForgot) {
      setIsSubmitting(true);
      try {
        await resetPassword(email);
        setSuccessMessage(
          `If an account exists for ${email.trim()}, a password reset email has been sent. Check your inbox and spam folder.`,
        );
      } catch (err) {
        setErrorMessage(getFriendlyAuthError(err, 'reset'));
      } finally {
        setIsSubmitting(false);
      }
      return;
    }

    const passwordErr = validatePassword(password, isRegister);
    if (passwordErr) {
      setErrorMessage(passwordErr);
      return;
    }

    if (isRegister) {
      if (displayName.trim().length > 60) {
        setErrorMessage('Display name must be 60 characters or fewer.');
        return;
      }
      if (password !== confirmPassword) {
        setErrorMessage('Passwords do not match.');
        return;
      }
    }

    setIsSubmitting(true);
    try {
      if (isRegister) {
        await register(email, password, displayName);
      } else {
        await login(email, password);
      }
    } catch (err) {
      setErrorMessage(getFriendlyAuthError(err, isRegister ? 'register' : 'login'));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-12 bg-slate-50">
      {/* Left Brand Panel (Navy) */}
      <aside className="lg:col-span-5 bg-slate-900 text-white px-6 py-8 sm:px-8 sm:py-10 lg:px-14 lg:py-16 flex flex-col justify-between relative overflow-hidden">
        <div
          className="absolute inset-0 opacity-[0.07] pointer-events-none"
          style={{
            backgroundImage:
              'linear-gradient(to right, #94a3b8 1px, transparent 1px), linear-gradient(to bottom, #94a3b8 1px, transparent 1px)',
            backgroundSize: '40px 40px',
          }}
          aria-hidden="true"
        />

        <div className="relative z-10">
          <div className="flex items-center gap-3 mb-6 lg:mb-12">
            <div className="w-10 h-10 rounded-lg bg-teal-600 flex items-center justify-center shrink-0">
              <CheckSquare className="w-5 h-5 text-white" aria-hidden="true" />
            </div>
            <span className="font-display text-xl font-bold tracking-tight text-white whitespace-nowrap">
              ATF TaskFlow
            </span>
          </div>

          <h1 className="font-display text-2xl sm:text-3xl lg:text-4xl font-semibold tracking-tight text-white leading-tight [text-wrap:balance] mb-3 lg:mb-5">
            Structured task management built for focus and clarity.
          </h1>
          <p className="text-slate-300 text-sm sm:text-base leading-relaxed max-w-md">
            Organize dedicated workstreams, track open deliverables, and keep every task synchronized across all your devices.
          </p>
        </div>

        <div className="relative z-10 hidden sm:block mt-8 lg:mt-12 pt-6 lg:pt-8 border-t border-slate-800 space-y-3.5 lg:space-y-4">
          <div className="flex items-start gap-3">
            <span className="font-mono text-xs font-semibold text-teal-400 mt-0.5 tabular-nums">
              01.
            </span>
            <p className="text-sm text-slate-300">
              Private user-isolated task lists protected by server-side security rules.
            </p>
          </div>
          <div className="flex items-start gap-3">
            <span className="font-mono text-xs font-semibold text-teal-400 mt-0.5 tabular-nums">
              02.
            </span>
            <p className="text-sm text-slate-300">
              Live open-task counts across every list with instant completion tracking.
            </p>
          </div>
          <div className="flex items-start gap-3">
            <span className="font-mono text-xs font-semibold text-teal-400 mt-0.5 tabular-nums">
              03.
            </span>
            <p className="text-sm text-slate-300">
              Persistent session state across refreshes, browsers, and mobile devices.
            </p>
          </div>
        </div>
      </aside>

      {/* Right Auth Form Panel (White / Slate Canvas) */}
      <main className="lg:col-span-7 flex items-center justify-center p-4 sm:p-10 lg:p-16">
        <div className="w-full max-w-md bg-white border border-slate-200 rounded-xl p-6 sm:p-10">
          <div className="mb-8">
            <h2 className="font-display text-2xl font-semibold text-slate-900 tracking-tight mb-2">
              {isForgot
                ? 'Reset your password'
                : isRegister
                  ? 'Create your account'
                  : 'Sign in to your workspace'}
            </h2>
            <p className="text-sm text-slate-600">
              {isForgot
                ? 'Enter the email address associated with your account to receive a reset link.'
                : isRegister
                  ? 'Register with your email and password to start managing lists.'
                  : 'Enter your credentials to access your task lists.'}
            </p>
          </div>

          {/* Mode Tabs */}
          {!isForgot && (
            <div
              className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-lg mb-6"
              role="tablist"
              aria-label="Authentication mode"
            >
              <button
                type="button"
                role="tab"
                aria-selected={!isRegister}
                onClick={() => switchMode('login')}
                className={`min-h-[40px] px-3 py-2 text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  !isRegister
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Sign in
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={isRegister}
                onClick={() => switchMode('register')}
                className={`min-h-[40px] px-3 py-2 text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  isRegister
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Create account
              </button>
            </div>
          )}

          {errorMessage && (
            <div
              role="alert"
              className="mb-6 flex items-start gap-3 p-3.5 rounded-lg bg-red-50 border border-red-200 text-red-800 text-sm"
            >
              <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{errorMessage}</span>
            </div>
          )}

          {successMessage && (
            <div
              role="status"
              className="mb-6 flex items-start gap-3 p-3.5 rounded-lg bg-teal-50 border border-teal-200 text-teal-900 text-sm"
            >
              <CheckCircle2 className="w-4 h-4 text-teal-600 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{successMessage}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="space-y-5">
            {isRegister && (
              <div>
                <label
                  htmlFor="auth-name"
                  className="block text-sm font-medium text-slate-800 mb-1.5"
                >
                  Full name <span className="text-slate-400 font-normal">(optional)</span>
                </label>
                <div className="relative">
                  <UserIcon
                    className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    id="auth-name"
                    type="text"
                    autoComplete="name"
                    maxLength={60}
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="Alex Morgan"
                    className="w-full min-h-[44px] pl-10 pr-3.5 py-2.5 rounded-lg border border-slate-300 bg-white text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-2 focus:outline-teal-600/20"
                  />
                </div>
              </div>
            )}

            <div>
              <label
                htmlFor="auth-email"
                className="block text-sm font-medium text-slate-800 mb-1.5"
              >
                Email address
              </label>
              <div className="relative">
                <Mail
                  className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  id="auth-email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@company.com"
                  className="w-full min-h-[44px] pl-10 pr-3.5 py-2.5 rounded-lg border border-slate-300 bg-white text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-2 focus:outline-teal-600/20"
                />
              </div>
            </div>

            {!isForgot && (
              <div>
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <label
                    htmlFor="auth-password"
                    className="block text-sm font-medium text-slate-800"
                  >
                    Password
                  </label>
                  {!isRegister && (
                    <button
                      type="button"
                      onClick={() => switchMode('forgot')}
                      className="text-xs font-medium text-teal-700 hover:text-teal-800 underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-teal-600 rounded whitespace-nowrap"
                    >
                      Forgot password?
                    </button>
                  )}
                </div>
                <div className="relative">
                  <Lock
                    className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    id="auth-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete={isRegister ? 'new-password' : 'current-password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={isRegister ? 'Minimum 6 characters' : 'Enter your password'}
                    className="w-full min-h-[44px] pl-10 pr-11 py-2.5 rounded-lg border border-slate-300 bg-white text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-2 focus:outline-teal-600/20"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-2 top-1/2 -translate-y-1/2 p-2 rounded-md text-slate-400 hover:text-slate-700 focus-visible:outline-2 focus-visible:outline-teal-600"
                  >
                    {showPassword ? (
                      <EyeOff className="w-4 h-4" aria-hidden="true" />
                    ) : (
                      <Eye className="w-4 h-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>
            )}

            {isRegister && (
              <div>
                <label
                  htmlFor="auth-confirm-password"
                  className="block text-sm font-medium text-slate-800 mb-1.5"
                >
                  Confirm password
                </label>
                <div className="relative">
                  <Lock
                    className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    id="auth-confirm-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    required
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter your password"
                    className="w-full min-h-[44px] pl-10 pr-3.5 py-2.5 rounded-lg border border-slate-300 bg-white text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-2 focus:outline-teal-600/20"
                  />
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-teal-600 text-white text-sm font-medium hover:bg-teal-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600 transition-colors disabled:opacity-60 whitespace-nowrap shrink-0"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                  <span>
                    {isForgot
                      ? 'Sending reset link...'
                      : isRegister
                        ? 'Creating account...'
                        : 'Signing in...'}
                  </span>
                </>
              ) : (
                <>
                  <span>
                    {isForgot
                      ? 'Send reset email'
                      : isRegister
                        ? 'Create account'
                        : 'Sign in'}
                  </span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </>
              )}
            </button>
          </form>

          {isForgot ? (
            <div className="mt-6 text-center">
              <button
                type="button"
                onClick={() => switchMode('login')}
                className="inline-flex items-center gap-1.5 text-sm font-medium text-teal-700 hover:text-teal-800 underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-teal-600 rounded"
              >
                <ArrowLeft className="w-4 h-4" aria-hidden="true" />
                <span>Back to sign in</span>
              </button>
            </div>
          ) : (
            <p className="mt-6 text-center text-sm text-slate-600">
              {isRegister ? 'Already have an account?' : "Don't have an account?"}{' '}
              <button
                type="button"
                onClick={() => switchMode(isRegister ? 'login' : 'register')}
                className="font-medium text-teal-700 hover:text-teal-800 underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-teal-600 rounded"
              >
                {isRegister ? 'Sign in' : 'Create one'}
              </button>
            </p>
          )}
        </div>
      </main>
    </div>
  );
}
