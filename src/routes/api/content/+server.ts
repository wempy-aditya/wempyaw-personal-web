import { json } from '@sveltejs/kit';
import { asc, eq } from 'drizzle-orm';
import { db } from '$lib/server/db';
import { contentEntries } from '$lib/server/db/schema';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ url }) => {
	if (!db) return json({ error: 'Database unavailable' }, { status: 503 });
	const section = url.searchParams.get('section');
	const rows = await db.select().from(contentEntries).where(section ? eq(contentEntries.section, section) : undefined).orderBy(asc(contentEntries.section), asc(contentEntries.fieldKey));
	return json({ data: rows.map((row) => ({ id: row.id, section: row.section, fieldKey: row.fieldKey, value: row.value, description: row.description })) });
};
