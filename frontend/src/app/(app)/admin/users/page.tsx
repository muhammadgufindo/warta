import { redirect } from 'next/navigation';

// Old address of the user list.
export default function AdminUsersPage() {
  redirect('/users');
}
