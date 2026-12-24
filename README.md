# 🌬️ NapasAman AI

**Sistem Pendukung Keputusan Kualitas Udara Berbasis Langflow, RAG, dan Web Interaktif untuk Masyarakat Indonesia.**

Capstone IBM SkillsBuild x Universitas Budi Luhur · Langflow di VM · Web di Vercel · RAG Dokumen Resmi · Guardrail Darurat · Resolusi Lokasi · Rekomendasi Bahasa Awam

Overview • Arsitektur • Flow Langflow • Dokumen RAG • Struktur Repository • Environment • Instalasi Lokal • Deployment • Pengujian • Troubleshooting

---

> [!IMPORTANT]
> **Konteks Capstone:**
> Proyek ini merupakan capstone project pada program **IBM SkillsBuild x Universitas Budi Luhur**. Capstone ini menerapkan Langflow, Retrieval-Augmented Generation (RAG), data kualitas udara, dan web pendukung untuk menghasilkan rekomendasi aktivitas luar ruangan yang terverifikasi.

---

## ✨ Overview

**NapasAman AI** membantu pengguna menilai keamanan aktivitas luar ruangan berdasarkan lokasi, kondisi, aktivitas, dan durasi. Sistem memeriksa tanda bahaya, mengekstrak profil, memverifikasi lokasi, mengambil data kualitas udara, menilai risiko secara deterministik, mencari dokumen pendukung melalui RAG, menyusun jawaban dengan model bahasa, lalu memvalidasi jawaban sebelum ditampilkan.

### 🔥 Keunggulan Utama:

- **Guardrail Darurat Deterministik:** Gejala berat diarahkan segera mencari pertolongan medis darurat atau ke IGD tanpa menunggu data udara, retrieval, atau model bahasa.
- **Resolusi Lokasi Terverifikasi:** Gazetteer wilayah dan geocoder membedakan lokasi eksplisit, landmark, kawasan, lokasi ambigu, dan lokasi yang tidak ditemukan. Nama tempat atau organisasi dari geocoder tidak mengganti wilayah administratif yang ditulis pengguna.
- **Penilaian Risiko Terkunci:** Kategori dan status risiko ditentukan komponen deterministik; model bahasa hanya menyampaikan hasil dan rekomendasi, bukan mengubah status.
- **RAG Dokumen Resmi:** Rekomendasi kesehatan dan perlindungan paparan didukung dokumen regulasi serta pedoman kualitas udara yang diingest pada Flow 1.
- **Bahasa Awam:** Jawaban akhir tidak menampilkan JSON mentah atau jargon internal dan membedakan data kualitas udara terbaru dari pengukuran resmi di lokasi.
- **Web dan Langflow Terpisah:** Web di-deploy di Vercel, sedangkan Langflow berjalan di VM dan diakses melalui API dari sisi server.

---

## 🏗️ Arsitektur

| Lapisan | Teknologi | Peran di Sistem |
| --- | --- | --- |
| **Web** | Next.js, TypeScript, Vercel | Peta kualitas udara, pencarian kota/kabupaten, ringkasan nasional, dan asisten tanya jawab |
| **Orkestrasi AI** | Langflow di VM | Flow ingestion RAG dan flow utama percakapan |
| **Model Bahasa** | `deepseek-v4.1-flash-1214` | Ekstraksi profil dan penyusunan jawaban |
| **Embedding** | `gemini-embedding-001` | Embedding query dan dokumen RAG |
| **Vector Database** | Astra DB `napasaman_docs` | Penyimpanan dan retrieval chunk dokumen |
| **Data Udara** | Open-Meteo Air Quality | PM2.5 dan polutan lain per lokasi |
| **Resolusi Lokasi** | Gazetteer wilayah Indonesia dan geocoder | Verifikasi wilayah, landmark, dan ambiguitas lokasi |

Alur utama:

```text
Pengguna
  -> Web Vercel
  -> API server web
  -> Langflow Flow 2 di VM
  -> Guardrail dan ekstraksi profil
  -> Resolusi lokasi
  -> Data kualitas udara dan penilaian risiko
  -> Retrieval dokumen RAG
  -> Model bahasa dan validator jawaban
  -> Rekomendasi bahasa awam
```

---

## 🔄 Flow Langflow

### 1. Flow 1 Ingestion RAG

Flow 1 membaca empat dokumen sumber, membaginya menjadi chunk, menambahkan metadata sitasi, membuat embedding, lalu menyimpannya ke koleksi `napasaman_docs`. Ingestion menghasilkan 29 records.

### 2. Flow 2 Utama Chat

Flow 2 menerima pertanyaan pengguna dan menjalankan guardrail, ekstraksi profil, resolusi lokasi, pengambilan data udara, rata-rata bergulir 24 jam, penilaian risiko, penyusunan query RAG, retrieval, prompt template, model bahasa, validasi jawaban, dan output chat.

| Klasifikasi Pengujian | Perilaku Sistem |
| --- | --- |
| **Normal** | Memberikan kategori kualitas udara, PM2.5, dan rekomendasi aktivitas |
| **Kelompok rentan** | Menyesuaikan rekomendasi dengan kondisi pengguna, misalnya ibu hamil |
| **Darurat** | Mengarahkan pengguna mencari pertolongan medis darurat atau ke IGD |
| **Tanpa lokasi** | Meminta kabupaten/kota dan provinsi |
| **Lokasi ambigu** | Meminta klarifikasi dan tidak memilih wilayah secara sepihak |
| **Di luar topik** | Menolak pertanyaan di luar kualitas udara dan perlindungan paparan |

---

## 📚 Dokumen RAG

| No | Dokumen | Kegunaan |
| --- | --- | --- |
| 1 | Peraturan Menteri Lingkungan Hidup dan Kehutanan Nomor P.14 Tahun 2020 | Indeks Standar Pencemar Udara |
| 2 | Peraturan BMKG Nomor 6 Tahun 2023 | Peringatan dini kualitas udara ekstrem |
| 3 | WHO Global Air Quality Guidelines 2021 | Pedoman kualitas udara dan kesehatan |
| 4 | Peraturan Pemerintah Nomor 22 Tahun 2021 Lampiran VII dan pasal terpilih | Baku mutu udara ambien |

---

## 🗂️ Struktur Repository

```text
Napas-Aman-AI/
├── src/                 # Aplikasi web
├── langflow/
│   ├── NapasAman-AI-Flow-1-Ingestion-RAG.json
│   └── NapasAman-AI-Flow-2-Utama-Chat.json
├── dokumen-rag/         # Empat dokumen yang diingest pada Flow 1
├── .env.example         # Contoh environment variable tanpa nilai rahasia
├── package.json
└── README.md
```

Export JSON Langflow tidak menyertakan API key. Pengguna wajib memasukkan kredensial miliknya sendiri pada komponen yang membutuhkannya sebelum flow dijalankan.

---

## 📦 Prasyarat & Konfigurasi Environment

### Prasyarat

- Node.js dan npm untuk menjalankan web.
- Langflow yang berjalan di VM.
- Flow 2 Utama Chat yang sudah terpasang pada Langflow.
- API key Langflow milik pengguna.

### Environment Variable

Variabel berikut hanya dibaca di sisi server web:

| Variabel | Keterangan |
| --- | --- |
| `LANGFLOW_BASE_URL` | URL dasar layanan Langflow |
| `LANGFLOW_FLOW_ID` | ID Flow 2 Utama Chat |
| `LANGFLOW_API_KEY` | API key Langflow milik pengguna |

Jangan memasukkan nilai rahasia ke repository atau berkas `.env.example`.

---

## 🚀 Instalasi & Menjalankan di Lokal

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

---

## ☁️ Deployment

- **Web:** Di-deploy ke Vercel dengan environment variable Langflow diatur pada Project Settings.
- **Langflow:** Berjalan terpisah di VM.
- **Integrasi:** Browser memanggil API web, lalu server web memanggil Langflow menggunakan API key dari environment variable.
- **Pembaruan Flow:** Perubahan flow pada VM langsung dipakai web melalui API tanpa mengubah deployment web.

---

## 🧪 Pengujian & Build

```bash
npm test
npm run build
```

Pengujian flow mencakup pertanyaan normal, kelompok rentan, darurat, tanpa lokasi, lokasi ambigu, dan di luar topik.

---

## 🛠️ Troubleshooting

| Kendala | Penyebab | Solusi |
| --- | --- | --- |
| Chatbot tidak merespons | Langflow di VM tidak berjalan atau URL salah | Periksa status VM dan `LANGFLOW_BASE_URL` |
| Flow tidak ditemukan | Flow ID berubah | Samakan `LANGFLOW_FLOW_ID` dengan Flow 2 di Langflow |
| Autentikasi gagal | API key tidak valid | Buat atau perbarui API key Langflow, lalu ubah environment variable web |
| Lokasi diminta ulang | Lokasi ambigu atau belum lengkap | Sebutkan kabupaten/kota dan provinsi |
| Jawaban menyebut lokasi lain | Nama tempat hasil geocoding tidak sesuai wilayah pengguna | Tulis wilayah administratif secara eksplisit, misalnya kota/kabupaten dan provinsi |
