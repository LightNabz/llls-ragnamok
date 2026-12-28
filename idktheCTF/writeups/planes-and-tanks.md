---
title: Planes and tanks
category: osint
---

# Planes and tanks

- **CTF:** idktheCTF
- **Category:** OSINT
- **Points:** 300
- **Solver:** nabnab
- **Flag:** `idk{32.92,-85.97-lake_martin_invitational_marching_contest}`

## Challenge Prompt
> I was competing at an event and when I got there the had a ton of cool military equipment.  
> Flag: latitude, longitude-name of the event name

---

## Pictures Given
<img src="images/pt1.jpg" alt="Picture 1" width="200">
<img src="images/pt2.jpg" alt="Picture 1" width="200">

## Walkthrough

### 1. Vehicle & Aircraft Identification
From the two provided photos (`1.jpg` and `2.jpg`), we can spot three static military displays next to a set of stadium bleachers and a small monument:
| Vehicle | Notes |
| --- | --- |
| <img src="images/patton.png" alt="M48/M60 Patton" width="200"> | **Main battle tank:** M48/M60 Patton, just look at how beautiful that 90mm |
| <img src="images/duster.png" alt="M42 Duster" width="200"> | **Open-top AA vehicle:** M42 Duster (on the M41 Walker Bulldog chassis), one of the rat SPAA in War Thunder! |
| <img src="images/corsair.png" alt="A-7D/E Corsair II" width="200"> | **Pedestal-mounted jet:** A-7D/E Corsair II (identifiable by the chin air intake under the nose, high-mounted swept wing, and fuselage-mounted 20mm M61 Vulcan cannon) |

My unemployed months with War Thunder finally paid up lolol xD

### 2. Regional Narrowing (License Plate & Shirts)
Zooming into the background clues narrows the location to East-Central Alabama:
| Clue | Image | Analysis |
| --- | --- | --- |
| **Black Chevrolet Suburban license plate (`62A06PC`)** | <img src="images/license-plate.png" alt="License plate 62A06PC" width="200"> | In Alabama's county-prefix system, `62` belongs to **Tallapoosa County**. |
| **Maroon shirt (`"THE SOUNDS OF A GENERATION"`)** | <img src="images/redshirt.png" alt="Maroon red shirt" width="200"> | Matches the 2026 marching band theme for nearby **Sylacauga High School**, pointing to a high school marching band competition in the area. |

### 3. Locating the Venue
Searching for a park/stadium in Tallapoosa County, Alabama with a static **A-7D Corsair II**, **Patton** tank, and monument leads directly to **Charles E. Bailey Football Stadium** (part of the Charles E. Bailey Sr. Sportplex) in **Alexander City, Alabama** (`2215 Sportplex Blvd, Alexander City, AL 35010`).

Google Maps gives the stadium coordinates as:
- **Latitude:** `32.9241321` → `32.92`
- **Longitude:** `-85.9762731` → `-85.97` *(truncated to two decimal places rather than rounded to `-85.98`)*

### 4. Identifying the Event
The five-word marching band competition hosted at Charles E. Bailey Football Stadium is the **Lake Martin Invitational Marching Contest**.

<img src="images/ptlocation.png" alt="License plate 62A06PC" width="300">
<img src="images/ptevent.png" alt="License plate 62A06PC" width="400">

---

## Flag
```
idk{32.92,-85.97-lake_martin_invitational_marching_contest}
```

## LLM Usage
https://share.gemini.google/TUGGEr49SnQL