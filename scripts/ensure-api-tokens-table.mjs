/**
 * Membuat tabel api_tokens jika belum ada, tanpa drizzle-kit push.
 *
 * Kenapa DDL manual: drizzle-kit push butuh interaktif dan membandingkan seluruh
 * skema; di DB produksi yang sudah berisi data, migrasi satu tabel baru lebih
 * aman dan dapat diulang sebagai CREATE TABLE IF NOT EXISTS.
 *
 * Kolom mengikuti definisi Drizzle di src/lib/server/db/schema.ts.
 */
import mysql from 'mysql2/promise';
import { readFileSync } from 'node:fs';
import { URL } from 'node:url';

const envText = readFileSync('.env', 'utf8');
const rawUrl = (envText.match(/DATABASE_URL="?([^"\n]+)"?/) || [])[1];
if (!rawUrl) throw new Error('DATABASE_URL tidak ditemukan di .env');

const u = new URL(rawUrl);
const conn = await mysql.createConnection({
	host: u.hostname,
	port: Number(u.port || 3306),
	user: decodeURIComponent(u.username),
	password: decodeURIComponent(u.password),
	database: decodeURIComponent(u.pathname.slice(1)),
});

const DDL = `
CREATE TABLE IF NOT EXISTS api_tokens (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  admin_user_id BIGINT UNSIGNED NOT NULL,
  name VARCHAR(120) NOT NULL,
  token_prefix VARCHAR(24) NOT NULL,
  token_hash CHAR(64) NOT NULL,
  scope VARCHAR(255) NOT NULL DEFAULT 'admin:*',
  last_used_at DATETIME(3) NULL,
  expires_at DATETIME(3) NULL,
  revoked_at DATETIME(3) NULL,
  created_at DATETIME(3) NOT NULL,
  updated_at DATETIME(3) NOT NULL,
  UNIQUE KEY api_tokens_hash_unique (token_hash),
  KEY api_tokens_user_idx (admin_user_id),
  KEY api_tokens_prefix_idx (token_prefix),
  CONSTRAINT api_tokens_admin_fk FOREIGN KEY (admin_user_id)
    REFERENCES admin_users (id) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
`;

await conn.query(DDL);
const [rows] = await conn.query("SHOW TABLES LIKE 'api_tokens'");
console.log(rows.length ? 'tabel api_tokens siap.' : 'GAGAL: tabel tidak muncul.');
await conn.end();
