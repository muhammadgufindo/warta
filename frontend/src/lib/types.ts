export type User = {
  id: string;
  name: string;
  email: string;
  role: string;
  role_name?: string;
  permissions: string[];
};

export type AuthPayload = {
  token: string;
  token_type: 'Bearer';
  expires_in: number;
  user: User;
};

export type Post = {
  id: string;
  title: string;
  excerpt?: string;
  body?: string;
  status: 'published' | 'draft';
  image: { url: string; thumb_url: string } | null;
  images?: { id: string; url: string; thumb_url: string }[];
  author: { id: string; name: string };
  created_at: string;
  updated_at: string;
  can: { update: boolean; delete: boolean };
};

export type PaginationMeta = {
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
  from: number | null;
  to: number | null;
};

export type Stats = {
  posts_total: number;
  my_posts: number;
  my_drafts: number;
  posts_with_image: number;
  users_total: number;
  posts_daily: { date: string; count: number }[];
};

export type FieldErrors = Record<string, string[]>;

// State returned by every form Server Action.
export type FormState = {
  message?: string;
  // Machine-readable API error code, e.g. EMAIL_NOT_VERIFIED.
  code?: string;
  success?: string;
  errors?: FieldErrors;
  values?: Record<string, string>;
};

export type UserStatus = 'unverified' | 'active';

export type DirectoryUser = {
  id: string;
  name: string;
  role: string;
  role_name: string;
  posts_count: number;
  created_at: string;
};

export type AdminUser = {
  id: string;
  name: string;
  email: string;
  role: string;
  role_name: string;
  status: UserStatus;
  posts_count: number;
  created_at: string;
  email_verified_at: string | null;
  can: { delete: boolean; change_role: boolean };
};

export type Role = {
  id: string;
  code: string;
  name: string;
  // Seeded roles the app relies on; they cannot be deleted.
  system: boolean;
  users_count: number;
  permissions: string[];
  // Grants this role must keep; the API rejects a save without them.
  locked: string[];
};

export type RolesPayload = { roles: Role[]; permissions: { code: string; name: string }[] };
