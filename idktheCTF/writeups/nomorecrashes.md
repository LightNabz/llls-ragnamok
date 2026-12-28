---
title: No More Crashes
category: pwn
---

# No More Crashes

- **CTF:** idktheCTF
- **Category:** Pwn
- **Points:** 200
- **Solver:** nabnab
- **Flag:** `idk{1dk_H0w_4_Cr45H_6Av3_y0U_tH3_f146_9b3ea409970ff62d11813c552}`

## Challenge Prompt
> My programs always run into segmentation faults and it's so annoying! Luckily for me, I found a way to make segmentation faults never crash the program ever again.

Connection: `nc 0.cloud.chals.io 31038`
Files: `vuln.bin`, `libc.so.6`, `ld-linux-x86-64.so.2`

## Walkthrough

### 1. Reversing the binary
The binary is stripped and has no `main` symbol, so I disassembled it with `objdump` and worked through the functions using their call targets and strings. The key pieces:

| Address | What it does |
| --- | --- |
| `0x401647` | Installs `0x4012c5` as the SIGSEGV handler via `__sysv_signal` |
| `0x401665` | `_setjmp(0x404120)` saves a jump buffer that the handler `longjmp`s back to after a crash |
| `0x401677` | Debug function that hex-dumps the 200-byte jump buffer to the user |
| `0x401690` | `gets(0x4040e0)`, an unbounded read into a global buffer |
| `0x4016a6` | Stores the function pointer `0x401371` at `0x4041f8` |
| `0x4017d0` | At the end of `main`, calls the pointer stored at `0x4041f8` |
| `0x401246` | Hidden function that opens `flag.txt`, prints it, and calls `exit(0)` |

### 2. The "fix" is the vulnerability
The handler recovers from segfaults by `longjmp`ing to the saved buffer. Two things make that exploitable:

- **Leak:** The debug function prints the jump buffer. Its saved rbp, rsp, and pc are mangled with glibc's pointer guard, but the pc was saved from a known return address (`0x40166a`). That lets us recover the guard with `guard = ror(mangled_pc, 0x11) ^ 0x40166a`, then unmangle rsp.
- **Overwrite:** `gets(0x4040e0)` sits 0x40 bytes below the jump buffer at `0x404120`. Sending 0x40 bytes of padding followed by forged, mangled rbp, rsp, and pc values overwrites the buffer.

### 3. Triggering the crash
The menu accepts `yes`, `no`, and `idk`. Sending `idk` three times writes `1` to the low bytes of the function pointer at `0x4041f8`. When `main` reaches its end, it calls address `0x1`, which segfaults.

### 4. Redirecting control flow
The handler runs and calls `longjmp` with the forged buffer. The `longjmp` restores rsp and rbp from the forged values and jumps to `0x401246`, which prints the flag.

The mangling helpers, using the leaked guard:

```python
def mangle(v, g): return rol(v ^ g, 0x11)
guard   = ror(m_pc, 0x11) ^ 0x40166a
rsp     = ror(m_rsp, 0x11) ^ guard
payload = b"A" * 0x40 + p64(0) + p64(mangle(rbp, guard)) + p64(0)*4 \
          + p64(mangle(rsp_new, guard)) + p64(mangle(0x401246, guard))
```

The full script is in [here](../scripts/nomorecrashes.py). The new stack pointer is chosen to be 16-byte aligned plus 8 at function entry, which keeps glibc's `fopen` and `puts` happy.

Finally, we attack the remote server, then...
<img src="images/nmcsolve.png">

BAAM! The flag!

## Flag
```
idk{1dk_H0w_4_Cr45H_6Av3_y0U_tH3_f146_9b3ea409970ff62d11813c552}
```