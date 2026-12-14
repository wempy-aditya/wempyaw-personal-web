/**
 * Reset password untuk SEMUA akun admin di admin_users.
 *
 * Kenapa skrip ini ada: password yang tersimpan di file kredensial lama tidak
 * cocok dengan hash di DB setelah migrasi (m3-migrate menimpa hash dari data
 * lama). bcrypt satu arah, jadi satu-satunya jalan adalah menulis hash baru.
 *
 * Pola sama dengan create-wempy-admin.mjs: bcryptjs cost 12, password acak
 * 18 byte base64url, tulis ke file ~/.config dengan mode 0600.
 *
 * PENTING: ini mengubah kredensial, bukan data konten. Tabel blog/portfolio/
 * pesan tidak disentuh.
 */
import mysql from 'mysql2/promise';
import bcrypt from 'bcryptjs';
import { randomBytes } from 'node:crypto';
import { readFileSync, writeFileSync, chmodSync } from 'node:fs';
import { URL } from 'node:url';

const envText = readFileSync('.env', 'utf8');
const rawUrl = (envText.match(/DATABASE_URL="?([^"\n]+)"?/) || [])[1];
if (!rawUrl) throw new Error('DATABASE_URL tidak ditemukan di .env');

const url = new URL(rawUrl);
const config = {
  host: url.hostname,
  port: Number(url.port || 3306),
  user: decodeURIComponent(url.username),
  password: decodeURIComponent(url.password),
  database: decodeURIComponent(url.pathname.slice(1)),
};

const CRED_PATH = '/home/wempya/.config/wempy-tech-admin-credentials';

const conn = await mysql.createConnection(config);
try {
  const [users] = await conn.execute(
    'SELECT id, email, username FROM admin_users ORDER BY username'
  );

  if (!users.length) {
    console.error('Tidak ada akun admin di admin_users.');
    process.exitCode = 1;
  } else {
    const lines = [];
    const generated = [];

    for (const user of users) {
      const password = randomBytes(18).toString('base64url');
      const hash = await bcrypt.hash(password, 12);

      await conn.execute(
        'UPDATE admin_users SET password_hash = ?, updated_at = NOW(3) WHERE id = ?',
        [hash, user.id]
      );

      lines.push(
        `# ${user.username} <${user.email}>`,
        `username=${user.username}`,
        `email=${user.email}`,
        `password=${password}`,
        ''
      );
      generated.push({ username: user.username, email: user.email, password });
      console.log(`reset: ${user.username} <${user.email}>`);
    }

    // Tulis semua kredensial ke satu file, izin 0600 (hanya pemilik).
    writeFileSync(CRED_PATH, lines.join('\n'), { mode: 0o600 });
    chmodSync(CRED_PATH, 0o600);
    console.log(`\nKredensial tersimpan: ${CRED_PATH} (mode 0600)`);

    // Cetak ke stdout juga agar operator tidak perlu membuka file, tapi hanya
    // password yang baru dibuat (bukan hash).
    console.log('\n=== PASSWORD BARU ===');
    for (const g of generated) {
      console.log(`${g.username} (${g.email}): ${g.password}`);
    }
  }
} finally {
  await conn.end();
}
