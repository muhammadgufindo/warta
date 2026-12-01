'use client';

import Link from 'next/link';
import { useState, type FormEvent } from 'react';
import { resetPassword } from '@/lib/actions';
import { FieldError } from './FieldError';
import { FormAlert } from './FormAlert';
import { Icon } from './Icon';
import { PasswordInput } from './PasswordInput';
import { PasswordStrength, passwordMeetsRules } from './PasswordStrength';
import { SubmitButton } from './SubmitButton';
import { useActionForm } from './useActionForm';

export function ResetPasswordForm({ token }: { token: string }) {
  const { state, formAction, pending, onSubmit } = useActionForm(resetPassword);
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [hint, setHint] = useState<string | null>(null);
  const errors = state.errors ?? {};

  const strongEnough = passwordMeetsRules(password);
  const matchState = confirmation === '' ? null : confirmation === password ? 'match' : 'mismatch';

  function submit(event: FormEvent<HTMLFormElement>) {
    if (!strongEnough || matchState !== 'match') {
      event.preventDefault();
      setHint(!strongEnough ? 'Lengkapi syarat kata sandi di atas.' : 'Pastikan kedua kata sandi cocok.');
      return;
    }
    setHint(null);
    onSubmit(event);
  }

  return (
    <form action={formAction} onSubmit={submit} className="space-y-4" aria-busy={pending}>
      <input type="hidden" name="token" value={token} />
      <FormAlert message={state.message} />
      {errors.token && (
        <Link href="/forgot-password" className="link-warta inline-block py-1 text-sm font-medium text-primary">Minta tautan baru</Link>
      )}

      <div className="fieldset">
        <label htmlFor="password" className="fieldset-legend">Kata sandi baru</label>
        <PasswordInput id="password" name="password" autoComplete="new-password" minLength={8} value={password} onChange={setPassword} invalid={Boolean(errors.password)} tone={password && strongEnough ? 'success' : undefined} describedBy="password-strength" />
        <div id="password-strength">
          <PasswordStrength value={password} />
        </div>
        <FieldError id="password-error" messages={errors.password} />
      </div>

      <div className="fieldset">
        <label htmlFor="password_confirmation" className="fieldset-legend">Ulangi kata sandi baru</label>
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
        <p id="password-match" className={`label min-h-5 gap-1.5 ${matchState === 'match' ? 'text-success' : 'text-error'}`} aria-live="polite">
          {matchState === 'match' && <Icon name="check" className="size-3.5" />}
          {matchState === 'mismatch' && <Icon name="x" className="size-3.5" />}
          {matchState === 'match' ? 'Kata sandi cocok' : matchState === 'mismatch' ? 'Kata sandi belum cocok' : ''}
        </p>
      </div>

      {hint && <div role="alert" className="alert alert-error alert-soft py-2.5 text-sm"><Icon name="alert" className="size-4 shrink-0" /><span>{hint}</span></div>}
      <SubmitButton pending={pending} label="Simpan kata sandi" pendingLabel="Menyimpan…" className="w-full" />
    </form>
  );
}
