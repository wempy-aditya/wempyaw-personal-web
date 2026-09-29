import { marked } from 'marked';
import sanitizeHtml from 'sanitize-html';

marked.setOptions({ gfm: true, breaks: false });

const allowedTags = [
	'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
	'p', 'br', 'hr', 'blockquote',
	'ul', 'ol', 'li',
	'strong', 'em', 'del', 'code', 'pre',
	'a', 'img',
	'table', 'thead', 'tbody', 'tr', 'th', 'td',
	'span', 'div'
];

export function slugify(value: string): string {
	return value
		.toLowerCase()
		.normalize('NFKD')
		.replace(/[\u0300-\u036f]/g, '')
		.replace(/[^a-z0-9]+/g, '-')
		.replace(/^-+|-+$/g, '')
		.slice(0, 160);
}

export function estimateReadingMinutes(markdown: string): number {
	const words = markdown.trim().split(/\s+/).filter(Boolean).length;
	return Math.max(1, Math.round(words / 200));
}

export function normalizeTags(value: string | null | undefined): string | null {
	if (!value) return null;
	const tags = value
		.split(',')
		.map((tag) => tag.trim().toLowerCase())
		.filter(Boolean)
		.slice(0, 10);
	return tags.length ? tags.join(',') : null;
}

export function tagList(value: string | null | undefined): string[] {
	if (!value) return [];
	return value.split(',').map((tag) => tag.trim()).filter(Boolean);
}

/** Render trusted-authored markdown to sanitized HTML. Never returns raw user HTML. */
export function renderMarkdown(markdown: string | null | undefined): string {
	if (!markdown?.trim()) return '';
	const raw = marked.parse(markdown, { async: false }) as string;
	return sanitizeHtml(raw, {
		allowedTags,
		allowedAttributes: {
			a: ['href', 'title', 'target', 'rel'],
			img: ['src', 'alt', 'title', 'width', 'height', 'loading'],
			code: ['class'],
			th: ['align'],
			td: ['align']
		},
		allowedSchemes: ['http', 'https', 'mailto'],
		allowedSchemesByTag: { img: ['http', 'https'] },
		transformTags: {
			a: (tagName, attribs) => ({
				tagName,
				attribs: { ...attribs, rel: 'noopener noreferrer', ...(attribs.href?.startsWith('http') ? { target: '_blank' } : {}) }
			}),
			img: (tagName, attribs) => ({ tagName, attribs: { ...attribs, loading: 'lazy' } })
		}
	});
}
