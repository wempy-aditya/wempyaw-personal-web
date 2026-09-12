<script lang="ts">
	type Data = {
		content: Record<string, string>;
		portfolio: Array<{ id: number; title: string; imagePath: string | null; projectUrl: string | null; category: string | null }>;
		blog: Array<{ id: number; title: string; excerpt: string; coverImagePath: string | null; externalUrl: string | null; publishedAt: string | null }>;
		resume: Array<{ id: number; type: 'education' | 'experience'; title: string; periodLabel: string; description: string; colorToken: string | null }>;
		testimonials: Array<{ id: number; authorName: string; body: string; avatarPath: string | null }>;
	};
	let { data }: { data: Data } = $props();
	let form = $state({ name: '', email: '', subject: '', message: '' });
	let sending = $state(false);
	let contactNotice = $state('');
	let contactError = $state('');
	const value = (key: string, fallback: string) => data.content[key] || fallback;
	const aboutTitle = $derived(value('about.about_section_title', 'About me').replace(/<[^>]*>/g, ''));
	const education = $derived(data.resume.filter((item) => item.type === 'education'));
	const experience = $derived(data.resume.filter((item) => item.type === 'experience'));

	async function submitContact(event: SubmitEvent) {
		event.preventDefault(); sending = true; contactError = ''; contactNotice = '';
		const response = await fetch('/api/contact', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(form) });
		const result = await response.json().catch(() => ({}));
		if (!response.ok) contactError = result.error ?? 'Pesan gagal dikirim';
		else { contactNotice = result.message; form = { name: '', email: '', subject: '', message: '' }; }
		sending = false;
	}
</script>

<svelte:head>
	<title>{value('home.home_title', 'Wempy.Tech | Personal Website')}</title>
	<meta name="description" content={value('home.home_description', 'Portfolio, resume, dan catatan Wempy Aditya.')} />
	<meta property="og:title" content={value('home.home_title', 'Wempy.Tech')} />
	<meta property="og:description" content={value('home.home_description', 'Portfolio, resume, dan catatan Wempy Aditya.')} />
	<link rel="canonical" href="https://wempy.tech/" />
</svelte:head>

<header class="nav"><a class="brand" href="/">WEMPY<span>.TECH</span></a><nav><a href="#about">About</a><a href="#resume">Resume</a><a href="#portfolio">Portfolio</a><a href="#blog">Blog</a><a href="#contact">Contact</a><a class="admin" href="/admin/login">Admin</a></nav></header>
<main>
	<section class="hero"><div class="hero-copy"><p class="eyebrow">PERSONAL WEBSITE / PORTFOLIO</p><h1>{value('home.home_title', 'Building useful things with code.')}</h1><p class="lead">{value('home.home_description', 'Developer, learner, and maker based in Indonesia.')}</p><a class="button" href="#portfolio">Lihat portfolio</a></div><div class="hero-mark"><span>W</span><small>Available for meaningful projects</small></div></section>
	<section class="section intro" id="about"><div class="section-label">01 / ABOUT</div><div><h2>{aboutTitle}</h2><p>{value('about.about_description', 'I am a developer who enjoys learning, building, and contributing.')}</p><p class="muted">{value('about.about_section_subtitle', 'Explore selected work, experience, and writing.')}</p></div></section>
	<section class="section" id="resume"><div class="section-label">02 / RESUME</div><div class="resume-grid"><div><h2>Education</h2>{#each education as item}<article class="timeline"><span>{item.periodLabel}</span><div><h3>{item.title}</h3><p>{item.description}</p></div></article>{/each}</div><div><h2>Experience</h2>{#each experience as item}<article class="timeline"><span>{item.periodLabel}</span><div><h3>{item.title}</h3><p>{item.description}</p></div></article>{/each}</div></div></section>
	<section class="section" id="portfolio"><div class="section-label">03 / SELECTED WORK</div><div><h2>Portfolio</h2><div class="cards portfolio-grid">{#each data.portfolio as item}<article class="card project"><div class="project-image">{#if item.imagePath}<img src={'/' + item.imagePath} alt={item.title} />{:else}<span>PROJECT</span>{/if}</div><div class="card-body"><p class="tag">{item.category || 'Project'}</p><h3>{item.title}</h3>{#if item.projectUrl}<a href={item.projectUrl} target="_blank" rel="noreferrer">Visit project</a>{/if}</div></article>{/each}</div></div></section>
	<section class="section" id="blog"><div class="section-label">04 / WRITING</div><div><h2>Latest notes</h2><div class="blog-list">{#each data.blog as item}<article class="blog-item"><div><p class="tag">{item.publishedAt?.slice(0, 10) || 'Blog'}</p><h3>{item.title}</h3><p>{item.excerpt}</p></div>{#if item.externalUrl}<a href={item.externalUrl} target="_blank" rel="noreferrer">Read article</a>{/if}</article>{/each}</div></div></section>
	<section class="section testimonials"><div class="section-label">05 / TESTIMONIALS</div><div class="quote-grid">{#each data.testimonials as item}<blockquote>“{item.body.replaceAll('"', '')}”<cite>{item.authorName.replace(/<[^>]*>/g, '')}</cite></blockquote>{/each}</div></section>
	<section class="section contact" id="contact"><div class="section-label">06 / CONTACT</div><div><h2>Let’s talk</h2><p class="muted">Punya ide, pertanyaan, atau project? Kirim pesan.</p>{#if contactError}<div class="alert">{contactError}</div>{/if}{#if contactNotice}<div class="notice">{contactNotice}</div>{/if}<form onsubmit={submitContact}><div class="form-row"><input aria-label="Nama" placeholder="Nama" bind:value={form.name} required /><input aria-label="Email" type="email" placeholder="Email" bind:value={form.email} required /></div><input aria-label="Subject" placeholder="Subject" bind:value={form.subject} required /><textarea aria-label="Pesan" rows="6" placeholder="Pesan" bind:value={form.message} required></textarea><button class="button" disabled={sending}>{sending ? 'Mengirim...' : 'Kirim pesan'}</button></form></div></section>
</main>
<footer><span>© {new Date().getFullYear()} Wempy Aditya</span><span>Built with SvelteKit + MySQL</span></footer>

<style>
	:global(*) { box-sizing: border-box; } :global(html) { scroll-behavior: smooth; } :global(body) { margin: 0; color: #162033; background: #f7f8fa; font-family: Inter, ui-sans-serif, system-ui, sans-serif; }
	.nav { height: 76px; display: flex; align-items: center; justify-content: space-between; padding: 0 max(28px, calc((100vw - 1180px) / 2)); border-bottom: 1px solid #e5e8ed; background: rgba(247,248,250,.92); position: sticky; top: 0; z-index: 5; backdrop-filter: blur(12px); } .brand { color: #162033; font-size: 19px; font-weight: 850; letter-spacing: -.04em; text-decoration: none; } .brand span { color: #3674c9; } nav { display: flex; align-items: center; gap: 25px; } nav a { color: #647188; font-size: 13px; text-decoration: none; } nav a:hover { color: #3674c9; } nav .admin { padding: 8px 12px; border: 1px solid #ccd8e9; border-radius: 6px; color: #3674c9; }
	main { width: min(1180px, calc(100% - 56px)); margin: auto; } .hero { min-height: 590px; display: grid; grid-template-columns: 1.2fr .8fr; align-items: center; gap: 50px; border-bottom: 1px solid #e1e6ed; } .eyebrow, .section-label, .tag { color: #3674c9; font-size: 11px; font-weight: 800; letter-spacing: .15em; } h1 { max-width: 700px; margin: 16px 0; font-size: clamp(46px, 8vw, 92px); line-height: .95; letter-spacing: -.075em; } .lead { max-width: 560px; color: #647188; font-size: 20px; line-height: 1.55; } .button { display: inline-block; border: 0; border-radius: 7px; padding: 12px 17px; color: #fff; background: #2867c7; font: inherit; font-weight: 750; text-decoration: none; cursor: pointer; } .hero-mark { width: min(350px, 100%); aspect-ratio: 1; display: grid; place-items: center; border: 1px solid #d2dce9; border-radius: 50%; color: #fff; background: #1c345a; box-shadow: 20px 20px 0 #dce8f8; } .hero-mark span { font-size: 180px; font-weight: 850; letter-spacing: -.15em; } .hero-mark small { align-self: end; margin-bottom: 50px; color: #b7c8e3; }
	.section { display: grid; grid-template-columns: 180px 1fr; gap: 40px; padding: 110px 0; border-bottom: 1px solid #e1e6ed; } h2 { margin: 0 0 28px; font-size: clamp(32px, 5vw, 54px); letter-spacing: -.06em; } h3 { margin: 0 0 7px; font-size: 18px; } p { line-height: 1.65; } .intro > div:last-child { max-width: 750px; } .intro p { font-size: 25px; line-height: 1.45; } .muted { color: #718099; }
	.resume-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 50px; } .timeline { display: grid; grid-template-columns: 100px 1fr; gap: 18px; margin: 0 0 28px; } .timeline > span { color: #3674c9; font-size: 12px; font-weight: 750; } .timeline p { margin: 0; color: #718099; font-size: 14px; }
	.cards { display: grid; grid-template-columns: repeat(3, 1fr); gap: 18px; } .card { overflow: hidden; border: 1px solid #e0e6ee; border-radius: 10px; background: #fff; } .project-image { height: 180px; display: grid; place-items: center; color: #7194c4; background: #eaf1fb; } .project-image img { width: 100%; height: 100%; object-fit: cover; } .card-body { padding: 18px; } .card-body .tag { margin: 0 0 12px; } .card-body h3 { min-height: 45px; } .card-body a, .blog-item > a { color: #2867c7; font-size: 13px; font-weight: 750; text-decoration: none; }
	.blog-list { display: grid; gap: 0; } .blog-item { display: flex; align-items: end; justify-content: space-between; gap: 25px; padding: 22px 0; border-top: 1px solid #e1e6ed; } .blog-item .tag { margin: 0 0 8px; } .blog-item h3 { margin: 0; } .blog-item p { margin: 5px 0 0; color: #718099; }
	.quote-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 18px; } blockquote { margin: 0; padding: 25px; border: 1px solid #dce5f1; border-radius: 10px; color: #42516a; background: #eef5ff; line-height: 1.6; } cite { display: block; margin-top: 18px; color: #2867c7; font-size: 13px; font-style: normal; font-weight: 750; }
	.contact form { display: grid; gap: 12px; max-width: 760px; } .form-row { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; } input, textarea { width: 100%; border: 1px solid #ccd6e3; border-radius: 7px; padding: 12px; color: #162033; background: #fff; font: inherit; } textarea { resize: vertical; } input:focus, textarea:focus { outline: 2px solid #9ec4fb; } .alert, .notice { margin-bottom: 14px; padding: 11px; border-radius: 7px; font-size: 14px; } .alert { color: #9e3c48; background: #fff0f1; } .notice { color: #22744b; background: #ebf9f1; }
	footer { width: min(1180px, calc(100% - 56px)); display: flex; justify-content: space-between; margin: auto; padding: 28px 0; color: #8190a7; font-size: 12px; }
	@media (max-width: 760px) { .nav { padding: 0 18px; } nav { gap: 10px; } nav a:not(.admin) { display: none; } main, footer { width: calc(100% - 36px); } .hero { min-height: 650px; grid-template-columns: 1fr; padding: 70px 0; } .hero-mark { width: 220px; justify-self: center; } .hero-mark span { font-size: 110px; } .hero-mark small { margin-bottom: 27px; } .section { grid-template-columns: 1fr; gap: 20px; padding: 70px 0; } .intro p { font-size: 20px; } .resume-grid, .cards, .quote-grid { grid-template-columns: 1fr; } .blog-item { align-items: start; flex-direction: column; gap: 10px; } .form-row { grid-template-columns: 1fr; } footer { gap: 15px; flex-direction: column; } }
</style>
