const buckets = new Map<string, { count: number; resetAt: number }>();

export function allowRateLimit(key: string, limit: number, windowMs: number) {
	const now = Date.now();
	const current = buckets.get(key);
	if (!current || current.resetAt <= now) {
		buckets.set(key, { count: 1, resetAt: now + windowMs });
		return { allowed: true, retryAfter: 0 };
	}
	if (current.count >= limit) return { allowed: false, retryAfter: Math.ceil((current.resetAt - now) / 1000) };
	current.count += 1;
	return { allowed: true, retryAfter: 0 };
}

export function clientKey(request: Request, scope: string) {
	const forwarded = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim();
	return `${scope}:${forwarded || request.headers.get('user-agent') || 'unknown'}`;
}
