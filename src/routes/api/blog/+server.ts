import { json } from '@sveltejs/kit';
import { asc, desc, eq } from 'drizzle-orm';
import { db } from '$lib/server/db';
import { blogPosts } from '$lib/server/db/schema';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ url }) => {
	if (!db) return json({ error: 'Database unavailable' }, { status: 503 });
	const status = url.searchParams.get('status') === 'all' ? undefined : 'published';
	const rows = await db
		.select()
		.from(blogPosts)
		.where(status ? eq(blogPosts.status, status) : undefined)
		.orderBy(desc(blogPosts.publishedAt), asc(blogPosts.id));
	return json({ data: rows });
};
