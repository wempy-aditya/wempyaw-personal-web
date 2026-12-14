<script lang="ts">
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();

	const methodColor: Record<string, string> = {
		GET: '#7fd1a8',
		POST: '#89c2ff',
		PUT: '#e3c07a',
		DELETE: '#ff9aa6',
	};
</script>

<svelte:head>
	<title>Dokumentasi REST API — Wempy.Tech</title>
</svelte:head>

<div class="docs">
	<p class="eyebrow">Developer</p>
	<h1>REST API Admin</h1>
	<p class="lead">
		Situs ini mengekspos API JSON untuk mengelola blog, portofolio, testimoni, resume, konten,
		pesan, dan pengaturan AI. Semua endpoint admin membutuhkan autentikasi — lewat cookie sesi
		browser atau token pribadi <code>Bearer</code>. Untuk akses dari AI agent, cara yang
		dianjurkan adalah <a class="inline" href="/docs/mcp">MCP server</a>.
	</p>

	<div class="cards">
		<div class="card">
			<strong>Base URL</strong>
			<span><code>https://wempyaw.com</code> atau lokal <code>http://127.0.0.1:3000</code></span>
		</div>
		<div class="card">
			<strong>Format</strong>
			<span>Request & response JSON. Body dikirim dengan <code>Content-Type: application/json</code>.</span>
		</div>
		<div class="card">
			<strong>Auth</strong>
			<span>Cookie <code>wempy_admin_session</code> atau header <code>Authorization: Bearer wst_...</code>.</span>
		</div>
	</div>

	<h2>Autentikasi dengan token</h2>
	<p>
		Token pribadi berbentuk <code>wst_...</code> dibuat dari mesin server dan hanya ditampilkan
		satu kali. Token setara akses admin penuh, jadi simpan dengan aman dan cabut segera jika
		bocor.
	</p>

	<pre><code># Contoh: daftar pesan masuk dengan bearer token
curl -H "Authorization: Bearer wst_xxx" \
     https://wempyaw.com/api/admin/messages

# Login dashboard (cookie)
curl -c cookies.txt -X POST https://wempyaw.com/api/auth/login \
     -H "Content-Type: application/json" \
     -d '&#123;"email":"aditya@wempy.tech","password":"..."&#125;'</code></pre>

	<div class="note warn">
		Token tidak pernah dikembalikan oleh API, dan API key LLM hanya ditampilkan sebagai
		<code>••••••••stored</code>. Jangan pernah menaruh token atau password di sisi klien publik
		atau meng-commit-nya ke repositori.
	</div>

	<h2>Daftar endpoint</h2>

	{#each data.apiGroups as group}
		<h3 id={group.group.toLowerCase().replace(/[^a-z]+/g, '-')}>{group.group}</h3>
		<table>
			<thead>
				<tr>
					<th style="width:80px">Method</th>
					<th style="width:260px">Path</th>
					<th>Keterangan</th>
				</tr>
			</thead>
			<tbody>
				{#each group.endpoints as ep}
					<tr>
						<td>
							<span class="method" style="color:{methodColor[ep.method]}">{ep.method}</span>
						</td>
						<td class="path">{ep.path}</td>
						<td class="desc">
							{ep.description}
							{#if ep.body}
								<div style="margin-top:6px"><span class="tag">body</span> <code style="white-space:normal">{ep.body}</code></div>
							{/if}
						</td>
					</tr>
				{/each}
			</tbody>
		</table>
	{/each}

	<h2>Kode status umum</h2>
	<table>
		<tbody>
			<tr><td class="path">200 / 201</td><td class="desc">Berhasil; untuk create, 201 menandakan data dibuat.</td></tr>
			<tr><td class="path">400</td><td class="desc">Payload tidak valid — field wajib kosong atau format salah.</td></tr>
			<tr><td class="path">401</td><td class="desc">Tidak ada sesi/token, atau token salah/kedaluwarsa/dicabut.</td></tr>
			<tr><td class="path">404</td><td class="desc">ID tidak ditemukan.</td></tr>
			<tr><td class="path">409</td><td class="desc">Konflik data, misalnya slug blog sudah dipakai.</td></tr>
			<tr><td class="path">429</td><td class="desc">Melebihi batas laju (terutama endpoint AI generate).</td></tr>
			<tr><td class="path">502</td><td class="desc">Hulu AI/LLM mengembalikan error saat generate artikel.</td></tr>
		</tbody>
	</table>

	<div class="note">
		Ingin mengelola situs dari AI agent tanpa menulis HTTP? Lihat
		<a class="inline" href="/docs/mcp">dokumentasi MCP server</a> — 28 tool siap pakai untuk
		Hermes, Claude Desktop, atau Cursor.
	</div>
</div>
