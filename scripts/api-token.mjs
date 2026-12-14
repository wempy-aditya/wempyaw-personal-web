/**
 * Buat atau cabut personal API token untuk akses MCP / agent.
 *
 * Token plaintext hanya dicetak SEKALI saat dibuat; hanya hash SHA-256 yang
 * disimpan. Simpan hasilnya ke tempat aman — tidak bisa ditampilkan lagi.
 *
 * Penggunaan:
 *   node scripts/api-token.mjs create --user wempy --name "mcp-local"
 *   node scripts/api-token.mjs list
 *   node scripts/api-token.mjs revoke --id 3
 */
import mysql from 'mysql2/promise';
import { createHash, randomBytes } from 'node:crypto';
import { readFileSync, writeFileSync, chmodSync, existsSync } from 'node:fs';
import { URL } from 'node:url';

const envText = readFileSync('.env', 'utf8');
const rawUrl = (envText.match(/DATABASE_URL="?([^"\n]+)"?/) || [])[1];
const u = new URL(rawUrl);
const conn = await mysql.createConnection({
	host: u.hostname,
	port: Number(u.port || 3306),
	user: decodeURIComponent(u.username),
	password: decodeURIComponent(u.password),
	database: decodeURIComponent(u.pathname.slice(1)),
});

const args = process.argv.slice(2);
const command = args[0];
const opt = (name) => {
	const i = args.indexOf(`--${name}`);
	return i >= 0 ? args[i + 1] : null;
};

const now = () => new Date().toISOString().slice(0, 23).replace('T', ' ');
const TOKEN_PREFIX = 'wst_';
const hashToken = (t) => createHash('sha256').update(t).digest('hex');

try {
	if (command === 'create') {
		const username = opt('user');
		const name = opt('name') || 'api-token';
		if (!username) {
			console.error('Butuh --user <username>');
			process.exit(1);
		}

		const [users] = await conn.execute(
			'SELECT id, username, email FROM admin_users WHERE username = ? OR email = ? LIMIT 1',
			[username, username]
		);
		if (!users.length) {
			console.error(`User "${username}" tidak ditemukan.`);
			process.exit(1);
		}
		const user = users[0];

		const secret = randomBytes(32).toString('base64url');
		const token = `${TOKEN_PREFIX}${secret}`;
		const tokenHash = hashToken(token);
		const prefix = token.slice(0, 12);
		const ts = now();

		await conn.execute(
			`INSERT INTO api_tokens
			   (admin_user_id, name, token_prefix, token_hash, scope, created_at, updated_at)
			 VALUES (?, ?, ?, ?, 'admin:*', ?, ?)`,
			[user.id, name, prefix, tokenHash, ts, ts]
		);

		console.log(`Token untuk ${user.username} <${user.email}> (${name}):\n`);
		console.log(token);
		console.log('\nSimpan sekarang — tidak bisa ditampilkan lagi.');

		// Simpan juga ke file lokal dengan izin ketat, seperti kredensial admin.
		const outPath = '/home/wempya/.config/wempy-tech-api-tokens';
		const line = `${new Date().toISOString()}\t${user.username}\t${name}\t${token}\n`;
		writeFileSync(outPath, line, { flag: 'a', mode: 0o600 });
		try { chmodSync(outPath, 0o600); } catch {}
		console.log(`\nDitambahkan ke ${outPath} (mode 0600).`);
	} else if (command === 'list') {
		const [rows] = await conn.execute(
			`SELECT t.id, t.name, t.token_prefix, t.scope, t.last_used_at,
			        t.revoked_at, t.created_at, a.username
			 FROM api_tokens t JOIN admin_users a ON a.id = t.admin_user_id
			 ORDER BY t.id`
		);
		if (!rows.length) {
			console.log('Belum ada token.');
		} else {
			console.log('ID  USER       NAME            PREFIX        DIBUAT         DIPAKAI        STATUS');
			for (const r of rows) {
				const status = r.revoked_at ? 'REVOKED' : 'active';
				console.log(
					`${String(r.id).padEnd(3)} ${r.username.padEnd(10)} ${r.name.padEnd(15)} ` +
					`${r.token_prefix.padEnd(13)} ${String(r.created_at).slice(0, 16).padEnd(15)} ` +
					`${String(r.last_used_at || '-').slice(0, 16).padEnd(15)} ${status}`
				);
			}
		}
	} else if (command === 'revoke') {
		const id = Number(opt('id'));
		if (!id) {
			console.error('Butuh --id <token id>');
			process.exit(1);
		}
		const [result] = await conn.execute(
			'UPDATE api_tokens SET revoked_at = ?, updated_at = ? WHERE id = ? AND revoked_at IS NULL',
			[now(), now(), id]
		);
		console.log(result.affectedRows ? `Token #${id} dicabut.` : `Token #${id} tidak ada atau sudah dicabut.`);
	} else {
		console.log('Penggunaan:');
		console.log('  node scripts/api-token.mjs create --user wempy --name "mcp-local"');
		console.log('  node scripts/api-token.mjs list');
		console.log('  node scripts/api-token.mjs revoke --id 3');
	}
} finally {
	await conn.end();
}
