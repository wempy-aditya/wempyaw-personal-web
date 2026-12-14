import { json } from '@sveltejs/kit';
import { asc, eq } from 'drizzle-orm';
import { db } from '$lib/server/db';
import { contactMessages } from '$lib/server/db/schema';
import { requireAdmin } from '$lib/server/require-admin';
import { requireAdminOrToken } from '$lib/server/require-api-admin';
import type { RequestHandler } from './$types';
export const GET: RequestHandler = async ({ request, cookies}) => { await requireAdminOrToken({ cookies, request }); if (!db) return json({ error: 'Database unavailable' }, { status: 503 }); return json({ data: await db.select().from(contactMessages).orderBy(asc(contactMessages.createdAt)) }); };
