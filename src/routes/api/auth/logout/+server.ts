import { json } from '@sveltejs/kit';
import { revokeSession } from '$lib/server/auth';
import type { RequestHandler } from './$types';

export const POST: RequestHandler = async ({ cookies }) => {
	await revokeSession(cookies);
	return json({ ok: true });
};
