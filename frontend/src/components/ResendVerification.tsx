'use client';

import { resendVerification } from '@/lib/actions';
import { Icon } from './Icon';
import { useActionForm } from './useActionForm';

export function ResendVerification({ email, message }: { email: string; message?: string }) {
  const { state, formAction, pending, onSubmit } = useActionForm(resendVerification);

  return (
    <div role="alert" className="alert alert-warning alert-soft flex-col items-start gap-3">
      <div className="flex items-start gap-2">
        <Icon name="alert" className="mt-0.5 size-5 shrink-0" />
        <span>{message}</span>
      </div>
      {state.success ? (
        <p className="text-sm">{state.success}</p>
      ) : (
        <form action={formAction} onSubmit={onSubmit} className="flex w-full flex-wrap items-center gap-2">
          <input type="hidden" name="email" value={email} />
          <button type="submit" className="btn btn-sm" disabled={pending || !email}>
            {pending && <span className="loading loading-spinner loading-xs" aria-hidden="true" />}
            Kirim ulang email verifikasi
          </button>
          {state.message && <span className="text-sm text-error">{state.message}</span>}
        </form>
      )}
    </div>
  );
}
