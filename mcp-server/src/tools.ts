/**
 * Tool definitions for the Wempyaw Personal Web MCP server.
 *
 * Each tool maps to an existing /api/admin endpoint. Read tools return the raw
 * `data` array/object the API produces; write tools accept the same fields the
 * dashboard forms send, so validation stays identical.
 */

import { z } from 'zod';
import type { Client } from './client.js';

type ToolResult = { content: Array<{ type: 'text'; text: string }>; isError?: boolean };

const ok = (data: unknown): ToolResult => ({
	content: [{ type: 'text', text: JSON.stringify(data, null, 2) }],
});

const fail = (error: unknown): ToolResult => ({
	isError: true,
	content: [
		{
			type: 'text',
			text: error instanceof Error ? error.message : String(error),
		},
	],
});

/** Wraps an API call so every tool has the same error shape. */
async function run(fn: () => Promise<unknown>): Promise<ToolResult> {
	try {
		return ok(await fn());
	} catch (error) {
		return fail(error);
	}
}

const idParam = z.object({ id: z.number().int().positive() });

// Field shapes shared by create/update. All optional on update, required-ish on
// create; the API itself is the final validator.
const blogFields = {
	title: z.string().min(1).max(255),
	excerpt: z.string().min(1),
	contentMd: z.string().optional(),
	slug: z.string().max(191).optional(),
	tags: z.string().max(255).optional(),
	status: z.enum(['draft', 'published', 'archived']).optional(),
	publishedAt: z.string().optional(),
	externalUrl: z.string().url().optional().or(z.literal('')),
	coverImagePath: z.string().optional(),
};

const portfolioFields = {
	title: z.string().min(1).max(255),
	imagePath: z.string().optional(),
	projectUrl: z.string().optional(),
	category: z.string().max(100).optional(),
	sortOrder: z.number().int().optional(),
	published: z.boolean().optional(),
};

const testimonialFields = {
	authorName: z.string().min(1).max(255),
	body: z.string().min(1),
	avatarPath: z.string().optional(),
	published: z.boolean().optional(),
};

const resumeFields = {
	type: z.enum(['education', 'experience']),
	title: z.string().min(1).max(255),
	periodLabel: z.string().min(1).max(100),
	description: z.string().min(1),
	colorToken: z.string().optional(),
	sortOrder: z.number().int().optional(),
};

const contentFields = {
	section: z.string().min(1).max(32),
	fieldKey: z.string().min(1).max(100),
	value: z.string(),
	description: z.string().max(255).optional(),
};

export interface ToolDefinition {
	name: string;
	description: string;
	inputSchema: z.ZodTypeAny;
	handler: (args: unknown, client: Client) => Promise<ToolResult>;
}

export const tools: ToolDefinition[] = [
	/* ------------------------------------------------------------ blog */
	{
		name: 'blog_list',
		description: 'Daftar semua artikel blog (termasuk draft & arsip), terbaru lebih dulu.',
		inputSchema: z.object({}),
		handler: (_a, c) => run(() => c.get('/api/admin/blog')),
	},
	{
		name: 'blog_create',
		description: 'Buat artikel blog baru. Wajib title dan excerpt.',
		inputSchema: z.object(blogFields),
		handler: (a, c) => run(() => c.post('/api/admin/blog', a)),
	},
	{
		name: 'blog_update',
		description: 'Perbarui artikel blog berdasarkan id. Kirim hanya field yang diubah.',
		inputSchema: z.object({ id: z.number().int().positive(), ...partial(blogFields) }),
		handler: (a, c) => {
			const { id, ...body } = a as { id: number } & Record<string, unknown>;
			return run(() => c.put(`/api/admin/blog/${id}`, body));
		},
	},
	{
		name: 'blog_delete',
		description: 'Hapus artikel blog berdasarkan id. Tindakan permanen.',
		inputSchema: idParam,
		handler: (a, c) => run(() => c.del(`/api/admin/blog/${(a as { id: number }).id}`)),
	},

	/* ------------------------------------------------------- portfolio */
	{
		name: 'portfolio_list',
		description: 'Daftar semua item portofolio, urut sesuai sortOrder.',
		inputSchema: z.object({}),
		handler: (_a, c) => run(() => c.get('/api/admin/portfolio')),
	},
	{
		name: 'portfolio_create',
		description: 'Tambah item portofolio. Wajib title.',
		inputSchema: z.object(portfolioFields),
		handler: (a, c) => run(() => c.post('/api/admin/portfolio', a)),
	},
	{
		name: 'portfolio_update',
		description: 'Perbarui item portofolio berdasarkan id.',
		inputSchema: z.object({ id: z.number().int().positive(), ...partial(portfolioFields) }),
		handler: (a, c) => {
			const { id, ...body } = a as { id: number } & Record<string, unknown>;
			return run(() => c.put(`/api/admin/portfolio/${id}`, body));
		},
	},
	{
		name: 'portfolio_delete',
		description: 'Hapus item portofolio berdasarkan id.',
		inputSchema: idParam,
		handler: (a, c) => run(() => c.del(`/api/admin/portfolio/${(a as { id: number }).id}`)),
	},

	/* ---------------------------------------------------- testimonials */
	{
		name: 'testimonials_list',
		description: 'Daftar semua testimoni.',
		inputSchema: z.object({}),
		handler: (_a, c) => run(() => c.get('/api/admin/testimonials')),
	},
	{
		name: 'testimonials_create',
		description: 'Tambah testimoni. Wajib authorName dan body.',
		inputSchema: z.object(testimonialFields),
		handler: (a, c) => run(() => c.post('/api/admin/testimonials', a)),
	},
	{
		name: 'testimonials_update',
		description: 'Perbarui testimoni berdasarkan id.',
		inputSchema: z.object({ id: z.number().int().positive(), ...partial(testimonialFields) }),
		handler: (a, c) => {
			const { id, ...body } = a as { id: number } & Record<string, unknown>;
			return run(() => c.put(`/api/admin/testimonials/${id}`, body));
		},
	},
	{
		name: 'testimonials_delete',
		description: 'Hapus testimoni berdasarkan id.',
		inputSchema: idParam,
		handler: (a, c) => run(() => c.del(`/api/admin/testimonials/${(a as { id: number }).id}`)),
	},

	/* ---------------------------------------------------------- resume */
	{
		name: 'resume_list',
		description: 'Daftar entri resume (pendidikan & pengalaman).',
		inputSchema: z.object({}),
		handler: (_a, c) => run(() => c.get('/api/admin/resume')),
	},
	{
		name: 'resume_create',
		description: 'Tambah entri resume. type = education atau experience.',
		inputSchema: z.object(resumeFields),
		handler: (a, c) => run(() => c.post('/api/admin/resume', a)),
	},
	{
		name: 'resume_update',
		description: 'Perbarui entri resume berdasarkan id.',
		inputSchema: z.object({ id: z.number().int().positive(), ...partial(resumeFields) }),
		handler: (a, c) => {
			const { id, ...body } = a as { id: number } & Record<string, unknown>;
			return run(() => c.put(`/api/admin/resume/${id}`, body));
		},
	},
	{
		name: 'resume_delete',
		description: 'Hapus entri resume berdasarkan id.',
		inputSchema: idParam,
		handler: (a, c) => run(() => c.del(`/api/admin/resume/${(a as { id: number }).id}`)),
	},

	/* --------------------------------------------------------- content */
	{
		name: 'content_list',
		description: 'Daftar semua entri konten situs (teks per section/field).',
		inputSchema: z.object({}),
		handler: (_a, c) => run(() => c.get('/api/admin/content')),
	},
	{
		name: 'content_create',
		description: 'Buat entri konten baru (section + fieldKey + value).',
		inputSchema: z.object(contentFields),
		handler: (a, c) => run(() => c.post('/api/admin/content', a)),
	},
	{
		name: 'content_update',
		description: 'Perbarui entri konten berdasarkan id.',
		inputSchema: z.object({ id: z.number().int().positive(), ...partial(contentFields) }),
		handler: (a, c) => {
			const { id, ...body } = a as { id: number } & Record<string, unknown>;
			return run(() => c.put(`/api/admin/content/${id}`, body));
		},
	},
	{
		name: 'content_delete',
		description: 'Hapus entri konten berdasarkan id.',
		inputSchema: idParam,
		handler: (a, c) => run(() => c.del(`/api/admin/content/${(a as { id: number }).id}`)),
	},

	/* -------------------------------------------------------- messages */
	{
		name: 'messages_list',
		description: 'Daftar pesan masuk dari form kontak.',
		inputSchema: z.object({}),
		handler: (_a, c) => run(() => c.get('/api/admin/messages')),
	},
	{
		name: 'message_update_status',
		description: 'Ubah status pesan: unread, responded, atau archived.',
		inputSchema: z.object({
			id: z.number().int().positive(),
			status: z.enum(['unread', 'responded', 'archived']),
		}),
		handler: (a, c) => {
			const { id, ...body } = a as { id: number; status: string };
			return run(() => c.put(`/api/admin/messages/${id}`, body));
		},
	},
	{
		name: 'message_delete',
		description: 'Hapus pesan berdasarkan id.',
		inputSchema: idParam,
		handler: (a, c) => run(() => c.del(`/api/admin/messages/${(a as { id: number }).id}`)),
	},

	/* -------------------------------------------------------------- AI */
	{
		name: 'ai_settings_get',
		description: 'Lihat konfigurasi AI/LLM (API key tidak pernah dikembalikan).',
		inputSchema: z.object({}),
		handler: (_a, c) => run(() => c.get('/api/admin/ai/settings')),
	},
	{
		name: 'ai_settings_update',
		description: 'Perbarui konfigurasi AI. apiKey opsional — kosongkan untuk menyimpan key lama.',
		inputSchema: z.object({
			apiUrl: z.string().url(),
			model: z.string().min(1),
			temperature: z.number().min(0).max(2).optional(),
			instructions: z.string().optional(),
			apiKey: z.string().optional(),
		}),
		handler: (a, c) => run(() => c.put('/api/admin/ai/settings', a)),
	},
	{
		name: 'ai_generate_article',
		description:
			'Generate artikel blog lewat AI yang terkonfigurasi. Mengembalikan judul, slug, excerpt, markdown, tags. Rate limit 10 per 10 menit.',
		inputSchema: z.object({
			topic: z.string().min(1).max(300),
			extra: z.string().max(4000).optional(),
			tone: z.enum(['teknis', 'santai', 'tutorial', 'opini', 'deep-dive']).optional(),
		}),
		handler: (a, c) => run(() => c.post('/api/admin/ai/generate', a)),
	},

	/* --------------------------------------------------------- account */
	{
		name: 'account_get',
		description: 'Lihat profil akun admin yang sedang dipakai tokennya.',
		inputSchema: z.object({}),
		handler: (_a, c) => run(() => c.get('/api/admin/account')),
	},
	{
		name: 'account_update',
		description: 'Perbarui profil akun (nama tampilan, email, password).',
		inputSchema: z.object({
			displayName: z.string().optional(),
			email: z.string().email().optional(),
			currentPassword: z.string().optional(),
			newPassword: z.string().min(8).optional(),
		}),
		handler: (a, c) => run(() => c.put('/api/admin/account', a)),
	},
];

/** Makes every field of an object schema optional for update payloads. */
function partial<T extends z.ZodRawShape>(shape: T) {
	const out: Record<string, z.ZodTypeAny> = {};
	for (const [key, value] of Object.entries(shape)) {
		out[key] = (value as z.ZodTypeAny).optional();
	}
	return out as { [K in keyof T]: z.ZodOptional<T[K]> };
}
