# PORTFOLIO_SHADOW-PROTOCOL-CYBER-WARRIOR

**SHADOW PROTOCOL — Open-World Cyber Warrior Portfolio**

Interactive 3D futuristic open-world portfolio city and verified credential system for **Prasad Sudhir Thorat (CYBER WARRIOR)** — Integrated B.Tech CSE, Sanjivani University.

Live URL: https://portfolio-shadow-protocol-cyber-war.vercel.app/

## Screenshots

### Launch Portal
![SHADOW PROTOCOL Launch Portal](docs/screenshots/launch-screen.png)

### 3D Open-World Metropolis
![SHADOW PROTOCOL 3D Open-World City](docs/screenshots/open-world-city.png)

### Verified Certificate Vault
![Verified Certificate Vault](docs/screenshots/certificate-museum.png)

### Professional Recruiter Mode (PDF-Only Resume Download)
![Recruiter Mode Portfolio View](docs/screenshots/recruiter-mode.png)

### Admin Control Panel (Resume Version Control, Backups & Word/PDF Export)
![Admin Control Panel Resume & Backups](docs/screenshots/admin-panel.png)

## Features
- **3D Open-World City (`SHADOW PROTOCOL`)**: Built with React Three Fiber, Three.js, Drei, and Rapier featuring a grounded third-person Cyber Warrior character, WASD + Shift sprint + Space jump + Mouse/Pointer-lock camera + mobile touch joystick controls, GTA-style HUD, live radar minimap, and 4-tier adaptive graphics quality (`Low`, `Medium`, `High`, `Ultra`).
- **8 Portfolio Districts & 10 Furnished City Buildings**: All 18 city structures feature custom interiors, animated swinging glass entrance doors (`E` interact with auto-close), exterior signage, and collision detection.
- **Vehicles, AI Traffic & Humanoid Robots**: Drivable Cyber Sports Car (`F` to enter/exit, toggle Flying Car mode, wheel rotation & steering), autonomous two-wheel city motorcycles, AI road traffic, traffic signals, and patrolling humanoid security/service robots.
- **Certificate Museum (11 Interactive Categories)**: Displays verified certificates with real PDF page-1 & image thumbnail previews, full document viewer, credential IDs, verification links, and direct original file downloads.
- **Recruiter Mode & Conventional Navigation**: One-click switch to a clean conventional engineering summary with section jumps, Research Center (`IEEE OCIT 2026` & `IGI Global`), Project Hologram Lab, 10-Domain Skill Matrix, and Experience & Achievement Timeline.
- **Dynamic ATS Resume Engine & Format Control**: Public visitors view and download strictly the latest active published **PDF (`.pdf`)** ATS resume. Authenticated Administrators in `?admin=1` have private access to live PDF & Word (`.docx`) previews, **PDF (`.pdf`) & Word (`.docx`)** downloads, resume replacement, active/outdated version tracking, and automatic cleanup retaining the **latest 5** rollback backups in Supabase `public.portfolio_backups`.
- **Supabase-Backed Admin Control Panel (`?admin=1`)**: Role-based password authentication, full CRUD across Profile, Certificates (with instant PDF/image preview), Projects, Research, Career/Skills, and 3D Custom Buildings, draft preview staging, and verified rollback safeguards.

## Local Development
```bash
npm install
npm run dev
```

## Re-index Certificates
```bash
python scripts/index_certificates.py
```

## Production Build & Vercel Deployment
```bash
npm run build
```
Push to GitHub (`main`) and deploy via Vercel (`Framework Preset: Vite`, `Build Command: npm run build`, `Output Directory: dist`). `vercel.json` is pre-configured for SPA routing, `/api/*` serverless functions, and immutable asset caching.
