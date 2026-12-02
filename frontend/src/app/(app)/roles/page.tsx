import type { Metadata } from 'next';
import Link from 'next/link';
import { Icon } from '@/components/Icon';
import { RolePermissionsForm } from '@/components/RolePermissionsForm';
import { PageTitle } from '@/components/TableBits';
import { apiOrFail } from '@/lib/api';
import { getMe } from '@/lib/me';
import type { RolesPayload } from '@/lib/types';

export const metadata: Metadata = { title: 'Role & izin' };

export default async function RolesPage() {
  const me = await getMe();

  if (!me.permissions.includes('roles.manage')) {
    return (
      <section className="space-y-6">
        <PageTitle title="Role & izin" />
        <div role="alert" className="alert alert-warning alert-soft">
          <Icon name="lock" className="size-5" />
          <span>Hanya pengguna dengan izin &ldquo;Kelola role &amp; izin&rdquo; yang dapat membuka halaman ini.</span>
        </div>
      </section>
    );
  }

  const { data } = await apiOrFail<{ data: RolesPayload }>('/api/admin/roles');

  return (
    <section className="space-y-6">
      <PageTitle
        title="Role & izin"
        subtitle="Atur apa yang boleh dilakukan tiap role. Perubahan langsung berlaku, tanpa perlu masuk ulang."
        action={
          <Link href="/users" className="btn btn-ghost border-base-300 bg-base-100">
            <Icon name="user" />
            Ganti role pengguna
          </Link>
        }
      />

      <div role="note" className="alert alert-info alert-soft text-sm">
        <Icon name="shield" className="size-5" />
        <span>
          Aturan tetap: post hanya bisa diubah oleh penulisnya, role Admin selalu memegang &ldquo;Kelola role &amp; izin&rdquo;, dan role akun sendiri
          tidak bisa diganti.
        </span>
      </div>

      <div className="grid grid-cols-1 items-stretch gap-5 xl:grid-cols-2">
        {data.roles.map((role) => (
          <article key={role.id} className="animate-rise flex flex-col overflow-hidden rounded-box border border-base-300 bg-base-100">
            <header className="flex items-center gap-3 border-b border-base-300 px-5 py-4">
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary" aria-hidden="true">
                <Icon name="shield" className="size-5" />
              </span>
              <div className="min-w-0 flex-1">
                <h2 className="font-bold">{role.name}</h2>
                <p className="text-xs text-muted">
                  <code>{role.code}</code> · {role.users_count} pengguna
                </p>
              </div>
              <span className="badge badge-soft badge-primary badge-sm whitespace-nowrap">
                {role.permissions.length} / {data.permissions.length} izin
              </span>
            </header>
            <RolePermissionsForm role={role} permissions={data.permissions} />
          </article>
        ))}
      </div>
    </section>
  );
}
