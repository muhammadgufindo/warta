'use client';

import Link from 'next/link';
import { useMemo, useRef } from 'react';
import { deletePost } from '@/lib/actions';
import { FormAlert } from './FormAlert';
import { Icon } from './Icon';
import { SubmitButton } from './SubmitButton';
import { useActionForm } from './useActionForm';

type Props = { id: string; title: string; canUpdate: boolean; canDelete: boolean };

// Row menu (view, edit, delete). The delete dialog sits outside the dropdown, so closing the
// menu never hides the open dialog.
export function PostRowActions({ id, title, canUpdate, canDelete }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const action = useMemo(() => deletePost.bind(null, id), [id]);
  const { state, formAction, pending, onSubmit } = useActionForm(action);

  return (
    <>
      <div className="dropdown dropdown-end">
        <div tabIndex={0} role="button" className="btn btn-ghost btn-sm btn-square" aria-label={`Aksi untuk ${title}`}>
          <Icon name="more" className="size-5" />
        </div>
        <ul tabIndex={0} className="menu dropdown-content z-20 mt-1 w-44 rounded-box border border-base-300 bg-base-100 p-1.5 shadow-lg">
          <li>
            <Link href={`/posts/${id}`}>
              <Icon name="eye" />
              Lihat
            </Link>
          </li>
          {canUpdate && (
            <li>
              <Link href={`/posts/${id}/edit`} scroll={false}>
                <Icon name="pencil" />
                Ubah
              </Link>
            </li>
          )}
          {canDelete && (
            <li>
              <button
                type="button"
                className="text-error"
                onClick={() => {
                  (document.activeElement as HTMLElement | null)?.blur();
                  dialog.current?.showModal();
                }}
              >
                <Icon name="trash" />
                Hapus
              </button>
            </li>
          )}
        </ul>
      </div>

      {canDelete && (
        <dialog ref={dialog} className="modal" aria-labelledby={`delete-${id}`}>
          <div className="modal-box space-y-4">
            <h3 id={`delete-${id}`} className="text-lg font-bold">Hapus post ini?</h3>
            <p className="text-sm text-muted">
              &ldquo;<span className="font-medium text-ink">{title}</span>&rdquo; akan dihapus permanen beserta gambarnya.
            </p>
            <FormAlert message={state.message} />
            <form action={formAction} onSubmit={onSubmit} className="modal-action">
              <button type="button" className="btn btn-ghost" onClick={() => dialog.current?.close()} disabled={pending}>Batal</button>
              <SubmitButton pending={pending} label="Ya, hapus" pendingLabel="Menghapus…" tone="error" />
            </form>
          </div>
          <form method="dialog" className="modal-backdrop">
            <button aria-label="Tutup">tutup</button>
          </form>
        </dialog>
      )}
    </>
  );
}
