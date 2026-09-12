import mysql from 'mysql2/promise';
import bcrypt from 'bcryptjs';
import { URL } from 'node:url';

function readPassword() {
  return new Promise((resolve) => {
    const stdin = process.stdin;
    const wasRaw = stdin.isRaw;
    stdin.setRawMode?.(true); stdin.resume(); process.stdout.write('Password baru (hidden): ');
    let value = '';
    const onData = (chunk) => { for (const char of chunk.toString()) {
      if (char === '\u0003') { process.stdout.write('\nDibatalkan.\n'); process.exit(130); }
      if (char === '\r' || char === '\n') { stdin.setRawMode?.(wasRaw ?? false); stdin.pause(); stdin.off('data', onData); process.stdout.write('\n'); resolve(value); return; }
      if (char === '\u007f' || char === '\b') value = value.slice(0, -1); else if (char >= ' ') value += char;
    }};
    stdin.on('data', onData);
  });
}
const raw = process.env.DATABASE_URL; if (!raw) throw new Error('DATABASE_URL tidak tersedia');
const url = new URL(raw);
const connection = await mysql.createConnection({ host: url.hostname, port: Number(url.port || 3306), user: decodeURIComponent(url.username), password: decodeURIComponent(url.password), database: decodeURIComponent(url.pathname.slice(1)) });
try {
  const [existing] = await connection.execute('SELECT id FROM admin_users WHERE username = ? LIMIT 1', ['wempy']);
  if (existing.length) { console.error('Username wempy sudah ada; tidak membuat duplicate user.'); process.exitCode = 2; }
  else { const password = await readPassword(); if (password.length < 12) throw new Error('Password minimal 12 karakter'); const now = new Date().toISOString().slice(0, 23).replace('T', ' '); const hash = await bcrypt.hash(password, 12); await connection.execute('INSERT INTO admin_users (legacy_id, email, username, password_hash, display_name, role, status, avatar_path, created_at, updated_at) VALUES (NULL, ?, ?, ?, ?, ?, ?, NULL, ?, ?)', ['wempy@localhost', 'wempy', hash, 'Wempy', 'admin', 'active', now, now]); console.log('Admin user berhasil dibuat: username wempy.'); }
} finally { await connection.end(); }
