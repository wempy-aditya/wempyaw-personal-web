import { json } from '@sveltejs/kit';
import { asc, eq } from 'drizzle-orm';
import { db } from '$lib/server/db';
import { resumeEntries } from '$lib/server/db/schema';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ url }) => {
	if (!db) return json({ error: 'Database unavailable' }, { status: 503 });
	const type = url.searchParams.get('type');
	const rows = await db.select().from(resumeEntries).where(type === 'education' || type === 'experience' ? eq(resumeEntries.type, type) : undefined).orderBy(asc(resumeEntries.sortOrder), asc(resumeEntries.id));
	return json({ data: rows });
};
