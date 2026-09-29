<script lang="ts">
	type Post = {
		id: number;
		slug: string | null;
		title: string;
		excerpt: string;
		tags: string[];
		readingMinutes: number | null;
		coverImagePath: string | null;
		externalUrl: string | null;
		publishedAt: string | null;
		hasContent: boolean;
	};
	let { data }: { data: { posts: Post[]; tags: string[]; activeTag: string } } = $props();
	const date = (value: string | null) =>
		value ? new Date(value.replace(' ', 'T')).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }) : '';
	const image = (path: string | null) => (path ? (/^(https?:)?\/\//.test(path) ? path : `/${path}`) : '');
	const href = (post: Post) => (post.slug && post.hasContent ? `/blog/${post.slug}` : post.externalUrl || '#');
	const external = (post: Post) => !post.slug || !post.hasContent;
</script>

<svelte:head>
	<title>Writing | Wempy.Tech</title>
	<meta name="description" content="Catatan teknis dari pekerjaan: backend, data, dan AI." />
</svelte:head>

<header id="top" class="nav">
	<a class="brand" href="/" aria-label="Wempy.Tech home"><span class="brand-mark">W</span><span>WEMPY<span class="accent">.TECH</span></span></a>
	<nav aria-label="Primary navigation">
		<a href="/#work">Work</a><a href="/#about">About</a><a href="/#resume">Resume</a><a href="/blog">Writing</a>
		<a href="/#contact" class="nav-cta">Let's talk</a>
	</nav>
</header>

<main>
	<section class="head">
		<p class="eyebrow">WRITING</p>
		<h1>Notes from the build.</h1>
		<p class="lead">Catatan teknis soal backend, data, dan AI — ditulis dari pekerjaan yang sedang dikerjakan.</p>
	</section>

	{#if data.tags.length}
		<nav class="tags" aria-label="Filter tag">
			<a class:active={!data.activeTag} href="/blog">Semua</a>
			{#each data.tags as tag}
				<a class:active={data.activeTag === tag} href={`/blog?tag=${encodeURIComponent(tag)}`}>{tag}</a>
			{/each}
		</nav>
	{/if}

	{#if data.posts.length === 0}
		<p class="empty">Belum ada artikel untuk tag ini.</p>
	{:else}
		<div class="grid">
			{#each data.posts as post, index}
				<article class="card">
					<a class="media" href={href(post)} target={external(post) ? '_blank' : undefined} rel={external(post) ? 'noreferrer' : undefined}>
						{#if post.coverImagePath}
							<img src={image(post.coverImagePath)} alt={post.title} loading={index < 2 ? 'eager' : 'lazy'} />
						{:else}
							<span class="missing">Cover belum ada</span>
						{/if}
					</a>
					<div class="body">
						<span class="meta">
							<time datetime={post.publishedAt ?? ''}>{date(post.publishedAt) || 'Tanpa tanggal'}</time>
							{#if post.readingMinutes}· {post.readingMinutes} menit baca{/if}
							{#if post.externalUrl}· artikel eksternal{/if}
						</span>
						<h2><a href={href(post)} target={external(post) ? '_blank' : undefined} rel={external(post) ? 'noreferrer' : undefined}>{post.title}</a></h2>
						<p>{post.excerpt}</p>
						{#if post.tags.length}
							<div class="chips">{#each post.tags as tag}<span>{tag}</span>{/each}</div>
						{/if}
					</div>
				</article>
			{/each}
		</div>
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
	main{width:min(1120px,calc(100% - 56px));margin:auto;padding:74px 0 96px}
	.head{max-width:720px;margin-bottom:34px}
	.eyebrow{margin:0 0 14px;color:#72b5ff;font-size:10px;font-weight:800;letter-spacing:.18em}
	h1{margin:0;color:#f5f8fc;font-size:clamp(38px,6vw,64px);line-height:1;letter-spacing:-.06em}
	.lead{margin:20px 0 0;color:#9db0c9;font-size:17px;line-height:1.6}
	.tags{display:flex;flex-wrap:wrap;gap:9px;margin-bottom:34px}
	.tags a{padding:7px 13px;border:1px solid #24354e;border-radius:999px;color:#93a8c5;font-size:12px;text-decoration:none;transition:border-color .2s,color .2s}
	.tags a:hover{border-color:#3f6796;color:#d6e6fb}
	.tags a.active{border-color:#72b5ff;color:#cfe4ff;background:#152a45}
	.empty{padding:40px 0;color:#7d90ab}
	.grid{display:grid;grid-template-columns:repeat(2,1fr);gap:22px}
	.card{overflow:hidden;border:1px solid #22334c;border-radius:14px;background:#0d1626;transition:border-color .2s,transform .2s}
	.card:hover{border-color:#2f4a6d;transform:translateY(-2px)}
	.media{display:block;aspect-ratio:16/9;background:#101c2f;border-bottom:1px solid #1e2d44}
	.media img{width:100%;height:100%;object-fit:cover;display:block}
	.missing{display:grid;place-items:center;height:100%;color:#61748f;font-size:12px}
	.body{padding:20px 22px 24px}
	.meta{display:block;color:#6f829c;font-size:12px;margin-bottom:9px}
	.body h2{margin:0 0 10px;font-size:20px;letter-spacing:-.03em;line-height:1.3}
	.body h2 a{text-decoration:none}
	.body h2 a:hover{color:#9ccbff}
	.body p{margin:0;color:#9db0c9;font-size:14px;line-height:1.6}
	.chips{display:flex;flex-wrap:wrap;gap:7px;margin-top:15px}
	.chips span{padding:4px 9px;border-radius:999px;color:#8fb6e6;background:#132139;font-size:11px}
	footer{display:flex;align-items:center;justify-content:space-between;gap:20px;width:min(1120px,calc(100% - 56px));margin:auto;padding:28px 0 40px;border-top:1px solid #1c2b41;color:#6f829c;font-size:13px}
	footer a{text-decoration:none}
	@media(max-width:820px){nav a:not(.nav-cta){display:none}.grid{grid-template-columns:1fr}}
	@media(max-width:560px){main{width:calc(100% - 36px);padding:56px 0 72px}footer{flex-direction:column;align-items:flex-start;gap:14px}}
	@media(prefers-reduced-motion:reduce){:global(html){scroll-behavior:auto}.card{transition:none}}
</style>
