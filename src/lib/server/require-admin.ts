import { error } from '@sveltejs/kit';
import { getSessionUser } from './auth';
import type { Cookies } from '@sveltejs/kit';

export async function requireAdmin(cookies: Cookies) {
	const user = await getSessionUser(cookies);
	if (!user) error(401, 'Authentication required');
	return user;
}
