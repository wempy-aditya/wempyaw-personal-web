/**
 * API token authentication for non-browser clients.
 *
 * A token is an opaque bearer secret presented as
 * `Authorization: Bearer wst_...`. Only its SHA-256 hash is stored, matching how
 * session tokens are handled, so a database leak does not hand out usable
 * credentials. The prefix is kept separately so an operator can identify a token
 * in a list without storing or revealing the secret.
 */

import { createHash, randomBytes } from 'node:crypto';
import { eq } from 'drizzle-orm';
import { db } from './db';
import { adminUsers, apiTokens } from './db/schema';

const TOKEN_PREFIX = 'wst_';

export function hashApiToken(token: string) {
	return createHash('sha256').update(token).digest('hex');
}

/** Generates a new plaintext token. The caller persists only the hash. */
export function generateApiToken() {
	const secret = randomBytes(32).toString('base64url');
	const token = `${TOKEN_PREFIX}${secret}`;
	return {
		token,
		hash: hashApiToken(token),
		// First 12 chars are enough to identify the token in listings, e.g. wst_ab12…
		prefix: token.slice(0, 12)
	};
}

function nowSql() {
	return new Date().toISOString().slice(0, 23).replace('T', ' ');
}

/**
 * Resolves a bearer token to its owning active admin user.
 *
 * Returns null for every failure mode (missing, malformed, unknown, revoked,
 * expired, inactive owner) so the route can answer 401 without leaking which
 * reason applied. A side effect updates lastUsedAt on success.
 */
export async function getUserFromApiToken(authHeader: string | null | undefined) {
	if (!db) return null;
	if (!authHeader || !authHeader.startsWith('Bearer ')) return null;

	const token = authHeader.slice('Bearer '.length).trim();
	if (!token.startsWith(TOKEN_PREFIX)) return null;

	const tokenHash = hashApiToken(token);

	// Select by hash only; revocation, expiry and owner status are checked below so
	// the query does not have to branch on whether expiresAt is set.
	const rows = await db
		.select({ token: apiTokens, user: adminUsers })
		.from(apiTokens)
		.innerJoin(adminUsers, eq(apiTokens.adminUserId, adminUsers.id))
		.where(eq(apiTokens.tokenHash, tokenHash))
		.limit(1);

	const row = rows[0];
	if (!row) return null;
	if (row.token.revokedAt) return null;
	if (row.token.expiresAt && row.token.expiresAt <= nowSql()) return null;
	if (row.user.status !== 'active') return null;

	await touch(row.token.id);
	return row.user;
}

async function touch(tokenId: number) {
	if (!db) return;
	try {
		await db.update(apiTokens).set({ lastUsedAt: nowSql() }).where(eq(apiTokens.id, tokenId));
	} catch {
		// lastUsedAt is best-effort; an update failure must not fail the request.
	}
}
