'use client';

import { useEffect, useMemo, useState } from 'react';
import { updateRolePermissions } from '@/lib/actions';
import { PERMISSION_GROUPS } from '@/lib/permissions';
import type { Role } from '@/lib/types';
import { FormAlert } from './FormAlert';
import { Icon } from './Icon';
import { SubmitButton } from './SubmitButton';
import { useActionForm } from './useActionForm';

type Props = { role: Role; permissions: { code: string; name: string }[] };

// The grants of one role as checkboxes. Saving is enabled only when something changed.
export function RolePermissionsForm({ role, permissions }: Props) {
  const save = useMemo(() => updateRolePermissions.bind(null, role.id), [role.id]);
  const { state, formAction, pending, onSubmit } = useActionForm(save);
  const saved = role.permissions.join(',');
  const [checked, setChecked] = useState(() => new Set(role.permissions));

  // After a save the page revalidates; start again from what the API now holds.
  useEffect(() => {
    setChecked(new Set(saved ? saved.split(',') : []));
  }, [saved]);

  const known = new Set(PERMISSION_GROUPS.flatMap((group) => group.items.map((item) => item.code)));
  const others = permissions.filter((permission) => !known.has(permission.code));
  const groups = [
    ...PERMISSION_GROUPS.map((group) => ({ ...group, items: group.items.filter((item) => permissions.some((permission) => permission.code === item.code)) })),
    { label: 'Lainnya', items: others.map((permission) => ({ code: permission.code, label: permission.name, hint: permission.code })) },
  ].filter((group) => group.items.length > 0);

  const dirty = [...checked].sort().join(',') !== saved;

  function toggle(code: string) {
    setChecked((current) => {
      const next = new Set(current);
      if (next.has(code)) next.delete(code);
      else next.add(code);
      return next;
    });
  }

  return (
    <form action={formAction} onSubmit={onSubmit} className="flex flex-1 flex-col">
      <div className="flex-1 space-y-5 px-5 py-5">
        {groups.map((group) => (
          <fieldset key={group.label}>
            <legend className="mb-1.5 text-xs font-semibold uppercase tracking-wider text-muted">{group.label}</legend>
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
        ))}
      </div>

      <div className="space-y-3 border-t border-base-300 bg-base-200/40 px-5 py-4">
        <FormAlert message={state.errors?.permissions?.[0] ?? state.message} />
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
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setChecked(new Set(saved ? saved.split(',') : []))} disabled={pending}>
                Batalkan
              </button>
            )}
            <SubmitButton pending={pending} label="Simpan izin" pendingLabel="Menyimpan…" disabled={!dirty} className="btn-sm" />
          </div>
        </div>
      </div>
    </form>
  );
}
