'use client';

import { startTransition, useActionState, type FormEvent } from 'react';
import type { FormState } from '@/lib/types';

type Action = (state: FormState, formData: FormData) => Promise<FormState>;

/**
 * Submits a form through a Server Action without React's automatic form reset, so typed
 * values (and a selected image) survive a validation error. `prepare` can adjust the
 * FormData first. The form also keeps `action`, so it still works without JavaScript.
 */
export function useActionForm(action: Action, prepare?: (formData: FormData) => void) {
  const [state, formAction, pending] = useActionState(action, {});

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) {
      return;
    }
    const submitter = (event.nativeEvent as SubmitEvent).submitter;
    const formData = new FormData(event.currentTarget, submitter instanceof HTMLButtonElement ? submitter : null);
    prepare?.(formData);
    startTransition(() => formAction(formData));
  }

  return { state, formAction, pending, onSubmit };
}
