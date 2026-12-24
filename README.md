# NapasAman AI

NapasAman AI adalah sistem pendukung keputusan kualitas udara untuk masyarakat Indonesia. Pengguna dapat menanyakan keamanan aktivitas luar ruangan berdasarkan lokasi, kondisi, aktivitas, dan durasi, lalu menerima rekomendasi berbahasa awam.

Proyek ini merupakan capstone project pada program IBM SkillsBuild x Universitas Budi Luhur. Capstone ini menerapkan Langflow, Retrieval-Augmented Generation (RAG), data kualitas udara, dan web pendukung untuk menghasilkan rekomendasi aktivitas luar ruangan yang terverifikasi.

## Identitas

Muhammad Ariefsyah  
Universitas Budi Luhur

## Arsitektur

- Web pendukung di-deploy di Vercel.
- Langflow berjalan di VM dan diakses web melalui API dari sisi server.
- Flow 1 melakukan ingestion dokumen RAG ke vector database.
- Flow 2 menangani guardrail, ekstraksi profil, resolusi lokasi, data kualitas udara, penilaian risiko deterministik, retrieval dokumen, penyusunan jawaban, dan validasi jawaban.
- Model bahasa pada Flow 2: `deepseek-v4.1-flash-1214`.

## Struktur Repository

- `src/` berisi aplikasi web.
- `langflow/` berisi export Flow 1 Ingestion RAG dan Flow 2 Utama Chat dalam format JSON tanpa API key.
- `dokumen-rag/` berisi empat dokumen yang diingest pada Flow 1.

## Dokumen RAG

1. Peraturan Menteri Lingkungan Hidup dan Kehutanan Nomor P.14 Tahun 2020 tentang Indeks Standar Pencemar Udara.
2. Peraturan BMKG Nomor 6 Tahun 2023 tentang Peringatan Dini Kualitas Udara Ekstrem.
3. WHO Global Air Quality Guidelines 2021.
4. Peraturan Pemerintah Nomor 22 Tahun 2021 Lampiran VII dan pasal terpilih.

## Menjalankan Web Secara Lokal

1. Pasang dependensi:

   ```bash
   npm install
   ```

2. Salin berkas contoh environment variable menjadi `.env.local`:

   ```bash
   cp .env.example .env.local
   ```

3. Isi environment variable server pada `.env.local`.
4. Jalankan server pengembangan:

   ```bash
   npm run dev
   ```

   Aplikasi dapat diakses melalui `http://localhost:3000`.

## Environment Variable

Variabel berikut hanya dibaca di sisi server untuk menghubungkan web dengan Langflow:

- `LANGFLOW_BASE_URL` adalah URL dasar layanan Langflow.
- `LANGFLOW_FLOW_ID` adalah ID Flow 2 Utama Chat.
- `LANGFLOW_API_KEY` adalah API key Langflow milik pengguna.

Jangan memasukkan nilai rahasia ke repository atau berkas `.env.example`. Export JSON Langflow di repository ini tidak menyertakan API key; pengguna wajib memasukkan kredensial miliknya sendiri pada komponen yang membutuhkannya sebelum flow dijalankan.

## Pengujian dan Build

```bash
npm test
npm run build
```

## Deploy

Web di-deploy ke Vercel dengan environment variable Langflow diatur pada Project Settings. Langflow tetap berjalan terpisah di VM, sehingga perubahan flow pada VM langsung dipakai web melalui API.
