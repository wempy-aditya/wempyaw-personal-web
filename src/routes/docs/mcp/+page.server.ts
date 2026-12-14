import type { PageServerLoad } from './$types';

/**
 * Daftar tool MCP untuk dokumentasi.
 *
 * Sumber kebenaran tetap mcp-server/src/tools.ts. Daripada mengimpor berkas itu
 * langsung (ia menarik dependensi MCP/zod ke dalam server web), kita baca
 * metadata ringan yang diekspor dari docs-data. Untuk saat ini daftar tool
 * dideklarasikan di sini sebagai metadata publik yang stabil.
 */
const mcpTools: Array<{ name: string; description: string; group: string }> = [
	{ group: 'Blog', name: 'blog_list', description: 'Daftar semua artikel blog (termasuk draft & arsip).' },
	{ group: 'Blog', name: 'blog_create', description: 'Buat artikel baru. Wajib title dan excerpt.' },
	{ group: 'Blog', name: 'blog_update', description: 'Perbarui artikel berdasarkan id.' },
	{ group: 'Blog', name: 'blog_delete', description: 'Hapus artikel berdasarkan id (permanen).' },
	{ group: 'Portofolio', name: 'portfolio_list', description: 'Daftar item portofolio.' },
	{ group: 'Portofolio', name: 'portfolio_create', description: 'Tambah item portofolio.' },
	{ group: 'Portofolio', name: 'portfolio_update', description: 'Perbarui item portofolio.' },
	{ group: 'Portofolio', name: 'portfolio_delete', description: 'Hapus item portofolio.' },
	{ group: 'Testimoni', name: 'testimonials_list', description: 'Daftar testimoni.' },
	{ group: 'Testimoni', name: 'testimonials_create', description: 'Tambah testimoni baru.' },
	{ group: 'Testimoni', name: 'testimonials_update', description: 'Perbarui testimoni.' },
	{ group: 'Testimoni', name: 'testimonials_delete', description: 'Hapus testimoni.' },
	{ group: 'Resume', name: 'resume_list', description: 'Daftar entri pendidikan & pengalaman.' },
	{ group: 'Resume', name: 'resume_create', description: 'Tambah entri resume.' },
	{ group: 'Resume', name: 'resume_update', description: 'Perbarui entri resume.' },
	{ group: 'Resume', name: 'resume_delete', description: 'Hapus entri resume.' },
	{ group: 'Konten', name: 'content_list', description: 'Daftar entri konten situs.' },
	{ group: 'Konten', name: 'content_create', description: 'Buat entri konten (section + fieldKey + value).' },
	{ group: 'Konten', name: 'content_update', description: 'Perbarui entri konten.' },
	{ group: 'Konten', name: 'content_delete', description: 'Hapus entri konten.' },
	{ group: 'Pesan', name: 'messages_list', description: 'Daftar pesan masuk dari form kontak.' },
	{ group: 'Pesan', name: 'message_update_status', description: 'Ubah status pesan: unread, responded, archived.' },
	{ group: 'Pesan', name: 'message_delete', description: 'Hapus pesan.' },
	{ group: 'AI', name: 'ai_settings_get', description: 'Lihat konfigurasi AI (key tidak pernah dikembalikan).' },
	{ group: 'AI', name: 'ai_settings_update', description: 'Perbarui konfigurasi AI/LLM.' },
	{ group: 'AI', name: 'ai_generate_article', description: 'Generate artikel lewat AI yang terkonfigurasi.' },
	{ group: 'Akun', name: 'account_get', description: 'Lihat profil akun yang dipakai token.' },
	{ group: 'Akun', name: 'account_update', description: 'Perbarui profil, email, atau password.' },
];

export const load: PageServerLoad = async () => {
	return { mcpTools };
};
