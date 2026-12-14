import {
	bigint,
	boolean,
	char,
	datetime,
	index,
	int,
	mysqlEnum,
	mysqlTable,
	text,
	unique,
	varchar
} from 'drizzle-orm/mysql-core';

const id = () => bigint('id', { mode: 'number', unsigned: true }).autoincrement().primaryKey();
const legacyId = () => int('legacy_id').unique();
const createdAt = () => datetime('created_at', { mode: 'string', fsp: 3 }).notNull();
const longtext = (name: string) => text(name);
const updatedAt = () => datetime('updated_at', { mode: 'string', fsp: 3 }).notNull();

export const adminUsers = mysqlTable(
	'admin_users',
	{
		id: id(),
		legacyId: legacyId(),
		email: varchar('email', { length: 255 }).notNull(),
		username: varchar('username', { length: 100 }).notNull(),
		passwordHash: varchar('password_hash', { length: 255 }).notNull(),
		displayName: varchar('display_name', { length: 255 }).notNull(),
		role: mysqlEnum('role', ['admin', 'editor']).notNull().default('admin'),
		status: mysqlEnum('status', ['active', 'inactive']).notNull().default('active'),
		avatarPath: varchar('avatar_path', { length: 500 }),
		createdAt: createdAt(),
		updatedAt: updatedAt()
	},
	(table) => [unique('admin_users_email_unique').on(table.email), unique('admin_users_username_unique').on(table.username)]
);

export const sessions = mysqlTable(
	'sessions',
	{
		id: id(),
		adminUserId: bigint('admin_user_id', { mode: 'number', unsigned: true })
			.notNull()
			.references(() => adminUsers.id, { onDelete: 'cascade', onUpdate: 'cascade' }),
		tokenHash: char('token_hash', { length: 64 }).notNull(),
		expiresAt: datetime('expires_at', { mode: 'string', fsp: 3 }).notNull(),
		revokedAt: datetime('revoked_at', { mode: 'string', fsp: 3 }),
		createdAt: createdAt(),
		lastSeenAt: datetime('last_seen_at', { mode: 'string', fsp: 3 }).notNull()
	},
	(table) => [
		unique('sessions_token_hash_unique').on(table.tokenHash),
		index('sessions_user_idx').on(table.adminUserId),
		index('sessions_expiry_idx').on(table.expiresAt)
	]
);

export const contentEntries = mysqlTable(
	'content_entries',
	{
		id: id(),
		legacyId: legacyId(),
		section: varchar('section', { length: 32 }).notNull(),
		fieldKey: varchar('field_key', { length: 100 }).notNull(),
		value: text('value').notNull(),
		description: varchar('description', { length: 255 }),
		createdAt: createdAt(),
		updatedAt: updatedAt()
	},
	(table) => [unique('content_section_field_unique').on(table.section, table.fieldKey)]
);

export const blogPosts = mysqlTable('blog_posts', {
	id: id(),
	legacyId: legacyId(),
	slug: varchar('slug', { length: 191 }),
	title: varchar('title', { length: 255 }).notNull(),
	excerpt: text('excerpt').notNull(),
	contentMd: longtext('content_md'),
	tags: varchar('tags', { length: 255 }),
	readingMinutes: int('reading_minutes'),
	coverImagePath: varchar('cover_image_path', { length: 500 }),
	publishedAt: datetime('published_at', { mode: 'string', fsp: 3 }),
	externalUrl: varchar('external_url', { length: 500 }),
	legacyCommentCount: int('legacy_comment_count', { unsigned: true }).notNull().default(0),
	status: mysqlEnum('status', ['draft', 'published', 'archived']).notNull().default('published'),
	createdAt: createdAt(),
	updatedAt: updatedAt()
});

export const portfolioItems = mysqlTable('portfolio_items', {
	id: id(),
	legacyId: legacyId(),
	title: varchar('title', { length: 255 }).notNull(),
	imagePath: varchar('image_path', { length: 500 }),
	projectUrl: varchar('project_url', { length: 500 }),
	category: varchar('category', { length: 100 }),
	sortOrder: int('sort_order').notNull().default(0),
	published: boolean('published').notNull().default(true),
	createdAt: createdAt(),
	updatedAt: updatedAt()
});

export const resumeEntries = mysqlTable('resume_entries', {
	id: id(),
	legacyId: legacyId(),
	type: mysqlEnum('type', ['education', 'experience']).notNull(),
	title: varchar('title', { length: 255 }).notNull(),
	periodLabel: varchar('period_label', { length: 100 }).notNull(),
	description: text('description').notNull(),
	colorToken: varchar('color_token', { length: 100 }),
	sortOrder: int('sort_order').notNull().default(0),
	createdAt: createdAt(),
	updatedAt: updatedAt()
});

export const testimonials = mysqlTable('testimonials', {
	id: id(),
	legacyId: legacyId(),
	authorName: varchar('author_name', { length: 255 }).notNull(),
	body: text('body').notNull(),
	avatarPath: varchar('avatar_path', { length: 500 }),
	published: boolean('published').notNull().default(true),
	createdAt: createdAt(),
	updatedAt: updatedAt()
});

export const contactMessages = mysqlTable(
	'contact_messages',
	{
		id: id(),
		legacyId: legacyId(),
		senderName: varchar('sender_name', { length: 255 }).notNull(),
		senderEmail: varchar('sender_email', { length: 320 }).notNull(),
		subject: varchar('subject', { length: 255 }).notNull(),
		body: text('body').notNull(),
		status: mysqlEnum('status', ['unread', 'responded', 'archived']).notNull().default('unread'),
		createdAt: createdAt(),
		updatedAt: updatedAt()
	},
	(table) => [index('contact_messages_status_idx').on(table.status), index('contact_messages_created_idx').on(table.createdAt)]
);

export const mediaAssets = mysqlTable('media_assets', {
	id: id(),
	legacyPath: varchar('legacy_path', { length: 500 }).unique(),
	storagePath: varchar('storage_path', { length: 500 }).notNull().unique(),
	mimeType: varchar('mime_type', { length: 100 }).notNull(),
	fileSize: bigint('file_size', { mode: 'number', unsigned: true }).notNull(),
	altText: varchar('alt_text', { length: 255 }),
	createdAt: createdAt(),
	updatedAt: updatedAt()
});

export const aiSettings = mysqlTable('ai_settings', {
	id: int('id').primaryKey(),
	apiUrl: varchar('api_url', { length: 500 }).notNull(),
	apiKeyEncrypted: text('api_key_encrypted').notNull(),
	model: varchar('model', { length: 191 }).notNull(),
	temperature: varchar('temperature', { length: 16 }).notNull().default('0.7'),
	instructions: text('instructions'),
	createdAt: datetime('created_at', { mode: 'string', fsp: 3 }).notNull(),
	updatedAt: datetime('updated_at', { mode: 'string', fsp: 3 }).notNull()
});

/**
 * Personal API tokens for non-browser clients (MCP servers, agents, scripts).
 *
 * The plaintext token is shown ONCE when created and never stored: only its
 * SHA-256 hash is kept, exactly like session tokens. A token can be revoked by
 * setting revokedAt, and `scope` reserves room to narrow a token later; for now
 * issued tokens are full admin-equivalent and inherit requireAdmin's user.
 */
export const apiTokens = mysqlTable(
	'api_tokens',
	{
		id: id(),
		adminUserId: bigint('admin_user_id', { mode: 'number', unsigned: true })
			.notNull()
			.references(() => adminUsers.id, { onDelete: 'cascade', onUpdate: 'cascade' }),
		name: varchar('name', { length: 120 }).notNull(),
		tokenPrefix: varchar('token_prefix', { length: 24 }).notNull(),
		tokenHash: char('token_hash', { length: 64 }).notNull(),
		scope: varchar('scope', { length: 255 }).notNull().default('admin:*'),
		lastUsedAt: datetime('last_used_at', { mode: 'string', fsp: 3 }),
		expiresAt: datetime('expires_at', { mode: 'string', fsp: 3 }),
		revokedAt: datetime('revoked_at', { mode: 'string', fsp: 3 }),
		createdAt: createdAt(),
		updatedAt: updatedAt()
	},
	(table) => [
		unique('api_tokens_hash_unique').on(table.tokenHash),
		index('api_tokens_user_idx').on(table.adminUserId),
		index('api_tokens_prefix_idx').on(table.tokenPrefix)
	]
);

export const schema = {
	adminUsers,
	sessions,
	contentEntries,
	blogPosts,
	portfolioItems,
	resumeEntries,
	testimonials,
	contactMessages,
	mediaAssets,
	aiSettings,
	apiTokens
};
