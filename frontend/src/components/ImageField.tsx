'use client';

import { useEffect, useRef, useState, type DragEvent } from 'react';
import { ACCEPTED_IMAGE_TYPES, compressImage, formatBytes, MAX_SOURCE_BYTES } from '@/lib/image';
import { FieldError } from './FieldError';
import { Icon } from './Icon';

type Props = {
  currentUrl?: string;
  serverErrors?: string[];
  onChange: (value: { file: File | null; remove: boolean; busy: boolean }) => void;
};

/**
 * Picks an image (button or drag and drop), compresses it in the browser, and previews it.
 * The compressed file is handed to the parent form; the original never leaves the browser.
 */
export function ImageField({ currentUrl, serverErrors, onChange }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  const [sizes, setSizes] = useState<{ before: number; after: number } | null>(null);
  const [removeCurrent, setRemoveCurrent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Revoke the previous object URL whenever the preview changes or the field unmounts.
  useEffect(() => () => {
    if (preview) URL.revokeObjectURL(preview);
  }, [preview]);

  async function handleFile(file: File | undefined) {
    setError(null);
    if (!file) return;
    if (!ACCEPTED_IMAGE_TYPES.includes(file.type)) {
      setError('Format gambar harus JPG, PNG, atau WebP.');
      clearInput();
      return;
    }
    if (file.size > MAX_SOURCE_BYTES) {
      setError('Ukuran gambar asli maksimal 15 MB.');
      clearInput();
      return;
    }

    setBusy(true);
    onChange({ file: null, remove: removeCurrent, busy: true });
    try {
      const compressed = await compressImage(file);
      setPreview(URL.createObjectURL(compressed));
      setFileName(file.name);
      setSizes({ before: file.size, after: compressed.size });
      onChange({ file: compressed, remove: false, busy: false });
    } catch {
      setError('Gambar tidak dapat diproses. Coba gambar lain.');
      clearInput();
      onChange({ file: null, remove: removeCurrent, busy: false });
    } finally {
      setBusy(false);
    }
  }

  function clearInput() {
    if (inputRef.current) inputRef.current.value = '';
  }

  function clearSelection() {
    clearInput();
    setPreview(null);
    setFileName(null);
    setSizes(null);
    setError(null);
    onChange({ file: null, remove: removeCurrent, busy: false });
  }

  function toggleRemoveCurrent(checked: boolean) {
    setRemoveCurrent(checked);
    onChange({ file: null, remove: checked, busy: false });
  }

  function onDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setDragging(false);
    if (!busy) handleFile(event.dataTransfer.files[0]);
  }

  const shownUrl = preview ?? (removeCurrent ? null : currentUrl);
  const messages = error ? [error] : serverErrors;
  const invalid = Boolean(messages?.length);

  return (
    <div className="fieldset min-w-0">
      <span className="fieldset-legend">
        Gambar <span className="font-normal text-muted">(opsional)</span>
      </span>

      <div
        onDragOver={(event) => {
          event.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
        className={`w-full min-w-0 overflow-hidden rounded-box border transition-colors ${
          dragging ? 'border-primary bg-primary/5' : invalid ? 'border-error' : shownUrl ? 'border-base-300' : 'border-dashed border-base-300 bg-base-200/50'
        }`}
      >
        {shownUrl ? (
          <figure className="relative bg-base-200">
            {/* eslint-disable-next-line @next/next/no-img-element -- local blob or an already-compressed WebP */}
            <img src={shownUrl} alt="Pratinjau gambar post" className="max-h-72 w-full object-contain" />
          </figure>
        ) : (
          <div className="flex flex-col items-center gap-1 px-4 py-8 text-center">
            <Icon name="image" className="size-7 text-primary" />
            <p className="text-sm font-medium">Tarik gambar ke sini</p>
            <p className="text-xs text-muted">atau pilih dari perangkat Anda</p>
          </div>
        )}

        <div className="flex min-w-0 flex-wrap items-center gap-2 border-t border-base-300 bg-base-100 px-3 py-2.5">
          <input
            ref={inputRef}
            id="image"
            type="file"
            accept={ACCEPTED_IMAGE_TYPES.join(',')}
            onChange={(event) => handleFile(event.target.files?.[0])}
            disabled={busy}
            aria-invalid={invalid || undefined}
            aria-describedby={invalid ? 'image-error' : 'image-hint'}
            className="peer sr-only"
          />
          <label htmlFor="image" className={`btn btn-sm peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-primary ${busy ? 'btn-disabled' : ''}`}>
            <Icon name="upload" />
            {shownUrl ? 'Ganti gambar' : 'Pilih gambar'}
          </label>
          <span className="min-w-0 flex-1 truncate text-xs text-muted" aria-live="polite">
            {busy ? 'Mengompres gambar…' : fileName ?? (currentUrl && !removeCurrent ? 'Gambar saat ini' : 'Belum ada gambar dipilih')}
          </span>
          {preview && (
            <button type="button" onClick={clearSelection} className="btn btn-ghost btn-sm" aria-label="Batalkan gambar baru">
              <Icon name="x" />
            </button>
          )}
        </div>
      </div>

      {busy ? (
        <p className="label gap-1.5" role="status">
          <span className="loading loading-spinner loading-xs" aria-hidden="true" /> Mengompres gambar…
        </p>
      ) : sizes ? (
        <p className="label whitespace-normal" role="status">
          Dikompres: {formatBytes(sizes.before)} → {formatBytes(sizes.after)}
        </p>
      ) : (
        <p id="image-hint" className="label whitespace-normal">JPG, PNG, atau WebP. Otomatis diperkecil ke maks. 1600 px dan dikompres.</p>
      )}

      <FieldError id="image-error" messages={messages ?? undefined} />

      {currentUrl && !preview && (
        <label className="label cursor-pointer gap-2 py-1">
          <input type="checkbox" className="checkbox checkbox-sm" checked={removeCurrent} onChange={(event) => toggleRemoveCurrent(event.target.checked)} />
          Hapus gambar saat ini
        </label>
      )}
    </div>
  );
}
