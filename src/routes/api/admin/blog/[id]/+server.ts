import { json } from '@sveltejs/kit';
import { and, eq, ne } from 'drizzle-orm';
import { db } from '$lib/server/db';
import { blogPosts } from '$lib/server/db/schema';
import { requireAdmin } from '$lib/server/require-admin';
import { requireAdminOrToken } from '$lib/server/require-api-admin';
import { blogPayload, nowSql } from '$lib/server/blog';
import type { RequestHandler } from './$types';

export const PUT: RequestHandler = async ({ request, cookies, params }) => {
	await requireAdminOrToken({ cookies, request });
	if (!db) return json({ error: 'Database unavailable' }, { status: 503 });
	const id = Number(params.id);
	const data = blogPayload(await request.json().catch(() => null));
	if (!Number.isSafeInteger(id) || id < 1 || !data) return json({ error: 'ID atau payload tidak valid' }, { status: 400 });
	if (data.slug) {
		const clash = await db
			.select({ id: blogPosts.id })
			.from(blogPosts)
			.where(and(eq(blogPosts.slug, data.slug), ne(blogPosts.id, id)))
			.limit(1);
		if (clash.length) return json({ error: 'Slug sudah dipakai post lain' }, { status: 409 });
	}
	const result = await db.update(blogPosts).set({ ...data, updatedAt: nowSql() }).where(eq(blogPosts.id, id));
	if (result[0].affectedRows === 0) return json({ error: 'Blog tidak ditemukan' }, { status: 404 });
	return json({ ok: true, slug: data.slug });
};

export const DELETE: RequestHandler = async ({ request, cookies, params}) => {
	await requireAdminOrToken({ cookies, request });
	if (!db) return json({ error: 'Database unavailable' }, { status: 503 });
	const id = Number(params.id);
	if (!Number.isSafeInteger(id) || id < 1) return json({ error: 'ID tidak valid' }, { status: 400 });
	const result = await db.delete(blogPosts).where(eq(blogPosts.id, id));
	if (result[0].affectedRows === 0) return json({ error: 'Blog tidak ditemukan' }, { status: 404 });
	return json({ ok: true });
};
