<script lang="ts">
	import { goto } from '$app/navigation';
	import { onMount } from 'svelte';

	const sections = [
		{ key: 'home', label: 'Home section', description: 'Hero, headline, CTA, dan identitas utama.', fields: 'Hero title · subtitle · profile' },
		{ key: 'about', label: 'About section', description: 'Profil, bio, skill, dan gambar about.', fields: 'About title · description · image' },
		{ key: 'resume', label: 'Resume section', description: 'Timeline education dan experience.', fields: 'Education · experience' },
		{ key: 'portfolio', label: 'Portfolio section', description: 'Label dan pengaturan tampilan karya.', fields: 'Section title · filters' },
		{ key: 'blog', label: 'Blog section', description: 'Judul dan intro external blog.', fields: 'Section title · description' },
		{ key: 'contact', label: 'Contact section', description: 'Kontak, email, dan social links.', fields: 'Email · address · social' }
	];
	function open(section: string) { goto(`/admin/content?section=${section}`); }

	let ai = $state({ configured: false, apiUrl: '', model: '', temperature: 0.7, instructions: '', apiKeyHint: '' });
	let apiKey = $state('');
	let loading = $state(true);
	let saving = $state(false);
	let error = $state('');
	let notice = $state('');
	let testing = $state(false);
	let testResult = $state('');

	onMount(async () => {
		const response = await fetch('/api/admin/ai/settings');
		if (response.status === 401) return goto('/admin/login');
		if (response.ok) {
			const { data } = await response.json();
			ai = {
				configured: Boolean(data.configured),
				apiUrl: data.apiUrl ?? '',
				model: data.model ?? '',
				temperature: data.temperature ?? 0.7,
				instructions: data.instructions ?? '',
				apiKeyHint: data.apiKeyHint ?? ''
			};
		}
		loading = false;
	});

	async function save(event: SubmitEvent) {
		event.preventDefault(); saving = true; error = ''; notice = '';
		const response = await fetch('/api/admin/ai/settings', {
			method: 'PUT',
			headers: { 'content-type': 'application/json' },
			body: JSON.stringify({ apiUrl: ai.apiUrl, apiKey, model: ai.model, temperature: ai.temperature, instructions: ai.instructions })
		});
		const result = await response.json().catch(() => ({}));
		if (!response.ok) { error = result.error ?? 'Gagal menyimpan konfigurasi AI'; saving = false; return; }
		ai = { configured: true, apiUrl: ai.apiUrl, model: ai.model, temperature: ai.temperature, instructions: ai.instructions, apiKeyHint: '••••••••stored' };
		apiKey = '';
		notice = 'Konfigurasi AI disimpan';
		saving = false;
		setTimeout(() => (notice = ''), 3500);
	}

	async function test() {
		testing = true; testResult = ''; error = '';
		const response = await fetch('/api/admin/ai/generate', {
			method: 'POST',
			headers: { 'content-type': 'application/json' },
			body: JSON.stringify({ topic: 'Tes konektivitas API LLM', tone: 'teknis' })
		});
		const result = await response.json().catch(() => ({}));
		if (response.ok) testResult = `Berhasil. Judul: ${result.data?.title ?? '-'}`;
		else error = result.error ?? 'Tes gagal';
		testing = false;
	}
</script>

<svelte:head><title>Settings | Wempy.Tech</title></svelte:head>

<div class="page">
	<div class="heading">
		<div><p class="eyebrow">SITE CONFIGURATION</p><h1>Settings</h1><p class="muted">Atur section publik dan mesin AI penulis artikel.</p></div>
		<a href="/admin/content" class="primary">Open all content →</a>
	</div>

	<section class="panel">
		<div class="panel-head">
			<div><h2>AI / LLM</h2><p class="muted">Dipakai untuk generate draft artikel di halaman Blog. API key dienkripsi (AES-256-GCM) di database dan tidak pernah dikirim ke browser.</p></div>
			<span class:on={ai.configured} class="badge">{ai.configured ? 'Configured' : 'Belum ada config'}</span>
		</div>
		{#if error}<div class="alert">{error}</div>{/if}
		{#if notice}<div class="notice">{notice}</div>{/if}
		{#if loading}
			<p class="muted pad">Memuat konfigurasi...</p>
		{:else}
			<form onsubmit={save}>
				<label>API URL (OpenAI-compatible base)<input bind:value={ai.apiUrl} placeholder="https://api.9router.wempyaw.com/v1" required /></label>
				<label>API key<input type="password" bind:value={apiKey} placeholder={ai.configured ? 'Kosongkan untuk memakai key yang tersimpan' : 'sk-...'} autocomplete="off" /></label>
				<div class="pair">
					<label>Model<input bind:value={ai.model} placeholder="gpt-4o-mini" required /></label>
					<label>Temperature<input type="number" step="0.1" min="0" max="2" bind:value={ai.temperature} /></label>
				</div>
				<label>House style (opsional)<textarea rows="4" bind:value={ai.instructions} placeholder="Contoh: gunakan Bahasa Indonesia casual, hindari jargon, sertakan contoh kode Python."></textarea></label>
				<div class="row">
					<button class="primary" disabled={saving}>{saving ? 'Menyimpan...' : 'Simpan konfigurasi'}</button>
					<button type="button" class="secondary" disabled={testing || !ai.configured} onclick={test}>{testing ? 'Menguji...' : 'Tes dengan 1 generate'}</button>
				</div>
				{#if testResult}<p class="test-ok">{testResult}</p>{/if}
			</form>
		{/if}
	</section>

	<div class="notice inline"><strong>Content-driven homepage.</strong> Semua perubahan section tersimpan ke CMS dan langsung dipakai public SSR setelah refresh.</div>
	<section class="settings-grid">
		{#each sections as section}
			<button class="setting" onclick={() => open(section.key)}>
				<span class="icon">{section.key === 'home' ? '⌂' : section.key === 'about' ? '◎' : section.key === 'resume' ? '▥' : section.key === 'portfolio' ? '◈' : section.key === 'blog' ? '✎' : '✉'}</span>
				<span><strong>{section.label}</strong><small>{section.description}</small><em>{section.fields}</em></span>
				<b>→</b>
			</button>
		{/each}
	</section>
</div>

<style>
	:global(*){box-sizing:border-box}
	.page{padding:38px 42px;max-width:1100px}
	.heading{display:flex;align-items:end;justify-content:space-between;gap:20px;margin-bottom:28px}
	.eyebrow{margin:0 0 9px;color:#3975c8;font-size:10px;font-weight:850;letter-spacing:.16em}
	.heading h1{margin:0;font-size:36px;letter-spacing:-.05em}
	.muted{color:#71809a}
	.primary,.secondary{padding:11px 15px;border:0;border-radius:8px;font:inherit;font-weight:750;cursor:pointer;text-decoration:none}
	.primary{color:#fff;background:#2867c7}
	.secondary{color:#33445e;background:#e6ecf5}
	.secondary:disabled,.primary:disabled{opacity:.55;cursor:not-allowed}
	.panel{margin-bottom:22px;border:1px solid #dfe6f0;border-radius:12px;background:#fff;box-shadow:0 5px 18px #1c365a0f}
	.panel-head{display:flex;align-items:start;justify-content:space-between;gap:18px;padding:22px 24px 0}
	.panel-head h2{margin:0 0 6px;font-size:20px;letter-spacing:-.03em}
	.panel-head .muted{max-width:640px;margin:0;font-size:13px;line-height:1.5}
	.badge{padding:5px 10px;border-radius:99px;color:#8a6a1f;background:#fff5dc;font-size:11px;font-weight:750;white-space:nowrap}
	.badge.on{color:#22744b;background:#ebf9f1}
	form{display:grid;gap:14px;padding:20px 24px 24px}
	label{display:block;color:#33445e;font-size:13px;font-weight:650}
	input,textarea{display:block;width:100%;margin-top:6px;padding:10px 11px;border:1px solid #ccd6e5;border-radius:7px;color:#182235;background:#fff;font:inherit}
	textarea{font-family:inherit;line-height:1.55}
	.pair{display:grid;grid-template-columns:2fr 1fr;gap:14px}
	.row{display:flex;flex-wrap:wrap;gap:10px;margin-top:4px}
	.alert,.notice{margin:16px 24px 0;padding:12px 15px;border-radius:9px;font-size:13px}
	.alert{border:1px solid #e0a5a5;color:#8a2f2f;background:#fdf0f0}
	.notice{border:1px solid #a9d5bd;color:#1f6b46;background:#effaf4}
	.notice.inline{margin:0 0 20px;border-color:#cfe1fb;color:#456281;background:#edf5ff}
	.notice.inline strong{color:#1e4f93}
	.pad{padding:20px 24px}
	.test-ok{margin:4px 0 0;color:#1f6b46;font-size:13px}
	.settings-grid{display:grid;grid-template-columns:repeat(2,1fr);gap:14px}
	.setting{display:flex;align-items:center;gap:14px;padding:19px;border:1px solid #dfe6f0;border-radius:11px;color:#172641;background:#fff;text-align:left;cursor:pointer}
	.setting:hover{border-color:#86afe5;box-shadow:0 8px 24px #1c365a12}
	.setting .icon{width:38px;height:38px;display:grid;place-items:center;border-radius:10px;color:#3975c8;background:#edf4ff;font-size:20px}
	.setting span:nth-child(2){flex:1}
	.setting strong,.setting small,.setting em{display:block}
	.setting strong{font-size:14px}
	.setting small{margin-top:4px;color:#71809a;font-size:12px}
	.setting em{margin-top:8px;color:#9aa8bb;font-size:10px;font-style:normal}
	.setting>b{color:#3975c8;font-size:18px}
	@media(max-width:700px){.page{padding:24px 18px}.heading{align-items:start;flex-direction:column}.settings-grid{grid-template-columns:1fr}.pair{grid-template-columns:1fr}}
</style>
