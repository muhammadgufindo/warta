'use client';

import { useMemo, useRef, useState } from 'react';
import { createRole, deleteRole } from '@/lib/actions';
import type { Role } from '@/lib/types';
import { FieldError } from './FieldError';
import { FormAlert } from './FormAlert';
import { Icon } from './Icon';
import { SubmitButton } from './SubmitButton';
import { useActionForm } from './useActionForm';

// "Editor Senior" -> "editor-senior"; the admin can still type a code of their own.
function slug(value: string): string {
  return value
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^[^a-z]+|-+$/g, '')
    .slice(0, 50);
}

export function CreateRoleButton() {
  const dialog = useRef<HTMLDialogElement>(null);
  const { state, formAction, pending, onSubmit } = useActionForm(createRole);
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [codeTouched, setCodeTouched] = useState(false);
  const errors = state.errors ?? {};

  return (
    <>
      <button type="button" className="btn btn-primary" onClick={() => dialog.current?.showModal()}>
        <Icon name="plus" />
        Tambah role
      </button>
      <dialog ref={dialog} className="modal" aria-labelledby="create-role-title">
        <div className="modal-box space-y-4">
          <h3 id="create-role-title" className="text-lg font-bold">Tambah role</h3>
          <p className="text-sm text-muted">Setelah dibuat, Anda langsung diarahkan untuk memilih izin role ini.</p>
          <FormAlert message={errors.name || errors.code ? undefined : state.message} />
          <form action={formAction} onSubmit={onSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="role-name" className="block text-sm font-medium">Nama role</label>
              <input
                id="role-name"
                name="name"
                value={name}
                onChange={(event) => {
                  setName(event.target.value);
                  if (!codeTouched) setCode(slug(event.target.value));
                }}
                placeholder="mis. Editor"
                maxLength={100}
                required
                disabled={pending}
                className={`input h-11 w-full ${errors.name ? 'input-error' : ''}`}
                aria-invalid={errors.name ? true : undefined}
                aria-describedby={errors.name ? 'role-name-error' : undefined}
              />
              <FieldError id="role-name-error" messages={errors.name} />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="role-code" className="block text-sm font-medium">Kode</label>
              <input
                id="role-code"
                name="code"
                value={code}
                onChange={(event) => {
                  setCodeTouched(true);
                  setCode(event.target.value.toLowerCase());
                }}
                placeholder="mis. editor"
                maxLength={50}
                pattern="[a-z][a-z0-9_\-]{1,49}"
                required
                disabled={pending}
                className={`input h-11 w-full font-mono text-sm ${errors.code ? 'input-error' : ''}`}
                aria-invalid={errors.code ? true : undefined}
                aria-describedby={errors.code ? 'role-code-error' : 'role-code-hint'}
              />
              {errors.code ? (
                <FieldError id="role-code-error" messages={errors.code} />
              ) : (
                <p id="role-code-hint" className="text-xs text-muted">Huruf kecil, angka, - atau _. Tidak bisa diubah setelah dibuat.</p>
              )}
            </div>
            <div className="modal-action">
              <button type="button" className="btn btn-ghost" onClick={() => dialog.current?.close()} disabled={pending}>Batal</button>
              <SubmitButton pending={pending} label="Buat role" pendingLabel="Membuat…" />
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

export function DeleteRoleButton({ role }: { role: Role }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const remove = useMemo(() => deleteRole.bind(null, role.id), [role.id]);
  const { state, formAction, pending, onSubmit } = useActionForm(remove);
  const id = `delete-role-${role.id}`;
  const blocked = role.system || role.users_count > 0;
  const reason = role.system ? 'Role bawaan tidak dapat dihapus' : `Masih dipakai ${role.users_count} pengguna`;

  if (blocked) {
    return (
      <span className="tooltip tooltip-left" data-tip={reason}>
        <button type="button" className="btn btn-ghost btn-sm btn-square" disabled aria-label={`Hapus ${role.name}: ${reason}`}>
          <Icon name="trash" />
        </button>
      </span>
    );
  }

  return (
    <>
      <button type="button" className="btn btn-ghost btn-sm btn-square text-error" onClick={() => dialog.current?.showModal()} aria-label={`Hapus ${role.name}`} title="Hapus">
        <Icon name="trash" />
      </button>
      <dialog ref={dialog} className="modal" aria-labelledby={id}>
        <div className="modal-box space-y-4 text-left">
          <h3 id={id} className="text-lg font-bold">Hapus role ini?</h3>
          <p className="text-sm text-muted">
            Role <span className="font-medium text-ink">{role.name}</span> (<code>{role.code}</code>) dan daftar izinnya akan dihapus. Tidak ada pengguna yang memakai role ini.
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
    </>
  );
}
