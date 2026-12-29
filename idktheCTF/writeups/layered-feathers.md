---
title: Layered Feathers
category: crypto
---

# Layered Feathers

- **CTF:** idktheCTF
- **Category:** Crypto
- **Points:** 200
- **Author:** Burd
- **Solver:** Ayas
- **Flag:** `idk{b1rd0f@_f3ather_f1ock_together}`

> *Some feathers got lost in the sauce can you find them?*

**Tools:** CyberChef

## Langkah Penyelesaian

Isi chall.txt diakhiri tanda =, ciri umum Base64. Teksnya ternyata dibungkus beberapa lapis encoding, lalu dibuka satu per satu di CyberChef:

1.  **From Base64**, hasilnya deretan angka desimal.

2.  **From Decimal** (delimiter Space), hasilnya deretan nilai hex.

3.  **From Hex**, hasilnya teks acak.

4.  **ROT13** dengan amount 23 (huruf besar dan kecil).

5.  **ROT47**, flag muncul yey.

<img src="images/feathers-cyberchef.png" alt="Recipe CyberChef dan output flag" width="600">

## Flag

`idk{b1rd0f@_f3ather_f1ock_together}`

## Link Penggunaan AI

[https://share.google/aimode/ln2hFJ8pitcyTDZd8](https://share.google/aimode/ln2hFJ8pitDcyTZd8)
