import { redirect } from 'next/navigation';

// The user list now lives in the dashboard's "Pengguna" tab.
export default function UsersPage() {
  redirect('/posts?tab=users');
}
