import { json } from '@sveltejs/kit';
import { eq } from 'drizzle-orm';
import { db } from '$lib/server/db';
import { aiSettings } from '$lib/server/db/schema';
import { requireAdmin } from '$lib/server/require-admin';
import { requireAdminOrToken } from '$lib/server/require-api-admin';
import { saveAiConfig } from '$lib/server/ai';
import type { RequestHandler } from './$types';

const SETTINGS_ID = 1;

function text(value: unknown, max: number) {
	return typeof value === 'string' && value.trim() ? value.trim().slice(0, max) : null;
}

const publicView = (row: { apiUrl: string; model: string; temperature: string; instructions: string | null }) => ({
	configured: true,
	apiUrl: row.apiUrl,
	model: row.model,
	temperature: Number.parseFloat(row.temperature),
	instructions: row.instructions,
	// The stored key is never returned, only whether one exists.
	apiKeyHint: '••••••••stored'
});

export const GET: RequestHandler = async ({ request, cookies}) => {
	await requireAdminOrToken({ cookies, request });
	if (!db) return json({ error: 'Database unavailable' }, { status: 503 });
	const row = (await db.select().from(aiSettings).where(eq(aiSettings.id, SETTINGS_ID)).limit(1))[0];
	if (!row) return json({ data: { configured: false } });
	return json({ data: publicView(row) });
};

export const PUT: RequestHandler = async ({ request, cookies }) => {
	await requireAdminOrToken({ cookies, request });
	if (!db) return json({ error: 'Database unavailable' }, { status: 503 });
	const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
	if (!body) return json({ error: 'Payload tidak valid' }, { status: 400 });

	const apiUrl = text(body.apiUrl, 500);
	const model = text(body.model, 191);
	const temperature = typeof body.temperature === 'number' ? Math.min(2, Math.max(0, body.temperature)) : 0.7;
	const instructions = text(body.instructions, 4000);
	const apiKey = text(body.apiKey, 500);
	if (!apiUrl || !model) return json({ error: 'API URL dan model wajib diisi' }, { status: 400 });

	let parsed: URL;
	try {
		parsed = new URL(apiUrl);
	} catch {
		return json({ error: 'API URL tidak valid' }, { status: 400 });
	}
	if (parsed.protocol !== 'https:' && parsed.hostname !== 'localhost' && parsed.hostname !== '127.0.0.1') {
		return json({ error: 'API URL harus memakai https (kecuali localhost)' }, { status: 400 });
	}

	const existing = (await db.select().from(aiSettings).where(eq(aiSettings.id, SETTINGS_ID)).limit(1))[0];

	if (apiKey) {
		await saveAiConfig({ apiUrl, apiKey, model, temperature, instructions });
		return json({ ok: true, data: publicView({ apiUrl, model, temperature: String(temperature), instructions }) });
	}

	// Blank key field means "keep the stored key" — only the other fields change.
	if (!existing) return json({ error: 'API key wajib diisi pada konfigurasi pertama' }, { status: 400 });
	const now = new Date().toISOString().slice(0, 23).replace('T', ' ');
	await db
		.update(aiSettings)
		.set({ apiUrl, model, temperature: String(temperature), instructions, updatedAt: now })
		.where(eq(aiSettings.id, SETTINGS_ID));
	return json({ ok: true, data: publicView({ apiUrl, model, temperature: String(temperature), instructions }) });
};
