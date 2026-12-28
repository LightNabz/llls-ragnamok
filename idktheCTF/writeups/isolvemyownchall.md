---
title: I solved my own chall
category: osint
---

# I solved my own chall

- **CTF:** idktheCTF
- **Category:** OSINT
- **Points:** 400
- **Author:** Qu1ck5h0t
- **Solver:** nabnab
- **Flag:** `idk{c0pP3rsm1th_o3ly_usef00l_iff_yo_a_d4m_Ghub_L4rp3r}`

## Challenge Prompt
> I made this really cool crypto chall that I solved but now I can't find it anywhere lololol

---

## TL;DR

1. OSINT the author's GitHub Pages repo and find a deleted-from-the-site writeup (`writeup.html`) still sitting in the repo.
2. The page embeds screenshots of a 2048-bit RSA challenge: `n`, `c`, the encryption script, and the **leading 167 digits of `q`**.
3. Knowing roughly the top 54% of a prime factor means Coppersmith's small-roots method recovers the rest, so factor `n` and decrypt.

---

## Walkthrough

### 1. Recon on the Author (`Qu1ck5h0t`)
Starting with just the challenge author's handle, **Qu1ck5h0t**, the first stop was GitHub (`github.com/Qu1ck5h0t`), which links out to their personal site (`qu1ck5h0t.xyz` / `qu1ck5h0t.github.io`) and several CTF/crypto repositories:
- `Cryptodocs` - a crypto wiki/docs repo (`qu1ck5h0t.xyz/ctf/docs`)
- `CTF Writeups` (`qu1ck5h0t.xyz/ctf/writeups/`)
- `Cryptohack Scripts`

A quick detour into `qu1ck5h0t.xyz/ctf/docs#primes` turned up an interactive beginner Fermat primality test chall (`qu1ck{341}`), which ended up just being part of the basic crypto guide rather than the missing challenge.

### 2. Finding the Deleted Writeup
Digging into the **`qu1ck5h0t.github.io`** repository under `ctf/writeups/` turned up a stray file that wasn't linked on the live site:

- **File:** `qu1ck5h0t.github.io/ctf/writeups/writeup.html` (commit `22c40b0`, message: `"fahhh"`, ~99 lines / 123 KB)
- **Title:** `Qu1ck5h0t's writeups - I solved my own chall`

![](images/qccommit.png)

At the bottom of the page, the author admits they didn't want to solve their own 2048-bit RSA challenge and were going to delete the file, ending with `flag: none.`.

![](images/qchtml.png)

### 3. Analyzing the Embedded Screenshots
The 123 KB HTML file contained three base64-embedded PNG screenshots with parts redacted in black:

| Screenshot | Image | Contents |
| --- | --- | --- |
| **1. Modulus & Ciphertext** | <img src="images/qcchall1.png" alt="n and c output" width="250"> | Outputs for **`n`** (2048-bit RSA modulus) and **`c`** (ciphertext). |
| **2. Encryption Script** | <img src="images/qcchall2.png" alt="Encryption script" width="250"> | Standard textbook RSA encryption script (`n = p * q`, `e = 65537`, redacted `flag = b'...'`). |
| **3. Leaked Prime** | <img src="images/qcchall3.png" alt="Partial leak of q" width="250"> | Partial leak of **`q`**, showing the leading 167 digits while redacting the lower portion. |

The encryption script is plain textbook RSA with no padding:

```python
n = p * q
e = 65537
flag = b'...'  # redacted
c = pow(int.from_bytes(flag, "big"), e, n)
print(f"{n = }")
print(f"{c = }")
```

The writeup also dropped the hint pointing straight to the intended attack:
> *"You know what, I'm just gonna take a peek at the key.... Maybe from there I could do something with **c********h's method** to recover the small root in polynomial time....."*

That is **Coppersmith's method**: given a polynomial and a modulus with a hidden factor, you can find small roots in polynomial time. Applied to RSA, if you know enough of the high bits of a prime, you can recover the rest.

### 4. Extracting Numbers & Solving with Coppersmith's Method

1. **OCR & Verification:** Extracted `n`, `c`, and the visible 167 leading digits of `q` from the embedded PNGs using multi-scale OCR with per-character voting. The only ambiguity was two digits on line 2 of `n` (`404...` vs `444...`); `444...` matched the image and gave a clean 2048-bit `n`.
2. **Polynomial Setup:** Since `q` is 1024 bits (~309 decimal digits), there are `k = 142` unknown trailing digits:

   $$q = Q_{\text{known}} \cdot 10^{142} + x, \quad f(x) = Q_{\text{known}} \cdot 10^{142} + x$$

   The unknown root satisfies $x < 10^{142} \approx 2^{472}$, which is well below the $n^{0.25} \approx 2^{512}$ bound for recovering a factor with known high bits.
3. **Lattice Reduction (Howgrave-Graham / Coppersmith):** Built a lattice with $m = t = 6$, reduced it with LLL (`fpylll`), and recovered the integer root of the shortest vector. Taking $\gcd(f(x), n)$ yielded the full prime factor `q`. Testing `k = 141` failed, while `k = 142` factored `n` cleanly. That clean factorization also confirms the OCR of `n` was correct.
4. **Decryption:** Computed $p = n / q$, $d = e^{-1} \bmod (p - 1)(q - 1)$, and decrypted $m = c^d \bmod n$.

---

## Solve Scripts

Requirements: `pip install fpylll cysignals pillow` and `tesseract` installed.

### `ocr.py` - extract `n` and `c` from the screenshot

```python
from PIL import Image
import subprocess, collections

IMG = "n_c.png"  # green-on-black screenshot of n and c
# y-ranges of each text line (found by scanning for green pixels)
rows = [(8,21),(31,44),(54,67),(77,90),(100,113),(123,136),
        (146,159),(169,182),(192,205),(215,228),(238,251),(261,274)]
# expected digit counts per line (the "n = " / "c = " prefix costs 4 chars)
exp = [116,120,120,120,120,21, 116,120,120,120,120,20]

im = Image.open(IMG).convert("L")

def tess(img):
    img.save("t.png")
    return subprocess.run(
        ["tesseract", "t.png", "-", "--psm", "7",
         "-c", "tessedit_char_whitelist=0123456789"],
        capture_output=True, text=True).stdout.strip()

out = []
for (a, b), want in zip(rows, exp):
    cands = []
    for sc in (2, 3, 4, 5, 6):
        for pad in (3, 5):
            g = im.crop((0, a - pad, im.width, b + pad + 1))
            g = Image.eval(g, lambda x: 255 - x)
            g = g.resize((g.width * sc, g.height * sc), Image.BICUBIC)
            cands.append(tess(g))
    good = [s for s in cands if len(s) == want]      # keep right-length reads
    line = "".join(
        collections.Counter(s[i] for s in good).most_common(1)[0][0]
        for i in range(want))                         # per-character vote
    out.append(line)

open("final.txt", "w").write("\n".join(out))
```

### `solve.py` - Coppersmith + decrypt

```python
import sys
from math import gcd, comb
from fpylll import IntegerMatrix, LLL

L = open("final.txt").read().split("\n")
L[2] = "444" + L[2][3:]   # manual fix: OCR tied 404/444, the image shows 444
n = int("".join(L[0:6]))
c = int("".join(L[6:12]))
e = 65537

# visible leading digits of q (the redacted tail is unknown)
Q = ("147078326583991532198775131058785053638265324596883057095987983996196480451787224687794615447774454026721235459415692072779"
     "53013120611245779305257463224507917648121089")

def coppersmith_rows(a, X, N, m, t):
    """Howgrave-Graham lattice for f(x) = x + a, root mod a divisor of N."""
    polys = []
    for i in range(m + 1):                            # N^(m-i) * f^i
        polys.append([N**(m-i) * comb(i, j) * a**(i-j) for j in range(i + 1)])
    for j in range(1, t + 1):                         # x^j * f^m
        polys.append([0]*j + [comb(m, k) * a**(m-k) for k in range(m + 1)])
    d = max(len(p) for p in polys)
    M = IntegerMatrix(len(polys), d)
    for r, p in enumerate(polys):
        for i, v in enumerate(p):
            M[r, i] = v * X**i                        # scale columns by X^i
    LLL.reduction(M)
    for r in range(M.nrows):                          # undo scaling
        yield [M[r, k] // X**k for k in range(d)]

def ev(row, v):
    r = 0
    for cf in reversed(row):
        r = r * v + cf
    return r

def int_roots(row, X):
    """Integer roots in [0, X] via sign-change scan + bisection."""
    pts = [X * i // 2000 for i in range(2001)]
    vals = [ev(row, p) for p in pts]
    out = []
    for i in range(2000):
        if vals[i] == 0:
            out.append(pts[i])
        elif vals[i] * vals[i+1] < 0:
            lo, hi, pos = pts[i], pts[i+1], vals[i] > 0
            while hi - lo > 1:
                mid = (lo + hi) // 2
                if (ev(row, mid) > 0) == pos:
                    lo = mid
                else:
                    hi = mid
            out += [lo, hi]
    return out

# q is ~309 digits and Q has 167 -> 141 or 142 unknown digits
for k in (141, 142):
    a, X = int(Q) * 10**k, 10**k
    row = next(coppersmith_rows(a, X, n, 6, 6))       # shortest reduced vector
    for r in int_roots(row, X):
        q = gcd(a + r, n)
        if 1 < q < n:
            p = n // q
            d = pow(e, -1, (p - 1) * (q - 1))
            m = pow(c, d, n)
            print("k =", k)
            print(m.to_bytes((m.bit_length() + 7) // 8, "big"))
            sys.exit()
    print("no luck for k =", k)
```

Run with `python3 ocr.py && python3 solve.py`. Expected output:

```
no luck for k = 141
k = 142
b'idk{c0pP3rsm1th_o3ly_usef00l_iff_yo_a_d4m_Ghub_L4rp3r}'
```

### SageMath equivalent

```python
R.<x> = PolynomialRing(Zmod(n))
f = int(Q) * 10**142 + x
r = f.small_roots(X=10**142, beta=0.5)[0]
q = gcd(int(f(r)), n)
p = n // q
d = inverse_mod(65537, (p - 1) * (q - 1))
print(int(pow(c, d, n)).to_bytes(128, "big").lstrip(b"\x00"))
```

---

## Notes & Takeaways

- **Why it works:** For an RSA prime of $b$ bits, knowing roughly the top half of its bits is enough for Coppersmith. Here about 54% of `q` was visible, so the attack succeeds comfortably.
- **Digit count matters:** The leak is in decimal, so the number of unknown digits (`k`) has to be right. Since `q` could be 308 or 309 digits, trying both `k = 141` and `k = 142` is cheap, and a wrong `k` simply finds no root.
- **OCR errors:** Any wrong digit in `n` would make the gcd step fail, so a successful factorization doubles as a checksum for the OCR of `n`. `c` has no such check, but the decrypted plaintext being readable confirms it.
- **The OSINT step is the real gate:** the crypto is a standard partial-prime-leak exercise. The challenge was locating a file the author had tried to delete.

---

## Flag

```
idk{c0pP3rsm1th_o3ly_usef00l_iff_yo_a_d4m_Ghub_L4rp3r}
```

## LLM Usage
https://share.gemini.google/bzL2KuaIj9Ut

https://claude.ai/share/3e9e25dd-0303-44d8-b67b-75619bcfb53c