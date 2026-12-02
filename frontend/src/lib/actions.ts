'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { api } from './api';
import { clearToken, setToken } from './session';
import type { AuthPayload, FormState, Post } from './types';

const MAX_IMAGE_BYTES = 4 * 1024 * 1024;

function text(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === 'string' ? value : '';
}

function fail(result: { status: number; message: string; code?: string; errors: Record<string, string[]> }, values: Record<string, string>): FormState {
  if (result.status === 401) {
    redirect('/session/expired');
  }
  return { message: result.message, code: result.code, errors: result.errors, values };
}

export async function login(_: FormState, formData: FormData): Promise<FormState> {
  const values = { email: text(formData, 'email').trim() };
  const result = await api<{ data: AuthPayload }>('/api/login', {
    method: 'POST',
    auth: false,
    body: { ...values, password: text(formData, 'password'), turnstile_token: text(formData, 'turnstile_token') },
  });

  if (!result.ok) {
    return { message: result.message, code: result.code, errors: result.errors, values };
  }

  await setToken(result.body.data.token, result.body.data.expires_in);
  redirect('/dashboard');
}

export async function register(_: FormState, formData: FormData): Promise<FormState> {
  const values = { name: text(formData, 'name').trim(), email: text(formData, 'email').trim() };
  const result = await api('/api/register', {
    method: 'POST',
    auth: false,
    body: {
      ...values,
      password: text(formData, 'password'),
      password_confirmation: text(formData, 'password_confirmation'),
      turnstile_token: text(formData, 'turnstile_token'),
    },
  });

  if (!result.ok) {
    return { message: result.message, errors: result.errors, values };
  }

  redirect('/login?status=registered');
}

// Called from the verification page after it loads, so link scanners that only fetch the page
// cannot use up the single-use token.
export async function verifyEmail(token: string): Promise<FormState> {
  const result = await api<{ data: AuthPayload }>('/api/email/verify', { method: 'POST', auth: false, body: { token } });

  if (!result.ok) {
    return { message: result.status === 429 ? 'Terlalu banyak percobaan. Tunggu sebentar lalu buka tautan lagi.' : 'Tautan verifikasi tidak valid atau sudah kedaluwarsa. Masuk untuk meminta tautan baru.' };
  }

  await setToken(result.body.data.token, result.body.data.expires_in);
  redirect('/dashboard?status=verified');
}

export async function resendVerification(_: FormState, formData: FormData): Promise<FormState> {
  const email = text(formData, 'email').trim();
  const result = await api('/api/email/resend', { method: 'POST', auth: false, body: { email } });

  if (!result.ok) {
    return { message: result.message, errors: result.errors, values: { email } };
  }
  return { success: 'Jika akun masih perlu verifikasi, email baru sudah dikirim. Cek juga folder spam.', values: { email } };
}

export async function forgotPassword(_: FormState, formData: FormData): Promise<FormState> {
  const email = text(formData, 'email').trim();
  const result = await api('/api/password/forgot', {
    method: 'POST',
    auth: false,
    body: { email, turnstile_token: text(formData, 'turnstile_token') },
  });

  if (!result.ok) {
    return { message: result.message, errors: result.errors, values: { email } };
  }
  return { success: 'Jika email terdaftar, tautan untuk membuat kata sandi baru sudah dikirim. Cek juga folder spam.', values: { email } };
}

export async function resetPassword(_: FormState, formData: FormData): Promise<FormState> {
  const result = await api('/api/password/reset', {
    method: 'POST',
    auth: false,
    body: {
      token: text(formData, 'token'),
      password: text(formData, 'password'),
      password_confirmation: text(formData, 'password_confirmation'),
    },
  });

  if (!result.ok) {
    return { message: result.errors.token?.[0] ?? result.message, errors: result.errors };
  }
  redirect('/login?status=password-reset');
}

export async function logout(): Promise<void> {
  // The session is removed locally even if the API is unreachable.
  await api('/api/logout', { method: 'POST' });
  await clearToken();
  redirect('/login?status=logged-out');
}

const MAX_IMAGES = 6;

/**
 * Builds the multipart body for Laravel. Only known fields are forwarded.
 */
function postBody(formData: FormData): { body: FormData; values: Record<string, string>; status: string; error?: FormState } {
  const values = { title: text(formData, 'title'), body: text(formData, 'body') };
  const status = text(formData, 'status') === 'draft' ? 'draft' : 'published';
  const body = new FormData();
  body.set('title', values.title);
  body.set('body', values.body);
  body.set('status', status);

  const images = formData.getAll('images').filter((file): file is File => file instanceof File && file.size > 0);
  if (images.length > MAX_IMAGES) {
    return { body, values, status, error: { message: 'Data yang dikirim tidak valid.', errors: { images: [`Maksimal ${MAX_IMAGES} gambar per post.`] }, values } };
  }
  for (const image of images) {
    if (image.size > MAX_IMAGE_BYTES) {
      return { body, values, status, error: { message: 'Data yang dikirim tidak valid.', errors: { images: ['Setiap gambar maksimal 4 MB.'] }, values } };
    }
    body.append('images[]', image, image.name);
  }

  for (const id of formData.getAll('remove_images')) {
    if (typeof id === 'string' && id) body.append('remove_images[]', id);
  }

  return { body, values, status };
}

export async function createPost(_: FormState, formData: FormData): Promise<FormState> {
  const { body, values, status, error } = postBody(formData);
  if (error) {
    return error;
  }

  const result = await api<{ data: Post }>('/api/posts', { method: 'POST', body });
  if (!result.ok) {
    return fail(result, values);
  }

  revalidatePath('/posts');
  revalidatePath('/dashboard');
  redirect(`/posts/${result.body.data.id}?status=${status === 'draft' ? 'draft-saved' : 'created'}`);
}

export async function updatePost(id: string, _: FormState, formData: FormData): Promise<FormState> {
  const { body, values, status, error } = postBody(formData);
  if (error) {
    return error;
  }

  // PHP does not parse multipart PUT bodies, so the method is spoofed for Laravel.
  body.set('_method', 'PUT');

  const result = await api<{ data: Post }>(`/api/posts/${id}`, { method: 'POST', body });
  if (!result.ok) {
    return fail(result, values);
  }

  revalidatePath('/posts');
  revalidatePath('/dashboard');
  redirect(`/posts/${id}?status=${status === 'draft' ? 'draft-saved' : 'updated'}`);
}

export async function deletePost(id: string, _state: FormState, _formData: FormData): Promise<FormState> {
  const result = await api(`/api/posts/${id}`, { method: 'DELETE' });
  if (!result.ok) {
    return fail(result, {});
  }

  revalidatePath('/posts');
  revalidatePath('/dashboard');
  redirect('/posts?status=deleted');
}

// Saving a role can change what the current admin may do, so the whole shell is revalidated.
export async function updateRole(id: string, _state: FormState, formData: FormData): Promise<FormState> {
  const name = text(formData, 'name').trim();
  const permissions = formData.getAll('permissions').filter((value): value is string => typeof value === 'string');
  const result = await api(`/api/admin/roles/${id}`, { method: 'PUT', body: { name, permissions } });
  if (!result.ok) {
    return fail(result, { name });
  }

  revalidatePath('/', 'layout');
  return { success: 'Role sudah disimpan dan langsung berlaku.' };
}

export async function createRole(_state: FormState, formData: FormData): Promise<FormState> {
  const values = { name: text(formData, 'name').trim(), code: text(formData, 'code').trim().toLowerCase() };
  const result = await api<{ data: { id: string } }>('/api/admin/roles', { method: 'POST', body: values });
  if (!result.ok) {
    return fail(result, values);
  }

  revalidatePath('/', 'layout');
  redirect(`/roles/${result.body.data.id}?status=role-created`);
}

export async function deleteRole(id: string, _state: FormState, _formData: FormData): Promise<FormState> {
  const result = await api(`/api/admin/roles/${id}`, { method: 'DELETE' });
  if (!result.ok) {
    return fail(result, {});
  }

  revalidatePath('/', 'layout');
  redirect('/roles?status=role-deleted');
}

export async function changeUserRole(id: string, _state: FormState, formData: FormData): Promise<FormState> {
  const role = text(formData, 'role');
  const result = await api(`/api/admin/users/${id}/role`, { method: 'PUT', body: { role } });
  if (!result.ok) {
    return fail(result, { role });
  }

  revalidatePath('/users');
  revalidatePath('/roles');
  return { success: 'Role pengguna sudah diubah.' };
}

export async function deleteUser(id: string, _state: FormState, _formData: FormData): Promise<FormState> {
  const result = await api(`/api/admin/users/${id}`, { method: 'DELETE' });
  if (!result.ok) {
    return fail(result, {});
  }

  revalidatePath('/users');
  revalidatePath('/posts');
  revalidatePath('/dashboard');
  return { success: 'Pengguna dan seluruh post-nya sudah dihapus.' };
}
