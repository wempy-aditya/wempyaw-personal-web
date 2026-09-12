import { json } from '@sveltejs/kit';
import { db } from '$lib/server/db';
import { allowRateLimit, clientKey } from '$lib/server/rate-limit';
import { contactMessages } from '$lib/server/db/schema';
import type { RequestHandler } from './$types';

const nowSql = () => new Date().toISOString().slice(0, 23).replace('T', ' ');

function text(value: unknown, max: number) {
	return typeof value === 'string' && value.trim() && value.length <= max ? value.trim() : null;
}

export const POST: RequestHandler = async ({ request }) => {
	const rate = allowRateLimit(clientKey(request, 'contact'), 3, 10 * 60 * 1000);
	if (!rate.allowed) return json({ error: 'Terlalu banyak pesan. Coba lagi nanti.' }, { status: 429, headers: { 'retry-after': String(rate.retryAfter) } });
	if (!db) return json({ error: 'Database unavailable' }, { status: 503 });
	const body = await request.json().catch(() => null);
	const input = body && typeof body === 'object' ? body as Record<string, unknown> : {};
	const senderName = text(input.name, 255);
	const senderEmail = text(input.email, 320);
	const subject = text(input.subject, 255);
	const message = text(input.message, 10000);
	if (!senderName || !senderEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(senderEmail) || !subject || !message) {
		return json({ error: 'Nama, email, subject, dan message wajib valid' }, { status: 400 });
	}
	const now = nowSql();
	await db.insert(contactMessages).values({ senderName, senderEmail, subject, body: message, status: 'unread', createdAt: now, updatedAt: now });
	return json({ ok: true, message: 'Pesan berhasil dikirim' }, { status: 201 });
};
