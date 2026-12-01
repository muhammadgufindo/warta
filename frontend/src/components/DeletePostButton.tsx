'use client';

import { useMemo, useRef } from 'react';
import { deletePost } from '@/lib/actions';
import { FormAlert } from './FormAlert';
import { Icon } from './Icon';
import { SubmitButton } from './SubmitButton';
import { useActionForm } from './useActionForm';

export function DeletePostButton({ id, title, compact = false, iconOnly = false }: { id: string; title: string; compact?: boolean; iconOnly?: boolean }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const action = useMemo(() => deletePost.bind(null, id), [id]);
  const { state, formAction, pending, onSubmit } = useActionForm(action);
  const titleId = `delete-title-${id}`;

  return (
    <>
      <button
        type="button"
        onClick={() => dialog.current?.showModal()}
        className={`btn btn-ghost text-error ${compact || iconOnly ? 'btn-sm' : ''} ${iconOnly ? 'btn-square' : ''}`}
        aria-label={iconOnly ? `Hapus ${title}` : undefined}
        title={iconOnly ? 'Hapus' : undefined}
      >
        <Icon name="trash" />
        {!iconOnly && 'Hapus'}
      </button>

      <dialog ref={dialog} className="modal" aria-labelledby={titleId}>
        <div className="modal-box space-y-4">
          <h3 id={titleId} className="text-lg font-semibold">Hapus post ini?</h3>
          <p className="text-sm text-muted">
            &ldquo;<span className="font-medium text-base-content">{title}</span>&rdquo; akan dihapus permanen beserta gambarnya. Aksi ini tidak dapat dibatalkan.
          </p>
          <FormAlert message={state.message} />
          <form action={formAction} onSubmit={onSubmit} className="modal-action">
            <button type="button" className="btn btn-ghost" onClick={() => dialog.current?.close()} disabled={pending}>
              Batal
            </button>
            <SubmitButton pending={pending} label="Ya, hapus" pendingLabel="Menghapus…" tone="error" />
          </form>
        </div>
        <form method="dialog" className="modal-backdrop">
          <button aria-label="Tutup">tutup</button>
        </form>
      </dialog>
    </>
  );
}
