import { json } from '@sveltejs/kit';
import { authenticateAdmin, createSession } from '$lib/server/auth';
import { allowRateLimit, clientKey } from '$lib/server/rate-limit';
import type { RequestHandler } from './$types';

export const POST: RequestHandler = async ({ request, cookies }) => {
	const rate = allowRateLimit(clientKey(request, 'login'), 5, 15 * 60 * 1000);
	if (!rate.allowed) return json({ error: 'Terlalu banyak percobaan login' }, { status: 429, headers: { 'retry-after': String(rate.retryAfter) } });
	const body = await request.json().catch(() => null);
	if (!body || typeof body.email !== 'string' || typeof body.password !== 'string') {
		return json({ error: 'Email dan password wajib diisi' }, { status: 400 });
	}
	const user = await authenticateAdmin(body.email, body.password);
	if (!user) return json({ error: 'Email atau password salah' }, { status: 401 });
	await createSession(cookies, user.id);
	return json({ user: { id: user.id, email: user.email, username: user.username, displayName: user.displayName, role: user.role } });
};
