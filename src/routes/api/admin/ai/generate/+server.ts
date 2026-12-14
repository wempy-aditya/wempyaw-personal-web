import { json } from '@sveltejs/kit';
import { requireAdmin } from '$lib/server/require-admin';
import { requireAdminOrToken } from '$lib/server/require-api-admin';
import { allowRateLimit, clientKey } from '$lib/server/rate-limit';
import { generateArticle, loadAiConfig } from '$lib/server/ai';
import { estimateReadingMinutes, slugify } from '$lib/server/markdown';
import type { RequestHandler } from './$types';

const TONE_OPTIONS = new Set(['teknis', 'santai', 'tutorial', 'opini', 'deep-dive']);

function text(value: unknown, max: number) {
	return typeof value === 'string' && value.trim() ? value.trim().slice(0, max) : null;
}

export const POST: RequestHandler = async ({ request, cookies }) => {
	await requireAdminOrToken({ cookies, request });
	const rate = allowRateLimit(clientKey(request, 'ai-generate'), 10, 10 * 60 * 1000);
	if (!rate.allowed) {
		return json({ error: `Terlalu banyak generate. Coba lagi dalam ${rate.retryAfter} detik.` }, { status: 429, headers: { 'retry-after': String(rate.retryAfter) } });
	}

	const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
	const topic = text(body?.topic, 300);
	if (!topic) return json({ error: 'Topic wajib diisi' }, { status: 400 });
	const extra = text(body?.extra, 4000) ?? '';
	const toneRaw = text(body?.tone, 40) ?? 'teknis';
	const tone = TONE_OPTIONS.has(toneRaw) ? toneRaw : 'teknis';

	const config = await loadAiConfig();
	if (!config) return json({ error: 'AI belum dikonfigurasi. Set API URL, key, dan model di Settings → AI.' }, { status: 412 });

	try {
		const result = await generateArticle(config, topic, extra, tone);
		return json({
			data: {
				title: result.title,
				slug: slugify(text(body?.slug, 191) || result.title),
				excerpt: result.excerpt,
				contentMd: result.contentMd,
				tags: result.tags,
				readingMinutes: estimateReadingMinutes(result.contentMd)
			}
		});
	} catch (cause) {
		const message = cause instanceof Error ? cause.message : 'Generate gagal';
		return json({ error: message }, { status: 502 });
	}
};
