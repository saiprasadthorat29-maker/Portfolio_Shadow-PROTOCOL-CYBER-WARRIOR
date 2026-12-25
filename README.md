# PORTFOLIO_SHADOW-PROTOCOL-CYBER-WARRIOR

**SHADOW PROTOCOL — Cyber Warrior Portfolio**

Interactive 3D futuristic portfolio metropolis and verified credential system for **Prasad Sudhir Thorat (CYBER WARRIOR)** — Integrated B.Tech CSE, Sanjivani University.

## Features
- **3D Explorable City (`SHADOW PROTOCOL`)**: Built with Three.js featuring a third-person Cyber Warrior character, WASD movement, mouse orbit / pointer-lock camera, sprint (`Shift`), jump (`Space`), AABB building collision, live radar minimap, mission objectives, `1–9` district warp, and mobile touch joystick controls.
- **Certification Hall (11 Interactive Floors)**: Physical 3D holographic certificate frames displaying real certificate textures; press `E` to inspect full PDF/image evidence, credential IDs, verification links, skills acquired, download original files, and manually reassign categories.
- **9 Career & Technical Districts**: Certification Hall, Project Laboratory, Research Center, Experience Headquarters, Education Campus, Achievement Museum, Skill Matrix, Resume Terminal, and Contact & Recruitment Portal.
- **Professional Recruiter Mode**: One-click switch to a clean, conventional portfolio summary.
- **Automatic Certificate & Asset Indexing Pipeline**: `scripts/index_certificates.py` extracts ZIP archives, inspects PDFs & images with OCR fallback, SHA-256 deduplicates, flags uncertain OCR & privacy-sensitive items, generates thumbnails, and writes `src/data/certificates.json`.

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
Push this repository to GitHub and import it in Vercel (`Framework Preset: Vite`, `Build Command: npm run build`, `Output Directory: dist`). `vercel.json` is pre-configured.
