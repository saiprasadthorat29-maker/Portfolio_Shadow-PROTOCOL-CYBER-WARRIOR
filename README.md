# ⚔️ SHADOW PROTOCOL — Cyber Warrior Portfolio

<p align="center">
  <img src="https://img.shields.io/badge/SHADOW-PROTOCOL-00E5FF?style=for-the-badge" alt="Shadow Protocol" />
  <img src="https://img.shields.io/badge/STATUS-LIVE-00C853?style=for-the-badge" alt="Live" />
  <img src="https://img.shields.io/badge/DEPLOYMENT-VERCEL-7C4DFF?style=for-the-badge&logo=vercel" alt="Vercel" />
</p>

<h3 align="center">ENTER THE CYBER WORLD. EXPLORE THE WARRIOR'S JOURNEY.</h3>

<p align="center">
  An interactive 3D open-world portfolio city and verified professional credential platform for
  <strong>Prasad Sudhir Thorat</strong> — Integrated B.Tech CSE, Sanjivani University.
</p>

<p align="center">
  🌐 <strong>LIVE PORTFOLIO:</strong>
  <a href="https://portfolio-shadow-protocol-cyber-war.vercel.app/">Open SHADOW PROTOCOL</a>
</p>

---

## 📸 Project Screenshots

The screenshots below showcase the deployed **SHADOW PROTOCOL** 3D open world, Recruiter Mode, Verified Certificate Vault, and Supabase-backed Admin Control Panel.

### 1. Portfolio Landing Portal

![SHADOW PROTOCOL Landing Portal](docs/images/portfolio-homepage.webp)

The Launch Portal presents the **CYBER WARRIOR** identity (`Prasad Sudhir Thorat — WELCOME IN SHADOW PROTOCOL WORLD`), asset streaming telemetry, accessibility & adaptive graphics presets (`Low`, `Medium`, `High`, `Ultra`), and direct entry to the 3D metropolis, Recruiter Mode, Conventional Navigation, and Admin Sync.

### 2. Interactive 3D Open-World Metropolis

![SHADOW PROTOCOL 3D Open-World City](docs/screenshots/open-world-city.png)

A walkable AAA-inspired 3D metropolis built with React Three Fiber, Three.js, Drei, and Rapier featuring a grounded Cyber Warrior character, GTA-style HUD & radar minimap, drivable sports car (including Flying Car toggle), autonomous two-wheel city motorcycles, AI traffic & signals, and patrolling humanoid robots.

### 3. Recruiter Mode (PDF-Only Resume Download)

![Recruiter Mode Professional Portfolio](docs/screenshots/recruiter-mode.png)

A direct conventional portfolio mode for recruiters providing instant access to overview, contact links, the latest published active ATS resume (`PDF` download only), experience & education, research manuscripts, project holograms, 10-domain skill matrix, and verified certificates.

### 4. Verified Certificate Vault (48 Indexed Credentials)

![Verified Certificate Vault](docs/screenshots/certificate-museum.png)

Displays verified certificates across 11 interactive categories with real PDF page-1 and image thumbnail previews, search & category filters, full document inspection, credential IDs, verification URLs, and original downloads.

### 5. Certificate CRUD & Instant PDF Preview

![Certificate Management Interface](docs/images/certification-management.webp)

Administrators can add, search, categorize, upload PDFs or images with live preview rendering, and publish verified certificates into Supabase.

### 6. Admin Resume Control, Automatic Version Cleanup & Format Export

![Admin Resume Control & Backups](docs/screenshots/admin-panel.png)

Private Admin workspace supporting editing resume content, uploading/replacing PDF resumes with validation, previewing both **PDF (`.pdf`)** and **Word (`.docx`)** before publishing, downloading **PDF (`.pdf`)** or **Word (`.docx`)**, tracking `ACTIVE` vs. `OUTDATED` versions, automatic cleanup after verified publish, and retaining the **latest 5 rollback backups** in `public.portfolio_backups`.

### 7. LinkedIn Synchronization & Activity Log

![LinkedIn Synchronization Panel](docs/images/admin-linkedin-sync.webp)

Supports LinkedIn OAuth/OIDC status checks, LinkedIn archive import (`.zip` / `.csv` / `.json`), pending approval diff review, and publish history logging.

### 8. Role-Based Admin Authentication

![Admin Authentication Screen](docs/images/admin-authentication.webp)

Password-protected access (`?admin=1`) backed by Supabase Auth (`app_metadata.role === 'admin'`), HttpOnly signed session cookies, and Postgres Row Level Security (RLS).

---

## 🚀 About the Project

**SHADOW PROTOCOL** transforms an engineering portfolio into a playable open-world cyber metropolis backed by live Supabase persistence, verified credential management, and an ATS-friendly dynamic resume engine.

### Core Highlights

- **Open-World 3D City Exploration**: 8 portfolio districts + 10 accessible furnished city buildings (18 interactive buildings total), each with exterior signage, animated swinging glass doors (`E` interact with auto-close), and custom walkable interiors.
- **Vehicles & Living City AI**: Drivable Cyber Sports Car (`F` to enter/exit, Flying Car flight toggle), balanced two-wheel autonomous motorcycles, moving road traffic, traffic signals, and humanoid patrol & interior service robots.
- **Automatic Resume Version Cleanup & Rollback Control**: Publishing a new version verifies the live `portfolio_state` write first, marks older versions `outdated`, removes unreferenced obsolete `resumes/` storage files, and preserves only the **latest 5** rollback backups in `public.portfolio_backups`.
- **Dual-Audience Resume Downloads**: Public visitors only see and download the latest active **PDF (`.pdf`)** ATS resume; private **Word (`.docx`)** generation, previewing, and editing remain exclusive to authenticated Admin sessions.

---

## 🌆 3D Metropolis Controls & Districts

### Controls

- **Desktop**: `W A S D` Move · `Shift` Sprint · `Space` Jump · `Mouse / C` Camera · `E` Interact / Open Doors · `F` Enter/Exit Vehicle · `1–8` District Warp · `N` Portfolio Directory · `M` City Map · `Esc` Pause
- **Mobile**: Virtual movement joystick, touch camera drag, and dedicated Jump / Sprint / Interact HUD buttons

### 8 Portfolio Districts

| Hotkey | District | Content |
|---|---|---|
| `1` | Command Center | Cyber Warrior identity, InternsPort internship & leadership |
| `2` | Cyber Operations Center | Cybersecurity ops, defensive tooling & 10-Domain Skill Matrix |
| `3` | Project Hologram Lab | Software, AI & embedded systems (PhishGuahrd, SIBSA CONNECT, BARBER PRO, ESP32 Air Mouse, etc.) |
| `4` | Research Intelligence Room | IEEE OCIT 2026 & IGI Global research manuscripts |
| `5` | Certificate Museum | 11 interactive certification floors with PDF page-1 / image previews |
| `6` | Recruitment Headquarters | Latest active ATS PDF resume, LinkedIn, GitHub, Calendly & contacts |
| `7` | Education Campus | Sanjivani University — Integrated B.Tech CSE timeline & coursework |
| `8` | Career Achievement Hall | Chronological timeline of hackathons, awards & leadership milestones |

Plus **10 additional furnished city structures** (Cyber Residences, Nexus Tower, Sentinel Plaza, Quantum Corp, Apex Data Center, Aero Tower, Orbit Labs, Helion Exchange, Horizon BioTech, Citadel Security) and Admin-created custom buildings.

---

## 🔍 Certificate Indexing Pipeline

Run the local asset indexer to unpack certificate archives, run text/OCR extraction fallback, SHA-256 deduplicate, flag uncertain OCR or sensitive documents, generate thumbnails, and update `src/data/certificates.json`:

```bash
python scripts/index_certificates.py
```

---

## 🛠️ Technology Stack

| Layer | Technologies |
|---|---|
| **3D World & Physics** | Three.js, React Three Fiber (`@react-three/fiber`), Drei (`@react-three/drei`), Rapier (`@react-three/rapier`), Postprocessing |
| **Frontend & UI** | React 18, Vite 6, Lucide React |
| **Resume Engines** | `jspdf` (Public & Admin ATS PDF), `docx` (Admin-only lazy `.docx` generator), `pdfjs-dist` (PDF Page-1 thumbnail renderer) |
| **Backend & Auth** | Vercel Serverless Functions (`/api/*`), Supabase Auth + Postgres RLS (`portfolio_state`, `portfolio_backups`), Supabase Storage (`portfolio-assets`), Vercel Blob fallback |
| **Asset Pipeline** | Python 3, `jszip`, SHA-256 deduplication |

---

## 💻 Run Locally

### 1. Clone the repository

```bash
git clone https://github.com/saiprasadthorat29-maker/PORTFOLIO_SHADOW-PROTOCOL-CYBER-WARRIOR.git
cd PORTFOLIO_SHADOW-PROTOCOL-CYBER-WARRIOR
```

### 2. Install dependencies

```bash
npm install
```

### 3. Configure environment variables

Copy `.env.example` to `.env.local` for local serverless testing and populate your Supabase / OAuth variables (`SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `ADMIN_PASSCODE`, `ADMIN_SESSION_SECRET`, etc.). Never commit real secrets.

### 4. Start development server

```bash
npm run dev
```

### 5. Build for production

```bash
npm run build
```

Deploy directly via GitHub + Vercel (`Framework Preset: Vite`, `Build Command: npm run build`, `Output Directory: dist`).

---

## 👨‍💻 Developer

**Prasad Sudhir Thorat**  
Integrated B.Tech CSE — Sanjivani University

Interests: Software Engineering, Cybersecurity, Applied Artificial Intelligence, and Technology Innovation.

- **Portfolio:** https://portfolio-shadow-protocol-cyber-war.vercel.app/
- **LinkedIn:** https://www.linkedin.com/in/prasad-thorat-a38578372
- **GitHub:** https://github.com/prasadthorat25uid-arch
- **Calendly:** https://calendly.com/prasadthorat29/10minupdate

---

<p align="center">
  <strong>SHADOW PROTOCOL</strong><br/>
  <em>BUILD. SECURE. INNOVATE.</em><br/><br/>
  ⚔️ Built by Prasad Sudhir Thorat
</p>
