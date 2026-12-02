import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Icon } from '@/components/Icon';
import { NoRoleAccess } from '@/components/NoRoleAccess';
import { DeleteRoleButton } from '@/components/RoleDialogs';
import { RoleForm } from '@/components/RoleForm';
import { StatusAlert } from '@/components/StatusAlert';
import { apiOrFail } from '@/lib/api';
import { getMe } from '@/lib/me';
import type { RolesPayload } from '@/lib/types';

export const metadata: Metadata = { title: 'Atur role' };

type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ status?: string }> };

export default async function RolePage({ params, searchParams }: Props) {
  const [{ id }, { status }, me] = await Promise.all([params, searchParams, getMe()]);

  if (!me.permissions.includes('roles.manage')) {
    return <NoRoleAccess title="Role" />;
  }

  const { data } = await apiOrFail<{ data: RolesPayload }>('/api/admin/roles');
  const role = data.roles.find((candidate) => candidate.id === id);
  if (!role) {
    notFound();
  }

  return (
    <section className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-1.5 text-sm text-muted">
          <Link href="/roles" className="link-warta inline-flex shrink-0 items-center gap-1 py-1">
            <Icon name="back" />
            Role
          </Link>
          <span aria-hidden="true">/</span>
          <span className="truncate text-ink" aria-current="page">{role.name}</span>
        </nav>
        <DeleteRoleButton role={role} />
      </div>

      <StatusAlert status={status} />

      <article className="animate-rise flex flex-col overflow-hidden rounded-box border border-base-300 bg-base-100">
        <header className="flex flex-wrap items-center gap-4 border-b border-base-300 px-5 py-5 sm:px-6">
          <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-primary/10 text-primary" aria-hidden="true">
            <Icon name="shield" className="size-6" />
          </span>
          <div className="min-w-0 flex-1">
            <h1 className="text-2xl font-bold tracking-tight">{role.name}</h1>
            <p className="text-sm text-muted">
              <code>{role.code}</code> · {role.users_count} pengguna · {role.system ? 'role bawaan' : 'role kustom'}
            </p>
          </div>
          <span className="badge badge-soft badge-primary whitespace-nowrap">
            {role.permissions.length} / {data.permissions.length} izin
          </span>
        </header>
        <RoleForm role={role} permissions={data.permissions} />
      </article>
    </section>
  );
}
