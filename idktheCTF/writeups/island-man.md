Here’s a ready-to-paste writeup—including the full rabbit-hole detours so it actually reads like a real CTF solve instead of a fake "and then I magically guessed it on the first try."

---

# Writeup: Come on.. not Island Man again!

* **Category:** Forensics / Misc
* **Points:** 300
* **Author:** `zemi`
* **File:** `contracts.pdf` (~14 MB, 95 pages, PDF 1.7 exported from LibreOffice Draw 25.2.7.2)
* **Flag:** `idk{41n7_n0_w4y_th3_b1g_5te1n_c0mm1t3d}`

<img src="images/bigstein.png" alt="Picture 1" width="200">

ayo diddy sus 💀

---

## 1. Initial Recon

The chall gives us a PDF named `contracts.pdf` with the description:

> *"Investigate the Epstein contacts PDF for hidden data he may have stored inside."*
> 
> 

First pass with `binwalk`, `pdfdetach`, and `exiftool`:

* `pdfdetach -list contracts.pdf` → `0 embedded files`


* `binwalk contracts.pdf` → 95 embedded JPEGs and nothing else obvious


* `exiftool contracts.pdf` → clean, stock LibreOffice 25.2.7.2 metadata (95 pages, created `2026-02-01T18:19:29+05:30`)

Scrolling through the PDF, page 1 immediately gives us a classic "bad redaction" clue sitting right on top of a black box:

<img src="images/ghisaline.png" alt="Picture 1" width="200">

```text
XOR_KEY GHISLAINE
```[cite: 2]

---

## 2. Stage 1: The `% /Hidden` Comment

Checking the end of the file (right before `%%EOF` at offset `13920151`) reveals a hex string hidden inside a PDF comment:

```text
% /Hidden (343c262121222c2229263a2d3c23337d7c)
```[cite: 3]

Running a repeating-key XOR against it with **`GHISLAINE`** (uppercase):

```python
ct = bytes.fromhex("343c262121222c2229263a2d3c23337d7c")
key = b"GHISLAINE"
print(bytes(b ^ key[i % len(key)] for i, b in enumerate(ct)))
# b'stormcellardoor42'

```

That gives us **`stormcellardoor42`**.

Naturally, the first instinct was to wrap it in the flag format and submit `idk{stormcellardoor42}` → **Incorrect**.

---

## 3. The Rabbit Hole (Where We Kept Banging Our Heads)

After `stormcellardoor42` didn't submit directly, we noticed **133 bytes of binary data** sitting *after* `%%EOF` (following a single `0x0a` newline):

```text
8c 0d 04 09 03 0a 5f 3a 16 6d b6 ba 82 98 ff d2
74 01 48 4a be f1 bd b3 72 8b 55 85 b9 56 72 97
...
1f 14 1e e8 06

```

Entropy was **6.548 bits/byte**, so it was clearly encrypted or compressed. Instead of immediately recognizing the header bytes, we went full tunnel vision and threw literally everything at it:

* **Stego on the 95 JPEGs:**
* Dumped all 95 images with `pdfimages -j` and ran `steghide` with `stormcellardoor42`, `GHISLAINE`, and empty password → nothing


* Checked for trailing bytes after JPEG `FF D9` → nothing
* Checked EXIF comments across all 95 images → nothing


* **PDF internals:**
* Decompressed streams with `qpdf --qdf --object-streams=disable` and grepped every `/Type` and `%` comment → clean
* Checked XMP metadata (653 bytes) → completely stock LibreOffice XML


* **Brute-forcing the 133-byte tail as raw ciphertext:**
* Repeating-key XOR with `stormcellardoor42`, `GHISLAINE`, `ghislaine`, `EPSTEIN`, `island`, `zemi`, etc. (with offsets, reversed, and `key + i`)
* Single-byte XOR (all 256 values)
* Byte addition/subtraction mod 256
* RC4 and MD5/SHA1/SHA256-keystream XOR
* `zlib`, raw `deflate`, `gzip`, `bz2`, and `lzma` (both directly and *after* XORing)
* AES-256-ECB (`SHA256`) and AES-128-ECB (`MD5`) via `openssl`
* Crib-dragging `idk{` across the tail and checking for repeating key lengths (1–24)



Every single one printed nothing or pure garbage.

---

## 4. Stage 2: Stepping Back & Spotting OpenPGP

Finally stopping to list all raw findings cleanly made the real mistake obvious: the 133-byte tail wasn't custom raw ciphertext at all—it was a **standard file format**.

Looking at the first three bytes:

```text
8c 0d 04
```

* **`0x8c`** = OpenPGP old-format packet tag byte for **Tag 3 (Symmetric-Key Encrypted Session Key / SKESK)** with a 1-byte length field
* **`0x0d`** = packet length (13 bytes)
* **`0x04`** = version 4

So `stormcellardoor42` was just the **GPG passphrase**.

Extracting the bytes after `%%EOF` and decrypting with `gpg`:

```bash
python3 -c '
d = open("contracts.pdf", "rb").read()
tail = d[d.rfind(b"%%EOF") + 5:].lstrip(b"\r\n")
open("/tmp/tail.gpg", "wb").write(tail)
'
gpg --batch --passphrase "stormcellardoor42" -d /tmp/tail.gpg

```

Output:

```text
gpg: AES256.CFB encrypted data
gpg: encrypted with 1 passphrase
vqx{96a2_a5_j9l_gu8_o6t_0gr6a_p5zz6g8q}

```

---

## 5. Stage 3: ROT18

The decrypted string clearly has the `idk{...}` structure, just rotated:

* **Letters:** ROT13 (`a-z` shifted by 13)
* **Digits:** ROT5 (`0-9` shifted by 5)

```python
s = "vqx{96a2_a5_j9l_gu8_o6t_0gr6a_p5zz6g8q}"
out = []
for c in s:
    if 'a' <= c <= 'z':
        out.append(chr((ord(c) - ord('a') + 13) % 26 + ord('a')))
    elif '0' <= c <= '9':
        out.append(chr((ord(c) - ord('0') + 5) % 10 + ord('0')))
    else:
        out.append(c)
print("".join(out))

```

Result:

```text
idk{41n7_n0_w4y_th3_b1g_5te1n_c0mm1t3d}

```

---

## Takeaway

Don't forget to check packet/file headers (especially OpenPGP `0x8c 0x0d 0x04`) *before* spending 20 minutes throwing custom XOR/RC4/AES-ECB scripts at trailing bytes after `%%EOF`.

## LLM Usage
https://share.gemini.google/FlvtM9Ss3XY9
