---
title: Out of Scope
category: forensics
---

# Out of Scope

- **CTF:** BackdoorCTF
- **Category:** Forensics / Crypto
- **Flag:** `flag{c2p4_k3str3l_bl1nd_sp0t_715m}`

**Artifact:** `evidence.jpg` (C2PA-signed JPEG) plus `root_ca.pem`

## How I solved it, and who helped

I solved this in a chat with Claude, Anthropic’s AI assistant, and I want the writeup to say so. I ran every command on my own Kali machine and pasted the output back. Claude helped me read that output, suggested each next step and wrote most of the scripts. The step I took over myself was reading the seal token off the image, after Claude’s automated attempts kept missing.

| Step | What I did | What Claude did |
| --- | --- | --- |
| Recon | Ran `exiftool`, `strings` and `binwalk`, pasted the output | Spotted the vault assertion and recognised the time-lock structure |
| Time-lock | Ran the squaring script to the end | Checked N for weak factors and wrote the checkpointing script |
| Hidden region | Ran the segment walker and `xxd`, opened the images | Pointed at the second hash exclusion and wrote the decoder for the `BLND` segment |
| Seal token | Read it off the screenshots and insisted on testing my reading | Wrote wildcard and brute-force searches that all missed |
| Decryption | Ran the final test and got the flag | Wrote the test |

## TL;DR

The image carries a signed C2PA manifest chain with a custom `org.kestrel.vault` assertion. The vault is an AES-256-GCM ciphertext whose key is `SHA256(decimal(x_T) + ":" + seal_token)`. `x_T` comes from a Rivest-Shamir-Wagner time-lock puzzle (715,000,000 sequential squarings mod a 2048-bit N). The `seal_token` is hidden in a region of the file that the C2PA hash explicitly excludes: a raw 1-bit bitmap in an APP12 segment that has to be XORed with a visible halftone thumbnail. The token was `K3Y_9F2A_7C4B`.

## 1. Recon

`exiftool -a -u -G1 -s evidence.jpg` showed three nested manifests:

| Manifest | Generator | Title | Notes |
| --- | --- | --- | --- |
| `8bda74cf...` | GIMP 2.10.38 | `sky_plate_01.jpg` | original, creates a 400x300 halftone thumbnail |
| `a238c0b9...` | Darktable 4.8.1 | `sky_detail_plate.png` | crop 340x160 at (30,70), `rotate_90_cw`, halftone |
| `2e447c18...` | Darktable 4.8.1 | `sky_plate_export.jpg` | the active manifest; carries `org.kestrel.vault` |

The vault assertion contained:

- `TagN`: a 2048-bit modulus
- `TagA`: the base
- `TagT = 715000000`
- `Cipher = aes-256-gcm`, a 12-byte nonce, a 50-byte ciphertext (34 bytes plus the 16-byte GCM tag)
- `Hash = sha256`
- `Key_format = decimal(x_T) + ':' + seal_token`

The `root_ca.pem` I was given turned out to be the genuine anchor for the embedded signing chain (its subject key identifier matched the leaf certificate’s authority key identifier), so it was context rather than a hiding place.

## 2. The time-lock

The unlock value is `x_T = A^(2^T) mod N`. Claude checked N for easy structure (small factors, Fermat’s method) using the number I pasted and found none. Without the factorization there is no shortcut and no parallelism, so the only route is 715M sequential modular squarings.

I ran Claude’s script with GMP on my Kali box, checkpointing every 5M iterations:

```python
for _ in range(5_000_000):
    x = gmpy2.f_mod(x*x, N)
```

This produced a 617-digit `x_T`.

## 3. The seal token: the out-of-scope region

The active manifest’s `c2pa.hash.data` assertion listed two exclusions:

- offset 20, length 85405: the JUMBF manifest itself (normal)
- **offset 85425, length 6812**: not normal

Claude flagged that second range as the lead. A hash exclusion means those bytes can change without invalidating the signature. When I walked the JPEG segments I found what sits there: an APP12 (`0xEC`) segment starting with the magic `BLND`, followed by `00A0 0154` (160 x 340), then 6800 bytes. That is exactly 160 x 340 / 8, a raw 1-bit bitmap. The dimensions match the 160x340 halftone crop PNG that Darktable’s manifest recorded.

Claude wrote a script that carves the PNGs by signature and XORs the `BLND` bitmap with the visible crop, in both bit orders. I ran it and looked through the outputs. The MSB-first XOR, rotated, showed:

> SEAL TOKEN: K3Y\_9F2A\_7C4B

The nebula halftone dither sat on top of several glyphs, which made it hard to read.

## 4. Reading the token: where the automation failed and I trusted my eyes

This part was not clean, so I am recording how it actually went.

My first reading from the XOR output was `?3Y-9F2A_7C48`: one hidden glyph under a dark blob, and a last character I could not tell between `8` and `B`. Claude built wildcard and brute-force searches around that reading, and then widened them to other key derivations (HKDF, HMAC, PBKDF2, different AAD values, neighbouring squaring offsets). Nothing hit. Every one of those searches assumed a hyphen after `K3Y`, which came from my first reading, so none of them could ever have matched.

Then I opened the XOR image at native size on my phone, read the line as `K3Y_9F2A_7C4B`, and told Claude to trust my reading and just test it. Claude pointed out the mismatch (an underscore, not a hyphen) and gave me a one-shot test for that exact string. It decrypted on the first try.

## 5. Decryption

```python
k = hashlib.sha256(f"{x_T}:{tok}".encode()).digest()
AESGCM(k).decrypt(nonce, ct, None)
```

It hit on the first offset, with no AAD, giving the flag above. That also confirms the squaring result was exactly right and the SHA-256 derivation was right from the start. The only thing that had been wrong was the token’s separator.

## 6. Takeaways

- When brute-forcing over a noisy reading, fix only the characters I am sure of, and check that the structure (separators, length, case) is not itself an assumption.
- GCM is a perfect oracle: a failed tag means a wrong key, and a success verifies it. A wide search is safe, but only if the true answer is inside it.
- A careful human look at a clean, native-resolution rendering beat a lot of automated cleverness. The blur-and-threshold cleanup never produced a crop good enough to read.
- An early assumption that gets repeated by both of us is the first thing to re-examine when a systematic search keeps failing.
- “Trusted” in a C2PA validation only means the certificate chains to a configured anchor, and here the anchor was a self-issued root shipped with the evidence.
- Hash exclusions are a blind spot: anything in an excluded range can change, or carry hidden data, while the signature stays valid. A second excluded range beyond the manifest itself is a red flag.
- A time-lock puzzle cannot be shortcut. With a 2048-bit modulus and no known factors, 715M squarings is the price of admission.
- The key needed two secrets, the computed `x_T` and the hidden token, so neither the metadata nor the image alone was enough.

## Tools used

`exiftool`, `binwalk`, `xxd`, `strings`, `openssl`, ImageMagick (`convert`), Python (`gmpy2`, `cryptography`, `Pillow`, `numpy`), and Claude (Anthropic’s AI assistant) for analysis and scripting.

## LLM Usage Link
https://claude.ai/share/a3f53813-b1d2-4f82-8ba1-b0c96b68b71d

