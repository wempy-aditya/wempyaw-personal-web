import { json } from '@sveltejs/kit';
import { sql } from 'drizzle-orm';
import { db } from '$lib/server/db';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async () => {
	const startedAt = Date.now();

	try {
		if (!db) throw new Error('DATABASE_URL is not set');
		await db.execute(sql`SELECT 1`);
		return json({
			status: 'ok',
			service: 'wempyaw-personal-web',
			database: 'ok',
			latencyMs: Date.now() - startedAt
		});
	} catch (error) {
		console.error('Health check database failure', error);
		return json(
			{
				status: 'degraded',
				service: 'wempyaw-personal-web',
				database: 'unavailable'
			},
			{ status: 503 }
		);
	}
};
