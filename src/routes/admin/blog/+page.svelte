<script lang="ts">
	import { goto } from '$app/navigation';
	type Blog = {
		id: number; title: string; slug: string | null; excerpt: string; contentMd: string | null;
		tags: string | null; readingMinutes: number | null; status: 'draft' | 'published' | 'archived';
		coverImagePath: string | null; externalUrl: string | null; publishedAt: string | null;
	};
	let rows = $state<Blog[]>([]);
	let loading = $state(true);
	let saving = $state(false);
	let error = $state('');
	let notice = $state('');
	let search = $state('');
	let drawer = $state(false);
	let editingId = $state<number | null>(null);
	let form = $state({ title: '', slug: '', excerpt: '', contentMd: '', tags: '', status: 'published' as Blog['status'], coverImagePath: '', externalUrl: '', publishedAt: '' });
	let topic = $state('');
	let extra = $state('');
	let tone = $state('teknis');
	let generating = $state(false);
	let generateError = $state('');
	const filtered = $derived(rows.filter((row) => `${row.title} ${row.excerpt} ${row.status} ${row.tags ?? ''}`.toLowerCase().includes(search.toLowerCase())));
	const preview = $derived(form.contentMd.trim().split(/\s+/).filter(Boolean).length);
	const minutes = $derived(Math.max(1, Math.round(preview / 200)));

	async function load() {
		loading = true;
		const response = await fetch('/api/admin/blog');
		if (response.status === 401) return goto('/admin/login');
		if (!response.ok) { error = 'Gagal memuat blog'; loading = false; return; }
		rows = (await response.json()).data; loading = false;
	}
	function openCreate() { editingId = null; form = { title: '', slug: '', excerpt: '', contentMd: '', tags: '', status: 'published', coverImagePath: '', externalUrl: '', publishedAt: '' }; drawer = true; error = ''; }
	function openEdit(row: Blog) {
		editingId = row.id;
		form = {
			title: row.title, slug: row.slug ?? '', excerpt: row.excerpt, contentMd: row.contentMd ?? '',
			tags: row.tags ?? '', status: row.status, coverImagePath: row.coverImagePath ?? '',
			externalUrl: row.externalUrl ?? '', publishedAt: row.publishedAt?.replace(' ', 'T').slice(0, 16) ?? ''
		};
		drawer = true; error = '';
	}
	async function save(event: SubmitEvent) {
		event.preventDefault(); saving = true; error = '';
		const url = editingId ? `/api/admin/blog/${editingId}` : '/api/admin/blog';
		const response = await fetch(url, { method: editingId ? 'PUT' : 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(form) });
		const result = await response.json().catch(() => ({}));
		if (response.status === 401) return goto('/admin/login');
		if (!response.ok) { error = result.error ?? 'Gagal menyimpan'; saving = false; return; }
		drawer = false; notice = editingId ? 'Blog diperbarui' : 'Blog ditambahkan'; saving = false; await load(); setTimeout(() => (notice = ''), 3500);
	}
	async function remove(row: Blog) { if (!confirm(`Hapus ${row.title}?`)) return; const response = await fetch(`/api/admin/blog/${row.id}`, { method: 'DELETE' }); if (response.status === 401) return goto('/admin/login'); if (!response.ok) { error = 'Gagal menghapus blog'; return; } notice = 'Blog dihapus'; await load(); setTimeout(() => (notice = ''), 3500); }
	async function logout() { await fetch('/api/auth/logout', { method: 'POST' }); await goto('/admin/login'); }
	async function generate() {
		if (!topic.trim()) { generateError = 'Topic wajib diisi'; return; }
		generating = true; generateError = '';
		const response = await fetch('/api/admin/ai/generate', {
			method: 'POST', headers: { 'content-type': 'application/json' },
			body: JSON.stringify({ topic, extra, tone })
		});
		const result = await response.json().catch(() => ({}));
		if (response.status === 401) return goto('/admin/login');
		if (!response.ok) { generateError = result.error ?? 'Generate gagal'; generating = false; return; }
		form.title = result.data.title;
		form.slug = result.data.slug ?? '';
		form.excerpt = result.data.excerpt;
		form.contentMd = result.data.contentMd;
		form.tags = (result.data.tags ?? []).join(', ');
		generating = false;
	}
	$effect(() => { load(); });
</script>

<svelte:head><title>Blog Admin | Wempy.Tech</title></svelte:head>

<div class="shell">
	<header><strong>WEMPY.TECH</strong><span>/ Blog Admin</span><button onclick={logout}>Keluar</button></header>
	<main>
		<div class="heading">
			<div><p>BLOG MANAGEMENT</p><h1>Blog posts</h1><small>Tulis artikel lengkap dengan markdown, slug, dan tag.</small></div>
			<button class="primary" onclick={openCreate}>Tambah artikel</button>
		</div>
		{#if error}<div class="alert">{error}</div>{/if}
		{#if notice}<div class="notice">{notice}</div>{/if}
		<section class="panel">
			<div class="toolbar"><input aria-label="Cari blog" placeholder="Cari judul, excerpt, tag, status..." bind:value={search} /><span>{filtered.length} posts</span></div>
			{#if loading}
				<p class="empty">Memuat blog...</p>
			{:else if !filtered.length}
				<p class="empty">Tidak ada blog.</p>
			{:else}
				<div class="table-wrap">
					<table>
						<thead><tr><th>Title</th><th>Status</th><th>Slug</th><th>Content</th><th>Published</th><th></th></tr></thead>
						<tbody>
							{#each filtered as row}
								<tr>
									<td><strong>{row.title}</strong><small>{row.excerpt}</small>{#if row.tags}<small class="tags">{row.tags}</small>{/if}</td>
									<td><span class:published={row.status === 'published'} class="status">{row.status}</span></td>
									<td class="slug">{row.slug ?? '-'}</td>
									<td>{row.contentMd ? `${row.readingMinutes ?? '?'} mnt` : 'external'}</td>
									<td>{row.publishedAt?.slice(0, 10) ?? '-'}</td>
									<td class="actions">
										{#if row.slug && row.contentMd}<a class="view" href={`/blog/${row.slug}`} target="_blank" rel="noreferrer">Lihat</a>{/if}
										<button onclick={() => openEdit(row)}>Edit</button>
										<button class="danger" onclick={() => remove(row)}>Hapus</button>
									</td>
								</tr>
							{/each}
						</tbody>
					</table>
				</div>
			{/if}
		</section>
	</main>
</div>

{#if drawer}
	<div class="backdrop" role="presentation" onclick={(event) => event.target === event.currentTarget && (drawer = false)}>
		<form class="drawer" onsubmit={save}>
			<div class="drawer-head">
				<div><p>{editingId ? 'EDIT POST' : 'NEW POST'}</p><h2>{editingId ? 'Edit artikel' : 'Tulis artikel'}</h2></div>
				<button type="button" class="close" aria-label="Tutup" onclick={() => (drawer = false)}>×</button>
			</div>
			<section class="ai">
				<p class="ai-title">Generate dengan AI</p>
				<label>Topic<input bind:value={topic} placeholder="Contoh: cara optimasi query MySQL di SvelteKit" /></label>
				<div class="pair">
					<label>Tone<select bind:value={tone}><option value="teknis">Teknis</option><option value="santai">Santai</option><option value="tutorial">Tutorial</option><option value="opini">Opini</option><option value="deep-dive">Deep dive</option></select></label>
				</div>
				<label>Tambahan arahan (opsional)<textarea rows="3" bind:value={extra} placeholder="Contoh: sertakan contoh kode, hindari jargon, target pembaca backend."></textarea></label>
				{#if generateError}<p class="ai-error">{generateError}</p>{/if}
				<button type="button" class="ai-button" disabled={generating} onclick={generate}>{generating ? 'Generating...' : 'Generate artikel'}</button>
				<p class="ai-hint">Judul, excerpt, konten, dan tag terisi otomatis. Edit dulu sebelum disimpan.</p>
			</section>
			<label>Title<input bind:value={form.title} required /></label>
			<label>Slug<input bind:value={form.slug} placeholder="otomatis dari judul" /></label>
			<label>Excerpt<textarea rows="3" bind:value={form.excerpt} required placeholder="Ringkasan singkat untuk kartu artikel"></textarea></label>
			<label>Content (markdown)<textarea class="content" rows="16" bind:value={form.contentMd} placeholder="# Judul&#10;&#10;Tulis artikel dengan markdown.&#10;- list&#10;**bold** `code`"></textarea></label>
			<p class="hint">Perkiraan {minutes} menit baca · {preview} kata</p>
			<label>Tags<input bind:value={form.tags} placeholder="backend, data, ai" /></label>
			<label>Cover image<input bind:value={form.coverImagePath} placeholder="https://... atau uploads/nama.jpg" /></label>
			<label>Status<select bind:value={form.status}><option value="published">Published</option><option value="draft">Draft</option><option value="archived">Archived</option></select></label>
			<label>External URL<input type="url" bind:value={form.externalUrl} placeholder="untuk artikel di luar situs" /></label>
			<label>Published at<input type="datetime-local" bind:value={form.publishedAt} /></label>
			<div class="foot"><button type="button" class="secondary" onclick={() => (drawer = false)}>Batal</button><button class="primary" disabled={saving}>{saving ? 'Menyimpan...' : 'Simpan'}</button></div>
		</form>
	</div>
{/if}

<style>
	:global(*){box-sizing:border-box}
	:global(body){margin:0;background:#f3f6fb;color:#182235;font-family:Inter,ui-sans-serif,system-ui,sans-serif}
	.shell{min-height:100vh}
	header{height:64px;display:flex;align-items:center;gap:5px;padding:0 32px;color:#eef5ff;background:#101a30}
	header span{color:#8ea2c5}
	header button{margin-left:auto;padding:8px 12px;border:1px solid #3c5277;border-radius:7px;color:#b8c8e2;background:transparent;cursor:pointer}
	main{width:min(1260px,calc(100% - 48px));margin:auto;padding:46px 0}
	.heading{display:flex;align-items:end;justify-content:space-between;gap:20px;margin-bottom:28px}
	.heading p,.drawer p{margin:0 0 8px;color:#426fb0;font-size:12px;font-weight:800;letter-spacing:.14em}
	.heading h1{margin:0;font-size:34px}
	.heading small{color:#718099}
	.primary,.secondary,.actions button{border:0;border-radius:8px;padding:11px 15px;font:inherit;font-weight:700;cursor:pointer}
	.primary{color:#fff;background:#2867c7}
	.secondary{color:#33445e;background:#e9eef6}
	.panel{overflow:hidden;border:1px solid #dce3ee;border-radius:12px;background:#fff;box-shadow:0 5px 18px #1c365a0f}
	.toolbar{display:flex;align-items:center;justify-content:space-between;gap:16px;padding:16px;border-bottom:1px solid #e5eaf1;color:#718099;font-size:14px}
	.toolbar input,input,textarea,select{border:1px solid #ccd6e5;border-radius:7px;padding:10px 11px;color:#182235;background:#fff;font:inherit}
	.toolbar input{width:min(420px,100%)}
	table{width:100%;border-collapse:collapse}
	th,td{padding:15px 16px;border-bottom:1px solid #edf0f5;text-align:left;vertical-align:top}
	th{color:#697991;font-size:12px;text-transform:uppercase;letter-spacing:.06em}
	td small{display:block;max-width:380px;margin-top:5px;color:#718099;line-height:1.4}
	td small.tags{margin-top:7px;color:#4a6b96;font-size:12px}
	.status{padding:4px 8px;border-radius:99px;color:#9e6a22;background:#fff5dc;font-size:12px;font-weight:700}
	.status.published{color:#22744b;background:#ebf9f1}
	.slug{max-width:180px;overflow-wrap:anywhere;color:#61738f;font-size:12px;font-family:ui-monospace,Menlo,monospace}
	.actions{white-space:nowrap;text-align:right}
	.actions button,.actions .view{padding:7px 10px;margin-left:5px;color:#2b4a72;background:#eef3fa;font-size:12px;font-weight:700;text-decoration:none;border-radius:6px;cursor:pointer}
	.actions .danger{color:#a13a3a;background:#fdeeee}
	.empty{padding:24px;color:#718099}
	.alert,.notice{margin-bottom:18px;padding:12px 15px;border-radius:9px;font-size:14px}
	.alert{border:1px solid #e0a5a5;color:#8a2f2f;background:#fdf0f0}
	.notice{border:1px solid #a9d5bd;color:#1f6b46;background:#effaf4}
	.backdrop{position:fixed;inset:0;z-index:10;display:grid;place-items:center;padding:20px;background:#0b122055}
	.drawer{width:min(100%,640px);max-height:92vh;overflow-y:auto;padding:26px;border-radius:14px;background:#fff;box-shadow:0 24px 70px #16294a33}
	.drawer-head{display:flex;align-items:start;justify-content:space-between;margin-bottom:18px}
	.drawer-head h2{margin:0;font-size:22px}
	.close{border:0;background:transparent;color:#7b8aa1;font-size:26px;line-height:1;cursor:pointer}
	.drawer label{display:block;margin-bottom:14px;color:#33445e;font-size:13px;font-weight:650}
	.drawer input,.drawer textarea,.drawer select{display:block;width:100%;margin-top:6px}
	.drawer textarea.content{font-family:ui-monospace,Menlo,Consolas,monospace;font-size:13px;line-height:1.6}
	.drawer .hint{margin:-6px 0 14px;color:#7b8aa1;font-size:12px}
	.foot{display:flex;justify-content:flex-end;gap:10px;margin-top:20px}
	.ai{margin-bottom:20px;padding:16px;border:1px solid #cfe1fb;border-radius:11px;background:#f5f9ff}
	.ai-title{margin:0 0 12px!important;color:#2c5fa8!important;font-size:11px!important;font-weight:800;letter-spacing:.14em}
	.ai .pair{display:grid;grid-template-columns:1fr;gap:12px}
	.ai-error{margin:0 0 10px!important;color:#a13a3a;font-size:12px}
	.ai-button{width:100%;padding:11px 15px;border:0;border-radius:8px;color:#fff;background:#2867c7;font:inherit;font-weight:750;cursor:pointer}
	.ai-button:disabled{opacity:.6;cursor:progress}
	.ai-hint{margin:9px 0 0!important;color:#7b8aa1;font-size:11px;letter-spacing:0}
</style>
