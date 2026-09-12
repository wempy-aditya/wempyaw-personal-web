import { count, desc, eq } from 'drizzle-orm';
import type { PageServerLoad } from './$types';
import { db } from '$lib/server/db';
import { requireAdmin } from '$lib/server/require-admin';
import { blogPosts, contactMessages, portfolioItems, resumeEntries, testimonials } from '$lib/server/db/schema';

export const load: PageServerLoad = async ({ cookies }) => {
	await requireAdmin(cookies);
	if (!db) return { counts: { portfolio: 0, blog: 0, resume: 0, testimonials: 0, messages: 0, unread: 0 }, recentMessages: [] };
	const [portfolio, blog, resume, testimonial, messages, unread, recentMessages] = await Promise.all([
		db.select({ value: count() }).from(portfolioItems),
		db.select({ value: count() }).from(blogPosts),
		db.select({ value: count() }).from(resumeEntries),
		db.select({ value: count() }).from(testimonials),
		db.select({ value: count() }).from(contactMessages),
		db.select({ value: count() }).from(contactMessages).where(eq(contactMessages.status, 'unread')),
		db.select({ id: contactMessages.id, senderName: contactMessages.senderName, subject: contactMessages.subject, status: contactMessages.status, createdAt: contactMessages.createdAt }).from(contactMessages).orderBy(desc(contactMessages.createdAt)).limit(5)
	]);
	return { counts: { portfolio: portfolio[0].value, blog: blog[0].value, resume: resume[0].value, testimonials: testimonial[0].value, messages: messages[0].value, unread: unread[0].value }, recentMessages };
};
