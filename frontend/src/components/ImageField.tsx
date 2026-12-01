'use client';

import { useEffect, useRef, useState } from 'react';
import { ACCEPTED_IMAGE_TYPES, compressImage, formatBytes, MAX_SOURCE_BYTES } from '@/lib/image';
import { FieldError } from './FieldError';
import { Icon } from './Icon';

type Props = {
  currentUrl?: string;
  serverErrors?: string[];
  onChange: (value: { file: File | null; remove: boolean; busy: boolean }) => void;
};

/**
 * Picks an image, compresses it in the browser, and previews the result.
 * The compressed file is handed to the parent form; the original never leaves the browser.
 */
export function ImageField({ currentUrl, serverErrors, onChange }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [sizes, setSizes] = useState<{ before: number; after: number } | null>(null);
  const [removeCurrent, setRemoveCurrent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Revoke the previous object URL whenever the preview changes or the field unmounts.
  useEffect(() => () => {
    if (preview) URL.revokeObjectURL(preview);
  }, [preview]);

  async function handleFile(file: File | undefined) {
    setError(null);
    if (!file) {
      return;
    }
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
    setSizes(null);
    setError(null);
    onChange({ file: null, remove: removeCurrent, busy: false });
  }

  function toggleRemoveCurrent(checked: boolean) {
    setRemoveCurrent(checked);
    onChange({ file: null, remove: checked, busy: false });
  }

  const shownUrl = preview ?? (removeCurrent ? null : currentUrl);
  const messages = error ? [error] : serverErrors;

  return (
    <div className="fieldset">
      <label htmlFor="image" className="fieldset-legend">
        Gambar <span className="font-normal text-base-content/60">(opsional)</span>
      </label>

      {shownUrl ? (
        <figure className="relative overflow-hidden rounded-box border border-base-300 bg-base-200">
          {/* eslint-disable-next-line @next/next/no-img-element -- local blob or already-compressed WebP */}
          <img src={shownUrl} alt="Pratinjau gambar post" className="max-h-72 w-full object-contain" />
          {preview && (
            <button type="button" onClick={clearSelection} className="btn btn-circle btn-sm absolute right-2 top-2" aria-label="Batalkan gambar baru">
              <Icon name="x" />
            </button>
          )}
        </figure>
      ) : (
        <div className="flex h-36 flex-col items-center justify-center gap-2 rounded-box border border-dashed border-base-300 bg-base-200/60 text-base-content/60">
          <Icon name="image" className="size-7" />
          <span className="text-sm">Belum ada gambar</span>
        </div>
      )}

      <input
        ref={inputRef}
        id="image"
        type="file"
        accept={ACCEPTED_IMAGE_TYPES.join(',')}
        onChange={(event) => handleFile(event.target.files?.[0])}
        disabled={busy}
        aria-invalid={Boolean(messages?.length) || undefined}
        aria-describedby={messages?.length ? 'image-error' : 'image-hint'}
        className={`file-input w-full ${messages?.length ? 'file-input-error' : ''}`}
      />

      {busy ? (
        <p className="label" role="status">
          <span className="loading loading-spinner loading-xs" aria-hidden="true" /> Mengompres gambar…
        </p>
      ) : sizes ? (
        <p className="label" role="status">
          Dikompres: {formatBytes(sizes.before)} → {formatBytes(sizes.after)}
        </p>
      ) : (
        <p id="image-hint" className="label">JPG, PNG, atau WebP. Otomatis diperkecil ke maks. 1600 px dan dikompres.</p>
      )}

      <FieldError id="image-error" messages={messages ?? undefined} />

      {currentUrl && !preview && (
        <label className="label cursor-pointer gap-2">
          <input type="checkbox" className="checkbox checkbox-sm" checked={removeCurrent} onChange={(event) => toggleRemoveCurrent(event.target.checked)} />
          Hapus gambar saat ini
        </label>
      )}
    </div>
  );
}
