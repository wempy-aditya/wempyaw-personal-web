<script lang="ts">
	import { goto } from '$app/navigation';

	let email = $state('');
	let password = $state('');
	let loading = $state(false);
	let error = $state('');

	async function submit(event: SubmitEvent) {
		event.preventDefault();
		error = '';
		loading = true;
		try {
			const response = await fetch('/api/auth/login', {
				method: 'POST',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify({ email, password })
			});
			const result = await response.json();
			if (!response.ok) throw new Error(result.error ?? 'Login gagal');
			await goto('/admin/content');
		} catch (cause) {
			error = cause instanceof Error ? cause.message : 'Login gagal';
		} finally {
			loading = false;
		}
	}
</script>

<svelte:head><title>Admin Login | Wempy.Tech</title></svelte:head>

<main class="auth-shell">
	<section class="auth-card" aria-labelledby="login-title">
		<div class="eyebrow">WEMPY.TECH ADMIN</div>
		<h1 id="login-title">Masuk ke dashboard</h1>
		<p class="muted">Kelola konten personal website dari satu tempat.</p>
		{#if error}<div class="alert" role="alert">{error}</div>{/if}
		<form onsubmit={submit}>
			<label for="email">Email</label>
			<input id="email" type="email" bind:value={email} autocomplete="username" required placeholder="admin@example.com" />
			<label for="password">Password</label>
			<input id="password" type="password" bind:value={password} autocomplete="current-password" required />
			<button class="primary" type="submit" disabled={loading}>{loading ? 'Memeriksa...' : 'Masuk'}</button>
		</form>
		<a class="back" href="/">Kembali ke website</a>
	</section>
</main>

<style>
	:global(*) { box-sizing: border-box; }
	:global(body) { margin: 0; font-family: Inter, ui-sans-serif, system-ui, sans-serif; color: #e8edf5; background: #0b1020; }
	.auth-shell { min-height: 100vh; display: grid; place-items: center; padding: 24px; background: radial-gradient(circle at 15% 10%, #24345b 0, transparent 38%), #0b1020; }
	.auth-card { width: min(100%, 420px); padding: 38px; background: rgba(20, 29, 52, .94); border: 1px solid #314263; border-radius: 18px; box-shadow: 0 24px 80px rgba(0,0,0,.35); }
	.eyebrow { color: #8bb8ff; font-size: 12px; font-weight: 800; letter-spacing: .16em; }
	h1 { margin: 12px 0 8px; font-size: 30px; }
	.muted { color: #aab6ca; margin: 0 0 28px; }
	form { display: grid; gap: 10px; }
	label { margin-top: 8px; color: #d8e1f0; font-size: 14px; font-weight: 650; }
	input { width: 100%; padding: 12px 13px; border: 1px solid #405274; border-radius: 9px; color: #f5f8ff; background: #101a30; font: inherit; }
	input:focus { outline: 2px solid #76aaff; outline-offset: 1px; }
	button { border: 0; border-radius: 9px; padding: 12px 15px; font: inherit; font-weight: 750; cursor: pointer; }
	button.primary { margin-top: 14px; color: #091326; background: #8bb8ff; }
	button:disabled { opacity: .6; cursor: wait; }
	.alert { margin: 16px 0; padding: 11px 13px; border: 1px solid #a5505d; border-radius: 8px; color: #ffd8dc; background: #3d1e2a; font-size: 14px; }
	.back { display: block; margin-top: 24px; color: #9fbbdf; font-size: 14px; text-align: center; }
</style>
