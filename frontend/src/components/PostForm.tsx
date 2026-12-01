'use client';

import Link from 'next/link';
import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import type { FormState } from '@/lib/types';
import { FieldError } from './FieldError';
import { FormAlert } from './FormAlert';
import { Icon } from './Icon';
import { MultiImageField, type ExistingImage } from './MultiImageField';
import { RichTextEditor } from './RichTextEditor';
import { SubmitButton } from './SubmitButton';
import { useActionForm } from './useActionForm';

const TITLE_MAX = 150;
// Readable text length, as counted by the API after sanitizing.
const BODY_MAX = 10_000;

type Props = {
  action: (state: FormState, formData: FormData) => Promise<FormState>;
  initial?: { title: string; body: string; images?: ExistingImage[]; status?: 'draft' | 'published' };
  // Key for the local autosave, e.g. "new" or the post id.
  draftKey: string;
  cancelHref: string;
  onCancel?: () => void;
};

type LocalDraft = { title: string; body: string; savedAt: number };

const timeFormatter = new Intl.DateTimeFormat('id-ID', { hour: '2-digit', minute: '2-digit' });

function readDraft(key: string): LocalDraft | null {
  try {
    const raw = localStorage.getItem(key);
    const draft = raw ? (JSON.parse(raw) as LocalDraft) : null;
    return draft && typeof draft.title === 'string' && typeof draft.body === 'string' ? draft : null;
  } catch {
    return null;
  }
}

export function PostForm({ action, initial, draftKey, cancelHref, onCancel }: Props) {
  const storageKey = `warta:draft:${draftKey}`;
  const [title, setTitle] = useState(initial?.title ?? '');
  const [bodyHtml, setBodyHtml] = useState(initial?.body ?? '');
  const [bodyLength, setBodyLength] = useState(0);
  const [editor, setEditor] = useState({ key: 0, html: initial?.body ?? '' });
  const [imageBusy, setImageBusy] = useState(false);
  const [offer, setOffer] = useState<LocalDraft | null>(null);
  const [savedAt, setSavedAt] = useState<number | null>(null);
  const [bodyHint, setBodyHint] = useState<string | null>(null);
  const touched = useRef(false);
  // Set while a submit is in flight, so a pending autosave cannot bring the cleared copy back.
  const submitting = useRef(false);
  // A ref, so the submit handler always sees the latest compressed files.
  const images = useRef<{ files: File[]; removed: string[] }>({ files: [], removed: [] });
  const isDraft = (initial?.status ?? 'draft') === 'draft';

  const { state, formAction, pending, onSubmit } = useActionForm(action, (formData) => {
    formData.delete('images');
    formData.delete('remove_images');
    for (const file of images.current.files) formData.append('images', file, file.name);
    for (const id of images.current.removed) formData.append('remove_images', id);
  });
  const errors = state.errors ?? {};
  const busy = pending || imageBusy;

  // Offer a locally saved draft that differs from what the form starts with.
  useEffect(() => {
    const draft = readDraft(storageKey);
    if (draft && (draft.title !== (initial?.title ?? '') || draft.body !== (initial?.body ?? ''))) setOffer(draft);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- read once on open
  }, [storageKey]);

  // Autosave after typing pauses. Only text is kept; images cannot live in localStorage.
  useEffect(() => {
    if (!touched.current || submitting.current) return;
    const timer = setTimeout(() => {
      if (submitting.current) return;
      try {
        localStorage.setItem(storageKey, JSON.stringify({ title, body: bodyHtml, savedAt: Date.now() } satisfies LocalDraft));
        setSavedAt(Date.now());
      } catch {
        // Storage may be full or blocked; the form still works.
      }
    }, 700);
    return () => clearTimeout(timer);
  }, [title, bodyHtml, storageKey]);

  // A failed submit keeps the local copy (it was cleared optimistically on submit).
  useEffect(() => {
    submitting.current = false;
    if (state.message && touched.current) {
      try {
        localStorage.setItem(storageKey, JSON.stringify({ title, body: bodyHtml, savedAt: Date.now() } satisfies LocalDraft));
      } catch {}
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only when a submit comes back
  }, [state]);

  const onHtmlChange = useCallback((html: string) => {
    setBodyHtml(html);
    touched.current = true;
  }, []);

  function restore() {
    if (!offer) return;
    setTitle(offer.title);
    setBodyHtml(offer.body);
    setEditor((current) => ({ key: current.key + 1, html: offer.body }));
    setOffer(null);
    touched.current = true;
  }

  function discard() {
    try {
      localStorage.removeItem(storageKey);
    } catch {}
    setOffer(null);
  }

  // The editor is not a native field, so its emptiness and length are checked here (drafts may be
  // empty); the API checks again.
  function submit(event: FormEvent<HTMLFormElement>) {
    const submitter = (event.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null;
    const publishing = submitter?.value !== 'draft';
    if ((publishing && bodyLength === 0) || bodyLength > BODY_MAX) {
      event.preventDefault();
      setBodyHint(bodyLength === 0 ? 'Isi wajib diisi sebelum diterbitkan.' : `Isi maksimal ${BODY_MAX.toLocaleString('id-ID')} karakter.`);
      document.getElementById('body')?.focus();
      return;
    }
    setBodyHint(null);
    submitting.current = true;
    try {
      localStorage.removeItem(storageKey);
    } catch {}
    onSubmit(event);
  }

  return (
    <form action={formAction} onSubmit={submit} className="space-y-5" aria-busy={busy}>
      {offer && (
        <div role="status" className="alert alert-info alert-soft flex-col items-start gap-3 sm:flex-row sm:items-center">
          <Icon name="undo" className="size-5 shrink-0" />
          <span className="flex-1 text-sm">Ada tulisan yang belum tersimpan dari {timeFormatter.format(new Date(offer.savedAt))}.</span>
          <span className="flex gap-2">
            <button type="button" className="btn btn-sm btn-primary" onClick={restore}>Pulihkan</button>
            <button type="button" className="btn btn-sm btn-ghost" onClick={discard}>Buang</button>
          </span>
        </div>
      )}
      <FormAlert message={state.message} />

      <div className="fieldset">
        <label htmlFor="title" className="fieldset-legend">Judul</label>
        <input
          id="title"
          name="title"
          required
          maxLength={TITLE_MAX}
          value={title}
          onChange={(event) => {
            setTitle(event.target.value);
            touched.current = true;
          }}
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
          key={editor.key}
          id="body"
          name="body"
          labelledBy="body-label"
          initialHtml={editor.html}
          placeholder="Tulis isi post di sini…"
          maxText={BODY_MAX}
          invalid={Boolean(errors.body || bodyHint)}
          describedBy={errors.body || bodyHint ? 'body-error' : undefined}
          onHtmlChange={onHtmlChange}
          onTextLengthChange={(length) => {
            setBodyLength(length);
            if (length > 0) setBodyHint(null);
          }}
        />
        <FieldError id="body-error" messages={bodyHint ? [bodyHint] : errors.body} />
      </div>

      <MultiImageField
        existing={initial?.images}
        serverErrors={errors.images ?? errors['images.0'] ?? errors.image}
        onChange={({ files, removed, busy: compressing }) => {
          images.current = { files, removed };
          setImageBusy(compressing);
        }}
      />

      <div className="sticky bottom-0 z-10 -mx-5 flex items-center gap-2 rounded-b-box border-t border-base-300 bg-base-100 px-5 py-3 sm:-mx-7 sm:gap-3 sm:px-7 sm:py-4">
        <span className="mr-auto hidden text-xs text-muted sm:block" aria-live="polite">
          {savedAt ? `Tersimpan otomatis di perangkat ini · ${timeFormatter.format(new Date(savedAt))}` : 'Tulisan disimpan otomatis di perangkat ini saat Anda mengetik.'}
        </span>
        {onCancel ? (
          <button type="button" className="btn btn-ghost hidden sm:inline-flex" onClick={onCancel}>Batal</button>
        ) : (
          <Link href={cancelHref} className="btn btn-ghost hidden sm:inline-flex">Batal</Link>
        )}
        <SubmitButton pending={busy} name="status" value="draft" tone="ghost" className="flex-1 sm:flex-none" label={isDraft ? 'Simpan draf' : 'Jadikan draf'} pendingLabel="Menyimpan…" />
        <SubmitButton pending={busy} name="status" value="published" className="flex-1 sm:flex-none" label={isDraft ? 'Terbitkan' : 'Simpan'} pendingLabel={imageBusy ? 'Mengompres…' : 'Menyimpan…'} />
      </div>
    </form>
  );
}
