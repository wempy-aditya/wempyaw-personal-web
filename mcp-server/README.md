# MCP Server — Wempyaw Personal Web

MCP (Model Context Protocol) server yang menghubungkan AI agent — Hermes, Claude
Desktop, Cursor, dll — ke admin API situs ini lewat personal API token. Agent bisa
mengelola blog, portofolio, testimoni, resume, konten, pesan, pengaturan AI, dan
akun, **melewati endpoint yang sama dengan dashboard**, sehingga validasi, rate
limit, dan aturan bisnis tetap berlaku.

## Arsitektur

```
AI agent (Hermes / Claude / ...)
        │  MCP over stdio
        ▼
mcp-server/dist/index.js   ← proses lokal kecil, tanpa DB
        │  HTTP + Authorization: Bearer wst_...
        ▼
http://127.0.0.1:3000/api/admin/*   (SvelteKit, requireAdminOrToken)
        │
        ▼
MySQL (wempy_web)
```

Tidak ada akses database langsung dari MCP. Semua operasi adalah panggilan HTTP
terotentikasi, jadi token bisa dicabut kapan saja dan semua aktivitas tercatat di
tabel `api_tokens.last_used_at`.

## Token

Token berbentuk `wst_...`. Plaintext hanya ditampilkan sekali saat dibuat; hanya
hash SHA-256 yang disimpan di tabel `api_tokens`.

```bash
cd /home/wempya/projects/WEMPYAW-PERSONAL-WEB/project_wempy_tech-sveltekit

# buat token
node scripts/api-token.mjs create --user wempy --name "mcp-local"

# daftar token
node scripts/api-token.mjs list

# cabut token
node scripts/api-token.mjs revoke --id 3
```

Token juga ditambahkan ke `/home/wempya/.config/wempy-tech-api-tokens` (mode 0600).

Auth menerima **salah satu**: cookie sesi browser (dashboard) ATAU header
`Authorization: Bearer wst_...` (agent). Lihat
`src/lib/server/require-api-admin.ts` dan `src/lib/server/api-token.ts`.

## Build

```bash
cd mcp-server
npm install
npm run build
```

Ubah kode di `src/`, lalu build ulang. `dist/` adalah yang dijalankan agent.

## Konfigurasi agent

Environment yang dipakai:

| Variabel | Default | Wajib |
|---|---|---|
| `WEMPY_WEB_URL` | `http://127.0.0.1:3000` | tidak |
| `WEMPY_WEB_TOKEN` | — | **ya** |

### Hermes

Sudah terdaftar sebagai `wempy-web` di `~/.hermes/config.yaml` (`mcp_servers`).
Cek:

```bash
hermes mcp list
hermes mcp test wempy-web
```

Bentuk konfigurasi manual:

```yaml
mcp_servers:
  wempy-web:
    command: node
    args:
      - /home/wempya/projects/WEMPYAW-PERSONAL-WEB/project_wempy_tech-sveltekit/mcp-server/dist/index.js
    env:
      WEMPY_WEB_URL: http://127.0.0.1:3000
      WEMPY_WEB_TOKEN: wst_...
    enabled: true
```

> Catatan: saat menambah lewat `hermes mcp add`, letakkan `--env KEY=VALUE`
> **sebelum** `--args ...`. Kalau sesudah `--args`, semuanya dianggap argumen
> command dan env tidak ter-set.

### Claude Desktop

`claude_desktop_config.json`:

```json
{
  "mcpServers": {
    "wempy-web": {
      "command": "node",
      "args": ["/home/wempya/projects/WEMPYAW-PERSONAL-WEB/project_wempy_tech-sveltekit/mcp-server/dist/index.js"],
      "env": {
        "WEMPY_WEB_URL": "http://127.0.0.1:3000",
        "WEMPY_WEB_TOKEN": "wst_..."
      }
    }
  }
}
```

## Tools (28)

- **Blog**: `blog_list`, `blog_create`, `blog_update`, `blog_delete`
- **Portofolio**: `portfolio_list/create/update/delete`
- **Testimoni**: `testimonials_list/create/update/delete`
- **Resume**: `resume_list/create/update/delete`
- **Konten situs**: `content_list/create/update/delete`
- **Pesan**: `messages_list`, `message_update_status`, `message_delete`
- **AI**: `ai_settings_get`, `ai_settings_update`, `ai_generate_article`
- **Akun**: `account_get`, `account_update`

Tool delete bersifat permanen. Agent sebaiknya konfirmasi dulu dengan pengguna
sebelum memanggil `*_delete`.

## Keamanan

- Token setara admin penuh (`scope: admin:*`). Jangan commit, jangan ekspos ke
  internet — MCP cukup jalan lokal.
- Cabut token yang dicurigai bocor: `node scripts/api-token.mjs revoke --id <n>`.
- API key LLM tidak pernah dikembalikan oleh `ai_settings_get`; hanya hint
  `••••••••stored`.
- Rate limit `ai_generate_article`: 10 kali / 10 menit.
- Semua endpoint tetap di belakang `requireAdminOrToken`; tidak ada jalur tanpa
  auth.
