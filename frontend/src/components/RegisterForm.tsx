'use client';

import { useState, type FormEvent } from 'react';
import { register } from '@/lib/actions';
import { FieldError } from './FieldError';
import { FormAlert } from './FormAlert';
import { Icon } from './Icon';
import { PasswordInput } from './PasswordInput';
import { PasswordStrength, passwordMeetsRules } from './PasswordStrength';
import { SubmitButton } from './SubmitButton';
import { Turnstile } from './Turnstile';
import { useActionForm } from './useActionForm';

export function RegisterForm({ turnstileSiteKey }: { turnstileSiteKey?: string }) {
  const { state, formAction, pending, onSubmit } = useActionForm(register);
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [turnstileToken, setTurnstileToken] = useState<string | null>(null);
  const errors = state.errors ?? {};

  const strongEnough = passwordMeetsRules(password);
  const matchState = confirmation === '' ? null : confirmation === password ? 'match' : 'mismatch';
  const humanCheckDone = !turnstileSiteKey || Boolean(turnstileToken);
  const canSubmit = strongEnough && matchState === 'match' && humanCheckDone;
  const [hint, setHint] = useState<string | null>(null);
  const reason = !strongEnough
    ? 'Lengkapi syarat kata sandi di atas.'
    : matchState !== 'match'
      ? 'Pastikan kedua kata sandi cocok.'
      : 'Tunggu verifikasi keamanan Cloudflare selesai.';

  // The button stays enabled; what is still missing is explained instead of greyed out.
  function submit(event: FormEvent<HTMLFormElement>) {
    if (!canSubmit) {
      event.preventDefault();
      setHint(reason);
      return;
    }
    setHint(null);
    onSubmit(event);
  }

  return (
    <form action={formAction} onSubmit={submit} className="space-y-4" aria-busy={pending}>
      <FormAlert message={state.message} />

      <div className="fieldset">
        <label htmlFor="name" className="fieldset-legend">Nama</label>
        <input
          id="name"
          name="name"
          autoComplete="name"
          required
          maxLength={100}
          defaultValue={state.values?.name}
          aria-invalid={Boolean(errors.name) || undefined}
          aria-describedby={errors.name ? 'name-error' : undefined}
          className={`input h-11 w-full ${errors.name ? 'input-error' : ''}`}
        />
        <FieldError id="name-error" messages={errors.name} />
      </div>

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
          aria-describedby={errors.email ? 'email-error' : 'email-hint'}
          className={`input h-11 w-full ${errors.email ? 'input-error' : ''}`}
        />
        {errors.email ? <FieldError id="email-error" messages={errors.email} /> : <p id="email-hint" className="label">Tautan verifikasi akan dikirim ke email ini.</p>}
      </div>

      <div className="fieldset">
        <label htmlFor="password" className="fieldset-legend">Kata sandi</label>
        <PasswordInput
          id="password"
          name="password"
          autoComplete="new-password"
          minLength={8}
          value={password}
          onChange={setPassword}
          invalid={Boolean(errors.password)}
          tone={password && strongEnough ? 'success' : undefined}
          describedBy="password-strength"
        />
        <div id="password-strength">
          <PasswordStrength value={password} />
        </div>
        <FieldError id="password-error" messages={errors.password} />
      </div>

      <div className="fieldset">
        <label htmlFor="password_confirmation" className="fieldset-legend">Ulangi kata sandi</label>
        <PasswordInput
          id="password_confirmation"
          name="password_confirmation"
          autoComplete="new-password"
          minLength={8}
          value={confirmation}
          onChange={setConfirmation}
          invalid={false}
          tone={matchState === 'match' ? 'success' : matchState === 'mismatch' ? 'error' : undefined}
          describedBy="password-match"
        />
        <p id="password-match" className={`label gap-1.5 ${matchState === 'match' ? 'text-success' : matchState === 'mismatch' ? 'text-error' : ''}`} aria-live="polite">
          {matchState === 'match' && <Icon name="check" className="size-3.5" />}
          {matchState === 'mismatch' && <Icon name="x" className="size-3.5" />}
          {matchState === 'match' ? 'Kata sandi cocok' : matchState === 'mismatch' ? 'Kata sandi belum cocok' : 'Ketik ulang kata sandi yang sama.'}
        </p>
      </div>

      {turnstileSiteKey && (
        <div className="fieldset">
          <Turnstile siteKey={turnstileSiteKey} action="register" resetKey={state} onToken={setTurnstileToken} />
          <FieldError id="turnstile-error" messages={errors.turnstile_token} />
        </div>
      )}

      {hint && !canSubmit && (
        <p role="alert" className="text-sm text-error">
          {hint}
        </p>
      )}
      <SubmitButton pending={pending} label="Buat akun" pendingLabel="Membuat akun…" className="w-full" />
    </form>
  );
}
