'use client';

import React, { useState } from 'react';
import { ModalDialog } from '@/components/ui/ModalDialog';
import { useEditorAuth } from './EditorAuthProvider';

export function EditorLoginModal() {
  const { loginModalOpen, loginReason, closeLoginModal, login } = useEditorAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleClose = () => {
    setError(null);
    setPassword('');
    setShowPassword(false);
    closeLoginModal();
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      await login(email.trim(), password);
      setEmail('');
      setPassword('');
      setShowPassword(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in. Check your credentials.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ModalDialog
      open={loginModalOpen}
      onClose={handleClose}
      title="Editor Sign In"
      subtitle="Sign in with your LetzBeWell staff account to edit pages, sections, events, programs, and resources live."
      badge="Staff Access"
      maxWidthClass="sm:max-w-md"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {loginReason ? (
          <div
            role="status"
            className="rounded-2xl bg-primary-light border border-primary/40 px-4 py-3 text-xs font-medium text-primary-dark"
          >
            {loginReason}
          </div>
        ) : null}

        {error ? (
          <div
            role="alert"
            className="rounded-2xl bg-tertiary-light border border-tertiary/40 px-4 py-3 text-xs font-semibold text-tertiary-dark"
          >
            {error}
          </div>
        ) : null}

        <div>
          <label htmlFor="editor-email" className="block text-xs font-bold text-ink mb-1.5">
            Email Address
          </label>
          <input
            id="editor-email"
            name="email"
            type="email"
            autoComplete="username"
            spellCheck={false}
            enterKeyHint="next"
            required
            autoFocus
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="name@letzbewell.lu"
            className="w-full min-h-[48px] px-4 py-2.5 rounded-2xl bg-canvas border border-neutralTone/35 text-base sm:text-sm text-ink focus:outline-none focus:border-primary-dark"
          />
        </div>

        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label htmlFor="editor-password" className="block text-xs font-bold text-ink">
              Password
            </label>
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              className="text-xs font-semibold text-secondary-dark hover:underline px-1 py-0.5"
              aria-pressed={showPassword}
            >
              {showPassword ? 'Hide password' : 'Show password'}
            </button>
          </div>
          <input
            id="editor-password"
            name="password"
            type={showPassword ? 'text' : 'password'}
            autoComplete="current-password"
            enterKeyHint="done"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Enter your password"
            className="w-full min-h-[48px] px-4 py-2.5 rounded-2xl bg-canvas border border-neutralTone/35 text-base sm:text-sm text-ink focus:outline-none focus:border-primary-dark"
          />
        </div>

        <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-2.5 pt-2">
          <button
            type="button"
            onClick={handleClose}
            disabled={submitting}
            className="btn-secondary min-h-[48px] sm:min-h-[42px] px-5 py-2.5 text-sm font-semibold"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="btn-primary min-h-[48px] sm:min-h-[42px] px-6 py-2.5 text-sm font-semibold"
          >
            {submitting ? 'Signing In…' : 'Sign In as Editor'}
          </button>
        </div>
      </form>
    </ModalDialog>
  );
}
