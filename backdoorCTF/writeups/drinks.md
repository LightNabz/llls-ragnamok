---
title: Drinks
category: osint
---

# Drinks

- **CTF:** BackdoorCTF
- **Category:** OSINT
- **Author:** g4rud4
- **Flag:** `flag{bobby's bar_53.3474,-6.2603}`

# Drinks (OSINT) — Writeup

**Author:** `g4rud4`
**Category:** OSINT
**Flag format:** `flag{Place Name_Latitude,Longitude}`

- Place name entirely in lowercase, preserving all characters
- Both coordinates rounded to 4 decimal places using round half up
- No space after the comma separating the coordinates

> *My Spotify Wrapped tells me exactly what I listened to this year, but unfortunately, it doesn't tell me where I had my favourite drink. All I have left is this picture. Can you help me find the place so I can put it on repeat?*

---

## 1. Initial Triage (Metadata & Forensics)

First, I checked that `drinks.jpg` didn't contain hidden GPS coordinates, camera tags, or appended files:

```bash
exiftool drinks.jpg
strings drinks.jpg | tail -n 30
binwalk drinks.jpg
```

- `exiftool` showed a scrubbed JPEG (`1079x1421`, 164 kB) with only a generic Google sRGB ICC profile (`Google Inc. 2016`).
- `strings` and `binwalk` confirmed a clean JFIF stream with no trailing payloads.

The image carries no useful metadata, so this is pure OSINT geolocation.

---

## 2. Visual Analysis & Key Clues

- **UK/Ireland 3-pin Type G sockets** behind the cash register.
- **Hop House 13 draught font and circular LED wall sign.** Hop House 13 on draught is mainly associated with Ireland, which points toward the Irish market.
- **SuperValu milk jug** next to the sink (an Irish supermarket chain).
- **Small-venue setup:** a Sharp XE-A107 cash register, a standalone Tap2Pay card terminal, takeaway coffee cups, and a Campingaz unit under the counter.
- **Interior layout:** low dark suspended ceiling tiles, recessed downlights, warm LED strips lighting two horizontal faux-brick shelves, and a vertical wood-framed lightbox for the Hop House 13 sign.

Together these suggested a secondary bar, hostel bar, hotel lounge, or clubhouse rather than a high-volume city pub. I searched almost hundred of them, nothing clicks, although I noted some that looks similar.

---

## 3. False Leads & Pivoting

Searches against traditional pubs in Galway and Dublin (**Taaffes Bar**, **O'Connell's**, **Man O' War Gastro Pub**) were ruled out based on their interior layouts.

Then I decided to just Google Lens the picture, somehow exact picture appeared on a Reddit post (likely also the participant of BackdoorCTF, the post removed hours later, I swear it wasn't me).
https://www.reddit.com/r/GeoPuzzle/comments/1yossy4/can_anyone_recognise_this_pub_from_just_the_bar/

A community thread on `r/GeoPuzzle` then pointed to the venue:

> *"This looks like the bar area of the Abbey court hostel in Dublin. I was there 2 years ago. I don't have a picture myself but there is a really similar one on their Google maps"*
> — `VereevU`, `r/GeoPuzzle`
>
![](https://media.discordapp.net/attachments/1007878739486580787/1584022804767051927/image.png?ex=6b2883b2&is=6b273232&hm=b21c6047edf523c5c272a8b6eafca9079891c36126a1b6a0ea2a85e78e5f15c6&format=webp&quality=lossless)

Then I decided to check the hotel's website and found the bar, exact bar that is in the picture. As you can see beneath, same lamp, same shelf, same bricks.
![](https://media.discordapp.net/attachments/1007878739486580787/1584022621484220539/image.png?ex=6b288386&is=6b273206&hm=80bd188ff1f8015ac2f6cbe4b391313081d6c072d09d32a1d5d5137dba9c1754&format=webp&quality=lossless)



---
## 4. Verification

I cross-referenced the tip against the official **Abbey Court Hostel** website (29 Bachelors Walk, Dublin) and its Google Maps photos:

- The **"Dine and Drink"** video banner on the hostel's site shows the same LED-lit faux-brick back-bar, timber countertop, and dark suspended ceiling tiles.
- The hostel's Google Maps pin is at:
  - **Latitude:** `53.3474366` → `53.3474`
  - **Longitude:** `-6.2603459` → `-6.2603`

Source: <https://www.google.com/maps/place/Abbey+Court+Hostel/@53.3474366,-6.2603459>

*Note: above the bar in the hostel's promo video, a wooden sign names the on-site bar as **Bobby's Bar**. It has no separate Google Maps pin, so it shares the hostel's coordinates.*

---

## 5. Flag

The challenge asks for the name of the place where the drink was served, not just the building:

- `flag{abbey court hostel_53.3474,-6.2603}` → **incorrect**
- `flag{bobby's bar_53.3474,-6.2603}` → the bar's name from the sign inside the hostel, **correct!**

```
flag{bobby's bar_53.3474,-6.2603}
```

## AI Usage Link
https://share.gemini.google/9EQ7Z56WzMei

