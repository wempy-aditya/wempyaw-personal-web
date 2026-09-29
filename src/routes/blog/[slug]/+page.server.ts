import { error } from '@sveltejs/kit';
import { and, desc, eq } from 'drizzle-orm';
import { db } from '$lib/server/db';
import { blogPosts } from '$lib/server/db/schema';
import { renderMarkdown, tagList } from '$lib/server/markdown';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ params }) => {
	if (!db) error(503, 'Database unavailable');
	const post = await db
		.select()
		.from(blogPosts)
		.where(and(eq(blogPosts.slug, params.slug), eq(blogPosts.status, 'published')))
		.limit(1);
	const row = post[0];
	if (!row) error(404, 'Artikel tidak ditemukan');

	const more = await db
		.select({ slug: blogPosts.slug, title: blogPosts.title, excerpt: blogPosts.excerpt, publishedAt: blogPosts.publishedAt })
		.from(blogPosts)
		.where(and(eq(blogPosts.status, 'published')))
		.orderBy(desc(blogPosts.publishedAt), desc(blogPosts.id))
		.limit(4);

	return {
		post: {
			title: row.title,
			excerpt: row.excerpt,
			html: renderMarkdown(row.contentMd),
			hasContent: Boolean(row.contentMd?.trim()),
			tags: tagList(row.tags),
			readingMinutes: row.readingMinutes,
			coverImagePath: row.coverImagePath,
			publishedAt: row.publishedAt,
			externalUrl: row.externalUrl
		},
		more: more.filter((item) => item.slug !== row.slug && item.slug).slice(0, 3)
	};
};
