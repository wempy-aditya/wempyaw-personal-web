import { error, type Cookies } from '@sveltejs/kit';
import { getSessionUser } from './auth';
import { getUserFromApiToken } from './api-token';
import type { RequestEvent } from '@sveltejs/kit';

/**
 * Resolves the acting admin for an API request from EITHER auth mechanism:
 *
 *   1. Browser session cookie (the normal dashboard flow)
 *   2. `Authorization: Bearer wst_...` personal API token (MCP / agents / scripts)
 *
 * Both resolve to the same admin user row, so every downstream handler and every
 * existing authorisation rule behaves identically regardless of client. Tokens
 * are only accepted on /api routes; the browser pages still use cookies alone.
 */
export async function requireAdminOrToken(event: {
	cookies: Cookies;
	request: Request;
}) {
	const { cookies, request } = event;

	// 1. Existing browser session. This returns null if there is no valid cookie,
	//    including requests that also carry an Authorization header.
	const sessionUser = await getSessionUser(cookies);
	if (sessionUser) return sessionUser;

	// 2. Bearer token for non-browser clients.
	const authHeader = request.headers.get('authorization');
	if (authHeader) {
		const tokenUser = await getUserFromApiToken(authHeader);
		if (tokenUser) return tokenUser;
	}

	throw error(401, 'Authentication required');
}

/** Convenience for route handlers that receive the full RequestEvent. */
export function requireApiAdmin(event: RequestEvent) {
	return requireAdminOrToken(event);
}
