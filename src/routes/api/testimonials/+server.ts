import { json } from '@sveltejs/kit';
import { asc, eq } from 'drizzle-orm';
import { db } from '$lib/server/db';
import { testimonials } from '$lib/server/db/schema';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async () => {
	if (!db) return json({ error: 'Database unavailable' }, { status: 503 });
	const rows = await db.select().from(testimonials).where(eq(testimonials.published, true)).orderBy(asc(testimonials.id));
	return json({ data: rows });
};
