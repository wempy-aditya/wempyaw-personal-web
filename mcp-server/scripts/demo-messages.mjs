/**
 * Demo pemanggilan tool MCP dari sisi agent: messages_list.
 * Menjalankan server sebagai subprocess stdio persis seperti Hermes melakukannya.
 */
import { spawn } from 'node:child_process';

const TOKEN = process.env.WEMPY_WEB_TOKEN;
const child = spawn('node', ['dist/index.js'], {
  cwd: new URL('.', import.meta.url).pathname.replace('/scripts/', '/'),
  env: { ...process.env, WEMPY_WEB_URL: 'http://127.0.0.1:3000', WEMPY_WEB_TOKEN: TOKEN },
  stdio: ['pipe', 'pipe', 'inherit'],
});

let buffer = '';
const pending = new Map();
function send(method, params) {
  const id = Math.floor(Math.random() * 1e9);
  child.stdin.write(JSON.stringify({ jsonrpc: '2.0', id, method, params }) + '\n');
  return new Promise((resolve) => pending.set(id, resolve));
}
child.stdout.on('data', (chunk) => {
  buffer += chunk.toString();
  let idx;
  while ((idx = buffer.indexOf('\n')) >= 0) {
    const line = buffer.slice(0, idx).trim();
    buffer = buffer.slice(idx + 1);
    if (!line) continue;
    try { const msg = JSON.parse(line); if (msg.id && pending.has(msg.id)) { pending.get(msg.id)(msg); pending.delete(msg.id); } } catch {}
  }
});

const timer = setTimeout(() => { console.error('TIMEOUT'); child.kill(); process.exit(1); }, 20000);

await send('initialize', { protocolVersion: '2024-11-05', capabilities: {}, clientInfo: { name: 'hermes-demo', version: '1.0' } });
child.stdin.write(JSON.stringify({ jsonrpc: '2.0', method: 'notifications/initialized' }) + '\n');

const res = await send('tools/call', { name: 'messages_list', arguments: {} });
clearTimeout(timer);
child.kill();

if (res.result?.isError) {
  console.log('TOOL ERROR:', res.result.content?.[0]?.text);
  process.exit(0);
}
const payload = JSON.parse(res.result.content[0].text);
const msgs = payload.data || [];
console.log(`messages_list via MCP: OK — ${msgs.length} pesan\n`);
const recent = [...msgs].reverse().slice(0, 5);
for (const m of recent) {
  console.log(`- [${m.status}] ${m.senderName} <${m.senderEmail}>`);
  console.log(`  subjek: ${m.subject}`);
  console.log(`  ${String(m.body).slice(0, 90).replace(/\n/g, ' ')}...`);
  console.log(`  ${m.createdAt}`);
}
