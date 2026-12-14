#!/usr/bin/env node
/**
 * Wempyaw Personal Web — MCP server.
 *
 * Menghubungkan AI agent (Hermes, Claude Desktop, Cursor, dll) ke admin API situs
 * lewat personal token. Semua operasi melewati endpoint /api/admin yang sama
 * dengan dashboard, jadi validasi, rate limit, dan aturan bisnis tetap berlaku.
 *
 * Konfigurasi lewat environment:
 *   WEMPY_WEB_URL    default http://127.0.0.1:3000
 *   WEMPY_WEB_TOKEN  token wst_... (wajib)
 */

import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
	CallToolRequestSchema,
	ListToolsRequestSchema,
} from '@modelcontextprotocol/sdk/types.js';
import { createClient, configFromEnv } from './client.js';
import { tools } from './tools.js';

const config = configFromEnv();
const client = createClient(config);

const server = new Server(
	{ name: 'wempy-web-mcp', version: '1.0.0' },
	{ capabilities: { tools: {} } }
);

server.setRequestHandler(ListToolsRequestSchema, async () => ({
	tools: tools.map((tool) => ({
		name: tool.name,
		description: tool.description,
		inputSchema: zodToJsonSchema(tool.inputSchema),
	})),
}));

server.setRequestHandler(CallToolRequestSchema, async (request) => {
	const { name, arguments: args } = request.params;
	const tool = tools.find((t) => t.name === name);

	if (!tool) {
		return {
			isError: true,
			content: [{ type: 'text', text: `Tool tidak dikenal: ${name}` }],
		};
	}

	// Validasi argumen lewat zod sebelum menyentuh API, supaya error bentuk data
	// jelas dan tidak memanggil server dengan payload yang salah.
	const parsed = tool.inputSchema.safeParse(args ?? {});
	if (!parsed.success) {
		return {
			isError: true,
			content: [
				{
					type: 'text',
					text: `Argumen tidak valid: ${parsed.error.issues
						.map((i) => `${i.path.join('.')}: ${i.message}`)
						.join('; ')}`,
				},
			],
		};
	}

	return tool.handler(parsed.data, client);
});

/**
 * Konversi ringan dari Zod schema ke JSON Schema yang diminta MCP.
 *
 * MCP hanya butuh deskripsi bentuk input; kita tidak menarik konversi penuh
 * karena semua tool memakai tipe dasar (object, string, number, boolean, enum,
 * array tidak dipakai). Menghindari dependensi tambahan.
 */
function zodToJsonSchema(schema: unknown): Record<string, unknown> {
	const s = schema as {
		_def?: { typeName?: string; shape?: () => Record<string, unknown>; values?: unknown[]; innerType?: unknown };
	};

	// ZodObject
	if (s?._def?.typeName === 'ZodObject' && typeof s._def.shape === 'function') {
		const shape = s._def.shape();
		const properties: Record<string, unknown> = {};
		const required: string[] = [];

		for (const [key, value] of Object.entries(shape)) {
			const field = value as {
				isOptional?: () => boolean;
				_def?: { typeName?: string; values?: unknown[]; innerType?: unknown };
			};
			properties[key] = zodType(field);
			if (!field.isOptional || !field.isOptional()) required.push(key);
		}

		return { type: 'object', properties, required };
	}

	return { type: 'object' };
}

function zodType(field: {
	_def?: { typeName?: string; values?: unknown[]; innerType?: unknown };
}): Record<string, unknown> {
	const def = field._def ?? {};
	const typeName = def.typeName ?? '';

	if (typeName.includes('String')) return { type: 'string' };
	if (typeName.includes('Number')) return { type: 'number' };
	if (typeName.includes('Boolean')) return { type: 'boolean' };
	if (typeName.includes('Enum')) return { type: 'string', enum: def.values ?? [] };
	if (typeName.includes('Optional') || typeName.includes('Nullable')) {
		return def.innerType ? zodType({ _def: (def.innerType as { _def?: unknown })._def as never }) : {};
	}
	if (typeName.includes('Default')) {
		return def.innerType ? zodType({ _def: (def.innerType as { _def?: unknown })._def as never }) : {};
	}
	return {};
}

const transport = new StdioServerTransport();
await server.connect(transport);
