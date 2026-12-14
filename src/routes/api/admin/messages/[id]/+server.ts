import { json } from '@sveltejs/kit';
import { eq } from 'drizzle-orm';
import { db } from '$lib/server/db';
import { contactMessages } from '$lib/server/db/schema';
import { requireAdmin } from '$lib/server/require-admin';
import { requireAdminOrToken } from '$lib/server/require-api-admin';
import type { RequestHandler } from './$types';
export const PUT: RequestHandler = async ({ request, cookies, params }) => { await requireAdminOrToken({ cookies, request }); if (!db) return json({ error: 'Database unavailable' }, { status: 503 }); const id = Number(params.id); const body = await request.json().catch(() => null) as { status?: unknown } | null; const status = body?.status; if (!Number.isSafeInteger(id) || id < 1 || !['unread','responded','archived'].includes(String(status))) return json({ error: 'ID atau status tidak valid' }, { status: 400 }); const result = await db.update(contactMessages).set({ status: status as 'unread' | 'responded' | 'archived', updatedAt: new Date().toISOString().slice(0,23).replace('T',' ') }).where(eq(contactMessages.id, id)); if (result[0].affectedRows === 0) return json({ error: 'Pesan tidak ditemukan' }, { status: 404 }); return json({ ok: true }); };
