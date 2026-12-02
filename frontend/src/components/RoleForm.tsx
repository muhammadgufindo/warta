'use client';

import { useEffect, useMemo, useState } from 'react';
import { updateRole } from '@/lib/actions';
import { PERMISSION_GROUPS } from '@/lib/permissions';
import type { Role } from '@/lib/types';
import { FieldError } from './FieldError';
import { FormAlert } from './FormAlert';
import { Icon } from './Icon';
import { SubmitButton } from './SubmitButton';
import { useActionForm } from './useActionForm';

type Props = { role: Role; permissions: { code: string; name: string }[] };

const split = (value: string) => new Set(value ? value.split(',') : []);

// A role's name and grants. Saving is enabled only when something changed.
export function RoleForm({ role, permissions }: Props) {
  const save = useMemo(() => updateRole.bind(null, role.id), [role.id]);
  const { state, formAction, pending, onSubmit } = useActionForm(save);
  const saved = role.permissions.join(',');
  const [name, setName] = useState(role.name);
  const [checked, setChecked] = useState(() => split(saved));

  // After a save the page revalidates; start again from what the API now holds.
  useEffect(() => {
    setChecked(split(saved));
    setName(role.name);
  }, [saved, role.name]);

  const known = new Set(PERMISSION_GROUPS.flatMap((group) => group.items.map((item) => item.code)));
  const others = permissions.filter((permission) => !known.has(permission.code));
  const groups = [
    ...PERMISSION_GROUPS.map((group) => ({ ...group, items: group.items.filter((item) => permissions.some((permission) => permission.code === item.code)) })),
    { label: 'Lainnya', items: others.map((permission) => ({ code: permission.code, label: permission.name, hint: permission.code })) },
  ].filter((group) => group.items.length > 0);

  const dirty = [...checked].sort().join(',') !== saved || name.trim() !== role.name;

  function toggle(code: string) {
    setChecked((current) => {
      const next = new Set(current);
      if (next.has(code)) next.delete(code);
      else next.add(code);
      return next;
    });
  }

  function setGroup(codes: string[], on: boolean) {
    setChecked((current) => {
      const next = new Set(current);
      for (const code of codes) {
        if (role.locked.includes(code)) continue;
        if (on) next.add(code);
        else next.delete(code);
      }
      return next;
    });
  }

  return (
    <form action={formAction} onSubmit={onSubmit} className="flex flex-1 flex-col">
      <div className="border-b border-base-300 px-5 py-5 sm:px-6">
        <label htmlFor={`role-name-${role.id}`} className="mb-1.5 block text-sm font-medium">Nama role</label>
        <input
          id={`role-name-${role.id}`}
          name="name"
          value={name}
          onChange={(event) => setName(event.target.value)}
          maxLength={100}
          required
          disabled={pending}
          className={`input h-11 w-full max-w-md ${state.errors?.name ? 'input-error' : ''}`}
          aria-invalid={state.errors?.name ? true : undefined}
          aria-describedby={state.errors?.name ? `role-name-error-${role.id}` : undefined}
        />
        <FieldError id={`role-name-error-${role.id}`} messages={state.errors?.name} />
      </div>

      <div className="grid flex-1 gap-x-8 gap-y-6 px-5 py-5 sm:px-6 lg:grid-cols-2">
        {groups.map((group) => {
          const codes = group.items.map((item) => item.code);
          const all = codes.every((code) => checked.has(code) || role.locked.includes(code));
          return (
            <fieldset key={group.label}>
              <div className="mb-1.5 flex items-center justify-between gap-3">
                <legend className="text-xs font-semibold uppercase tracking-wider text-muted">{group.label}</legend>
                <button type="button" className="link-warta text-xs font-semibold text-primary" onClick={() => setGroup(codes, !all)} disabled={pending}>
                  {all ? 'Kosongkan' : 'Pilih semua'}
                </button>
              </div>
              <ul className="space-y-0.5">
                {group.items.map((item) => {
                  const locked = role.locked.includes(item.code);
                  return (
                    <li key={item.code}>
                      <label className={`-mx-2 flex items-start gap-3 rounded-field px-2 py-2 transition-colors ${locked ? '' : 'cursor-pointer hover:bg-base-200/70'}`}>
                        <input
                          type="checkbox"
                          name="permissions"
                          value={item.code}
                          checked={locked || checked.has(item.code)}
                          onChange={() => toggle(item.code)}
                          disabled={locked || pending}
                          className="checkbox checkbox-primary checkbox-sm mt-0.5"
                        />
                        {/* A disabled checkbox is not submitted, so a locked grant is sent here. */}
                        {locked && <input type="hidden" name="permissions" value={item.code} />}
                        <span className="min-w-0">
                          <span className="flex flex-wrap items-center gap-2 text-sm font-medium">
                            {item.label}
                            {locked && (
                              <span className="badge badge-ghost badge-xs gap-1">
                                <Icon name="lock" className="size-3" />
                                Wajib
                              </span>
                            )}
                          </span>
                          <span className="block text-xs text-muted">{item.hint}</span>
                        </span>
                      </label>
                    </li>
                  );
                })}
              </ul>
            </fieldset>
          );
        })}
      </div>

      <div className="space-y-3 border-t border-base-300 bg-base-200/40 px-5 py-4 sm:px-6">
        <FormAlert message={state.errors?.permissions?.[0] ?? (state.errors?.name ? undefined : state.message)} />
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-muted" aria-live="polite">
            {dirty ? (
              <span className="inline-flex items-center gap-2 font-medium text-ink">
                <span className="size-2 rounded-full bg-warning" aria-hidden="true" />
                Ada perubahan yang belum disimpan.
              </span>
            ) : state.success ? (
              <span className="inline-flex items-center gap-1.5 font-medium text-success">
                <Icon name="check" />
                {state.success}
              </span>
            ) : (
              `${checked.size} dari ${permissions.length} izin aktif`
            )}
          </p>
          <div className="flex gap-2">
            {dirty && (
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => {
                  setChecked(split(saved));
                  setName(role.name);
                }}
                disabled={pending}
              >
                Batalkan
              </button>
            )}
            <SubmitButton pending={pending} label="Simpan role" pendingLabel="Menyimpan…" disabled={!dirty} />
          </div>
        </div>
      </div>
    </form>
  );
}
