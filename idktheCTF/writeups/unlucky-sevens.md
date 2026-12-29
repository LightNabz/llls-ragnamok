---
title: unlucky sevens
category: crypto
---

# unlucky sevens

- **CTF:** idktheCTF
- **Category:** Crypto
- **Points:** 400
- **Author:** zemi
- **Solver:** Ayas
- **Flag:** `idk{h4mm1ng_7s_ar3_lucky_6s}`

> *Some sevens were never meant to be trusted. Good thing luck corrects itself. But bad luck always leaves a trail.*

**File:** message.txt, berisi 56 blok 7 digit yang hanya terdiri dari angka 6 dan 7.

```text
7666666 6667766 6667666 6676767 7766667 7776667 7667666
6777666 7767677 7777766 7677766 7666776 6666667 6777767
6666766 6667766 6766777 7776767 7767767 7676667 7667666
7766766 7666667 7767676 7766767 6776776 7666666 6666667
7766766 6776666 7767677 6766777 6667666 7666666 7766767
6767666 7666777 7666776 6666676 7666666 7666666 6766776
6667766 6667676 6667666 7776776 7767767 6667666 6667676
6776766 6666676 7766667 6766666 6666777 6676666 7776777
```

**Tools:** Google AI Mode, Python di Kali Linux (WSL)

## Langkah Penyelesaian

1.  Angka dipetakan menjadi bit: 6 = 0 dan 7 = 1.

2.  Tiap blok 7-bit diperlakukan sebagai **Hamming(7,4)**. Syndrome menunjukkan posisi bit yang salah, lalu bit itu dibalik.

3.  Empat bit data dari tiap blok digabung menjadi 28 byte:

```text
040d184c1c460c045d1d46325e00681500523600064206102c01070f
```

4.  Empat byte pertama di-XOR dengan `idk{` (awalan flag yang diketahui), hasilnya `mis7`.

5.  Dengan *crib dragging* (menggeser kata tebakan), kata trail menghasilkan potongan `h4mm1`. Dari situ kunci berulang disimpulkan sebagai `mis7trails!`.

6.  XOR 28 byte dengan kunci tersebut menghasilkan flag.

## Script

Juga tersimpan di [`scripts/unlucky-sevens.py`](../scripts/unlucky-sevens.py).

```python
blocks = open("message.txt").read().split()
nibbles = []
for w in blocks:
    b = [int(c == "7") for c in w]
    err = ((b[0]^b[2]^b[4]^b[6])
           + 2*(b[1]^b[2]^b[5]^b[6])
           + 4*(b[3]^b[4]^b[5]^b[6]))
    if err:
        b[err-1] ^= 1
    nibbles.append(f"{b[2]}{b[4]}{b[5]}{b[6]}")
bits = "".join(nibbles)
data = bytes(int(bits[i:i+8], 2) for i in range(0, len(bits), 8))
key = b"mis7trails!"
print(bytes(x ^ key[i % len(key)] for i, x in enumerate(data)).decode())
```

## Flag

`idk{h4mm1ng_7s_ar3_lucky_6s}`

## Link Penggunaan AI

<https://share.google/aimode/BI6zJnzwfZZ2LRtdL>
