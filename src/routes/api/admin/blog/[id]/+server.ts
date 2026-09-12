import { json } from '@sveltejs/kit';
import { eq } from 'drizzle-orm';
import { db } from '$lib/server/db';
import { blogPosts } from '$lib/server/db/schema';
import { requireAdmin } from '$lib/server/require-admin';
import type { RequestHandler } from './$types';

const nowSql = () => new Date().toISOString().slice(0, 23).replace('T', ' ');
function payload(input: unknown) {
	if (!input || typeof input !== 'object') return null;
	const value = input as Record<string, unknown>;
	if (typeof value.title !== 'string' || !value.title.trim() || typeof value.excerpt !== 'string' || !value.excerpt.trim()) return null;
	const status: 'draft' | 'published' | 'archived' = value.status === 'draft' || value.status === 'archived' ? value.status : 'published';
	return { title: value.title.trim(), excerpt: value.excerpt.trim(), status, coverImagePath: typeof value.coverImagePath === 'string' && value.coverImagePath.trim() ? value.coverImagePath.trim() : null, externalUrl: typeof value.externalUrl === 'string' && value.externalUrl.trim() ? value.externalUrl.trim() : null, publishedAt: typeof value.publishedAt === 'string' && value.publishedAt.trim() ? value.publishedAt.trim().replace('T', ' ') : null };
}
export const PUT: RequestHandler = async ({ request, cookies, params }) => {
	await requireAdmin(cookies);
	if (!db) return json({ error: 'Database unavailable' }, { status: 503 });
	const id = Number(params.id); const data = payload(await request.json().catch(() => null));
	if (!Number.isSafeInteger(id) || id < 1 || !data) return json({ error: 'ID atau payload tidak valid' }, { status: 400 });
	const result = await db.update(blogPosts).set({ ...data, updatedAt: nowSql() }).where(eq(blogPosts.id, id));
	if (result[0].affectedRows === 0) return json({ error: 'Blog tidak ditemukan' }, { status: 404 });
	return json({ ok: true });
};
export const DELETE: RequestHandler = async ({ cookies, params }) => {
	await requireAdmin(cookies);
	if (!db) return json({ error: 'Database unavailable' }, { status: 503 });
	const id = Number(params.id); if (!Number.isSafeInteger(id) || id < 1) return json({ error: 'ID tidak valid' }, { status: 400 });
	const result = await db.delete(blogPosts).where(eq(blogPosts.id, id));
	if (result[0].affectedRows === 0) return json({ error: 'Blog tidak ditemukan' }, { status: 404 });
	return json({ ok: true });
};
