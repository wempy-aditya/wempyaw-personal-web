import { json } from '@sveltejs/kit';
import { asc, desc, eq } from 'drizzle-orm';
import { db } from '$lib/server/db';
import { blogPosts } from '$lib/server/db/schema';
import { requireAdmin } from '$lib/server/require-admin';
import type { RequestHandler } from './$types';

const nowSql = () => new Date().toISOString().slice(0, 23).replace('T', ' ');

function payload(input: unknown): {
	title: string; excerpt: string; status: 'draft' | 'published' | 'archived'; coverImagePath: string | null; externalUrl: string | null; publishedAt: string | null;
} | null {
	if (!input || typeof input !== 'object') return null;
	const value = input as Record<string, unknown>;
	if (typeof value.title !== 'string' || !value.title.trim() || typeof value.excerpt !== 'string' || !value.excerpt.trim()) return null;
	const status = value.status === 'draft' || value.status === 'archived' ? value.status : 'published';
	return {
		title: value.title.trim(), excerpt: value.excerpt.trim(), status,
		coverImagePath: typeof value.coverImagePath === 'string' && value.coverImagePath.trim() ? value.coverImagePath.trim() : null,
		externalUrl: typeof value.externalUrl === 'string' && value.externalUrl.trim() ? value.externalUrl.trim() : null,
		publishedAt: typeof value.publishedAt === 'string' && value.publishedAt.trim() ? value.publishedAt.trim().replace('T', ' ') : null
	};
}

export const GET: RequestHandler = async ({ cookies }) => {
	await requireAdmin(cookies);
	if (!db) return json({ error: 'Database unavailable' }, { status: 503 });
	return json({ data: await db.select().from(blogPosts).orderBy(desc(blogPosts.publishedAt), asc(blogPosts.id)) });
};

export const POST: RequestHandler = async ({ request, cookies }) => {
	await requireAdmin(cookies);
	if (!db) return json({ error: 'Database unavailable' }, { status: 503 });
	const data = payload(await request.json().catch(() => null));
	if (!data) return json({ error: 'title dan excerpt wajib valid' }, { status: 400 });
	const now = nowSql();
	await db.insert(blogPosts).values({ ...data, createdAt: now, updatedAt: now });
	return json({ ok: true }, { status: 201 });
};
