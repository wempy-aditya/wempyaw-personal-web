/**
 * Daftar endpoint admin untuk dokumentasi publik.
 *
 * Sumber kebenaran kontrak API. Dijaga sinkron dengan route di
 * src/routes/api/admin. Hanya berisi metadata yang aman ditampilkan publik —
 * tidak ada token, tidak ada data internal.
 */

export interface ApiEndpoint {
	method: 'GET' | 'POST' | 'PUT' | 'DELETE';
	path: string;
	description: string;
	auth: 'cookie' | 'bearer';
	body?: string;
}

export const apiGroups: Array<{ group: string; endpoints: ApiEndpoint[] }> = [
	{
		group: 'Blog',
		endpoints: [
			{ method: 'GET', path: '/api/admin/blog', description: 'Daftar semua artikel (termasuk draft & arsip).', auth: 'bearer' },
			{ method: 'POST', path: '/api/admin/blog', description: 'Buat artikel baru. Wajib title dan excerpt.', auth: 'bearer', body: '{ title, excerpt, contentMd?, slug?, tags?, status?, publishedAt?, externalUrl? }' },
			{ method: 'PUT', path: '/api/admin/blog/:id', description: 'Perbarui artikel.', auth: 'bearer', body: 'Field yang diubah, mis. { title?, contentMd?, status? }' },
			{ method: 'DELETE', path: '/api/admin/blog/:id', description: 'Hapus artikel permanen.', auth: 'bearer' },
		],
	},
	{
		group: 'Portofolio',
		endpoints: [
			{ method: 'GET', path: '/api/admin/portfolio', description: 'Daftar item portofolio.', auth: 'bearer' },
			{ method: 'POST', path: '/api/admin/portfolio', description: 'Tambah item. Wajib title.', auth: 'bearer', body: '{ title, imagePath?, projectUrl?, category?, sortOrder?, published? }' },
			{ method: 'PUT', path: '/api/admin/portfolio/:id', description: 'Perbarui item portofolio.', auth: 'bearer' },
			{ method: 'DELETE', path: '/api/admin/portfolio/:id', description: 'Hapus item portofolio.', auth: 'bearer' },
		],
	},
	{
		group: 'Testimoni',
		endpoints: [
			{ method: 'GET', path: '/api/admin/testimonials', description: 'Daftar testimoni.', auth: 'bearer' },
			{ method: 'POST', path: '/api/admin/testimonials', description: 'Tambah testimoni. Wajib authorName dan body.', auth: 'bearer', body: '{ authorName, body, avatarPath?, published? }' },
			{ method: 'PUT', path: '/api/admin/testimonials/:id', description: 'Perbarui testimoni.', auth: 'bearer' },
			{ method: 'DELETE', path: '/api/admin/testimonials/:id', description: 'Hapus testimoni.', auth: 'bearer' },
		],
	},
	{
		group: 'Resume',
		endpoints: [
			{ method: 'GET', path: '/api/admin/resume', description: 'Daftar entri pendidikan & pengalaman.', auth: 'bearer' },
			{ method: 'POST', path: '/api/admin/resume', description: 'Tambah entri resume.', auth: 'bearer', body: '{ type: "education"|"experience", title, periodLabel, description, colorToken?, sortOrder? }' },
			{ method: 'PUT', path: '/api/admin/resume/:id', description: 'Perbarui entri resume.', auth: 'bearer' },
			{ method: 'DELETE', path: '/api/admin/resume/:id', description: 'Hapus entri resume.', auth: 'bearer' },
		],
	},
	{
		group: 'Konten Situs',
		endpoints: [
			{ method: 'GET', path: '/api/admin/content', description: 'Daftar entri konten per section/field.', auth: 'bearer' },
			{ method: 'POST', path: '/api/admin/content', description: 'Buat entri konten.', auth: 'bearer', body: '{ section, fieldKey, value, description? }' },
			{ method: 'PUT', path: '/api/admin/content/:id', description: 'Perbarui entri konten.', auth: 'bearer' },
			{ method: 'DELETE', path: '/api/admin/content/:id', description: 'Hapus entri konten.', auth: 'bearer' },
		],
	},
	{
		group: 'Pesan Masuk',
		endpoints: [
			{ method: 'GET', path: '/api/admin/messages', description: 'Daftar pesan dari form kontak.', auth: 'bearer' },
			{ method: 'PUT', path: '/api/admin/messages/:id', description: 'Ubah status pesan.', auth: 'bearer', body: '{ status: "unread"|"responded"|"archived" }' },
			{ method: 'DELETE', path: '/api/admin/messages/:id', description: 'Hapus pesan.', auth: 'bearer' },
		],
	},
	{
		group: 'AI / LLM',
		endpoints: [
			{ method: 'GET', path: '/api/admin/ai/settings', description: 'Lihat konfigurasi AI. API key tidak pernah dikembalikan.', auth: 'bearer' },
			{ method: 'PUT', path: '/api/admin/ai/settings', description: 'Perbarui konfigurasi AI. apiKey kosong = simpan key lama.', auth: 'bearer', body: '{ apiUrl, model, temperature?, instructions?, apiKey? }' },
			{ method: 'POST', path: '/api/admin/ai/generate', description: 'Generate artikel. Rate limit 10 / 10 menit.', auth: 'bearer', body: '{ topic, extra?, tone? }' },
		],
	},
	{
		group: 'Akun',
		endpoints: [
			{ method: 'GET', path: '/api/admin/account', description: 'Profil admin yang sedang dipakai.', auth: 'bearer' },
			{ method: 'PUT', path: '/api/admin/account', description: 'Perbarui profil / password.', auth: 'bearer' },
		],
	},
	{
		group: 'Auth',
		endpoints: [
			{ method: 'POST', path: '/api/auth/login', description: 'Login dashboard dengan email + password (cookie session).', auth: 'cookie', body: '{ email, password }' },
			{ method: 'GET', path: '/api/auth/me', description: 'User yang sedang login.', auth: 'cookie' },
			{ method: 'POST', path: '/api/auth/logout', description: 'Akhiri sesi.', auth: 'cookie' },
		],
	},
];
