import 'server-only';
import { cache } from 'react';
import { apiOrFail } from './api';
import type { Stats, User } from './types';

// The layout and pages both need these; cache() makes each one API call per request.
export const getMe = cache(async (): Promise<User> => (await apiOrFail<{ data: User }>('/api/me')).data);

export const getStats = cache(async (): Promise<Stats> => (await apiOrFail<{ data: Stats }>('/api/stats')).data);
