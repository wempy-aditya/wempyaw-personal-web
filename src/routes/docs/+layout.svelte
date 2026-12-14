<script lang="ts">
	import { page } from '$app/stores';

	let { children } = $props();
</script>

<svelte:head>
	<title>Dokumentasi API & MCP — Wempy.Tech</title>
	<meta name="description" content="Dokumentasi REST API admin dan MCP server untuk mengelola situs Wempy.Tech secara terprogram." />
</svelte:head>

<header class="nav">
	<a class="brand" href="/"><span class="brand-mark">W</span><span>WEMPY<span class="accent">.TECH</span></span></a>
	<nav aria-label="Docs navigation">
		<a href="/">Beranda</a>
		<a href="/docs/api" class:active={$page.url.pathname === '/docs/api'}>API</a>
		<a href="/docs/mcp" class:active={$page.url.pathname === '/docs/mcp'}>MCP</a>
	</nav>
</header>

<main class="wrap">
	{@render children()}
</main>

<footer>
	<a class="brand" href="/"><span class="brand-mark">W</span><span>WEMPY<span class="accent">.TECH</span></span></a>
	<span>Dokumentasi ini juga tersedia sebagai Markdown di repositori proyek.</span>
</footer>

<style>
	:global(*) { box-sizing: border-box; }
	:global(body) { margin: 0; color: #dce7f5; background: #0a1220; font-family: "Inter Tight", Inter, ui-sans-serif, system-ui, sans-serif; }
	:global(a) { color: inherit; }

	.nav { height: 76px; display: flex; align-items: center; justify-content: space-between; padding: 0 max(28px, calc((100vw - 1080px)/2)); border-bottom: 1px solid #22334c; background: #0a1220ee; position: sticky; top: 0; z-index: 5; backdrop-filter: blur(16px); }
	.brand { display: flex; align-items: center; gap: 10px; color: #f5f8fc; font-size: 16px; font-weight: 850; letter-spacing: .04em; text-decoration: none; }
	.brand-mark { width: 30px; height: 30px; display: grid; place-items: center; border: 1px solid #4e76a8; border-radius: 8px; color: #8cc2ff; font-size: 14px; }
	.accent { color: #72b5ff; }
	.nav nav { display: flex; align-items: center; gap: 26px; }
	.nav nav a { color: #91a5c0; font-size: 13px; text-decoration: none; }
	.nav nav a:hover, .nav nav a.active { color: #fff; }

	.wrap { width: min(1080px, calc(100% - 48px)); margin: 0 auto; padding: 64px 0 90px; }

	footer { width: min(1080px, calc(100% - 48px)); display: flex; align-items: center; justify-content: space-between; gap: 20px; margin: auto; padding: 28px 0; border-top: 1px solid #22334c; color: #7185a0; font-size: 12px; }
	footer .brand { font-size: 13px; }

	/* Gaya konten bersama untuk halaman docs anak. */
	:global(.eyebrow) { margin: 0 0 14px; color: #72b5ff; font-size: 11px; font-weight: 800; letter-spacing: .18em; text-transform: uppercase; }
	:global(.docs h1) { margin: 0 0 18px; color: #f5f8fc; font-size: clamp(34px, 5vw, 58px); line-height: 1; letter-spacing: -.05em; }
	:global(.docs .lead) { max-width: 720px; margin: 0 0 40px; color: #9db0c9; font-size: 17px; line-height: 1.6; }
	:global(.docs h2) { margin: 48px 0 18px; color: #eef4fc; font-size: 24px; letter-spacing: -.02em; }
	:global(.docs h3) { margin: 32px 0 12px; color: #cfe0f5; font-size: 16px; }
	:global(.docs code) { font-family: ui-monospace, "SF Mono", Menlo, Consolas, monospace; font-size: .88em; background: #13243b; border: 1px solid #223a5c; border-radius: 5px; padding: 1px 6px; color: #b9d8ff; }
	:global(.docs pre) { background: #0d1a2c; border: 1px solid #223a5c; border-radius: 10px; padding: 16px 18px; overflow-x: auto; margin: 14px 0; }
	:global(.docs pre code) { background: none; border: 0; padding: 0; color: #cfe0f5; font-size: 13px; line-height: 1.6; }
	:global(.docs a.inline) { color: #89c2ff; text-decoration: none; }
	:global(.docs a.inline:hover) { text-decoration: underline; }
	:global(.docs .cards) { display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 14px; margin: 22px 0; }
	:global(.docs .card) { border: 1px solid #263c5b; border-radius: 12px; padding: 18px; background: #101f34; }
	:global(.docs .card strong) { display: block; color: #eef4fc; font-size: 14px; margin-bottom: 6px; }
	:global(.docs .card span) { color: #8095b2; font-size: 13px; line-height: 1.5; }
	:global(.docs table) { width: 100%; border-collapse: collapse; margin: 14px 0 8px; font-size: 13px; }
	:global(.docs th), :global(.docs td) { text-align: left; padding: 11px 12px; border-bottom: 1px solid #1d3049; vertical-align: top; }
	:global(.docs th) { color: #7190b5; font-size: 10px; letter-spacing: .12em; text-transform: uppercase; font-weight: 700; }
	:global(.docs td.path) { font-family: ui-monospace, Menlo, Consolas, monospace; color: #cfe0f5; white-space: nowrap; }
	:global(.docs td.desc) { color: #93a8c4; line-height: 1.5; }
	:global(.docs .method) { display: inline-block; min-width: 52px; font-family: ui-monospace, monospace; font-size: 11px; font-weight: 800; }
	:global(.docs .tag) { display: inline-block; padding: 2px 8px; border-radius: 999px; border: 1px solid #2e4869; color: #89c2ff; font-size: 10px; letter-spacing: .05em; }
	:global(.docs .note) { border-left: 3px solid #456b9d; background: #101f34; padding: 14px 18px; border-radius: 0 10px 10px 0; color: #a8bfdc; font-size: 14px; line-height: 1.6; margin: 20px 0; }
	:global(.docs .warn) { border-left-color: #b98a4a; }
	:global(.docs .mcp-grid) { display: grid; grid-template-columns: repeat(auto-fill, minmax(300px, 1fr)); gap: 10px; margin: 18px 0; }
	:global(.docs .tool) { border: 1px solid #223a5c; border-radius: 10px; padding: 13px 15px; background: #0f1d31; }
	:global(.docs .tool code) { display: inline-block; margin-bottom: 6px; color: #89c2ff; font-weight: 700; }
	:global(.docs .tool p) { margin: 0; color: #8095b2; font-size: 12.5px; line-height: 1.5; }
</style>
