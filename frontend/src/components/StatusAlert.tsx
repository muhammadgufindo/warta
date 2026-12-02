import { Icon } from './Icon';

const messages: Record<string, { text: string; tone: 'alert-success' | 'alert-info' | 'alert-warning' }> = {
  created: { text: 'Post berhasil diterbitkan.', tone: 'alert-success' },
  updated: { text: 'Perubahan post berhasil disimpan.', tone: 'alert-success' },
  'draft-saved': { text: 'Draf tersimpan.', tone: 'alert-info' },
  deleted: { text: 'Post berhasil dihapus.', tone: 'alert-success' },
  registered: { text: 'Akun dibuat. Buka email Anda dan klik tautan verifikasi untuk masuk (cek juga folder spam).', tone: 'alert-success' },
  verified: { text: 'Email terverifikasi. Selamat datang di Warta!', tone: 'alert-success' },
  'logged-out': { text: 'Anda sudah keluar.', tone: 'alert-info' },
  'password-reset': { text: 'Kata sandi berhasil diubah. Silakan masuk dengan kata sandi baru.', tone: 'alert-success' },
  'role-created': { text: 'Role dibuat. Centang izin yang boleh dipakai role ini, lalu simpan.', tone: 'alert-success' },
  'role-deleted': { text: 'Role berhasil dihapus.', tone: 'alert-success' },
  expired: { text: 'Sesi Anda berakhir. Silakan masuk kembali.', tone: 'alert-warning' },
};

// Shows the one-shot status passed in the query string after a redirect.
export function StatusAlert({ status }: { status?: string }) {
  const message = status ? messages[status] : undefined;
  if (!message) {
    return null;
  }
  return (
    <div role="status" className={`alert alert-soft ${message.tone}`}>
      <Icon name="check" className="size-5" />
      <span>{message.text}</span>
    </div>
  );
}
