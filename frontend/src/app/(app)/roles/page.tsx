import type { Metadata } from 'next';
import Link from 'next/link';
import { DataTable } from '@/components/DataTable';
import { Icon } from '@/components/Icon';
import { CreateRoleButton, DeleteRoleButton } from '@/components/RoleDialogs';
import { StatusAlert } from '@/components/StatusAlert';
import { PageTitle } from '@/components/TableBits';
import { NoRoleAccess } from '@/components/NoRoleAccess';
import { apiOrFail } from '@/lib/api';
import { getMe } from '@/lib/me';
import type { RolesPayload } from '@/lib/types';

export const metadata: Metadata = { title: 'Role' };

export default async function RolesPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const [{ status }, me] = await Promise.all([searchParams, getMe()]);

  if (!me.permissions.includes('roles.manage')) {
    return <NoRoleAccess title="Role" />;
  }

  const { data } = await apiOrFail<{ data: RolesPayload }>('/api/admin/roles');
  const total = data.permissions.length;

  return (
    <section className="space-y-6">
      <PageTitle title="Role" subtitle="Kelompok izin yang diberikan ke pengguna. Perubahan langsung berlaku, tanpa perlu masuk ulang." action={<CreateRoleButton />} />
      <StatusAlert status={status} />

      <DataTable
        columns={[
          { label: 'Role' },
          { label: 'Pengguna', className: 'hidden text-right sm:table-cell' },
          { label: 'Izin', className: 'hidden md:table-cell' },
          { label: 'Jenis', className: 'hidden lg:table-cell' },
          { label: 'Aksi', className: 'w-px text-right' },
        ]}
        rows={data.roles.length}
        empty="Belum ada role."
      >
        {data.roles.map((role) => (
          <tr key={role.id} className="hover:bg-base-200/50">
            <td>
              <Link href={`/roles/${role.id}`} className="group flex items-center gap-3">
                <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary" aria-hidden="true">
                  <Icon name="shield" />
                </span>
                <span className="min-w-0">
                  <span className="block font-semibold group-hover:text-primary">{role.name}</span>
                  <code className="block text-xs text-muted">{role.code}</code>
                </span>
              </Link>
            </td>
            <td className="hidden text-right tabular-nums sm:table-cell">{role.users_count}</td>
            <td className="hidden md:table-cell">
              <span className="flex items-center gap-3">
                <progress className="progress progress-primary w-24" value={role.permissions.length} max={total} aria-hidden="true" />
                <span className="whitespace-nowrap text-sm tabular-nums">
                  {role.permissions.length} / {total}
                </span>
              </span>
            </td>
            <td className="hidden lg:table-cell">
              <span className={`badge badge-sm badge-soft ${role.system ? 'badge-neutral' : 'badge-accent'}`}>{role.system ? 'Bawaan' : 'Kustom'}</span>
            </td>
            <td>
              <span className="flex items-center justify-end gap-1">
                <Link href={`/roles/${role.id}`} className="btn btn-ghost btn-sm">
                  <Icon name="pencil" />
                  <span className="hidden sm:inline">Atur izin</span>
                </Link>
                <DeleteRoleButton role={role} />
              </span>
            </td>
          </tr>
        ))}
      </DataTable>

      <p className="text-sm text-muted">
        Ingin melihat izin mana dipegang role apa?{' '}
        <Link href="/permissions" className="link-warta font-semibold text-primary">Buka matriks Permission</Link>
      </p>
    </section>
  );
}
