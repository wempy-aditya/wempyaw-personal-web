import { json } from '@sveltejs/kit';
import { asc, eq } from 'drizzle-orm';
import { db } from '$lib/server/db';
import { portfolioItems } from '$lib/server/db/schema';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ url }) => {
	if (!db) return json({ error: 'Database unavailable' }, { status: 503 });
	const category = url.searchParams.get('category');
	const rows = await db.select().from(portfolioItems).where(category ? eq(portfolioItems.category, category) : eq(portfolioItems.published, true)).orderBy(asc(portfolioItems.sortOrder), asc(portfolioItems.id));
	return json({ data: rows });
};
