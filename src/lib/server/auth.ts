import { createHash, randomBytes } from 'node:crypto';
import { and, eq, isNull, gt } from 'drizzle-orm';
import { db } from '$lib/server/db';
import { adminUsers, sessions } from '$lib/server/db/schema';
import { env } from '$env/dynamic/private';
import bcrypt from 'bcryptjs';
import type { Cookies } from '@sveltejs/kit';

const COOKIE_NAME = 'wempy_admin_session';
const SESSION_DAYS = 14;

function hashToken(token: string) {
	return createHash('sha256').update(token).digest('hex');
}

function nowSql() {
	return new Date().toISOString().slice(0, 23).replace('T', ' ');
}

function futureSql(days: number) {
	const date = new Date(Date.now() + days * 86400000);
	return date.toISOString().slice(0, 23).replace('T', ' ');
}

function secureCookie() {
	return env.NODE_ENV === 'production';
}

export async function authenticateAdmin(email: string, password: string) {
	if (!db) return null;
	const rows = await db.select().from(adminUsers).where(eq(adminUsers.email, email.trim().toLowerCase())).limit(1);
	const user = rows[0];
	if (!user || user.status !== 'active') return null;
	const valid = await bcrypt.compare(password, user.passwordHash);
	return valid ? user : null;
}

export async function createSession(cookies: Cookies, adminUserId: number) {
	if (!db) throw new Error('DATABASE_URL is not set');
	const token = randomBytes(32).toString('hex');
	const tokenHash = hashToken(token);
	const now = nowSql();
	await db.insert(sessions).values({
		adminUserId,
		tokenHash,
		expiresAt: futureSql(SESSION_DAYS),
		createdAt: now,
		lastSeenAt: now
	});
	cookies.set(COOKIE_NAME, token, {
		httpOnly: true,
		secure: secureCookie(),
		sameSite: 'lax',
		path: '/',
		maxAge: SESSION_DAYS * 86400
	});
}

export async function getSessionUser(cookies: Cookies) {
	if (!db) return null;
	const token = cookies.get(COOKIE_NAME);
	if (!token) return null;
	const rows = await db
		.select({ session: sessions, user: adminUsers })
		.from(sessions)
		.innerJoin(adminUsers, eq(sessions.adminUserId, adminUsers.id))
		.where(and(eq(sessions.tokenHash, hashToken(token)), isNull(sessions.revokedAt), gt(sessions.expiresAt, nowSql())))
		.limit(1);
	const result = rows[0];
	if (!result || result.user.status !== 'active') return null;
	await db.update(sessions).set({ lastSeenAt: nowSql() }).where(eq(sessions.id, result.session.id));
	return result.user;
}

export async function revokeSession(cookies: Cookies) {
	if (db) {
		const token = cookies.get(COOKIE_NAME);
		if (token) await db.update(sessions).set({ revokedAt: nowSql() }).where(eq(sessions.tokenHash, hashToken(token)));
	}
	cookies.delete(COOKIE_NAME, { path: '/' });
}

export { COOKIE_NAME };
