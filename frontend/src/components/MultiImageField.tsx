'use client';

import { useEffect, useRef, useState, type DragEvent } from 'react';
import { ACCEPTED_IMAGE_TYPES, compressImage, MAX_SOURCE_BYTES } from '@/lib/image';
import { FieldError } from './FieldError';
import { Icon } from './Icon';

export const MAX_IMAGES = 6;

export type ExistingImage = { id: string; url: string; thumb_url: string };
type NewImage = { key: string; file: File; preview: string };

type Props = {
  existing?: ExistingImage[];
  serverErrors?: string[];
  onChange: (value: { files: File[]; removed: string[]; busy: boolean }) => void;
};

/**
 * Up to six images. The whole drop zone opens the file picker on click (or Enter/Space) and
 * accepts dropped files; every image is compressed in the browser before upload. The first image
 * is the cover. Originals never leave the browser.
 */
export function MultiImageField({ existing = [], serverErrors, onChange }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [kept, setKept] = useState<ExistingImage[]>(existing);
  const [added, setAdded] = useState<NewImage[]>([]);
  const [busy, setBusy] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const addedRef = useRef<NewImage[]>([]);
  addedRef.current = added;

  // Release object URLs when the field goes away.
  useEffect(() => () => addedRef.current.forEach((image) => URL.revokeObjectURL(image.preview)), []);

  function report(nextKept: ExistingImage[], nextAdded: NewImage[], nextBusy: boolean) {
    onChange({
      files: nextAdded.map((image) => image.file),
      removed: existing.filter((image) => !nextKept.some((k) => k.id === image.id)).map((image) => image.id),
      busy: nextBusy,
    });
  }

  async function addFiles(list: FileList | File[]) {
    setError(null);
    const files = Array.from(list);
    const room = MAX_IMAGES - kept.length - added.length;
    if (room <= 0) {
      setError(`Maksimal ${MAX_IMAGES} gambar per post.`);
      return;
    }
    const accepted = files.filter((file) => ACCEPTED_IMAGE_TYPES.includes(file.type) && file.size <= MAX_SOURCE_BYTES);
    if (accepted.length < files.length) setError('Sebagian berkas dilewati: hanya JPG, PNG, atau WebP hingga 15 MB.');
    if (accepted.length > room) setError(`Maksimal ${MAX_IMAGES} gambar per post; ${accepted.length - room} gambar tidak ditambahkan.`);

    setBusy(true);
    report(kept, added, true);
    const next = [...added];
    for (const file of accepted.slice(0, room)) {
      try {
        const compressed = await compressImage(file);
        next.push({ key: `${file.name}-${file.size}-${next.length}-${compressed.size}`, file: compressed, preview: URL.createObjectURL(compressed) });
      } catch {
        setError(`"${file.name}" tidak dapat diproses.`);
      }
    }
    setAdded(next);
    setBusy(false);
    report(kept, next, false);
    if (inputRef.current) inputRef.current.value = '';
  }

  function removeExisting(id: string) {
    const next = kept.filter((image) => image.id !== id);
    setKept(next);
    report(next, added, busy);
  }

  function removeAdded(key: string) {
    const target = added.find((image) => image.key === key);
    if (target) URL.revokeObjectURL(target.preview);
    const next = added.filter((image) => image.key !== key);
    setAdded(next);
    report(kept, next, busy);
  }

  function onDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setDragging(false);
    if (!busy && event.dataTransfer.files.length) addFiles(event.dataTransfer.files);
  }

  const count = kept.length + added.length;
  const full = count >= MAX_IMAGES;
  const messages = error ? [error] : serverErrors;

  return (
    <div className="fieldset min-w-0">
      <div className="flex items-center justify-between">
        <span id="images-label" className="fieldset-legend">
          Gambar <span className="font-normal text-muted">(opsional)</span>
        </span>
        <span className="text-xs tabular-nums text-muted">{count}/{MAX_IMAGES}</span>
      </div>

      <input
        ref={inputRef}
        id="images"
        type="file"
        multiple
        accept={ACCEPTED_IMAGE_TYPES.join(',')}
        onChange={(event) => event.target.files && addFiles(event.target.files)}
        disabled={busy || full}
        aria-labelledby="images-label"
        aria-describedby={messages?.length ? 'images-error' : undefined}
        className="peer sr-only"
      />

      {/* One box: selected images and the add tile live inside it, and a drop anywhere on it adds files. */}
      <div
        onDragOver={(event) => {
          event.preventDefault();
          if (!full) setDragging(true);
        }}
        onDragLeave={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setDragging(false);
        }}
        onDrop={onDrop}
        className={`rounded-box border-2 border-dashed transition-all peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-primary ${
          dragging ? 'scale-[1.01] border-primary bg-primary/5' : 'border-base-300 bg-base-200/50'
        } ${count === 0 ? '' : 'p-3'}`}
      >
        {count === 0 ? (
          <label
            htmlFor="images"
            className={`flex cursor-pointer flex-col items-center justify-center gap-2 rounded-box px-4 py-9 text-center transition-colors hover:bg-primary/5 ${busy ? 'pointer-events-none opacity-70' : ''}`}
          >
            <span className={`grid size-12 place-items-center rounded-2xl transition-colors ${dragging ? 'bg-primary text-white' : 'bg-primary/10 text-primary'}`}>
              {busy ? <span className="loading loading-spinner loading-sm" aria-hidden="true" /> : <Icon name="upload" className="size-5" />}
            </span>
            <span className="text-sm font-semibold">{busy ? 'Mengompres gambar…' : dragging ? 'Lepaskan untuk menambahkan' : 'Klik atau tarik gambar ke sini'}</span>
            <span className="text-xs text-muted">JPG, PNG, atau WebP · maks. {MAX_IMAGES} gambar</span>
          </label>
        ) : (
          <ul className="grid grid-cols-3 gap-3 sm:grid-cols-4 lg:grid-cols-6" aria-label="Gambar terpilih">
            {[...kept.map((image) => ({ key: image.id, src: image.thumb_url, onRemove: () => removeExisting(image.id) })), ...added.map((image) => ({ key: image.key, src: image.preview, onRemove: () => removeAdded(image.key) }))].map((item, index) => (
              <li key={item.key} className="group relative aspect-square overflow-hidden rounded-xl border border-base-300 bg-base-100">
                {/* eslint-disable-next-line @next/next/no-img-element -- local blob or compressed WebP */}
                <img src={item.src} alt={`Gambar ${index + 1}`} className="size-full object-cover" />
                {index === 0 && <span className="badge badge-primary badge-sm absolute bottom-1.5 left-1.5">Sampul</span>}
                <button
                  type="button"
                  onClick={item.onRemove}
                  className="btn btn-circle btn-xs absolute right-1.5 top-1.5 border-0 bg-white/90 opacity-100 shadow transition-opacity sm:opacity-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100"
                  aria-label={`Hapus gambar ${index + 1}`}
                >
                  <Icon name="x" className="size-3.5" />
                </button>
              </li>
            ))}
            {!full && (
              <li>
                <label
                  htmlFor="images"
                  className={`flex aspect-square cursor-pointer flex-col items-center justify-center gap-1.5 rounded-xl border-2 border-dashed text-primary transition-colors ${
                    dragging ? 'border-primary bg-primary/10' : 'border-primary/30 bg-base-100 hover:border-primary hover:bg-primary/5'
                  } ${busy ? 'pointer-events-none opacity-70' : ''}`}
                >
                  {busy ? <span className="loading loading-spinner loading-sm" aria-hidden="true" /> : <Icon name="plus" className="size-5" />}
                  <span className="text-xs font-semibold">{busy ? 'Mengompres…' : 'Tambah'}</span>
                </label>
              </li>
            )}
          </ul>
        )}
      </div>
      <FieldError id="images-error" messages={messages ?? undefined} />
    </div>
  );
}
