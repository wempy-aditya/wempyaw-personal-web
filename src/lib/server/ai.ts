import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'node:crypto';
import { eq } from 'drizzle-orm';
import { db } from '$lib/server/db';
import { aiSettings } from '$lib/server/db/schema';
import { env } from '$env/dynamic/private';

const SETTINGS_ID = 1;
const ALGO = 'aes-256-gcm';

/** Derive a stable 32-byte key so the DB stores ciphertext only, never plaintext. */
function masterKey(secretOverride?: string): Buffer {
	const secret = secretOverride || env.SESSION_SECRET || env.AI_ENCRYPTION_SECRET;
	if (!secret || secret.length < 16) throw new Error('SESSION_SECRET (atau AI_ENCRYPTION_SECRET) minimal 16 karakter diperlukan');
	return createHash('sha256').update(secret).digest();
}

export function encryptSecret(plain: string, secretOverride?: string): string {
	const iv = randomBytes(12);
	const cipher = createCipheriv(ALGO, masterKey(secretOverride), iv);
	const encrypted = Buffer.concat([cipher.update(plain, 'utf8'), cipher.final()]);
	const tag = cipher.getAuthTag();
	return `v1.${iv.toString('base64url')}.${tag.toString('base64url')}.${encrypted.toString('base64url')}`;
}

export function decryptSecret(payload: string, secretOverride?: string): string {
	const [version, ivPart, tagPart, dataPart] = payload.split('.');
	if (version !== 'v1' || !ivPart || !tagPart || !dataPart) throw new Error('Format key tersimpan tidak dikenali');
	const decipher = createDecipheriv(ALGO, masterKey(secretOverride), Buffer.from(ivPart, 'base64url'));
	decipher.setAuthTag(Buffer.from(tagPart, 'base64url'));
	return Buffer.concat([decipher.update(Buffer.from(dataPart, 'base64url')), decipher.final()]).toString('utf8');
}

export type AiConfig = {
	apiUrl: string;
	apiKey: string;
	model: string;
	temperature: number;
	instructions: string | null;
};

export async function loadAiConfig(): Promise<AiConfig | null> {
	if (!db) return null;
	const rows = await db.select().from(aiSettings).where(eq(aiSettings.id, SETTINGS_ID)).limit(1);
	const row = rows[0];
	if (!row) return null;
	const temperature = Number.parseFloat(row.temperature);
	return {
		apiUrl: row.apiUrl,
		apiKey: decryptSecret(row.apiKeyEncrypted),
		model: row.model,
		temperature: Number.isFinite(temperature) ? Math.min(2, Math.max(0, temperature)) : 0.7,
		instructions: row.instructions
	};
}

export async function saveAiConfig(input: { apiUrl: string; apiKey: string; model: string; temperature: number; instructions: string | null }) {
	if (!db) throw new Error('Database unavailable');
	const now = new Date().toISOString().slice(0, 23).replace('T', ' ');
	const values = {
		apiUrl: input.apiUrl,
		apiKeyEncrypted: encryptSecret(input.apiKey),
		model: input.model,
		temperature: String(input.temperature),
		instructions: input.instructions,
		createdAt: now,
		updatedAt: now
	};
	const existing = await db.select({ id: aiSettings.id }).from(aiSettings).where(eq(aiSettings.id, SETTINGS_ID)).limit(1);
	if (existing.length) await db.update(aiSettings).set(values).where(eq(aiSettings.id, SETTINGS_ID));
	else await db.insert(aiSettings).values({ id: SETTINGS_ID, ...values });
}

export type GenerateResult = { title: string; excerpt: string; contentMd: string; tags: string[] };

const SYSTEM_PROMPT = [
	'You are a technical writer for an Indonesian backend/data/AI engineer personal blog.',
	'Return ONLY valid JSON, no markdown fences, no commentary.',
	'Schema: {"title": string, "excerpt": string, "contentMd": string, "tags": string[]}.',
	'contentMd must be GitHub-flavored markdown: no front matter, no HTML, no code fences around the whole document.',
	'Start contentMd with a single "# Title" heading matching the title.',
	'Use ## for sections, lists for enumerations, fenced code blocks with a language tag for code.',
	'excerpt is 1-2 sentences in Indonesian. tags are 2-5 lowercase slugs.',
	'Write in Indonesian unless the topic clearly calls for English technical terms.'
].join(' ');

function extractJson(raw: string) {
	const trimmed = raw.trim().replace(/^```(?:json)?/i, '').replace(/```$/, '').trim();
	const start = trimmed.indexOf('{');
	const end = trimmed.lastIndexOf('}');
	if (start === -1 || end === -1 || end <= start) throw new Error('Respons LLM tidak berisi JSON yang valid');
	return JSON.parse(trimmed.slice(start, end + 1)) as Record<string, unknown>;
}

const asText = (value: unknown, max: number) => (typeof value === 'string' ? value.trim().slice(0, max) : '');

export async function generateArticle(config: AiConfig, topic: string, extra: string, tone: string): Promise<GenerateResult> {
	const endpoint = config.apiUrl.replace(/\/+$/, '');
	const controller = new AbortController();
	const timeout = setTimeout(() => controller.abort(), 120_000);
	try {
		const userPrompt = [
			`Topic: ${topic}`,
			`Tone: ${tone}`,
			extra?.trim() ? `Additional instructions: ${extra.trim()}` : 'Additional instructions: none',
			'',
			'Write a complete, publishable article.'
		].join('\n');

		const response = await fetch(`${endpoint}/chat/completions`, {
			method: 'POST',
			headers: { 'content-type': 'application/json', authorization: `Bearer ${config.apiKey}` },
			body: JSON.stringify({
				model: config.model,
				temperature: config.temperature,
				messages: [
					{ role: 'system', content: config.instructions?.trim() ? `${SYSTEM_PROMPT}\n\nAdditional house style: ${config.instructions.trim()}` : SYSTEM_PROMPT },
					{ role: 'user', content: userPrompt }
				]
			}),
			signal: controller.signal
		});

		if (!response.ok) {
			const detail = (await response.text().catch(() => '')).slice(0, 300);
			throw new Error(`LLM HTTP ${response.status}${detail ? `: ${detail}` : ''}`);
		}
		const json = (await response.json()) as { choices?: Array<{ message?: { content?: string } }> };
		const raw = json.choices?.[0]?.message?.content ?? '';
		if (!raw) throw new Error('Respons LLM kosong');
		const parsed = extractJson(raw);
		const title = asText(parsed.title, 200);
		const contentMd = asText(parsed.contentMd, 60_000);
		if (!title || !contentMd) throw new Error('Respons LLM tidak memuat title/contentMd');
		const tags = Array.isArray(parsed.tags)
			? parsed.tags.map((tag) => asText(tag, 40).toLowerCase()).filter(Boolean).slice(0, 8)
			: [];
		return { title, excerpt: asText(parsed.excerpt, 600) || contentMd.replace(/[#*_`]/g, '').slice(0, 240), contentMd, tags };
	} catch (cause) {
		if (cause instanceof Error && cause.name === 'AbortError') throw new Error('Permintaan LLM melewati batas waktu 120 detik');
		throw cause;
	} finally {
		clearTimeout(timeout);
	}
}
