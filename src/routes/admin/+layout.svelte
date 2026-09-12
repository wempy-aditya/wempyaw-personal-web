<script lang="ts">
	import { page } from '$app/state';
	import { goto } from '$app/navigation';

	let { children } = $props();
	const nav = [
		{ href: '/admin', label: 'Dashboard', icon: '⌂' },
		{ href: '/admin/content', label: 'Content CMS', icon: '▤' },
		{ href: '/admin/blog', label: 'Blog Posts', icon: '✎' },
		{ href: '/admin/portfolio', label: 'Portfolio', icon: '◈' },
		{ href: '/admin/resume', label: 'Resume', icon: '▥' },
		{ href: '/admin/testimonials', label: 'Testimonials', icon: '★' },
		{ href: '/admin/messages', label: 'Messages', icon: '✉' },
		{ href: '/admin/account', label: 'Account', icon: '◉' },
		{ href: '/admin/settings', label: 'Settings', icon: '⚙' }
	];
	let open = $state(false);
	const isLogin = $derived(page.url.pathname === '/admin/login');
	async function logout() { await fetch('/api/auth/logout', { method: 'POST' }); goto('/admin/login'); }
</script>

{#if isLogin}
	{@render children()}
{:else}
	<div class="admin-shell">
		<aside class:open>
			<div class="brand"><span class="mark">W</span><div><strong>WEMPY<span>.TECH</span></strong><small>ADMIN CONSOLE</small></div></div>
			<nav aria-label="Admin navigation">
				{#each nav as item}<a class:active={page.url.pathname === item.href} href={item.href} onclick={() => open = false}><b>{item.icon}</b>{item.label}</a>{/each}
			</nav>
			<div class="side-foot"><a href="/" target="_blank">↗ View website</a><button onclick={logout}>↪ Sign out</button></div>
		</aside>
		<div class="workspace">
			<header><button class="menu" aria-label="Open menu" onclick={() => open = !open}>☰</button><div><span class="crumb">ADMIN /</span><strong>{nav.find((item) => item.href === page.url.pathname)?.label ?? 'Workspace'}</strong></div><a class="preview" href="/" target="_blank">Preview site ↗</a></header>
			<main>{@render children()}</main>
		</div>
		{#if open}<button class="scrim" aria-label="Close menu" onclick={() => open = false}></button>{/if}
	</div>
{/if}

<style>
	:global(*){box-sizing:border-box}:global(body){margin:0;background:#f4f7fb;color:#16243a;font-family:Inter,ui-sans-serif,system-ui,sans-serif}button,a{font:inherit}
	.admin-shell{min-height:100vh;display:flex}aside{width:248px;flex:none;display:flex;flex-direction:column;padding:24px 14px;background:#0e1930;color:#b9c8df;position:fixed;inset:0 auto 0 0;z-index:20}.brand{display:flex;align-items:center;gap:11px;padding:0 10px 30px;color:#fff}.mark{width:34px;height:34px;display:grid;place-items:center;border:1px solid #5277af;border-radius:9px;color:#9fc5ff;font-weight:850}.brand strong{display:block;font-size:14px;letter-spacing:.04em}.brand strong span{color:#77aaff}.brand small{display:block;margin-top:4px;color:#6980a4;font-size:9px;letter-spacing:.15em}nav{display:grid;gap:4px}nav a{display:flex;align-items:center;gap:12px;padding:11px 12px;border-radius:8px;color:#9eafc9;font-size:13px;text-decoration:none}nav a:hover,nav a.active{color:#fff;background:#1d3560}nav a.active{box-shadow:inset 3px 0 #80b0ff}nav b{width:18px;color:#7fa7df;text-align:center;font-size:17px}.side-foot{display:grid;gap:8px;margin-top:auto;padding:12px 10px;border-top:1px solid #243653}.side-foot a,.side-foot button{padding:8px 0;border:0;color:#8fa5c5;background:transparent;text-align:left;text-decoration:none;cursor:pointer;font-size:12px}.side-foot button{color:#e19aa3}.workspace{width:calc(100% - 248px);margin-left:248px}.workspace :global(.shell),.workspace :global(.app-shell){min-height:auto}.workspace :global(.shell > header),.workspace :global(.app-shell > .topbar){display:none}.workspace :global(.shell > main),.workspace :global(.app-shell > .main){width:100%;max-width:1380px;margin:0 auto;padding:38px 42px}.workspace :global(.shell > main > .heading),.workspace :global(.app-shell > .main > .heading){padding-top:0}header{height:72px;display:flex;align-items:center;gap:12px;padding:0 38px;border-bottom:1px solid #e1e8f1;background:#fff}header .crumb{display:block;color:#7990b1;font-size:10px;font-weight:800;letter-spacing:.16em}header strong{font-size:14px}.preview{margin-left:auto;color:#316cc2;font-size:12px;font-weight:750;text-decoration:none}.menu{display:none;border:0;background:transparent;font-size:20px}main{max-width:1380px;margin:auto;padding:38px 42px}.scrim{display:none}
	@media(max-width:800px){aside{transform:translateX(-100%);transition:transform .2s}aside.open{transform:translateX(0)}.workspace{width:100%;margin-left:0}header{padding:0 20px}.menu{display:block}main{padding:24px 18px}.scrim{display:block;position:fixed;inset:0;z-index:10;border:0;background:#07122799}}
</style>
