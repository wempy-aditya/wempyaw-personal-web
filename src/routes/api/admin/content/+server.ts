import { json } from '@sveltejs/kit';
import { asc, eq } from 'drizzle-orm';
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

export const GET: RequestHandler = async ({ request, cookies}) => {
	await requireAdminOrToken({ cookies, request });
	if (!db) return json({ error: 'Database unavailable' }, { status: 503 });
	const rows = await db.select().from(contentEntries).orderBy(asc(contentEntries.section), asc(contentEntries.fieldKey));
	return json({ data: rows });
};

export const POST: RequestHandler = async ({ request, cookies }) => {
	await requireAdminOrToken({ cookies, request });
	if (!db) return json({ error: 'Database unavailable' }, { status: 503 });
	const data = payload(await request.json().catch(() => null));
	if (!data) return json({ error: 'section, fieldKey, dan value wajib valid' }, { status: 400 });
	const now = nowSql();
	try {
		await db.insert(contentEntries).values({ ...data, createdAt: now, updatedAt: now });
	} catch (cause) {
		return json({ error: 'Content key sudah ada atau data tidak valid' }, { status: 409 });
	}
	return json({ ok: true }, { status: 201 });
};

