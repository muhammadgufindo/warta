import 'server-only';
import { cache } from 'react';
import { api, apiOrFail } from './api';
import type { Stats, User } from './types';

// The layout and pages both need these; cache() makes each one API call per request.
export const getMe = cache(async (): Promise<User> => (await apiOrFail<{ data: User }>('/api/me')).data);

export const getStats = cache(async (): Promise<Stats> => (await apiOrFail<{ data: Stats }>('/api/stats')).data);

// For pages that guests may open too (the public log): the user, or null without a valid session.
export const getMeOrNull = cache(async (): Promise<User | null> => {
  const result = await api<{ data: User }>('/api/me');
  return result.ok ? result.body.data : null;
});
