'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useRef, type ReactNode } from 'react';
import { Icon } from './Icon';

/**
 * Shows an intercepted route (write/edit) in a DaisyUI modal over the page it was opened from.
 * Closing goes back in history, so the URL and the Back button stay in step. Opening the same URL
 * directly renders the full page instead.
 */
export function PostModal({ title, children }: { title: string; children: ReactNode }) {
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  const closing = useRef(false);

  useEffect(() => {
    const element = dialog.current;
    if (element && !element.open) element.showModal();
  }, []);

  function close() {
    if (closing.current) return;
    closing.current = true;
    router.back();
  }

  return (
    <dialog
      ref={dialog}
      className="modal modal-bottom sm:modal-middle"
      aria-labelledby="post-modal-title"
      onCancel={(event) => {
        event.preventDefault();
        close();
      }}
    >
      <div className="modal-box max-h-[92dvh] w-full max-w-3xl p-0">
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-base-300 bg-base-100 px-5 py-4 sm:px-7">
          <h2 id="post-modal-title" className="text-lg font-bold">{title}</h2>
          <button type="button" className="btn btn-ghost btn-sm btn-square" onClick={close} aria-label="Tutup">
            <Icon name="x" className="size-4" />
          </button>
        </div>
        <div className="px-5 pt-5 sm:px-7 sm:pt-7">{children}</div>
      </div>
      <div className="modal-backdrop">
        <button type="button" onClick={close} aria-label="Tutup" tabIndex={-1}>tutup</button>
      </div>
    </dialog>
  );
}
