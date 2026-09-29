import { estimateReadingMinutes, normalizeTags, slugify } from '$lib/server/markdown';

export type BlogInput = {
	title: string;
	slug: string | null;
	excerpt: string;
	contentMd: string | null;
	tags: string | null;
	readingMinutes: number | null;
	status: 'draft' | 'published' | 'archived';
	coverImagePath: string | null;
	externalUrl: string | null;
	publishedAt: string | null;
};

export const nowSql = () => new Date().toISOString().slice(0, 23).replace('T', ' ');

/** Validate and normalize an admin blog payload. Returns null when invalid. */
export function blogPayload(input: unknown): BlogInput | null {
	if (!input || typeof input !== 'object') return null;
	const value = input as Record<string, unknown>;
	if (typeof value.title !== 'string' || !value.title.trim()) return null;
	if (typeof value.excerpt !== 'string' || !value.excerpt.trim()) return null;
	const status: 'draft' | 'published' | 'archived' =
		value.status === 'draft' || value.status === 'archived' ? value.status : 'published';
	const title = value.title.trim();
	const contentMd = typeof value.contentMd === 'string' && value.contentMd.trim() ? value.contentMd : null;
	const slugSource = typeof value.slug === 'string' && value.slug.trim() ? value.slug.trim() : title;
	const readingMinutes =
		typeof value.readingMinutes === 'number' && Number.isInteger(value.readingMinutes) && value.readingMinutes > 0
			? value.readingMinutes
			: contentMd
				? estimateReadingMinutes(contentMd)
				: null;
	const text = (input: unknown) => (typeof input === 'string' && input.trim() ? input.trim() : null);
	return {
		title,
		slug: slugify(slugSource) || null,
		excerpt: value.excerpt.trim(),
		contentMd,
		tags: normalizeTags(typeof value.tags === 'string' ? value.tags : null),
		readingMinutes,
		status,
		coverImagePath: text(value.coverImagePath),
		externalUrl: text(value.externalUrl),
		publishedAt: text(value.publishedAt)?.replace('T', ' ') ?? null
	};
}
