'use client';

import { useState, type FormEvent } from 'react';
import { forgotPassword } from '@/lib/actions';
import { FieldError } from './FieldError';
import { FormAlert } from './FormAlert';
import { Icon } from './Icon';
import { SubmitButton } from './SubmitButton';
import { Turnstile } from './Turnstile';
import { useActionForm } from './useActionForm';

export function ForgotPasswordForm({ turnstileSiteKey }: { turnstileSiteKey?: string }) {
  const { state, formAction, pending, onSubmit } = useActionForm(forgotPassword);
  const [turnstileToken, setTurnstileToken] = useState<string | null>(null);
  const [hint, setHint] = useState<string | null>(null);
  const errors = state.errors ?? {};

  function submit(event: FormEvent<HTMLFormElement>) {
    if (turnstileSiteKey && !turnstileToken) {
      event.preventDefault();
      setHint('Tunggu verifikasi keamanan Cloudflare selesai, lalu kirim lagi.');
      return;
    }
    setHint(null);
    onSubmit(event);
  }

  if (state.success) {
    return (
      <div role="status" className="alert alert-success alert-soft items-start">
        <Icon name="check" className="mt-0.5 size-5" />
        <span>{state.success}</span>
      </div>
    );
  }

  return (
    <form action={formAction} onSubmit={submit} className="space-y-4" aria-busy={pending}>
      <FormAlert message={state.message} />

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

      {turnstileSiteKey && (
        <div className="fieldset">
          <Turnstile siteKey={turnstileSiteKey} action="forgot" resetKey={state} onToken={(token) => { setTurnstileToken(token); if (token) setHint(null); }} />
          <FieldError id="turnstile-error" messages={errors.turnstile_token} />
        </div>
      )}

      {hint && <div role="alert" className="alert alert-error alert-soft py-2.5 text-sm"><Icon name="alert" className="size-4 shrink-0" /><span>{hint}</span></div>}
      <SubmitButton pending={pending} label="Kirim tautan" pendingLabel="Mengirim…" className="w-full" />
    </form>
  );
}
