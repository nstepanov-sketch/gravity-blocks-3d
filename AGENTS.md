---
description: Mandatory 8/10+ Apple Arcade 3D PBR, audio, and iOS Safari PWA quality rules for Gravity Blocks 3D.
---

# Gravity Blocks 3D — Mandatory Quality & iOS Standards

- **Visual Bar:** Maintain true Three.js WebGL2 PBR rendering (sculpted rounded monolith, crisp beveled 3D crystal/themed tiles, selective HDR `UnrealBloomPass` on desktop WebGL2 without board haze, self-hosted `Fredoka` + `Rubik` + `JetBrains Mono` typography, and floating frosted-glass iOS UI with bespoke SVG icons).
- **iOS Safari Audio Rule:** Always unlock `AudioContext` and start background music (`bgmEl.play()`) **synchronously inside a `click` or `touchend` listener** (never only `pointerdown` or inside async callbacks), so standalone iPhone Home Screen PWAs and cross-origin launches from `santi-world` always play music cleanly on first tap.
- **Service Worker Rule:** Use **network-first** for HTML/JS/CSS (cache-first only for immutable `.mp3`, `.woff2`, `.webp`, `.png`) and bump `CACHE_NAME` on every release.
- **Verification Gate:** Before deploying, verify in Playwright **WebKit** and **Chromium** at both Desktop (`1440x860`) and iPhone (`390x844`) with zero console/page errors, zero failed network requests, and visually inspected screenshots.
