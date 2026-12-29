---
title: Sanity Check
category: osint
---

# Sanity Check

- **CTF:** idktheCTF
- **Category:** OSINT
- **Points:** 200
- **Author:** Qu1ck5hot
- **Solver:** Ayas
- **Flag:** `idk{CCA818}`

## Challenge Prompt

> *What’s my flight number?*

Format flag: idk{flightnumber}, contoh idk{JBU191}

## Gambar Soal

<img src="images/sanity-aeroplane.jpg" alt="aeroplane.jpg, foto soal Sanity Check" width="600">

## Walkthrough

### 1. Pemeriksaan Metadata dan Strings

Pertama, saya mengecek apakah aeroplane.jpg menyimpan data GPS atau teks sisipan, memakai Kali Linux di WSL:

```bash
exiftool aeroplane.jpg
strings aeroplane.jpg | tail -n 20
```

Tidak ada koordinat GPS, tanggal asli foto, atau pesan tersembunyi. Jadi saya coba selesaikan lewat OSINT visual.

### 2. Analisis Visual dan Petunjuk

| Petunjuk         | Temuan                 | Analisis                  |
|------------------|------------------------|---------------------------|
| **Layar laptop** | Tuesday, June 30 20:31 | Hari dan jam foto diambil |
| **Penanda gate** | B47, di luar jendela   | Gate yang dicari          |
| **Pesawat**      | Logo Star Alliance     | Mempersempit maskapai     |

Dugaan awal saya bandaranya Washington Dulles (IAD), lalu saya mengujinya di FlightAware.

### 3. Petunjuk yang Meleset

Kandidat awal tidak cocok. UAL932 memakai gate lain, SWR73 berangkat dari B49, dan FFT4277 dari B48. Namun, B48 dan B49 menunjukkan bahwa saya sudah berada di deretan gate yang tepat.

### 4. Verifikasi

Saya lalu menemukan **Air China 818** (CCA818 / CA818), rute IAD ke Beijing (PEK). Penerbangan ini berangkat dari **gate B47** pukul 10:00 PM EST pada Selasa, 22 Desember 2026.

Data ini bukan dari 30 Juni, jadi kecocokannya mengandalkan asumsi bahwa jadwal mingguan dan gate-nya tetap sama.

<img src="images/sanity-flightaware.png" alt="FlightAware: Air China 818 (CCA818), gate B47, 22 Desember 2026" width="600">

## Flag

Contoh flag memakai kode maskapai 3 huruf (ICAO), jadi saya menulis CCA818, bukan CA818.

`idk{CCA818}`

## Link Penggunaan AI

<https://share.google/aimode/3VNGLPqCPX2V2Wfco>
