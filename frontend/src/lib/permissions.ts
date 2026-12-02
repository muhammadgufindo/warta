// Indonesian labels for the permission codes the API knows, grouped for the Role & izin page.
// A code missing here still shows, under "Lainnya", with the API's own name.
export const PERMISSION_GROUPS: { label: string; items: { code: string; label: string; hint: string }[] }[] = [
  {
    label: 'Post',
    items: [
      { code: 'posts.view', label: 'Lihat post', hint: 'Daftar dan detail post yang sudah terbit.' },
      { code: 'posts.create', label: 'Tulis post', hint: 'Membuat post baru dan draf.' },
      { code: 'posts.update.own', label: 'Ubah post sendiri', hint: 'Hanya post milik sendiri, tidak pernah post orang lain.' },
      { code: 'posts.delete.own', label: 'Hapus post sendiri', hint: 'Menghapus post milik sendiri.' },
      { code: 'posts.delete.any', label: 'Hapus post siapa pun', hint: 'Moderasi: menghapus post pengguna lain.' },
    ],
  },
  {
    label: 'Pengguna',
    items: [
      { code: 'users.view', label: 'Lihat detail pengguna', hint: 'Email dan status verifikasi di halaman Pengguna.' },
      { code: 'users.delete', label: 'Hapus pengguna', hint: 'Menghapus akun beserta seluruh post-nya.' },
    ],
  },
  {
    label: 'Sistem',
    items: [{ code: 'roles.manage', label: 'Kelola role & izin', hint: 'Mengatur izin tiap role dan mengganti role pengguna.' }],
  },
];

export const ROLE_LABELS: Record<string, string> = { admin: 'Admin', member: 'Member' };

export function permissionLabel(code: string, fallback = code): string {
  return PERMISSION_GROUPS.flatMap((group) => group.items).find((item) => item.code === code)?.label ?? fallback;
}
