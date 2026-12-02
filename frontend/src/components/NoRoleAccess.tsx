import { Icon } from './Icon';
import { PageTitle } from './TableBits';

// Shown on the Role and Permission pages to anyone without roles.manage; the API refuses them too.
export function NoRoleAccess({ title }: { title: string }) {
  return (
    <section className="space-y-6">
      <PageTitle title={title} />
      <div role="alert" className="alert alert-warning alert-soft">
        <Icon name="lock" className="size-5" />
        <span>Hanya pengguna dengan izin &ldquo;Kelola role &amp; izin&rdquo; yang dapat membuka halaman ini.</span>
      </div>
    </section>
  );
}
