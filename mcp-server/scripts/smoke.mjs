/**
 * Uji MCP server lewat stdio: inisialisasi, list tools, panggil blog_list.
 * Bukan bagian dari produk — hanya verifikasi.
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
  const msg = { jsonrpc: '2.0', id, method, params };
  child.stdin.write(JSON.stringify(msg) + '\n');
  return new Promise((resolve) => pending.set(id, resolve));
}

child.stdout.on('data', (chunk) => {
  buffer += chunk.toString();
  let idx;
  while ((idx = buffer.indexOf('\n')) >= 0) {
    const line = buffer.slice(0, idx).trim();
    buffer = buffer.slice(idx + 1);
    if (!line) continue;
    try {
      const msg = JSON.parse(line);
      if (msg.id && pending.has(msg.id)) {
        pending.get(msg.id)(msg);
        pending.delete(msg.id);
      }
    } catch {}
  }
});

const timeout = setTimeout(() => { console.error('TIMEOUT'); child.kill(); process.exit(1); }, 20000);

try {
  const init = await send('initialize', {
    protocolVersion: '2024-11-05',
    capabilities: {},
    clientInfo: { name: 'test', version: '1.0' },
  });
  console.log('initialize:', init.result ? 'OK' : JSON.stringify(init.error));

  child.stdin.write(JSON.stringify({ jsonrpc: '2.0', method: 'notifications/initialized' }) + '\n');

  const list = await send('tools/list', {});
  const names = (list.result?.tools || []).map((t) => t.name);
  console.log(`tools: ${names.length}`);
  console.log('  ', names.join(', '));

  const call = await send('tools/call', {
    name: 'portfolio_list',
    arguments: {},
  });
  const text = call.result?.content?.[0]?.text || JSON.stringify(call.error || call.result);
  const parsed = JSON.parse(text);
  const count = Array.isArray(parsed.data) ? parsed.data.length : '?';
  console.log(`portfolio_list via MCP: ${call.result?.isError ? 'ERROR' : 'OK'} — ${count} item`);

  const blog = await send('tools/call', { name: 'blog_list', arguments: {} });
  const btext = blog.result?.content?.[0]?.text || '';
  const bparsed = JSON.parse(btext);
  const bcount = Array.isArray(bparsed.data) ? bparsed.data.length : '?';
  console.log(`blog_list via MCP: ${blog.result?.isError ? 'ERROR' : 'OK'} — ${bcount} post`);

  clearTimeout(timeout);
  child.kill();
  process.exit(0);
} catch (e) {
  clearTimeout(timeout);
  console.error('FAIL:', e.message);
  child.kill();
  process.exit(1);
}
