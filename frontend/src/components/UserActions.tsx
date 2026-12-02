'use client';

import { useMemo, useRef } from 'react';
import { changeUserRole, deleteUser } from '@/lib/actions';
import type { AdminUser } from '@/lib/types';
import { FormAlert } from './FormAlert';
import { Icon } from './Icon';
import { SubmitButton } from './SubmitButton';
import { useActionForm } from './useActionForm';

type Props = { user: AdminUser; roles: { code: string; name: string }[] };

export function UserActions({ user, roles }: Props) {
  const canChangeRole = user.can.change_role && roles.length > 0;

  if (!user.can.delete && !canChangeRole) {
    return <span className="block text-right text-xs text-muted">-</span>;
  }

  return (
    <div className="flex justify-end gap-1">
      {canChangeRole && <ChangeRole user={user} roles={roles} />}
      {user.can.delete && <DeleteUser user={user} />}
    </div>
  );
}

function ChangeRole({ user, roles }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const change = useMemo(() => changeUserRole.bind(null, user.id), [user.id]);
  const { state, formAction, pending, onSubmit } = useActionForm(change);
  const id = `role-user-${user.id}`;

  return (
    <>
      <button type="button" className="btn btn-ghost btn-sm" onClick={() => dialog.current?.showModal()} aria-label={`Ganti role ${user.name}`}>
        <Icon name="shield" />
        <span className="hidden sm:inline">Role</span>
      </button>
      <dialog ref={dialog} className="modal" aria-labelledby={id}>
        <div className="modal-box space-y-4 text-left">
          <h3 id={id} className="text-lg font-bold">Ganti role pengguna</h3>
          <p className="text-sm text-muted">
            Izin <span className="font-medium text-ink">{user.name}</span> ikut role yang dipilih dan langsung berlaku, termasuk di sesi yang sedang aktif.
          </p>
          {state.success && (
            <div role="status" className="alert alert-success alert-soft">
              <Icon name="check" className="size-5" />
              <span>{state.success}</span>
            </div>
          )}
          <FormAlert message={state.errors?.role?.[0] ?? state.message} />
          <form action={formAction} onSubmit={onSubmit} className="space-y-4">
            <fieldset className="space-y-2">
              <legend className="sr-only">Role</legend>
              {roles.map((role) => (
                <label key={role.code} className="flex cursor-pointer items-center gap-3 rounded-field border border-base-300 px-4 py-3 transition-colors hover:bg-base-200/60 has-[:checked]:border-primary has-[:checked]:bg-primary/5">
                  <input type="radio" name="role" value={role.code} defaultChecked={role.code === user.role} className="radio radio-primary radio-sm" disabled={pending} />
                  <span className="text-sm font-medium">{role.name}</span>
                  {role.code === user.role && <span className="badge badge-ghost badge-xs ml-auto">Sekarang</span>}
                </label>
              ))}
            </fieldset>
            <div className="modal-action mt-0">
              <button type="button" className="btn btn-ghost" onClick={() => dialog.current?.close()} disabled={pending}>
                {state.success ? 'Tutup' : 'Batal'}
              </button>
              <SubmitButton pending={pending} label="Simpan role" pendingLabel="Menyimpan…" />
            </div>
          </form>
        </div>
        <form method="dialog" className="modal-backdrop">
          <button aria-label="Tutup">tutup</button>
        </form>
      </dialog>
    </>
  );
}

function DeleteUser({ user }: { user: AdminUser }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const remove = useMemo(() => deleteUser.bind(null, user.id), [user.id]);
  const deletion = useActionForm(remove);

  return (
    <>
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
    </>
  );
}
