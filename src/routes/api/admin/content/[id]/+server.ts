import { json } from '@sveltejs/kit';
import { eq } from 'drizzle-orm';
import { db } from '$lib/server/db';
import { contentEntries } from '$lib/server/db/schema';
import { requireAdmin } from '$lib/server/require-admin';
import { requireAdminOrToken } from '$lib/server/require-api-admin';
import type { RequestHandler } from './$types';

const nowSql = () => new Date().toISOString().slice(0, 23).replace('T', ' ');

function payload(input: unknown) {
	if (!input || typeof input !== 'object') return null;
	const value = input as Record<string, unknown>;
	if (typeof value.section !== 'string' || !value.section.trim() || typeof value.fieldKey !== 'string' || !value.fieldKey.trim() || typeof value.value !== 'string') return null;
	return {
		section: value.section.trim(),
		fieldKey: value.fieldKey.trim(),
		value: value.value,
		description: typeof value.description === 'string' && value.description.trim() ? value.description.trim() : null
	};
}

export const PUT: RequestHandler = async ({ request, cookies, params }) => {
	await requireAdminOrToken({ cookies, request });
	if (!db) return json({ error: 'Database unavailable' }, { status: 503 });
	const id = Number(params.id);
	const data = payload(await request.json().catch(() => null));
	if (!Number.isSafeInteger(id) || id < 1 || !data) return json({ error: 'ID atau payload tidak valid' }, { status: 400 });
	const result = await db.update(contentEntries).set({ ...data, updatedAt: nowSql() }).where(eq(contentEntries.id, id));
	if (result[0].affectedRows === 0) return json({ error: 'Content tidak ditemukan' }, { status: 404 });
	return json({ ok: true });
};

export const DELETE: RequestHandler = async ({ request, cookies, params}) => {
	await requireAdminOrToken({ cookies, request });
	if (!db) return json({ error: 'Database unavailable' }, { status: 503 });
	const id = Number(params.id);
	if (!Number.isSafeInteger(id) || id < 1) return json({ error: 'ID tidak valid' }, { status: 400 });
	const result = await db.delete(contentEntries).where(eq(contentEntries.id, id));
	if (result[0].affectedRows === 0) return json({ error: 'Content tidak ditemukan' }, { status: 404 });
	return json({ ok: true });
};
