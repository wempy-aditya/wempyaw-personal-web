import { json } from '@sveltejs/kit';
import { asc, eq } from 'drizzle-orm';
import { db } from '$lib/server/db';
import { portfolioItems } from '$lib/server/db/schema';
import { requireAdmin } from '$lib/server/require-admin';
import { requireAdminOrToken } from '$lib/server/require-api-admin';
import type { RequestHandler } from './$types';

const nowSql = () => new Date().toISOString().slice(0, 23).replace('T', ' ');
function payload(input: unknown) {
	if (!input || typeof input !== 'object') return null;
	const v = input as Record<string, unknown>;
	if (typeof v.title !== 'string' || !v.title.trim()) return null;
	return { title: v.title.trim(), imagePath: typeof v.imagePath === 'string' && v.imagePath.trim() ? v.imagePath.trim() : null, projectUrl: typeof v.projectUrl === 'string' && v.projectUrl.trim() ? v.projectUrl.trim() : null, category: typeof v.category === 'string' && v.category.trim() ? v.category.trim() : null, sortOrder: typeof v.sortOrder === 'number' && Number.isInteger(v.sortOrder) ? v.sortOrder : Number(v.sortOrder || 0), published: v.published !== false };
}
export const GET: RequestHandler = async ({ request, cookies}) => { await requireAdminOrToken({ cookies, request }); if (!db) return json({ error: 'Database unavailable' }, { status: 503 }); return json({ data: await db.select().from(portfolioItems).orderBy(asc(portfolioItems.sortOrder), asc(portfolioItems.id)) }); };
export const POST: RequestHandler = async ({ request, cookies }) => { await requireAdminOrToken({ cookies, request }); if (!db) return json({ error: 'Database unavailable' }, { status: 503 }); const data = payload(await request.json().catch(() => null)); if (!data) return json({ error: 'title wajib valid' }, { status: 400 }); const now = nowSql(); await db.insert(portfolioItems).values({ ...data, createdAt: now, updatedAt: now }); return json({ ok: true }, { status: 201 }); };
