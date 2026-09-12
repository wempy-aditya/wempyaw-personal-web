#!/usr/bin/env node

import { createHash } from 'node:crypto';
import { mkdir, readdir, stat, writeFile } from 'node:fs/promises';
import { basename, extname, join, relative, resolve } from 'node:path';
import mysql from 'mysql2/promise';

const databaseUrl = process.env.LEGACY_DATABASE_URL;
if (!databaseUrl) {
	console.error('LEGACY_DATABASE_URL is required');
	process.exit(1);
}

const projectRoot = resolve(import.meta.dirname, '..');
const legacyRoot = resolve(projectRoot, '../project_wempy_tech-php');
const assetRoot = join(legacyRoot, 'public/assets/public');
const reportRoot = join(projectRoot, 'reports/m2');

const tables = [
	'admin_account',
	'blog',
	'main_content',
	'messages',
	'notifications',
	'page_list',
	'portfolio',
	'resume_timeline',
	'short_note',
	'survei_statistika',
	'testimonial',
	'url_shortener',
	'visitor_feedback',
	'visitor_visits',
	'visitors'
];

async function walkFiles(directory) {
	const result = [];
	for (const entry of await readdir(directory, { withFileTypes: true })) {
		const path = join(directory, entry.name);
		if (entry.isDirectory()) result.push(...(await walkFiles(path)));
		else result.push(path);
	}
	return result;
}

function classifyHash(value) {
	if (!value) return 'empty';
	if (/^\$2[aby]\$\d{2}\$[./A-Za-z0-9]{53}$/.test(value)) return 'bcrypt';
	if (/^[a-f0-9]{32}$/i.test(value)) return 'md5-like';
	if (/^[a-f0-9]{40}$/i.test(value)) return 'sha1-like';
	if (/^[a-f0-9]{64}$/i.test(value)) return 'sha256-like';
	return 'unknown';
}

function safeRef(value) {
	return String(value ?? '')
		.replaceAll('\\', '/')
		.replace(/^\/+/, '')
		.replace(/^assets\/public\//, '')
		.replace(/^public\/assets\/public\//, '');
}

const connection = await mysql.createConnection(databaseUrl);
try {
	const [tableRows] = await connection.query(
		`SELECT TABLE_NAME, ENGINE, TABLE_COLLATION
		 FROM information_schema.TABLES
		 WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME IN (${tables.map(() => '?').join(',')})
		 ORDER BY TABLE_NAME`,
		tables
	);
	const counts = {};
	for (const table of tables) {
		const [[row]] = await connection.query(`SELECT COUNT(*) AS count FROM \`${table}\``);
		counts[table] = Number(row.count);
	}

	const [[duplicateContent]] = await connection.query(
		`SELECT COUNT(*) - COUNT(DISTINCT CONCAT(type, CHAR(0), content_field)) AS count FROM main_content`
	);
	const [[duplicateAdminEmail]] = await connection.query(
		`SELECT COUNT(*) - COUNT(DISTINCT email) AS count FROM admin_account`
	);
	const [[duplicateVisitorId]] = await connection.query(
		`SELECT COUNT(*) - COUNT(DISTINCT visitor_id) AS count FROM visitors`
	);
	const [[orphanVisits]] = await connection.query(
		`SELECT COUNT(*) AS count FROM visitor_visits vv
		 LEFT JOIN visitors v ON v.visitor_id = vv.visitor_id
		 WHERE v.visitor_id IS NULL`
	);
	const [[orphanFeedback]] = await connection.query(
		`SELECT COUNT(*) AS count FROM visitor_feedback vf
		 LEFT JOIN visitors v ON v.visitor_id = vf.visitor_id
		 WHERE v.visitor_id IS NULL`
	);
	const [[emptyContent]] = await connection.query(
		`SELECT COUNT(*) AS count FROM main_content WHERE TRIM(content_value) = ''`
	);
	const [[emptyPortfolioTitles]] = await connection.query(
		`SELECT COUNT(*) AS count FROM portfolio WHERE TRIM(portfolio_title) = ''`
	);
	const [[emptyBlogLinks]] = await connection.query(
		`SELECT COUNT(*) AS count FROM blog WHERE TRIM(blog_link) = ''`
	);
	const [[adminHash]] = await connection.query(
		`SELECT password, pass_encr FROM admin_account ORDER BY id_admin LIMIT 1`
	);
	const [[contentTypes]] = await connection.query(
		`SELECT COUNT(DISTINCT type) AS count FROM main_content`
	);
	const [contentGroups] = await connection.query(
		`SELECT type, COUNT(*) AS count FROM main_content GROUP BY type ORDER BY type`
	);
	const [portfolioCategories] = await connection.query(
		`SELECT portfolio_category AS category, COUNT(*) AS count FROM portfolio GROUP BY portfolio_category ORDER BY portfolio_category`
	);
	const [resumeTypes] = await connection.query(
		`SELECT timeline_type AS type, COUNT(*) AS count FROM resume_timeline GROUP BY timeline_type ORDER BY timeline_type`
	);

	const assetFiles = await walkFiles(assetRoot);
	let totalBytes = 0;
	const byExtension = {};
	const byBasename = new Map();
	for (const file of assetFiles) {
		const info = await stat(file);
		totalBytes += info.size;
		const extension = extname(file).toLowerCase() || '[none]';
		byExtension[extension] = (byExtension[extension] ?? 0) + 1;
		const name = basename(file).toLowerCase();
		byBasename.set(name, [...(byBasename.get(name) ?? []), relative(assetRoot, file)]);
	}

	const [assetRefs] = await connection.query(
		`SELECT 'blog' AS source, id_blog AS legacy_id, blog_img AS asset_path FROM blog
		 UNION ALL SELECT 'portfolio', id_portfolio, portfolio_image FROM portfolio
		 UNION ALL SELECT 'testimonial', id_testimonial, testimonial_img FROM testimonial
		 UNION ALL SELECT 'admin_account', id_admin, photo_profile FROM admin_account`
	);
	const assetNames = new Set(assetFiles.map((file) => basename(file).toLowerCase()));
	const references = assetRefs.map((row) => {
		const normalized = safeRef(row.asset_path);
		const name = basename(normalized).toLowerCase();
		return {
			source: row.source,
			legacyId: Number(row.legacy_id),
			path: normalized,
			foundByBasename: assetNames.has(name)
		};
	});

	const report = {
		generatedAt: new Date().toISOString(),
		source: {
			database: 'legacy_staging',
			legacyRoot: relative(projectRoot, legacyRoot),
			assetRoot: relative(projectRoot, assetRoot),
			tableCount: tables.length,
			tables: tableRows
		},
		rowCounts: counts,
		dataQuality: {
			duplicateMainContentKeys: Number(duplicateContent.count),
			duplicateAdminEmails: Number(duplicateAdminEmail.count),
			duplicateVisitorIds: Number(duplicateVisitorId.count),
			orphanVisitorVisits: Number(orphanVisits.count),
			orphanVisitorFeedback: Number(orphanFeedback.count),
			emptyContentValues: Number(emptyContent.count),
			emptyPortfolioTitles: Number(emptyPortfolioTitles.count),
			emptyBlogLinks: Number(emptyBlogLinks.count)
		},
		shape: {
			mainContentTypeCount: Number(contentTypes.count),
			mainContentTypes: contentGroups,
			portfolioCategories,
			resumeTypes,
			emptySurveyRows: counts.survei_statistika === 0
		},
		auth: {
			adminRows: counts.admin_account,
			passwordFormat: classifyHash(adminHash.password),
			passwordLength: String(adminHash.password ?? '').length,
			passEncrFormat: classifyHash(adminHash.pass_encr),
			passEncrLength: String(adminHash.pass_encr ?? '').length,
			secretValuesIncluded: false
		},
		assets: {
			fileCount: assetFiles.length,
			totalBytes,
			byExtension,
			duplicateBasenames: [...byBasename.entries()]
				.filter(([, files]) => files.length > 1)
				.map(([name, files]) => ({ name, files })),
			references,
			missingReferenceCount: references.filter((item) => !item.foundByBasename).length
		},
		migrationDecision: {
			encodingTarget: 'utf8mb4',
			legacyDumpReadOnly: true,
			visitorAnalyticsDeferred: true,
			urlShortenerDeferredToSeparateProject: true,
			passwordMigrationRequiresCutoverDecision: true
		}
	};

	await mkdir(reportRoot, { recursive: true });
	await writeFile(join(reportRoot, 'migration-report.json'), JSON.stringify(report, null, 2) + '\n');
	await writeFile(
		join(reportRoot, 'asset-report.json'),
		JSON.stringify({ generatedAt: report.generatedAt, ...report.assets }, null, 2) + '\n'
	);
	await writeFile(
		join(reportRoot, 'legacy-id-map.json'),
		JSON.stringify(
			{
				generatedAt: report.generatedAt,
				strategy: 'Map target legacy_id to source primary key during M3 migration; no target rows created in M2.',
				entities: {
					admin_users: 'admin_account.id_admin',
					content_entries: 'main_content.id_content',
					blog_posts: 'blog.id_blog',
					portfolio_items: 'portfolio.id_portfolio',
					resume_entries: 'resume_timeline.id_resume',
					testimonials: 'testimonial.id_testimonial',
					contact_messages: 'messages.id_message',
					media_assets: 'asset path/hash; generated during M3 copy'
				}
			},
			2
		) + '\n'
	);

	console.log(
		JSON.stringify(
			{
				status: 'ok',
				reports: relative(projectRoot, reportRoot),
				rowCounts: counts,
				orphanVisitorVisits: Number(orphanVisits.count),
				assetFileCount: assetFiles.length,
				missingAssetReferences: report.assets.missingReferenceCount
			},
			null,
			2
		)
	);
} finally {
	await connection.end();
}
