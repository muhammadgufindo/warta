import 'server-only';
import { cache } from 'react';
import { apiOrFail } from './api';
import type { User } from './types';

// The layout and pages both need the current user; cache() makes it one API call per request.
export const getMe = cache(async (): Promise<User> => (await apiOrFail<{ data: User }>('/api/me')).data);
