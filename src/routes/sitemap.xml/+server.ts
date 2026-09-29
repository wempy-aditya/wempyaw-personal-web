import { text } from '@sveltejs/kit';
import { desc, eq } from 'drizzle-orm';
import { db } from '$lib/server/db';
import { blogPosts } from '$lib/server/db/schema';
import type { RequestHandler } from './$types';

const canonical = 'https://wempy.tech';
const staticPaths = ['/', '/#about', '/#resume', '/#portfolio', '/#contact'];

export const GET: RequestHandler = async () => {
	const slugs = db
		? (await db.select({ slug: blogPosts.slug }).from(blogPosts).where(eq(blogPosts.status, 'published')).orderBy(desc(blogPosts.publishedAt))).map((row) => row.slug)
		: [];
	const paths = [...staticPaths, '/blog', ...slugs.filter(Boolean).map((slug) => `/blog/${slug}`)];
	const body = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${paths.map((path) => `  <url><loc>${canonical}${path}</loc></url>`).join('\n')}
</urlset>`;
	return text(body, { headers: { 'content-type': 'application/xml; charset=utf-8', 'cache-control': 'public, max-age=3600' } });
};
