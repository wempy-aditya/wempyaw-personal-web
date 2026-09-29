import { describe, expect, it } from 'vitest';
import { estimateReadingMinutes, normalizeTags, renderMarkdown, slugify, tagList } from '$lib/server/markdown';

describe('slugify', () => {
	it('lowercases and hyphenates', () => {
		expect(slugify('Hello World Blog')).toBe('hello-world-blog');
	});
	it('strips accents and punctuation', () => {
		expect(slugify('Café & Résumé — 2026!')).toBe('cafe-resume-2026');
	});
	it('returns empty string for symbol-only input', () => {
		expect(slugify('!!!')).toBe('');
	});
});

describe('reading time', () => {
	it('returns at least one minute', () => {
		expect(estimateReadingMinutes('one two three')).toBe(1);
	});
	it('scales with word count', () => {
		expect(estimateReadingMinutes(Array.from({ length: 600 }, () => 'word').join(' '))).toBe(3);
	});
});

describe('tags', () => {
	it('normalizes to lowercase comma list', () => {
		expect(normalizeTags('Backend, AI ,  data ')).toBe('backend,ai,data');
	});
	it('returns null for empty input', () => {
		expect(normalizeTags('   ')).toBeNull();
	});
	it('splits into a list', () => {
		expect(tagList('a,b')).toEqual(['a', 'b']);
	});
});

describe('renderMarkdown', () => {
	it('renders headings and emphasis', () => {
		const html = renderMarkdown('# Title\n\nSome **bold** text.');
		expect(html).toContain('<h1>Title</h1>');
		expect(html).toContain('<strong>bold</strong>');
	});
	it('returns empty string for empty input', () => {
		expect(renderMarkdown('')).toBe('');
		expect(renderMarkdown(null)).toBe('');
	});
	it('strips script tags', () => {
		expect(renderMarkdown('<script>alert(1)</script>')).not.toContain('<script');
	});
	it('strips inline event handlers', () => {
		const html = renderMarkdown('<img src="x" onerror="alert(1)">');
		expect(html).not.toContain('onerror');
	});
	it('drops javascript: urls', () => {
		const html = renderMarkdown('[click](javascript:alert(1))');
		expect(html).not.toContain('javascript:');
	});
	it('adds rel and target to external links', () => {
		const html = renderMarkdown('[site](https://example.com)');
		expect(html).toContain('rel="noopener noreferrer"');
		expect(html).toContain('target="_blank"');
	});
	it('keeps relative internal links without target', () => {
		const html = renderMarkdown('[home](/blog)');
		expect(html).toContain('href="/blog"');
		expect(html).not.toContain('target="_blank"');
	});
	it('renders fenced code blocks', () => {
		const html = renderMarkdown('```\nconst a = 1;\n```');
		expect(html).toContain('<pre>');
		expect(html).toContain('<code>');
	});
	it('renders gfm tables', () => {
		const html = renderMarkdown('| a | b |\n| - | - |\n| 1 | 2 |');
		expect(html).toContain('<table>');
	});
});
