import { json } from '@sveltejs/kit';
import bcrypt from 'bcryptjs';
import { eq } from 'drizzle-orm';
import { db } from '$lib/server/db';
import { adminUsers } from '$lib/server/db/schema';
import { requireAdmin } from '$lib/server/require-admin';
import { requireAdminOrToken } from '$lib/server/require-api-admin';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ request, cookies}) => {
	const user = await requireAdminOrToken({ cookies, request });
	return json({ data: { id: user.id, email: user.email, username: user.username, displayName: user.displayName, role: user.role, status: user.status } });
};

export const PUT: RequestHandler = async ({ request, cookies }) => {
	const user = await requireAdminOrToken({ cookies, request });
	if (!db) return json({ error: 'Database unavailable' }, { status: 503 });
	const body = await request.json().catch(() => null) as Record<string, unknown> | null;
	const currentPassword = typeof body?.currentPassword === 'string' ? body.currentPassword : '';
	const newPassword = typeof body?.newPassword === 'string' ? body.newPassword : '';
	const displayName = typeof body?.displayName === 'string' ? body.displayName.trim() : user.displayName;
	if (!displayName || displayName.length > 255) return json({ error: 'Display name tidak valid' }, { status: 400 });
	if (newPassword && (newPassword.length < 12 || !currentPassword)) return json({ error: 'Password baru minimal 12 karakter dan password lama wajib diisi' }, { status: 400 });
	if (newPassword && !(await bcrypt.compare(currentPassword, user.passwordHash))) return json({ error: 'Password lama salah' }, { status: 403 });
	const values: { displayName: string; passwordHash?: string; updatedAt: string } = { displayName, updatedAt: new Date().toISOString().slice(0, 23).replace('T', ' ') };
	if (newPassword) values.passwordHash = await bcrypt.hash(newPassword, 12);
	await db.update(adminUsers).set(values).where(eq(adminUsers.id, user.id));
	return json({ ok: true });
};
