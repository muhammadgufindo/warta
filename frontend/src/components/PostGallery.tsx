'use client';

import { useEffect, useRef, useState } from 'react';
import { Icon } from './Icon';

type Image = { id: string; url: string; thumb_url: string };

/**
 * The post's images: a fixed 16:9 (2:1 from sm) stage that crops to fill, thumbnails to switch
 * between them, and a full-screen viewer that shows the whole picture, with arrow keys.
 */
export function PostGallery({ images, title }: { images: Image[]; title: string }) {
  const [index, setIndex] = useState(0);
  const viewer = useRef<HTMLDialogElement>(null);
  const current = images[index] ?? images[0]!;
  const many = images.length > 1;

  function go(step: number) {
    setIndex((value) => (value + step + images.length) % images.length);
  }

  useEffect(() => {
    const dialog = viewer.current;
    if (!dialog || !many) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === 'ArrowRight') go(1);
      if (event.key === 'ArrowLeft') go(-1);
    }
    dialog.addEventListener('keydown', onKey);
    return () => dialog.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- go only depends on the image count
  }, [many, images.length]);

  return (
    <div className="space-y-3">
      <button
        type="button"
        onClick={() => viewer.current?.showModal()}
        className="group relative block aspect-video w-full cursor-zoom-in sm:aspect-[2/1] overflow-hidden rounded-box bg-ink"
        aria-label={many ? `${index + 1} / ${images.length}, perbesar gambar` : 'Perbesar gambar'}
      >
        {/* eslint-disable-next-line @next/next/no-img-element -- WebP already compressed by the API */}
        <img
          key={current.id}
          src={current.url}
          alt={`Gambar ${index + 1} untuk ${title}`}
          width={1600}
          height={800}
          decoding="async"
          className="relative size-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
        />
        <span className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 rounded-full bg-ink/70 px-3 py-1 text-xs font-semibold text-white backdrop-blur">
          <Icon name="eye" className="size-3.5" />
          {many ? `${index + 1} / ${images.length}` : 'Perbesar'}
        </span>
      </button>

      {many && (
        <ul className="flex gap-2 overflow-x-auto pb-1" aria-label="Pilih gambar">
          {images.map((image, i) => (
            <li key={image.id} className="shrink-0">
              <button
                type="button"
                onClick={() => setIndex(i)}
                aria-current={i === index}
                aria-label={`Tampilkan gambar ${i + 1}`}
                className={`group/thumb block size-16 overflow-hidden rounded-xl border-2 transition-all ${
                  i === index ? 'border-primary' : 'border-transparent opacity-60 hover:border-gold hover:opacity-100'
                }`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element -- 480px WebP thumbnail made by the API */}
                <img src={image.thumb_url} alt="" width={64} height={64} loading="lazy" decoding="async" className="size-full object-cover transition-transform duration-300 group-hover/thumb:scale-110" />
              </button>
            </li>
          ))}
        </ul>
      )}

      <dialog ref={viewer} className="modal" aria-label={`Gambar ${index + 1} dari ${images.length}`}>
        <div className="modal-box flex h-[100dvh] max-h-none w-full max-w-none flex-col overflow-hidden rounded-none bg-ink p-0 text-white">
          <div className="flex items-center justify-between px-4 py-3 text-sm">
            <span className="tabular-nums text-white/75">{index + 1} / {images.length}</span>
            <form method="dialog">
              <button className="btn btn-circle btn-ghost text-white hover:bg-white/10" aria-label="Tutup">
                <Icon name="x" />
              </button>
            </form>
          </div>
          <div className="relative flex min-h-0 flex-1 items-center justify-center px-4 pb-6">
            {/* eslint-disable-next-line @next/next/no-img-element -- full-size WebP */}
            <img src={current.url} alt={`Gambar ${index + 1} untuk ${title}`} width={1600} height={1000} className="h-auto w-auto max-h-full max-w-full rounded-lg object-contain" />
            {many && (
              <>
                <button type="button" onClick={() => go(-1)} className="btn btn-circle absolute left-4 border-0 bg-white/15 text-white hover:bg-white/25" aria-label="Gambar sebelumnya">
                  <Icon name="back" />
                </button>
                <button type="button" onClick={() => go(1)} className="btn btn-circle absolute right-4 border-0 bg-white/15 text-white hover:bg-white/25" aria-label="Gambar berikutnya">
                  <Icon name="next" />
                </button>
              </>
            )}
          </div>
        </div>
      </dialog>
    </div>
  );
}
