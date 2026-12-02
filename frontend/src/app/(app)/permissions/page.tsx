import type { Metadata } from 'next';
import Link from 'next/link';
import { DataTable } from '@/components/DataTable';
import { Icon } from '@/components/Icon';
import { NoRoleAccess } from '@/components/NoRoleAccess';
import { PageTitle } from '@/components/TableBits';
import { apiOrFail } from '@/lib/api';
import { getMe } from '@/lib/me';
import { PERMISSION_GROUPS } from '@/lib/permissions';
import type { RolesPayload } from '@/lib/types';

export const metadata: Metadata = { title: 'Permission' };

// Every permission the API checks, and which role holds it. Grants are changed on the role page.
export default async function PermissionsPage() {
  const me = await getMe();

  if (!me.permissions.includes('roles.manage')) {
    return <NoRoleAccess title="Permission" />;
  }

  const { data } = await apiOrFail<{ data: RolesPayload }>('/api/admin/roles');
  const known = PERMISSION_GROUPS.flatMap((group) => group.items.map((item) => ({ ...item, group: group.label })));
  // Grouped order (Post, Pengguna, Sistem), then anything the labels do not know yet.
  const rows = [
    ...known.filter((item) => data.permissions.some((permission) => permission.code === item.code)),
    ...data.permissions.filter((permission) => !known.some((item) => item.code === permission.code)).map((permission) => ({ code: permission.code, label: permission.name, hint: '', group: 'Lainnya' })),
  ];

  return (
    <section className="space-y-6">
      <PageTitle title="Permission" subtitle="Hak akses yang diperiksa aplikasi, dan role mana yang memegangnya." />

      <div role="note" className="alert alert-info alert-soft text-sm">
        <Icon name="key" className="size-5" />
        <span>
          Permission ditetapkan di kode, karena tiap permission dicek oleh endpoint tertentu. Untuk memberi atau mencabutnya, buka role-nya lewat tombol di atas tabel.
        </span>
      </div>

      <DataTable
        columns={[
          { label: 'Permission' },
          { label: 'Grup', className: 'hidden md:table-cell' },
          ...data.roles.map((role) => ({ label: role.name, className: 'w-px text-center' })),
        ]}
        header={
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-base-300 px-4 py-3 text-sm">
            <span className="text-muted">
              {data.permissions.length} permission · {data.roles.length} role
            </span>
            <span className="flex flex-wrap gap-1.5">
              {data.roles.map((role) => (
                <Link key={role.id} href={`/roles/${role.id}`} className="badge badge-soft badge-primary gap-1 hover:badge-outline">
                  <Icon name="pencil" className="size-3" />
                  {role.name}
                </Link>
              ))}
            </span>
          </div>
        }
        rows={rows.length}
        empty="Belum ada permission."
      >
        {rows.map((permission) => (
          <tr key={permission.code} className="hover:bg-base-200/50">
            <td>
              <span className="block font-semibold">{permission.label}</span>
              <code className="block text-xs text-muted">{permission.code}</code>
              {permission.hint && <span className="mt-0.5 hidden text-xs text-muted sm:block">{permission.hint}</span>}
            </td>
            <td className="hidden md:table-cell">
              <span className="badge badge-sm badge-ghost">{permission.group}</span>
            </td>
            {data.roles.map((role) => {
              const held = role.permissions.includes(permission.code);
              const locked = role.locked.includes(permission.code);
              return (
                <td key={role.id} className="text-center">
                  {held ? (
                    <span className="inline-grid size-7 place-items-center rounded-full bg-success/15 text-success" title={locked ? 'Wajib' : 'Dipegang'}>
                      <Icon name={locked ? 'lock' : 'check'} className="size-3.5" />
                      <span className="sr-only">{locked ? 'Wajib dipegang' : 'Dipegang'} oleh {role.name}</span>
                    </span>
                  ) : (
                    <span className="text-muted" title="Tidak dipegang">
                      <span aria-hidden="true">–</span>
                      <span className="sr-only">Tidak dipegang oleh {role.name}</span>
                    </span>
                  )}
                </td>
              );
            })}
          </tr>
        ))}
      </DataTable>
    </section>
  );
}
