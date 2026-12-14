<script lang="ts">
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();

	// Contoh konfigurasi disimpan sebagai string agar kurung kurawal JSON/YAML
	// tidak diperlakukan sebagai ekspresi Svelte di dalam markup.
	const hermesConfig = `mcp_servers:
  wempy-web:
    command: node
    args:
      - /path/to/mcp-server/dist/index.js
    env:
      WEMPY_WEB_URL: http://127.0.0.1:3000
      WEMPY_WEB_TOKEN: wst_...
    enabled: true`;

	const claudeConfig = `{
  "mcpServers": {
    "wempy-web": {
      "command": "node",
      "args": ["/path/to/mcp-server/dist/index.js"],
      "env": {
        "WEMPY_WEB_URL": "http://127.0.0.1:3000",
        "WEMPY_WEB_TOKEN": "wst_..."
      }
    }
  }
}`;

	const groups = $derived.by(() => {
		const map = new Map<string, Array<{ name: string; description: string }>>();
		for (const tool of data.mcpTools) {
			const list = map.get(tool.group) ?? [];
			list.push({ name: tool.name, description: tool.description });
			map.set(tool.group, list);
		}
		return [...map.entries()];
	});
</script>

<svelte:head>
	<title>Dokumentasi MCP Server — Wempy.Tech</title>
</svelte:head>

<div class="docs">
	<p class="eyebrow">Developer</p>
	<h1>MCP Server</h1>
	<p class="lead">
		Server Model Context Protocol (MCP) memungkinkan AI agent — Hermes, Claude Desktop, Cursor,
		atau klien MCP lain — mengelola situs ini melalui 28 tool yang aman dan terotentikasi. Agent
		tidak menyentuh database langsung; setiap aksi melewati REST API yang sama dengan dashboard,
		sehingga validasi, batas laju, dan aturan bisnis tetap berlaku.
	</p>

	<div class="cards">
		<div class="card">
			<strong>Transport</strong>
			<span>Standar MCP lewat <code>stdio</code>, dijalankan sebagai proses lokal.</span>
		</div>
		<div class="card">
			<strong>Auth</strong>
			<span>Personal token <code>wst_...</code> via environment <code>WEMPY_WEB_TOKEN</code>.</span>
		</div>
		<div class="card">
			<strong>Sumber</strong>
			<span>Direktori <code>mcp-server/</code> di repositori, TypeScript + MCP SDK.</span>
		</div>
	</div>

	<h2>Arsitektur</h2>
	<pre><code>AI agent (Hermes / Claude / Cursor)
        │  MCP over stdio
        ▼
mcp-server/dist/index.js
        │  HTTP + Authorization: Bearer wst_...
        ▼
/api/admin/*  (SvelteKit)
        │
        ▼
MySQL</code></pre>

	<h2>Persiapan token</h2>
	<p>Token dibuat di mesin server dan hanya ditampilkan sekali. Jalankan dari direktori proyek:</p>
	<pre><code>node scripts/api-token.mjs create --user wempy --name "mcp-local"
node scripts/api-token.mjs list
node scripts/api-token.mjs revoke --id 3</code></pre>

	<h2>Konfigurasi agent</h2>

	<h3>Hermes</h3>
	<p>Sudah terdaftar sebagai <code>wempy-web</code> di <code>~/.hermes/config.yaml</code>. Cek koneksi:</p>
	<pre><code>hermes mcp list
hermes mcp test wempy-web</code></pre>

	<p>Bentuk konfigurasi manual:</p>
	<pre><code>{hermesConfig}</code></pre>

	<div class="note warn">
		Untuk <code>hermes mcp add</code>, letakkan <code>--env KEY=VALUE</code> <strong>sebelum</strong>
		<code>--args ...</code>. Jika sesudah <code>--args</code>, variabel lingkungan salah masuk
		sebagai argumen proses dan koneksi gagal dengan "Connection closed".
	</div>

	<h3>Claude Desktop</h3>
	<pre><code>{claudeConfig}</code></pre>

	<h2>Daftar tool ({data.mcpTools.length})</h2>
	<p>Tool yang berakhiran <code>_delete</code> bersifat permanen; agent sebaiknya meminta konfirmasi pengguna sebelum memanggilnya.</p>

	{#each groups as [groupName, tools]}
		<h3>{groupName}</h3>
		<div class="mcp-grid">
			{#each tools as tool}
				<div class="tool">
					<code>{tool.name}</code>
					<p>{tool.description}</p>
				</div>
			{/each}
		</div>
	{/each}

	<h2>Keamanan</h2>
	<div class="note">
		<ul style="margin:6px 0 0; padding-left:18px; line-height:1.7">
			<li>Token setara admin penuh — simpan sebagai rahasia, jangan commit ke git.</li>
			<li>Token hanya disimpan sebagai hash SHA-256 di tabel <code>api_tokens</code> dan dapat dicabut kapan saja.</li>
			<li>Server MCP cukup berjalan lokal; tidak perlu diekspos ke internet.</li>
			<li>API key LLM tidak pernah dikembalikan oleh tool maupun endpoint settings.</li>
			<li>Setiap pemanggilan tetap melewati validasi, rate limit, dan pencatatan <code>last_used_at</code>.</li>
		</ul>
	</div>

	<p style="margin-top:34px">
		Lihat juga <a class="inline" href="/docs/api">dokumentasi REST API</a> untuk rincian endpoint
		yang mendasari tool-tool ini.
	</p>
</div>
