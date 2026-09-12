import { asc, desc, eq } from 'drizzle-orm';
import { db } from '$lib/server/db';
import { blogPosts, contentEntries, portfolioItems, resumeEntries, testimonials } from '$lib/server/db/schema';
import type { ServerLoad } from '@sveltejs/kit';

export const load: ServerLoad = async () => {
	if (!db) return { content: {}, portfolio: [], blog: [], resume: [], testimonials: [] };
	const [contentRows, portfolio, blog, resume, testimonialRows] = await Promise.all([
		db.select().from(contentEntries).orderBy(asc(contentEntries.section), asc(contentEntries.fieldKey)),
		db.select().from(portfolioItems).where(eq(portfolioItems.published, true)).orderBy(asc(portfolioItems.sortOrder), asc(portfolioItems.id)),
		db.select().from(blogPosts).where(eq(blogPosts.status, 'published')).orderBy(desc(blogPosts.publishedAt), asc(blogPosts.id)),
		db.select().from(resumeEntries).orderBy(asc(resumeEntries.sortOrder), asc(resumeEntries.id)),
		db.select().from(testimonials).where(eq(testimonials.published, true)).orderBy(asc(testimonials.id))
	]);
	const content: Record<string, string> = {};
	for (const row of contentRows) content[`${row.section}.${row.fieldKey}`] = row.value;
	return { content, portfolio, blog, resume, testimonials: testimonialRows };
};
