<script lang="ts">
	import { goto } from '$app/navigation';

	type Content = { id: number; section: string; fieldKey: string; value: string; description: string | null };
	let rows = $state<Content[]>([]);
	let loading = $state(true);
	let saving = $state(false);
	let error = $state('');
	let notice = $state('');
	let search = $state('');
	let drawer = $state(false);
	let editingId = $state<number | null>(null);
	let form = $state({ section: '', fieldKey: '', value: '', description: '' });

	const filtered = $derived(rows.filter((row) => `${row.section} ${row.fieldKey} ${row.value}`.toLowerCase().includes(search.toLowerCase())));

	async function load() {
		loading = true;
		error = '';
		const response = await fetch('/api/admin/content');
		if (response.status === 401) return goto('/admin/login');
		if (!response.ok) { error = 'Gagal memuat content'; loading = false; return; }
		rows = (await response.json()).data;
		loading = false;
	}

	function openCreate() {
		editingId = null;
		form = { section: '', fieldKey: '', value: '', description: '' };
		drawer = true;
		error = '';
	}

	function openEdit(row: Content) {
		editingId = row.id;
		form = { section: row.section, fieldKey: row.fieldKey, value: row.value, description: row.description ?? '' };
		drawer = true;
		error = '';
	}

	async function save(event: SubmitEvent) {
		event.preventDefault();
		saving = true;
		error = '';
		const method = editingId ? 'PUT' : 'POST';
		const url = editingId ? `/api/admin/content/${editingId}` : '/api/admin/content';
		const response = await fetch(url, { method, headers: { 'content-type': 'application/json' }, body: JSON.stringify(form) });
		const result = await response.json().catch(() => ({}));
		if (response.status === 401) return goto('/admin/login');
		if (!response.ok) { error = result.error ?? 'Gagal menyimpan'; saving = false; return; }
		drawer = false;
		notice = editingId ? 'Content diperbarui' : 'Content ditambahkan';
		saving = false;
		await load();
		setTimeout(() => (notice = ''), 3500);
	}

	async function remove(row: Content) {
		if (!confirm(`Hapus ${row.section}.${row.fieldKey}?`)) return;
		const response = await fetch(`/api/admin/content/${row.id}`, { method: 'DELETE' });
		if (response.status === 401) return goto('/admin/login');
		if (!response.ok) { error = 'Gagal menghapus content'; return; }
		notice = 'Content dihapus';
		await load();
		setTimeout(() => (notice = ''), 3500);
	}

	async function logout() {
		await fetch('/api/auth/logout', { method: 'POST' });
		await goto('/admin/login');
	}

	$effect(() => { load(); });
</script>

<svelte:head><title>Content Admin | Wempy.Tech</title></svelte:head>

<div class="app-shell">
	<header class="topbar"><div><strong>WEMPY.TECH</strong><span> / Admin</span></div><button class="logout" onclick={logout}>Keluar</button></header>
	<main class="main">
		<div class="heading"><div><p class="eyebrow">CONTENT MANAGEMENT</p><h1>Content entries</h1><p class="muted">Kelola key/value CMS hasil migrasi legacy.</p></div><button class="primary" onclick={openCreate}>Tambah content</button></div>
		{#if error}<div class="alert" role="alert">{error}</div>{/if}
		{#if notice}<div class="notice" role="status">{notice}</div>{/if}
		<section class="panel">
			<div class="toolbar"><input aria-label="Cari content" placeholder="Cari section, field, atau value..." bind:value={search} /><span>{filtered.length} entries</span></div>
			{#if loading}<p class="empty">Memuat content...</p>{:else if filtered.length === 0}<p class="empty">Tidak ada content.</p>{:else}
				<div class="table-wrap"><table><thead><tr><th>Section</th><th>Field key</th><th>Value</th><th>Updated</th><th></th></tr></thead><tbody>
				{#each filtered as row}
					<tr><td><span class="badge">{row.section}</span></td><td class="key">{row.fieldKey}</td><td class="value">{row.value}</td><td class="muted">#{row.id}</td><td class="actions"><button onclick={() => openEdit(row)}>Edit</button><button class="danger" onclick={() => remove(row)}>Hapus</button></td></tr>
				{/each}
				</tbody></table></div>
			{/if}
		</section>
	</main>
</div>

{#if drawer}
	<div class="backdrop" role="presentation" onclick={(event) => event.target === event.currentTarget && (drawer = false)}>
		<form class="drawer" onsubmit={save}>
			<div class="drawer-head"><div><p class="eyebrow">{editingId ? 'EDIT ENTRY' : 'NEW ENTRY'}</p><h2>{editingId ? 'Edit content' : 'Tambah content'}</h2></div><button type="button" class="close" aria-label="Tutup" onclick={() => (drawer = false)}>×</button></div>
			<label>Section<input name="section" bind:value={form.section} required /></label>
			<label>Field key<input name="fieldKey" bind:value={form.fieldKey} required /></label>
			<label>Value<textarea name="value" rows="8" bind:value={form.value} required></textarea></label>
			<label>Description<input name="description" bind:value={form.description} /></label>
			<div class="drawer-foot"><button type="button" class="secondary" onclick={() => (drawer = false)}>Batal</button><button class="primary" type="submit" disabled={saving}>{saving ? 'Menyimpan...' : 'Simpan'}</button></div>
		</form>
	</div>
{/if}

<style>
	:global(*) { box-sizing: border-box; }
	:global(body) { margin: 0; font-family: Inter, ui-sans-serif, system-ui, sans-serif; color: #182235; background: #f3f6fb; }
	.app-shell { min-height: 100vh; }
	.topbar { height: 64px; display: flex; align-items: center; justify-content: space-between; padding: 0 32px; color: #eef5ff; background: #101a30; }
	.topbar span { color: #8ea2c5; }
	.logout { color: #b8c8e2; border: 1px solid #3c5277; border-radius: 7px; padding: 8px 12px; background: transparent; cursor: pointer; }
	.main { width: min(1260px, calc(100% - 48px)); margin: 0 auto; padding: 46px 0; }
	.heading { display: flex; align-items: end; justify-content: space-between; gap: 20px; margin-bottom: 28px; }
	.eyebrow { margin: 0 0 8px; color: #426fb0; font-size: 12px; font-weight: 800; letter-spacing: .14em; }
	h1 { margin: 0; font-size: 34px; } h2 { margin: 0; font-size: 23px; }
	.muted { color: #718099; } .heading .muted { margin: 8px 0 0; }
	.primary, .secondary, .actions button { border: 0; border-radius: 8px; padding: 11px 15px; font: inherit; font-weight: 700; cursor: pointer; }
	.primary { color: #fff; background: #2867c7; } .secondary { color: #33445e; background: #e9eef6; }
	.panel { overflow: hidden; border: 1px solid #dce3ee; border-radius: 12px; background: #fff; box-shadow: 0 5px 18px rgba(28, 54, 90, .06); }
	.toolbar { display: flex; align-items: center; justify-content: space-between; gap: 16px; padding: 16px; border-bottom: 1px solid #e5eaf1; color: #718099; font-size: 14px; }
	.toolbar input { width: min(420px, 100%); }
	input, textarea { width: 100%; border: 1px solid #ccd6e5; border-radius: 7px; padding: 10px 11px; color: #182235; background: #fff; font: inherit; }
	input:focus, textarea:focus { outline: 2px solid #9ac0ff; border-color: #5389db; }
	table { width: 100%; border-collapse: collapse; } th, td { padding: 15px 16px; border-bottom: 1px solid #edf0f5; text-align: left; vertical-align: top; } th { color: #697991; font-size: 12px; text-transform: uppercase; letter-spacing: .06em; } tr:last-child td { border-bottom: 0; }
	.badge { display: inline-block; padding: 4px 8px; border: 1px solid #cbdcf4; border-radius: 99px; color: #2867a8; background: #f0f6ff; font-size: 12px; font-weight: 700; }
	.key { color: #40516c; font-family: ui-monospace, monospace; font-size: 13px; } .value { max-width: 550px; white-space: pre-wrap; overflow-wrap: anywhere; }
	.actions { white-space: nowrap; text-align: right; } .actions button { padding: 7px 10px; color: #2867c7; background: #edf4ff; font-size: 13px; } .actions .danger { margin-left: 6px; color: #b04452; background: #fff0f1; }
	.empty { padding: 48px; color: #718099; text-align: center; } .alert, .notice { margin-bottom: 16px; padding: 12px 14px; border-radius: 8px; } .alert { color: #a53d49; background: #fff0f1; border: 1px solid #f0c6ca; } .notice { color: #22744b; background: #ebf9f1; border: 1px solid #bde8cf; }
	.backdrop { position: fixed; inset: 0; display: flex; justify-content: end; background: rgba(11, 19, 35, .45); }
	.drawer { width: min(520px, 100%); height: 100%; display: flex; flex-direction: column; gap: 16px; padding: 28px; background: #fff; box-shadow: -12px 0 30px rgba(0,0,0,.15); } .drawer-head { display: flex; align-items: start; justify-content: space-between; margin-bottom: 6px; } .drawer label { display: grid; gap: 7px; color: #3b4b64; font-size: 13px; font-weight: 700; } .drawer textarea { resize: vertical; } .close { border: 0; color: #718099; background: transparent; font-size: 28px; cursor: pointer; } .drawer-foot { display: flex; justify-content: end; gap: 10px; margin-top: auto; }
	@media (max-width: 760px) { .topbar { padding: 0 18px; } .main { width: calc(100% - 28px); padding-top: 28px; } .heading { align-items: start; flex-direction: column; } .toolbar { align-items: stretch; flex-direction: column; } .toolbar input { width: 100%; } .table-wrap { overflow-x: auto; } table { min-width: 840px; } }
</style>
