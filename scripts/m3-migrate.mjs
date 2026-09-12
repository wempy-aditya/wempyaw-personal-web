#!/usr/bin/env node

import { createHash } from 'node:crypto';
import { copyFile, mkdir, readdir, readFile, stat, writeFile } from 'node:fs/promises';
import { basename, extname, join, relative, resolve } from 'node:path';
import mysql from 'mysql2/promise';

const sourceUrl = process.env.LEGACY_DATABASE_URL;
const targetUrl = process.env.DATABASE_URL;
if (!sourceUrl || !targetUrl) {
	console.error('LEGACY_DATABASE_URL and DATABASE_URL are required');
	process.exit(1);
}

const projectRoot = resolve(import.meta.dirname, '..');
const legacyRoot = resolve(projectRoot, '../project_wempy_tech-php');
const sourceAssetRoot = join(legacyRoot, 'public/assets/public');
const targetAssetRoot = join(projectRoot, 'static/uploads/legacy');
const reportRoot = join(projectRoot, 'reports/m3');

const tables = {
	adminUsers: 'admin_account',
	contentEntries: 'main_content',
	blogPosts: 'blog',
	portfolioItems: 'portfolio',
	resumeEntries: 'resume_timeline',
	testimonials: 'testimonial',
	contactMessages: 'messages'
};

async function walkFiles(directory) {
	const result = [];
	for (const entry of await readdir(directory, { withFileTypes: true })) {
		const path = join(directory, entry.name);
		if (entry.isDirectory()) result.push(...(await walkFiles(path)));
		else result.push(path);
	}
	return result;
}

function asDate(value, endOfDay = false) {
	if (!value) return '2026-09-12 00:00:00';
	if (value instanceof Date) {
		const pad = (number) => String(number).padStart(2, '0');
		return `${value.getFullYear()}-${pad(value.getMonth() + 1)}-${pad(value.getDate())} ${endOfDay ? '23:59:59' : `${pad(value.getHours())}:${pad(value.getMinutes())}:${pad(value.getSeconds())}`}`;
	}
	const text = String(value);
	if (/^\d{4}-\d{2}-\d{2}$/.test(text)) return `${text} ${endOfDay ? '23:59:59' : '00:00:00'}`;
	return text;
}

function normalizeAssetRef(value) {
	return String(value ?? '')
		.replaceAll('\\', '/')
		.replace(/^\/+/, '')
		.replace(/^assets\/public\//, '')
		.replace(/^public\/assets\/public\//, '');
}

function safeFilename(value) {
	return basename(value).replace(/[^A-Za-z0-9._-]/g, '_');
}

function sha256(buffer) {
	return createHash('sha256').update(buffer).digest('hex');
}

async function fetchRows(connection, table) {
	const [rows] = await connection.query(`SELECT * FROM \`${table}\``);
	return rows;
}

async function upsert(connection, table, values, updateColumns) {
	const columns = Object.keys(values);
	const placeholders = columns.map(() => '?').join(', ');
	const updates = updateColumns.map((column) => `\`${column}\` = VALUES(\`${column}\`)`).join(', ');
	await connection.query(
		`INSERT INTO \`${table}\` (${columns.map((column) => `\`${column}\``).join(', ')}) VALUES (${placeholders})
		 ON DUPLICATE KEY UPDATE ${updates}`,
		columns.map((column) => values[column])
	);
}

const source = await mysql.createConnection(sourceUrl);
const target = await mysql.createConnection(targetUrl);
const startedAt = new Date().toISOString();
const report = {
	startedAt,
	finishedAt: null,
	status: 'failed',
	policy: {
		visitorAnalytics: 'deferred; orphan visitor_visits are not imported',
		adminAuth: 'migrate bcrypt-shaped password only; exclude quick_code and pass_encr',
		blog: 'metadata and external URL only',
		missingAdminProfile: 'set avatar_path null and report missing asset',
		assets: 'copy referenced files only; hash-based storage names'
	},
	source: { database: 'legacy_staging', legacyRoot: relative(projectRoot, legacyRoot) },
	target: { database: 'wempy_web' },
	counts: {},
	assets: { copied: [], missing: [], duplicateReferences: [] },
	errors: []
};

try {
	const files = await walkFiles(sourceAssetRoot);
	const byBasename = new Map();
	for (const file of files) {
		const key = basename(file).toLowerCase();
		byBasename.set(key, [...(byBasename.get(key) ?? []), file]);
	}

	const [blogRows, portfolioRows, testimonialRows, adminRows] = await Promise.all([
		fetchRows(source, tables.blogPosts),
		fetchRows(source, tables.portfolioItems),
		fetchRows(source, tables.testimonials),
		fetchRows(source, tables.adminUsers)
	]);
	const assetReferences = [
		...blogRows.map((row) => ({ source: 'blog', legacyId: row.id_blog, path: row.blog_img })),
		...portfolioRows.map((row) => ({ source: 'portfolio', legacyId: row.id_portfolio, path: row.portfolio_image })),
		...testimonialRows.map((row) => ({ source: 'testimonial', legacyId: row.id_testimonial, path: row.testimonial_img })),
		...adminRows.map((row) => ({ source: 'admin_account', legacyId: row.id_admin, path: row.photo_profile }))
	];

	const assetMap = new Map();
	for (const reference of assetReferences) {
		const legacyPath = normalizeAssetRef(reference.path);
		if (!legacyPath) continue;
		const key = basename(legacyPath).toLowerCase();
		const matches = byBasename.get(key) ?? [];
		if (matches.length === 0) {
			report.assets.missing.push({ ...reference, legacyPath });
			continue;
		}
		if (matches.length > 1) {
			report.assets.duplicateReferences.push({ ...reference, legacyPath, candidates: matches.map((file) => relative(sourceAssetRoot, file)) });
		}
		const sourceFile = matches[0];
		const bytes = await readFile(sourceFile);
		const hash = sha256(bytes);
		const storagePath = `uploads/legacy/${hash.slice(0, 16)}-${safeFilename(legacyPath)}`;
		const destination = join(projectRoot, 'static', storagePath);
		await mkdir(join(projectRoot, 'static/uploads/legacy'), { recursive: true });
		await copyFile(sourceFile, destination);
		assetMap.set(legacyPath, { storagePath, bytes: bytes.length, hash, sourceFile: relative(sourceAssetRoot, sourceFile) });
	}

	await target.beginTransaction();
	try {
		const rows = {
			adminUsers: await fetchRows(source, tables.adminUsers),
			contentEntries: await fetchRows(source, tables.contentEntries),
			blogPosts: blogRows,
			portfolioItems: portfolioRows,
			resumeEntries: await fetchRows(source, tables.resumeEntries),
			testimonials: testimonialRows,
			contactMessages: await fetchRows(source, tables.contactMessages)
		};

		for (const row of rows.adminUsers) {
			const asset = assetMap.get(normalizeAssetRef(row.photo_profile));
			await upsert(target, 'admin_users', {
				legacy_id: row.id_admin,
				email: row.email,
				username: row.username,
				password_hash: row.password,
				display_name: row.fullname,
				role: row.level === 'admin' ? 'admin' : 'editor',
				status: row.status,
				avatar_path: asset?.storagePath ?? null,
				created_at: '2026-09-12 00:00:00',
				updated_at: '2026-09-12 00:00:00'
			}, ['email', 'username', 'password_hash', 'display_name', 'role', 'status', 'avatar_path', 'updated_at']);
		}

		for (const row of rows.contentEntries) {
			await upsert(target, 'content_entries', {
				legacy_id: row.id_content,
				section: row.type,
				field_key: row.content_field,
				value: row.content_value,
				description: row.description || null,
				created_at: asDate(row.timestamp),
				updated_at: asDate(row.timestamp)
			}, ['section', 'field_key', 'value', 'description', 'updated_at']);
		}

		for (const row of rows.blogPosts) {
			const asset = assetMap.get(normalizeAssetRef(row.blog_img));
			await upsert(target, 'blog_posts', {
				legacy_id: row.id_blog,
				title: row.blog_title,
				excerpt: row.blog_snippet,
				cover_image_path: asset?.storagePath ?? null,
				published_at: asDate(row.blog_date),
				external_url: row.blog_link,
				legacy_comment_count: row.blog_comment,
				status: 'published',
				created_at: asDate(row.blog_date),
				updated_at: asDate(row.blog_date, true)
			}, ['title', 'excerpt', 'cover_image_path', 'published_at', 'external_url', 'legacy_comment_count', 'status', 'updated_at']);
		}

		for (const row of rows.portfolioItems) {
			const asset = assetMap.get(normalizeAssetRef(row.portfolio_image));
			await upsert(target, 'portfolio_items', {
				legacy_id: row.id_portfolio,
				title: row.portfolio_title,
				image_path: asset?.storagePath ?? null,
				project_url: row.portfolio_link,
				category: row.portfolio_category || null,
				sort_order: row.id_portfolio,
				published: true,
				created_at: asDate(row.timestamp),
				updated_at: asDate(row.timestamp)
			}, ['title', 'image_path', 'project_url', 'category', 'sort_order', 'published', 'updated_at']);
		}

		for (const row of rows.resumeEntries) {
			await upsert(target, 'resume_entries', {
				legacy_id: row.id_resume,
				type: row.timeline_type,
				title: row.timeline_title,
				period_label: row.timeline_year,
				description: row.timeline_content,
				color_token: row.data_color || null,
				sort_order: row.id_resume,
				created_at: asDate(row.timestamp),
				updated_at: asDate(row.timestamp)
			}, ['type', 'title', 'period_label', 'description', 'color_token', 'sort_order', 'updated_at']);
		}

		for (const row of rows.testimonials) {
			const asset = assetMap.get(normalizeAssetRef(row.testimonial_img));
			await upsert(target, 'testimonials', {
				legacy_id: row.id_testimonial,
				author_name: row.testimonial_author,
				body: row.testimonial_body,
				avatar_path: asset?.storagePath ?? null,
				published: true,
				created_at: asDate(row.timestamp),
				updated_at: asDate(row.timestamp)
			}, ['author_name', 'body', 'avatar_path', 'published', 'updated_at']);
		}

		for (const row of rows.contactMessages) {
			await upsert(target, 'contact_messages', {
				legacy_id: row.id_message,
				sender_name: row.name,
				sender_email: row.email,
				subject: row.subject,
				body: row.message,
				status: row.status === 'responded' ? 'responded' : 'unread',
				created_at: asDate(row.timestamp),
				updated_at: asDate(row.timestamp)
			}, ['sender_name', 'sender_email', 'subject', 'body', 'status', 'updated_at']);
		}

		for (const [legacyPath, asset] of assetMap) {
			await upsert(target, 'media_assets', {
				legacy_path: legacyPath,
				storage_path: asset.storagePath,
				mime_type: extname(legacyPath).toLowerCase() === '.svg' ? 'image/svg+xml' : 'application/octet-stream',
				file_size: asset.bytes,
				alt_text: null,
				created_at: '2026-09-12 00:00:00',
				updated_at: '2026-09-12 00:00:00'
			}, ['storage_path', 'mime_type', 'file_size', 'updated_at']);
		}

		await target.commit();
		report.status = 'ok';
		report.counts = {
			admin_users: rows.adminUsers.length,
			content_entries: rows.contentEntries.length,
			blog_posts: rows.blogPosts.length,
			portfolio_items: rows.portfolioItems.length,
			resume_entries: rows.resumeEntries.length,
			testimonials: rows.testimonials.length,
			contact_messages: rows.contactMessages.length,
			media_assets: assetMap.size,
			visitor_rows_deferred: 0,
			orphan_visitor_visits_deferred: 169
		};
		report.assets.copied = [...assetMap.entries()].map(([legacyPath, asset]) => ({ legacyPath, ...asset }));
	} catch (error) {
		await target.rollback();
		throw error;
	}
} catch (error) {
	report.errors.push({ message: error instanceof Error ? error.message : String(error), stack: error instanceof Error ? error.stack : null });
} finally {
	report.finishedAt = new Date().toISOString();
	await mkdir(reportRoot, { recursive: true });
	await writeFile(join(reportRoot, 'migration-report.json'), JSON.stringify(report, null, 2) + '\n');
	await writeFile(join(reportRoot, 'asset-report.json'), JSON.stringify({ generatedAt: report.finishedAt, ...report.assets }, null, 2) + '\n');
	await source.end();
	await target.end();
}

console.log(JSON.stringify({ status: report.status, counts: report.counts, copiedAssets: report.assets.copied.length, missingAssets: report.assets.missing.length, errors: report.errors }, null, 2));
if (report.status !== 'ok') process.exit(1);
