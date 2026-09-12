import mysql from 'mysql2/promise';
import bcrypt from 'bcryptjs';
import { URL } from 'node:url';
import { execFileSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { chmodSync, writeFileSync } from 'node:fs';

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
const container = process.env.MYSQL_CONTAINER || 'project_wempy_tech-sveltekit-db-1';
const raw = process.env.DATABASE_URL;
let config;
if (raw) {
  const url = new URL(raw);
  config = { host: url.hostname, port: Number(url.port || 3306), user: decodeURIComponent(url.username), password: decodeURIComponent(url.password), database: decodeURIComponent(url.pathname.slice(1)) };
} else {
  const envText = execFileSync('docker', ['inspect', container, '--format', '{{range .Config.Env}}{{println .}}{{end}}'], { encoding: 'utf8' });
  const values = Object.fromEntries(envText.trim().split('\n').filter(Boolean).map((line) => { const split = line.indexOf('='); return [line.slice(0, split), line.slice(split + 1)]; }));
  config = { host: '127.0.0.1', port: 3307, user: values.MYSQL_USER, password: values.MYSQL_PASSWORD, database: values.MYSQL_DATABASE };
  if (!config.user || !config.password || !config.database) throw new Error(`Credential DB tidak lengkap dari container ${container}`);
}
const connection = await mysql.createConnection(config);
try {
  const [existing] = await connection.execute('SELECT id FROM admin_users WHERE username = ? LIMIT 1', ['wempy']);
  if (existing.length) { console.error('Username wempy sudah ada; tidak membuat duplicate user.'); process.exitCode = 2; }
  else { const password = randomBytes(18).toString('base64url'); const now = new Date().toISOString().slice(0, 23).replace('T', ' '); const hash = await bcrypt.hash(password, 12); await connection.execute('INSERT INTO admin_users (legacy_id, email, username, password_hash, display_name, role, status, avatar_path, created_at, updated_at) VALUES (NULL, ?, ?, ?, ?, ?, ?, NULL, ?, ?)', ['wempy@localhost', 'wempy', hash, 'Wempy', 'admin', 'active', now, now]); const credentialPath = '/home/wempya/.config/wempy-tech-admin-credentials'; writeFileSync(credentialPath, `username=wempy\npassword=${password}\n`, { mode: 0o600 }); chmodSync(credentialPath, 0o600); console.log(`Admin user berhasil dibuat. Credential tersimpan lokal: ${credentialPath}`); }
} finally { await connection.end(); }
