'use client';

import Link from 'next/link';
import { useRef, useState, type FormEvent } from 'react';
import type { FormState } from '@/lib/types';
import { FieldError } from './FieldError';
import { FormAlert } from './FormAlert';
import { ImageField } from './ImageField';
import { RichTextEditor } from './RichTextEditor';
import { SubmitButton } from './SubmitButton';
import { useActionForm } from './useActionForm';

const TITLE_MAX = 150;
// Readable text length, as counted by the API after sanitizing.
const BODY_MAX = 10_000;

type Props = {
  action: (state: FormState, formData: FormData) => Promise<FormState>;
  initial?: { title: string; body: string; imageUrl?: string };
  submitLabel: string;
  cancelHref: string;
};

export function PostForm({ action, initial, submitLabel, cancelHref }: Props) {
  const [title, setTitle] = useState(initial?.title ?? '');
  const [bodyLength, setBodyLength] = useState(0);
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
  const [bodyHint, setBodyHint] = useState<string | null>(null);

  // The editor is not a native field, so its emptiness and length are checked here; the API checks again.
  function submit(event: FormEvent<HTMLFormElement>) {
    if (bodyLength === 0 || bodyLength > BODY_MAX) {
      event.preventDefault();
      setBodyHint(bodyLength === 0 ? 'Isi wajib diisi.' : `Isi maksimal ${BODY_MAX.toLocaleString('id-ID')} karakter.`);
      document.getElementById('body')?.focus();
      return;
    }
    setBodyHint(null);
    onSubmit(event);
  }

  return (
    <form action={formAction} onSubmit={submit} className="space-y-5" aria-busy={busy}>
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
        <span id="body-label" className="fieldset-legend">Isi</span>
        <RichTextEditor
          id="body"
          name="body"
          labelledBy="body-label"
          initialHtml={initial?.body}
          placeholder="Tulis isi post di sini…"
          maxText={BODY_MAX}
          invalid={Boolean(errors.body || bodyHint)}
          describedBy={errors.body || bodyHint ? 'body-error' : undefined}
          onTextLengthChange={(length) => {
            setBodyLength(length);
            if (length > 0) setBodyHint(null);
          }}
        />
        <FieldError id="body-error" messages={bodyHint ? [bodyHint] : errors.body} />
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
