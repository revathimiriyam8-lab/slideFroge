import React, { useState } from 'react';
import { Eye, EyeOff, Loader2, X } from 'lucide-react';
import { api, ApiError, setMemoryAuthToken } from '../lib/api.ts';
import type { PublicUser } from '../types/slideforge.ts';
import { BrandLogo } from './BrandLogo.tsx';

interface AuthModalProps {
  mode: 'login' | 'register';
  onModeChange: (mode: 'login' | 'register') => void;
  onClose: () => void;
  onSuccess: (user: PublicUser) => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  mode,
  onModeChange,
  onClose,
  onSuccess,
}) => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      if (mode === 'register') {
        const res = await api.auth.register({ name: name.trim(), email: email.trim(), password });
        setMemoryAuthToken(res.token);
        onSuccess(res.user);
      } else {
        const res = await api.auth.login({ email: email.trim(), password });
        setMemoryAuthToken(res.token);
        onSuccess(res.user);
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to complete authentication.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1c1921]/50 backdrop-blur-[2px] p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-md bg-white border border-[#e4dee9] rounded-xl p-8 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close sign in dialog"
          className="absolute top-5 right-5 p-2 rounded-lg text-[#6f667d] hover:text-[#1c1921] hover:bg-[#f4f1f8] transition-colors cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="mb-6">
          <BrandLogo />
          <h2
            id="auth-modal-title"
            className="mt-5 font-display text-2xl font-bold tracking-tight text-[#1c1921]"
          >
            {mode === 'login' ? 'Sign in to your studio' : 'Create your SlideForge account'}
          </h2>
          <p className="mt-1.5 text-sm text-[#6f667d]">
            {mode === 'login'
              ? 'Access your saved presentations, themes, and uploaded assets.'
              : 'Your decks, themes, and uploaded images stay private to your workspace.'}
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 mb-6 bg-[#f4f1f8] rounded-lg">
          <button
            type="button"
            onClick={() => {
              setError(null);
              onModeChange('login');
            }}
            className={`flex-1 py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
              mode === 'login'
                ? 'bg-white text-[#1c1921] shadow-sm'
                : 'text-[#6f667d] hover:text-[#1c1921]'
            }`}
          >
            Sign in
          </button>
          <button
