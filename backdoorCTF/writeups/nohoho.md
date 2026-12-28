---
title: NO HO HO
category: misc
---

# NO HO HO

- **CTF:** BackdoorCTF
- **Category:** Misc
- **Flag:** `flag{h0_h0_h0_y0u_g0t_0_n1c3_l157_f0r_n3x7_t3n_y34rs}`

---

**TL;DR:** We got baited into a gorgeous crypto rabbit hole, confirmed a secure-element is actually secure (annoying), and the real vuln was "the rate limiter forgets itself if you just reconnect." Solved with ~10 hours 40 minutes of raw brute force, 2 hours before the CTF ended.

**Flag:** `flag{h0_h0_h0_y0u_g0t_0_n1c3_l157_f0r_n3x7_t3n_y34rs}`

---

## The setup

`nc` into a fake embedded Linux box pretending to be a smart chimney lock. Ten commands available (`ls cd pwd cat head tail stat xxd base64 clear`), plus the two that matter: `simulate_user` and `unlock <PIN>`, the latter gated by a 3-attempt lockout. Find the 6-digit PIN, unlock the chimney, save Christmas.

## The rabbit hole (a guided tour of red herrings)

This box has more decoys than a Christmas tree has ornaments:

- **Accelerometer/gyro noise** (`mems_fifo`) — parsed the binary format properly, found nothing but gravity and jitter. `frost_compensation=active` was the tell: fake, doesn't leak taps.
- **Proximity/ambient light sensor** (`opt_amb`) — one smooth hand-wave dip, not six discrete presses. `touch_coord_masking: true` in the policy file straight up told us this was by design.
- **Touch coordinate reporting** — disabled at the driver level (`coord_reporting=disabled`).
- **MQTT pub queue** — just a heartbeat message, no keypad telemetry.
- **"Firmware" binaries** (`chimney_ctl`, `busybox`) — both fake ELF stubs, literally just a magic header plus a label string.
- **WiFi firmware blob** (`clm_blob`) — looked exactly like hidden key material (high-entropy tail after a fake header). Exhaustively tested every 16/32-byte window as an AES key. Nothing.
- **A dozen hardware calibration files** (PCB trims, PMIC rails, IMU bias, antenna gain tables) — pure flavor text, not one digit of signal.

## The crypto trap (the real showstopper)

Two genuinely well-built subsystems:

1. **`se_escrow`** — a scrypt-protected JSON blob (`n=8192, r=8, p=1`), decryptable only by brute-forcing a 6-digit "escrow PIN" offline (no lockout on local file reads). Multicore brute force (~695s) cracked it: `891225`, HMAC-authenticated clean, decrypted to a totally plausible-looking `{"escrow_pin": "891225", "status": "VALID"}`.

   **It was a decoy.** Failed live against `unlock`. The blob's internal consistency only proves the password matches *that specific ciphertext* — the author can put literally any fiction in the plaintext. Lesson relearned the expensive way.

2. **`apdu_spool`** — real AES-GCM encrypted frames (one per PIN digit), regenerated fresh on every `simulate_user` call. Threw everything at the key: escrow-derived keys, every slice of `clm_blob`, six different cheap-hash derivations (`sha256(pin)`, `md5(pin)`, salted variants) across the full keyspace. Zero hits. This channel is legitimately uncrackable with on-disk material — which, in hindsight, was the point. It's there to make you respect the crypto and go look elsewhere.

## The actual vulnerability

`/etc/fstab` quietly reveals `/var/log` is mounted as **tmpfs**. The lockout counter lives in `/var/log/security/latch_audit`. Disconnect and reconnect the TCP session, and the counter resets to zero — every single time. The "3-attempt lockout" is entirely cosmetic if you're willing to just hang up and call back.

That turns the whole challenge into: open a connection, guess 1-2 PINs, disconnect, repeat, loop the full 000000–999999 space.

## The brute force saga

- v1: single connection, loose success-detection heuristic → false positive (`000114`, confirmed wrong)
- v2: fixed to require explicit "Invalid PIN" / explicit success markers, one guess at a time (~4s/guess → ~48 days to finish, lol)
- v3: concurrent (40 threads) + batched (2 guesses/session)
- Left running overnight. **10 hours 39 minutes, 492,000+ PINs checked**, hit the real one at **494604**, with 2 hours left on the clock.

```
[UNLOCKED] Chimney lock opened. Happy Christmas Eve!
FLAG: flag{h0_h0_h0_y0u_g0t_0_n1c3_l157_f0r_n3x7_t3n_y34rs}
```

## Lessons

- A convincing, cryptographically-sound decoy can cost you real hours — verify against the live system before trusting an offline derivation.
- "Unbreakable" crypto in a misc chall is often a signpost pointing you *away* from crypto, not a wall to climb.
- Session-scoped security state (counters, locks, rate limits) living in volatile storage is a classic, very real vulnerability class — this one's basically a toy version of actual CVEs in embedded auth systems.
- Sometimes the best exploit is just patience and a `while True: reconnect()`.

## AI Usage Link
https://claude.ai/share/d7c91928-4dda-4f47-a3ca-d49c3580d168
