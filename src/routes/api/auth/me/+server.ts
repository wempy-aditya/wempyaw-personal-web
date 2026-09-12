import { json } from '@sveltejs/kit';
import { getSessionUser } from '$lib/server/auth';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ cookies }) => {
	const user = await getSessionUser(cookies);
	if (!user) return json({ user: null }, { status: 401 });
	return json({ user: { id: user.id, email: user.email, username: user.username, displayName: user.displayName, role: user.role } });
};
