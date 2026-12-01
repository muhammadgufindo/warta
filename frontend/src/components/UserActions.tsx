'use client';

import { useMemo, useRef } from 'react';
import { deleteUser } from '@/lib/actions';
import type { AdminUser } from '@/lib/types';
import { FormAlert } from './FormAlert';
import { Icon } from './Icon';
import { SubmitButton } from './SubmitButton';
import { useActionForm } from './useActionForm';

export function UserActions({ user }: { user: AdminUser }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const remove = useMemo(() => deleteUser.bind(null, user.id), [user.id]);
  const deletion = useActionForm(remove);

  if (!user.can.delete) {
    return <span className="block text-right text-xs text-muted">-</span>;
  }

  return (
    <div className="flex justify-end">
      <button type="button" className="btn btn-ghost btn-sm text-error" onClick={() => dialog.current?.showModal()} aria-label={`Hapus ${user.name}`}>
        <Icon name="trash" />
        <span className="hidden sm:inline">Hapus</span>
      </button>
      <dialog ref={dialog} className="modal" aria-labelledby={`delete-user-${user.id}`}>
        <div className="modal-box space-y-4 text-left">
          <h3 id={`delete-user-${user.id}`} className="text-lg font-bold">Hapus pengguna ini?</h3>
          <p className="text-sm text-muted">
            Akun <span className="font-medium text-ink">{user.name}</span> ({user.email}) dan {user.posts_count} post miliknya akan dihapus permanen.
          </p>
          <FormAlert message={deletion.state.message} />
          <form action={deletion.formAction} onSubmit={deletion.onSubmit} className="modal-action">
            <button type="button" className="btn btn-ghost" onClick={() => dialog.current?.close()} disabled={deletion.pending}>Batal</button>
            <SubmitButton pending={deletion.pending} label="Ya, hapus" pendingLabel="Menghapus…" tone="error" />
          </form>
        </div>
        <form method="dialog" className="modal-backdrop">
          <button aria-label="Tutup">tutup</button>
        </form>
      </dialog>
    </div>
  );
}
