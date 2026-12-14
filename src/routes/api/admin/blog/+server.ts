import { json } from '@sveltejs/kit';
import { asc, desc, eq } from 'drizzle-orm';
import { db } from '$lib/server/db';
import { blogPosts } from '$lib/server/db/schema';
import { requireAdmin } from '$lib/server/require-admin';
import { requireAdminOrToken } from '$lib/server/require-api-admin';
import { blogPayload, nowSql } from '$lib/server/blog';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ request, cookies}) => {
	await requireAdminOrToken({ cookies, request });
	if (!db) return json({ error: 'Database unavailable' }, { status: 503 });
	return json({ data: await db.select().from(blogPosts).orderBy(desc(blogPosts.publishedAt), asc(blogPosts.id)) });
};

export const POST: RequestHandler = async ({ request, cookies }) => {
	await requireAdminOrToken({ cookies, request });
	if (!db) return json({ error: 'Database unavailable' }, { status: 503 });
	const data = blogPayload(await request.json().catch(() => null));
	if (!data) return json({ error: 'title dan excerpt wajib valid' }, { status: 400 });
	if (data.slug) {
		const clash = await db.select({ id: blogPosts.id }).from(blogPosts).where(eq(blogPosts.slug, data.slug)).limit(1);
		if (clash.length) return json({ error: 'Slug sudah dipakai post lain' }, { status: 409 });
	}
	const now = nowSql();
	await db.insert(blogPosts).values({ ...data, createdAt: now, updatedAt: now });
	return json({ ok: true, slug: data.slug }, { status: 201 });
};
