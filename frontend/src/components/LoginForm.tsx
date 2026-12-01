'use client';

import Link from 'next/link';
import { useState, type FormEvent } from 'react';
import { login } from '@/lib/actions';
import { FieldError } from './FieldError';
import { Icon } from './Icon';
import { FormAlert } from './FormAlert';
import { PasswordInput } from './PasswordInput';
import { ResendVerification } from './ResendVerification';
import { SubmitButton } from './SubmitButton';
import { Turnstile } from './Turnstile';
import { useActionForm } from './useActionForm';

export function LoginForm({ turnstileSiteKey }: { turnstileSiteKey?: string }) {
  const { state, formAction, pending, onSubmit } = useActionForm(login);
  const [turnstileToken, setTurnstileToken] = useState<string | null>(null);
  const errors = state.errors ?? {};
  const humanCheckDone = !turnstileSiteKey || Boolean(turnstileToken);
  const [hint, setHint] = useState<string | null>(null);

  // The button stays enabled; a missing security check is explained instead of greyed out.
  function submit(event: FormEvent<HTMLFormElement>) {
    if (!humanCheckDone) {
      event.preventDefault();
      setHint('Tunggu verifikasi keamanan Cloudflare selesai, lalu tekan Masuk lagi.');
      return;
    }
    setHint(null);
    onSubmit(event);
  }

  return (
    <div className="space-y-4">
      <form action={formAction} onSubmit={submit} className="space-y-4" aria-busy={pending}>
        {state.code !== 'EMAIL_NOT_VERIFIED' && <FormAlert message={state.message} />}

        <div className="fieldset">
          <label htmlFor="email" className="fieldset-legend">Email</label>
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            required
            maxLength={255}
            defaultValue={state.values?.email}
            placeholder="nama@contoh.com"
            aria-invalid={Boolean(errors.email) || undefined}
            aria-describedby={errors.email ? 'email-error' : undefined}
            className={`input h-11 w-full ${errors.email ? 'input-error' : ''}`}
          />
          <FieldError id="email-error" messages={errors.email} />
        </div>

        <div className="fieldset relative">
          <label htmlFor="password" className="fieldset-legend">Kata sandi</label>
          <PasswordInput id="password" name="password" autoComplete="current-password" invalid={Boolean(errors.password)} describedBy={errors.password ? 'password-error' : undefined} />
          <FieldError id="password-error" messages={errors.password} />
          {/* After the field in the source, so Tab goes from email straight to the password. */}
          <Link href="/forgot-password" className="link-warta absolute right-0 top-0 py-1 text-sm text-primary">Lupa kata sandi?</Link>
        </div>


        {hint && <div role="alert" className="alert alert-error alert-soft py-2.5 text-sm"><Icon name="alert" className="size-4 shrink-0" /><span>{hint}</span></div>}
        <SubmitButton pending={pending} label="Masuk" arrow pendingLabel="Memverifikasi…" className="w-full" />
        {turnstileSiteKey && (
          <div>
            <Turnstile siteKey={turnstileSiteKey} action="login" resetKey={state} onToken={(token) => { setTurnstileToken(token); if (token) setHint(null); }} />
            <FieldError id="turnstile-error" messages={errors.turnstile_token} />
          </div>
        )}
      </form>

      {state.code === 'EMAIL_NOT_VERIFIED' && <ResendVerification email={state.values?.email ?? ''} message={state.message} />}
    </div>
  );
}
