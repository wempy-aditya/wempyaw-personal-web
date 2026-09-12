<script lang="ts">
	import { goto } from '$app/navigation';
	let { data } = $props();
	let form = $state({ displayName: '', currentPassword: '', newPassword: '', confirmPassword: '' });
	let saving = $state(false); let notice = $state(''); let error = $state('');
	$effect(() => { form.displayName = data.data.displayName; });
	async function save(event: SubmitEvent) {
		event.preventDefault(); error = ''; notice = '';
		if (form.newPassword && form.newPassword !== form.confirmPassword) { error = 'Konfirmasi password tidak sama'; return; }
		saving = true;
		const response = await fetch('/api/admin/account', { method: 'PUT', headers: { 'content-type': 'application/json' }, body: JSON.stringify(form) });
		const result = await response.json().catch(() => ({})); saving = false;
		if (response.status === 401) return goto('/admin/login');
		if (!response.ok) { error = result.error ?? 'Gagal menyimpan'; return; }
		form.currentPassword = ''; form.newPassword = ''; form.confirmPassword = ''; notice = 'Account berhasil diperbarui';
	}
</script>
<svelte:head><title>Account Settings | Wempy.Tech</title></svelte:head>
<div class="page"><div class="heading"><div><p class="eyebrow">ACCOUNT</p><h1>Account settings</h1><p class="muted">Kelola identitas dan password admin.</p></div></div>{#if error}<div class="alert">{error}</div>{/if}{#if notice}<div class="notice">{notice}</div>{/if}<div class="grid"><section class="card"><div class="card-head"><span class="avatar">{data.data.displayName.slice(0,1).toUpperCase()}</span><div><h2>{data.data.displayName}</h2><p>{data.data.email} · {data.data.role}</p></div></div><form onsubmit={save}><label>Display name<input bind:value={form.displayName} required /></label><label>Username<input value={data.data.username} disabled /></label><label>Email<input value={data.data.email} disabled /></label><div class="actions"><button class="primary" disabled={saving}>{saving ? 'Menyimpan...' : 'Simpan profile'}</button></div></form></section><section class="card"><h2>Change password</h2><p class="muted">Password baru minimal 12 karakter.</p><form onsubmit={save}><label>Password lama<input type="password" bind:value={form.currentPassword} autocomplete="current-password" /></label><label>Password baru<input type="password" bind:value={form.newPassword} autocomplete="new-password" minlength="12" /></label><label>Konfirmasi password<input type="password" bind:value={form.confirmPassword} autocomplete="new-password" minlength="12" /></label><div class="actions"><button class="primary" disabled={saving || !form.newPassword}>{saving ? 'Menyimpan...' : 'Update password'}</button></div></form></section></div></div>
<style>:global(*){box-sizing:border-box}.page{padding:38px 42px;max-width:1100px}.heading{margin-bottom:28px}.eyebrow{margin:0 0 9px;color:#3975c8;font-size:10px;font-weight:850;letter-spacing:.16em}.heading h1{margin:0;font-size:36px;letter-spacing:-.05em}.muted{color:#71809a}.grid{display:grid;grid-template-columns:1.2fr .8fr;gap:20px}.card{padding:25px;border:1px solid #dfe6f0;border-radius:12px;background:#fff}.card-head{display:flex;align-items:center;gap:14px;padding-bottom:22px;margin-bottom:20px;border-bottom:1px solid #edf1f6}.avatar{width:48px;height:48px;display:grid;place-items:center;border-radius:14px;color:#fff;background:#2867c7;font-size:22px;font-weight:800}.card h2{margin:0;font-size:19px}.card-head p{margin:4px 0 0;color:#71809a;font-size:12px}.card>h2{margin-bottom:6px}form{display:grid;gap:13px}label{display:grid;gap:6px;color:#42536c;font-size:12px;font-weight:750}input{width:100%;padding:11px 12px;border:1px solid #cbd6e5;border-radius:8px;color:#182235;background:#fff;font:inherit}input:disabled{background:#f1f4f8;color:#8190a5}.actions{display:flex;justify-content:flex-end;margin-top:8px}.primary{border:0;border-radius:8px;padding:11px 15px;color:#fff;background:#2867c7;font-weight:750;cursor:pointer}.primary:disabled{opacity:.55}.alert,.notice{margin-bottom:18px;padding:12px 14px;border-radius:8px;font-size:13px}.alert{color:#9a2f3e;background:#fff0f1}.notice{color:#247248;background:#eaf8f0}@media(max-width:800px){.page{padding:24px 18px}.grid{grid-template-columns:1fr}}
</style>
