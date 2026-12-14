/**
 * Thin HTTP client for the Wempyaw Personal Web admin API.
 *
 * It only speaks to endpoints that already exist and enforce the same rules as
 * the dashboard. The MCP layer adds no database access and no business logic;
 * every write goes through the app's validation, rate limiting and auth.
 */

export class ApiError extends Error {
	status: number;
	body: string;
	constructor(status: number, body: string) {
		super(`API ${status}: ${body.slice(0, 300)}`);
		this.status = status;
		this.body = body;
	}
}

export interface ClientConfig {
	baseUrl: string;
	token: string;
}

export function createClient(config: ClientConfig) {
	const base = config.baseUrl.replace(/\/+$/, '');

	async function request<T = unknown>(
		method: 'GET' | 'POST' | 'PUT' | 'DELETE',
		path: string,
		body?: unknown
	): Promise<T> {
		const url = `${base}${path.startsWith('/') ? path : `/${path}`}`;

		const headers: Record<string, string> = {
			Authorization: `Bearer ${config.token}`,
			Accept: 'application/json',
		};
		if (body !== undefined) headers['Content-Type'] = 'application/json';

		let response: Response;
		try {
			response = await fetch(url, {
				method,
				headers,
				body: body !== undefined ? JSON.stringify(body) : undefined,
			});
		} catch (cause) {
			throw new ApiError(
				0,
				`Tidak bisa menghubungi ${url}. Apakah web berjalan? (${(cause as Error).message})`
			);
		}

		const text = await response.text();
		let parsed: unknown = null;
		try {
			parsed = text ? JSON.parse(text) : null;
		} catch {
			parsed = text;
		}

		if (!response.ok) {
			let message: string;
			if (parsed && typeof parsed === 'object' && 'error' in parsed) {
				message = String((parsed as { error: unknown }).error);
			} else {
				message = text || response.statusText;
			}
			throw new ApiError(response.status, message);
		}

		return parsed as T;
	}

	return {
		get: <T = unknown>(path: string) => request<T>('GET', path),
		post: <T = unknown>(path: string, body?: unknown) => request<T>('POST', path, body ?? {}),
		put: <T = unknown>(path: string, body?: unknown) => request<T>('PUT', path, body ?? {}),
		del: <T = unknown>(path: string) => request<T>('DELETE', path),
	};
}

export type Client = ReturnType<typeof createClient>;

/** Reads configuration from the environment and fails with a useful message. */
export function configFromEnv(): ClientConfig {
	const baseUrl = process.env.WEMPY_WEB_URL || 'http://127.0.0.1:3000';
	const token = process.env.WEMPY_WEB_TOKEN || '';

	if (!token) {
		throw new Error(
			'WEMPY_WEB_TOKEN belum diset. Buat token dengan: node scripts/api-token.mjs create --user wempy --name mcp'
		);
	}

	return { baseUrl, token };
}
