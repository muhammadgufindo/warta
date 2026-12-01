'use client';

import Link from 'next/link';
import { useRef, useState } from 'react';
import type { FormState } from '@/lib/types';
import { FieldError } from './FieldError';
import { FormAlert } from './FormAlert';
import { ImageField } from './ImageField';
import { SubmitButton } from './SubmitButton';
import { useActionForm } from './useActionForm';

const TITLE_MAX = 150;
const BODY_MAX = 10_000;

type Props = {
  action: (state: FormState, formData: FormData) => Promise<FormState>;
  initial?: { title: string; body: string; imageUrl?: string };
  submitLabel: string;
  cancelHref: string;
};

export function PostForm({ action, initial, submitLabel, cancelHref }: Props) {
  const [title, setTitle] = useState(initial?.title ?? '');
  const [body, setBody] = useState(initial?.body ?? '');
  const [imageBusy, setImageBusy] = useState(false);
  // A ref, so the submit handler always sees the latest compressed file.
  const image = useRef<{ file: File | null; remove: boolean }>({ file: null, remove: false });

  const { state, formAction, pending, onSubmit } = useActionForm(action, (formData) => {
    formData.delete('image');
    formData.delete('remove_image');
    if (image.current.file) {
      formData.set('image', image.current.file, image.current.file.name);
    } else if (image.current.remove) {
      formData.set('remove_image', '1');
    }
  });
  const errors = state.errors ?? {};
  const busy = pending || imageBusy;

  return (
    <form action={formAction} onSubmit={onSubmit} className="space-y-5" aria-busy={busy}>
      <FormAlert message={state.message} />

      <div className="fieldset">
        <label htmlFor="title" className="fieldset-legend">Judul</label>
        <input
          id="title"
          name="title"
          required
          maxLength={TITLE_MAX}
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          placeholder="Judul yang ringkas dan jelas"
          aria-invalid={Boolean(errors.title) || undefined}
          aria-describedby={errors.title ? 'title-error' : 'title-count'}
          className={`input h-11 w-full ${errors.title ? 'input-error' : ''}`}
        />
        <div className="flex items-start justify-between gap-3">
          <FieldError id="title-error" messages={errors.title} />
          <span id="title-count" className="label ml-auto tabular-nums">{title.length}/{TITLE_MAX}</span>
        </div>
      </div>

      <div className="fieldset">
        <label htmlFor="body" className="fieldset-legend">Isi</label>
        <textarea
          id="body"
          name="body"
          required
          maxLength={BODY_MAX}
          rows={10}
          value={body}
          onChange={(event) => setBody(event.target.value)}
          placeholder="Tulis isi post di sini…"
          aria-invalid={Boolean(errors.body) || undefined}
          aria-describedby={errors.body ? 'body-error' : 'body-count'}
          className={`textarea w-full leading-relaxed ${errors.body ? 'textarea-error' : ''}`}
        />
        <div className="flex items-start justify-between gap-3">
          <FieldError id="body-error" messages={errors.body} />
          <span id="body-count" className="label ml-auto tabular-nums">{body.length.toLocaleString('id-ID')}/{BODY_MAX.toLocaleString('id-ID')}</span>
        </div>
      </div>

      <ImageField
        currentUrl={initial?.imageUrl}
        serverErrors={errors.image}
        onChange={({ file, remove, busy: compressing }) => {
          image.current = { file, remove };
          setImageBusy(compressing);
        }}
      />

      <div className="flex flex-col-reverse gap-2 border-t border-base-300 pt-5 sm:flex-row sm:justify-end">
        <Link href={cancelHref} className="btn btn-ghost">Batal</Link>
        <SubmitButton pending={busy} label={submitLabel} pendingLabel={imageBusy ? 'Mengompres gambar…' : 'Menyimpan…'} />
      </div>
    </form>
  );
}
