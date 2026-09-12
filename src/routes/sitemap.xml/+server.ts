import { text } from '@sveltejs/kit';

const canonical = 'https://wempy.tech';
const paths = ['/', '/#about', '/#resume', '/#portfolio', '/#blog', '/#contact'];

export const GET = () => text(`<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${paths.map((path) => `  <url><loc>${canonical}${path}</loc></url>`).join('\n')}
</urlset>`, { headers: { 'content-type': 'application/xml; charset=utf-8', 'cache-control': 'public, max-age=3600' } });
