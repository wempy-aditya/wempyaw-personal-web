import { desc, eq } from 'drizzle-orm';
import { db } from '$lib/server/db';
import { blogPosts } from '$lib/server/db/schema';
import { renderMarkdown, tagList } from '$lib/server/markdown';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ url }) => {
	if (!db) return { posts: [], tags: [] };
	const tag = url.searchParams.get('tag')?.trim().toLowerCase() ?? '';
	const rows = await db
		.select()
		.from(blogPosts)
		.where(eq(blogPosts.status, 'published'))
		.orderBy(desc(blogPosts.publishedAt), desc(blogPosts.id));

	const withBody = rows.map((row) => ({
		id: row.id,
		slug: row.slug,
		title: row.title,
		excerpt: row.excerpt,
		tags: tagList(row.tags),
		readingMinutes: row.readingMinutes,
		coverImagePath: row.coverImagePath,
		externalUrl: row.externalUrl,
		publishedAt: row.publishedAt,
		hasContent: Boolean(row.contentMd?.trim())
	}));

	const allTags = [...new Set(withBody.flatMap((post) => post.tags))].sort();
	const posts = tag ? withBody.filter((post) => post.tags.includes(tag)) : withBody;
	return { posts, tags: allTags, activeTag: tag };
};
