import type { PageServerLoad } from './$types';
import { requireAdmin } from '$lib/server/require-admin';

export const load: PageServerLoad = async ({ cookies }) => {
	const user = await requireAdmin(cookies);
	return { data: { id: user.id, email: user.email, username: user.username, displayName: user.displayName, role: user.role, status: user.status } };
};