<script lang="ts">
	type Post = {
		title: string;
		excerpt: string;
		html: string;
		hasContent: boolean;
		tags: string[];
		readingMinutes: number | null;
		coverImagePath: string | null;
		publishedAt: string | null;
		externalUrl: string | null;
	};
	type More = { slug: string | null; title: string; excerpt: string; publishedAt: string | null };
	let { data }: { data: { post: Post; more: More[] } } = $props();
	const date = (value: string | null) =>
		value ? new Date(value.replace(' ', 'T')).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }) : '';
	const image = (path: string | null) => (path ? (/^(https?:)?\/\//.test(path) ? path : `/${path}`) : '');
</script>

<svelte:head>
	<title>{data.post.title} | Wempy.Tech</title>
	<meta name="description" content={data.post.excerpt} />
</svelte:head>

<header id="top" class="nav">
	<a class="brand" href="/" aria-label="Wempy.Tech home"><span class="brand-mark">W</span><span>WEMPY<span class="accent">.TECH</span></span></a>
	<nav aria-label="Primary navigation">
		<a href="/#work">Work</a><a href="/#about">About</a><a href="/#resume">Resume</a><a href="/blog">Writing</a>
		<a href="/#contact" class="nav-cta">Let's talk</a>
	</nav>
</header>

<main>
	<article>
		<header class="head">
			<a class="back" href="/blog">← Semua artikel</a>
			<h1>{data.post.title}</h1>
			<div class="meta">
				<time datetime={data.post.publishedAt ?? ''}>{date(data.post.publishedAt) || 'Tanpa tanggal'}</time>
				{#if data.post.readingMinutes}· {data.post.readingMinutes} menit baca{/if}
			</div>
			{#if data.post.tags.length}
				<div class="chips">{#each data.post.tags as tag}<a href={`/blog?tag=${encodeURIComponent(tag)}`}>{tag}</a>{/each}</div>
			{/if}
		</header>

		{#if data.post.coverImagePath}
			<img class="cover" src={image(data.post.coverImagePath)} alt={data.post.title} />
		{/if}

		{#if data.post.hasContent}
			<div class="prose">{@html data.post.html}</div>
		{:else}
			<p class="fallback">{data.post.excerpt}</p>
			{#if data.post.externalUrl}
				<p class="fallback-note">Artikel lengkap dipublikasikan di luar situs ini.</p>
				<a class="button" href={data.post.externalUrl} target="_blank" rel="noreferrer">Baca artikel asli ↗</a>
			{/if}
		{/if}
	</article>

	{#if data.more.length}
		<aside class="more">
			<p class="eyebrow">BACAAN LAINNYA</p>
			<div class="more-grid">
				{#each data.more as item}
					<a href={`/blog/${item.slug}`}>
						<span>{date(item.publishedAt) || 'Artikel'}</span>
						<strong>{item.title}</strong>
						<p>{item.excerpt}</p>
					</a>
				{/each}
			</div>
		</aside>
	{/if}
</main>

<footer>
	<a class="brand" href="/">WEMPY<span class="accent">.TECH</span></a>
	<span>Built with care by Wempy Aditya</span>
	<a href="#top">Back to top ↑</a>
</footer>

<style>
	:global(*){box-sizing:border-box}
	:global(html){scroll-behavior:smooth}
	:global(body){margin:0;color:#dce7f5;background:#0a1220;font-family:"Inter Tight",Inter,ui-sans-serif,system-ui,sans-serif}
	a{color:inherit}
	.nav{height:76px;display:flex;align-items:center;justify-content:space-between;padding:0 max(28px,calc((100vw - 1120px)/2));border-bottom:1px solid #22334c;background:#0a1220ee;position:sticky;top:0;z-index:5;backdrop-filter:blur(16px)}
	.brand{display:flex;align-items:center;gap:10px;color:#f5f8fc;font-size:16px;font-weight:850;letter-spacing:.04em;text-decoration:none}
	.brand-mark{width:30px;height:30px;display:grid;place-items:center;border:1px solid #4e76a8;border-radius:8px;color:#8cc2ff;font-size:14px}
	.accent{color:#72b5ff}
	nav{display:flex;align-items:center;gap:24px}
	nav a{color:#91a5c0;font-size:12px;text-decoration:none}
	nav a:hover{color:#fff}
	.nav-cta{padding:9px 14px;border:1px solid #456b9d;border-radius:999px;color:#b9d8ff!important}
	main{width:min(760px,calc(100% - 56px));margin:auto;padding:66px 0 96px}
	.back{display:inline-block;margin-bottom:26px;color:#7f95b3;font-size:13px;text-decoration:none}
	.back:hover{color:#cfe4ff}
	h1{margin:0 0 18px;color:#f5f8fc;font-size:clamp(32px,5vw,52px);line-height:1.05;letter-spacing:-.05em}
	.meta{display:flex;flex-wrap:wrap;gap:8px;color:#6f829c;font-size:12px;margin-bottom:16px}
	.chips{display:flex;flex-wrap:wrap;gap:8px}
	.chips a{padding:4px 10px;border-radius:999px;color:#8fb6e6;background:#132139;font-size:11px;text-decoration:none}
	.cover{width:100%;aspect-ratio:16/9;object-fit:cover;border:1px solid #22334c;border-radius:14px;margin:32px 0 8px}
	.prose{margin-top:34px;color:#c3d3e8;font-size:17px;line-height:1.75}
	.prose :global(h1),.prose :global(h2),.prose :global(h3){color:#f2f7fd;line-height:1.25;letter-spacing:-.03em;margin:38px 0 14px}
	.prose :global(h2){font-size:28px}
	.prose :global(h3){font-size:21px}
	.prose :global(p){margin:0 0 19px}
	.prose :global(a){color:#8cc2ff;text-decoration:underline;text-underline-offset:3px}
	.prose :global(ul),.prose :global(ol){margin:0 0 19px;padding-left:24px}
	.prose :global(li){margin-bottom:8px}
	.prose :global(code){padding:2px 6px;border-radius:5px;background:#152539;color:#bcd8f5;font-family:ui-monospace,Menlo,Consolas,monospace;font-size:.9em}
	.prose :global(pre){overflow-x:auto;padding:18px;border:1px solid #1e2d44;border-radius:11px;background:#0b1524;margin:0 0 21px}
	.prose :global(pre code){padding:0;background:none;color:#cfe1f7}
	.prose :global(blockquote){margin:0 0 21px;padding:2px 0 2px 18px;border-left:2px solid #3f6796;color:#a5bad6}
	.prose :global(img){width:100%;border-radius:11px;border:1px solid #22334c}
	.prose :global(table){width:100%;border-collapse:collapse;margin:0 0 21px;font-size:15px}
	.prose :global(th),.prose :global(td){padding:10px 12px;border:1px solid #1e2d44;text-align:left}
	.prose :global(th){color:#e6f0fb;background:#101d30}
	.prose :global(hr){margin:32px 0;border:0;border-top:1px solid #1e2d44}
	.fallback{margin-top:32px;color:#b6c8e0;font-size:17px;line-height:1.7}
	.fallback-note{color:#7f95b3;font-size:14px}
	.button{display:inline-flex;align-items:center;padding:12px 18px;border:0;border-radius:999px;color:#07101d;background:#89c2ff;font-size:13px;font-weight:800;text-decoration:none}
	.more{margin-top:74px;padding-top:34px;border-top:1px solid #1c2b41}
	.eyebrow{margin:0 0 16px;color:#72b5ff;font-size:10px;font-weight:800;letter-spacing:.18em}
	.more-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:16px}
	.more-grid a{display:block;padding:18px;border:1px solid #22334c;border-radius:12px;text-decoration:none;transition:border-color .2s}
	.more-grid a:hover{border-color:#3f6796}
	.more-grid span{color:#6f829c;font-size:11px}
	.more-grid strong{display:block;margin:8px 0 7px;color:#eaf2fd;font-size:15px;line-height:1.35}
	.more-grid p{margin:0;color:#8fa3bd;font-size:13px;line-height:1.5}
	footer{display:flex;align-items:center;justify-content:space-between;gap:20px;width:min(1120px,calc(100% - 56px));margin:auto;padding:28px 0 40px;border-top:1px solid #1c2b41;color:#6f829c;font-size:13px}
	footer a{text-decoration:none}
	@media(max-width:820px){nav a:not(.nav-cta){display:none}.more-grid{grid-template-columns:1fr}}
	@media(max-width:560px){main{width:calc(100% - 36px);padding:50px 0 72px}footer{flex-direction:column;align-items:flex-start;gap:14px}.prose{font-size:16px}}
	@media(prefers-reduced-motion:reduce){:global(html){scroll-behavior:auto}}
</style>
