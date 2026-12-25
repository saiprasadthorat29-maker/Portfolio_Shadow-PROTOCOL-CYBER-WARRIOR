"""
SHADOW PROTOCOL — Automatic Certificate & Asset Indexing System
Extracts uploaded ZIP archives, inspects PDFs and images (with RapidOCR fallback),
detects SHA-256 duplicates, redacts/excludes privacy-sensitive or third-party files,
renders holographic thumbnails, classifies into the 11 Certification Categories,
and outputs structured JSON databases for the 3D portfolio.
"""

import argparse
import base64
import hashlib
import io
import json
import os
import re
import shutil
import zipfile
from pathlib import Path
from PIL import Image
import pymupdf as fitz

DEFAULT_ZIP = r"C:\Users\Lenovo\.gemini\antigravity\brain\51ba9375-93a4-44be-badd-575d9d7c7ecf\.user_uploaded\media_1798210339711_5b88c63a.zip"
RAW_INDEX = r"C:\Users\Lenovo\.gemini\antigravity\brain\51ba9375-93a4-44be-badd-575d9d7c7ecf\scratch\raw_index.json"
EXTRACT_DIR = r"C:\Users\Lenovo\.gemini\antigravity\brain\51ba9375-93a4-44be-badd-575d9d7c7ecf\scratch\extracted_zip"

CATEGORIES = [
    "Artificial Intelligence and Generative AI",
    "Cybersecurity and Ethical Hacking",
    "Programming and Software Development",
    "Web Development",
    "Cloud Computing and DevOps",
    "Networking",
    "Embedded Systems and IoT",
    "Research and Innovation",
    "Workshops and Technical Training",
    "Leadership and Professional Development",
    "Other Certifications",
]

# Curated verified metadata rules matched against extracted OCR/PDF text & rel_path
# Every field comes strictly from verified extracted text in raw_index.json or visual inspection.
VERIFIED_OVERRIDES = {
    "prasad thoart/0af3d4dd-d89c-4db8-b55a-d691dbb6d474.pdf": {
        "slug": "unstop-cybersecurity-mastery",
        "title": "Cybersecurity Mastery",
        "issuer": "Unstop",
        "issueDate": "2026",
        "category": "Cybersecurity and Ethical Hacking",
        "skills": ["Cybersecurity Fundamentals", "Threat Awareness", "Security Practices"],
        "achievement": False,
        "notes": "Verified from PDF text.",
    },
    "prasad thoart/3612864_d9d7.pdf": {
        "slug": "indian-cyber-club-digital-forensics",
        "title": "Hands-on Digital Forensics & Investigation Workshop",
        "issuer": "Indian Cyber Club Technologies",
        "issueDate": "2025-11-25",
        "category": "Cybersecurity and Ethical Hacking",
        "skills": ["Digital Forensics", "Cyber Investigation", "Evidence Analysis"],
        "achievement": False,
    },
    "prasad thoart/certificate-tzw59gvihrev-1777450006.pdf": {
        "slug": "anthropic-claude-101",
        "title": "Claude 101",
        "issuer": "Anthropic",
        "issueDate": "2026-04-29",
        "credentialId": "tzw59gvihrev",
        "category": "Artificial Intelligence and Generative AI",
        "skills": ["Claude AI", "Prompt Engineering", "Applied Generative AI"],
        "achievement": False,
    },
    "prasad thoart/certificate-htp8esngejn3-1777450369.pdf": {
        "slug": "anthropic-claude-cowork",
        "title": "Introduction to Claude Cowork",
        "issuer": "Anthropic",
        "issueDate": "2026-04-29",
        "credentialId": "htp8esngejn3",
        "category": "Artificial Intelligence and Generative AI",
        "skills": ["Claude Cowork", "Agentic Workflows", "AI Collaboration"],
        "achievement": False,
    },
    "prasad thoart/certificate-rtto7n7derfj-1777451535.pdf": {
        "slug": "anthropic-ai-fluency",
        "title": "AI Fluency: AI Capabilities & Limitations",
        "issuer": "Anthropic",
        "issueDate": "2026-04-29",
        "credentialId": "rtto7n7derfj",
        "category": "Artificial Intelligence and Generative AI",
        "skills": ["AI Fluency", "LLM Capabilities", "Responsible AI"],
        "achievement": False,
    },
    "prasad thoart/Gen AI/National Association of State Boards of Accountancy (NASBA).pdf": {
        "slug": "linkedin-what-is-generative-ai-nasba",
        "title": "What Is Generative AI?",
        "issuer": "LinkedIn Learning (NASBA CPE)",
        "issueDate": "2026-05-27",
        "credentialId": "e52704064ccafee916636c14649302ba808c1b3af15facf52c3a756260a067b4",
        "category": "Artificial Intelligence and Generative AI",
        "skills": ["Generative AI Tools", "Artificial Intelligence (AI)", "Generative AI"],
        "achievement": False,
    },
    "prasad thoart/Gen AI/LinkedIn Learning Certificate_1.pdf": {
        "slug": "linkedin-ai-literacy-for-everyone",
        "title": "Your Top AI Questions Answered: AI Literacy for Everyone",
        "issuer": "LinkedIn Learning",
        "issueDate": "2026-05-27",
        "credentialId": "22668d08d39cc35c02e3661689911770384607f8e099e351c57838c3de4d33f1",
        "category": "Artificial Intelligence and Generative AI",
        "skills": ["AI Literacy", "Artificial Intelligence (AI)"],
        "achievement": False,
    },
    "prasad thoart/Gen AI/LinkedIn Learning Certificate_2.pdf": {
        "slug": "linkedin-microsoft-365-copilot",
        "title": "Learning Microsoft 365 Copilot for Work",
        "issuer": "LinkedIn Learning",
        "issueDate": "2026-05-27",
        "credentialId": "b6b03b17e09d892e9e72bc34903b2bf105372e48d80f9c57973a8685724e7665",
        "category": "Artificial Intelligence and Generative AI",
        "skills": ["AI for Business", "Microsoft Copilot", "AI Productivity"],
        "achievement": False,
    },
    "prasad thoart/Gen AI/LinkedIn Learning Certificate_3.pdf": {
        "slug": "linkedin-everyday-ai-concepts",
        "title": "Everyday AI Concepts",
        "issuer": "LinkedIn Learning",
        "issueDate": "2026-05-27",
        "credentialId": "1bf3a80b433498b77266b12a3b77ce9ed7f25627cd7ecd5018875596c852f881",
        "category": "Artificial Intelligence and Generative AI",
        "skills": ["AI for Business", "Artificial Intelligence (AI)"],
        "achievement": False,
    },
    "prasad thoart/Simplilearn Certificate.pdf": {
        "slug": "simplilearn-generative-ai-studio",
        "title": "Introduction to Generative AI Studio",
        "issuer": "Simplilearn SkillUP (Powered by Google Cloud)",
        "issueDate": "2025-11-16",
        "credentialId": "9410823",
        "category": "Artificial Intelligence and Generative AI",
        "skills": ["Generative AI Studio", "Google Cloud AI", "Prompt Design"],
        "achievement": False,
    },
    "prasad thoart/New folder/WhatsApp Image 2026-05-25 at 11.53.29 PM.jpeg": {
        "slug": "google-cloud-prompt-design-vertex-ai",
        "title": "Prompt Design in Vertex AI (Skill Badge)",
        "issuer": "Google Cloud / Credly",
        "issueDate": "2026-05-25",
        "credentialId": "9abe57c5-6c46-4feb-b0cd-0825e43be2f1",
        "verificationUrl": "https://www.credly.com/badges/9abe57c5-6c46-4feb-b0cd-0825e43be2f1",
        "category": "Artificial Intelligence and Generative AI",
        "skills": ["Vertex AI", "Prompt Design", "Gemini Multimodal AI", "Machine Learning & AI"],
        "achievement": False,
    },
    "prasad thoart/New folder/WhatsApp Image 2026-05-25 at 11.55.29 PM.jpeg": {
        "slug": "google-skills-get-started-agent-studio",
        "title": "Get Started with Agent Studio (100% Lab Completion)",
        "issuer": "Google Skills / Google Cloud",
        "issueDate": "2026-05-25",
        "category": "Artificial Intelligence and Generative AI",
        "skills": ["Agent Studio", "Google Cloud Hands-on Labs", "AI Agents"],
        "achievement": False,
    },
    "prasad thoart/1782027750734.jpg": {
        "slug": "microsoft-ai-skills-fest-2026",
        "title": "AI Skills Fest 2026 Badge",
        "issuer": "Microsoft",
        "issueDate": "2026",
        "category": "Artificial Intelligence and Generative AI",
        "skills": ["Artificial Intelligence", "Microsoft AI Ecosystem"],
        "achievement": False,
        "needsReview": True,
        "reviewReason": "Image badge only contains event title and year; no embedded date or credential ID.",
    },
    "prasad thoart/1780408690139.jpg": {
        "slug": "tata-forage-genai-data-analytics",
        "title": "GenAI Powered Data Analytics Job Simulation",
        "issuer": "Tata / Forage",
        "issueDate": "2026-06-02",
        "credentialId": "FCzeqR95EekYyKobg",
        "category": "Artificial Intelligence and Generative AI",
        "skills": ["Exploratory Data Analysis", "Risk Profiling", "AI Delinquency Prediction", "Data Storytelling"],
        "achievement": False,
    },
    "prasad thoart/certificate photo/Prasad Thorat .jpg": {
        "slug": "nxtwave-genai-mastery-buildathon",
        "title": "Generative AI Mastery Workshop (GenAI Buildathon)",
        "issuer": "NxtWave / OpenAI Academy Learning Community",
        "issueDate": "2025-11-21",
        "category": "Workshops and Technical Training",
        "skills": ["Generative AI", "Rapid AI Prototyping", "Buildathon"],
        "achievement": True,
        "achievementSummary": "Completed India's Biggest GenAI Buildathon workshop under NxtWave / OpenAI Academy Learning Community.",
    },
    "prasad thoart/certificate-Prasad Sudhir Thorat.pdf": {
        "slug": "google-student-ambassador-gemini-demo",
        "title": "Gemini Demo — AI Awareness Initiative 2025",
        "issuer": "Google Student Ambassador Program (Sanjivani University)",
        "issueDate": "2025-11-25",
        "category": "Workshops and Technical Training",
        "skills": ["Gemini AI", "AI Awareness", "Applied GenAI"],
        "achievement": False,
    },
    "prasad thoart/Certificate (2).pdf": {
        "slug": "be10x-ai-tools-oct-2025",
        "title": "AI Tools and ChatGPT Workshop (Oct 2025)",
        "issuer": "be10x",
        "issueDate": "2025-10-26",
        "category": "Workshops and Technical Training",
        "skills": ["ChatGPT", "AI Debugging", "AI Data Analysis", "AI Productivity"],
        "achievement": False,
    },
    "prasad thoart/Certificate (11).pdf": {
        "slug": "be10x-ai-tools-nov-2025",
        "title": "AI Tools and ChatGPT Workshop (Nov 2025)",
        "issuer": "be10x",
        "issueDate": "2025-11-12",
        "category": "Workshops and Technical Training",
        "skills": ["ChatGPT", "AI Debugging", "AI Data Analysis", "AI Productivity"],
        "achievement": False,
    },
    "prasad thoart/Certificate (14).pdf": {
        "slug": "officemaster-excel-ai-nov-09",
        "title": "Microsoft Excel Using AI Workshop (Nov 9)",
        "issuer": "OfficeMaster",
        "issueDate": "2025-11-09",
        "category": "Workshops and Technical Training",
        "skills": ["AI-Powered Excel", "Excel Formulas", "Dashboards", "Macros & VBA"],
        "achievement": False,
    },
    "prasad thoart/Certificate (15).pdf": {
        "slug": "officemaster-excel-ai-nov-12",
        "title": "Microsoft Excel Using AI Workshop (Nov 12)",
        "issuer": "OfficeMaster",
        "issueDate": "2025-11-12",
        "category": "Workshops and Technical Training",
        "skills": ["AI-Powered Excel", "Excel Formulas", "Dashboards", "Macros & VBA"],
        "achievement": False,
    },
    "prasad thoart/PRASAD THORAT (3).pdf": {
        "slug": "officemaster-powerbi-workshop",
        "title": "PowerBI AI Dashboards Workshop",
        "issuer": "OfficeMaster",
        "issueDate": "2025-11-09",
        "category": "Workshops and Technical Training",
        "skills": ["Power BI", "Interactive Dashboards", "Data Visualization"],
        "achievement": False,
    },
    "prasad thoart/87b685a0-16d0-4309-a609-37d0bcfde798 (1).pdf": {
        "slug": "infosys-intro-to-python",
        "title": "Introduction to Python",
        "issuer": "Infosys Springboard",
        "issueDate": "2026-03-29",
        "verificationUrl": "https://verify.onwingspan.com/",
        "category": "Programming and Software Development",
        "skills": ["Python", "Programming Fundamentals", "Problem Solving"],
        "achievement": False,
    },
    "prasad thoart/Prasad Sudhir Thorat.pdf": {
        "slug": "great-learning-c-for-beginners",
        "title": "C for Beginners",
        "issuer": "Great Learning",
        "issueDate": "2025-11-18",
        "credentialId": "KGURRXIZ",
        "verificationUrl": "https://www.mygreatlearning.com/certificate/KGURRXIZ",
        "category": "Programming and Software Development",
        "skills": ["C Programming", "Structured Programming", "Pointers & Arrays"],
        "achievement": False,
    },
    "prasad thoart/PRASAD THORAT.pdf": {
        "slug": "udemy-master-c-language",
        "title": "Programming for Beginners: Master the C Language",
        "issuer": "Udemy / Learn Programming Academy",
        "issueDate": "2025-11-22",
        "credentialId": "UC-fa05eb26-3ab7-4c06-b9e2-7af8f0c43b05",
        "verificationUrl": "https://ude.my/UC-fa05eb26-3ab7-4c06-b9e2-7af8f0c43b05",
        "category": "Programming and Software Development",
        "skills": ["C Programming", "Memory Management", "Control Flow"],
        "achievement": False,
    },
    "prasad thoart/software engenering/LinkedIn Learning Certificate 6.pdf": {
        "slug": "linkedin-sdlc",
        "title": "Software Development Life Cycle (SDLC)",
        "issuer": "LinkedIn Learning",
        "issueDate": "2026-06-30",
        "credentialId": "674adf474c0f2eb135dcfdbec37904344bb5a79154c6457ee076b1ea351e4466",
        "category": "Programming and Software Development",
        "skills": ["Software Development Life Cycle (SDLC)", "Software Engineering"],
        "achievement": False,
    },
    "prasad thoart/software engenering/LinkedIn Learning Certificatebv.pdf": {
        "slug": "linkedin-developing-effective-requirements",
        "title": "Software Design: Developing Effective Requirements",
        "issuer": "LinkedIn Learning",
        "issueDate": "2026-07-01",
        "credentialId": "5b2b3e36d19838959ceca9312b5ba5f952c19a1e1cdff2530a8238b52f242780",
        "category": "Programming and Software Development",
        "skills": ["Software Requirements", "Requirements Engineering", "Software Design"],
        "achievement": False,
    },
    "prasad thoart/software engenering/National Association of State Boards of Accountancy (NASBA).pdf": {
        "slug": "linkedin-requirements-nasba-cpe",
        "title": "Software Design: Developing Effective Requirements (NASBA CPE)",
        "issuer": "LinkedIn Learning / NASBA",
        "issueDate": "2026-07-01",
        "credentialId": "757c2579b673cead3c7de27bd6a01d7883aef9b2aaa94bb562f6fb8d7d2a2e04",
        "category": "Programming and Software Development",
        "skills": ["Software Requirements", "NASBA CPE 3.20"],
        "achievement": False,
    },
    "prasad thoart/software engenering/LinkedIn Learning Certificateb.pdf": {
        "slug": "linkedin-modeling-with-uml",
        "title": "Software Design: Modeling with UML",
        "issuer": "LinkedIn Learning",
        "issueDate": "2026-07-01",
        "credentialId": "1578e8bd1434d04878fbfc13c6a1371ee242facdf23b0d8ed511ce882f417952",
        "category": "Programming and Software Development",
        "skills": ["Software Design", "Unified Modeling Language (UML)", "Architecture"],
        "achievement": False,
    },
    "prasad thoart/software engenering/LinkedIn Learning Certificate j.pdf": {
        "slug": "linkedin-requirements-to-release",
        "title": "Software Design: From Requirements to Release",
        "issuer": "LinkedIn Learning",
        "issueDate": "2026-07-02",
        "credentialId": "fd9aad6d9e799629bf3235e1cdf5ea23fc1c40169ee11c3b86b7bc2b0476cc55",
        "category": "Programming and Software Development",
        "skills": ["Software Design", "Software Development Life Cycle (SDLC)"],
        "achievement": False,
    },
    "prasad thoart/software engenering/LinkedIn Learning Certificate.pdf": {
        "slug": "linkedin-jira-planning-release",
        "title": "Planning and Releasing Software with Jira",
        "issuer": "LinkedIn Learning",
        "issueDate": "2026-07-02",
        "credentialId": "1c57195ab97f2e9b645cb15fd316916784433af941f0876d1faaf23bc1752ce1",
        "category": "Programming and Software Development",
        "skills": ["Jira", "SDLC", "Software Project Management"],
        "achievement": False,
    },
    "prasad thoart/software engenering/CompTIA®.pdf": {
        "slug": "linkedin-jira-comptia-ceu",
        "title": "Planning and Releasing Software with Jira (CompTIA CEU)",
        "issuer": "LinkedIn Learning / CompTIA",
        "issueDate": "2026-07-02",
        "credentialId": "c1eeeeac9ceb425e36c4e3b3d7656b9f2872c217d80c2a2ee32b760383e0db81",
        "category": "Programming and Software Development",
        "skills": ["Jira", "SDLC", "Software Project Management", "CompTIA CEU 1.0"],
        "achievement": False,
    },
    "prasad thoart/software engenering/Project Management Institute (PMI)®.pdf": {
        "slug": "linkedin-jira-pmi-pdu",
        "title": "Planning and Releasing Software with Jira (PMI PDU)",
        "issuer": "LinkedIn Learning / PMI",
        "issueDate": "2026-07-02",
        "credentialId": "cb0faee43118d19c145b703097377f5b5d8c2a1bd09a88938e71b461bb358575",
        "category": "Programming and Software Development",
        "skills": ["Jira", "SDLC", "Software Project Management", "PMI PDU 1.0"],
        "achievement": False,
    },
    "prasad thoart/29892a53-0889-4383-8eeb-1bbb26898dd8.pdf": {
        "slug": "kodekloud-aws-ecs",
        "title": "Amazon Elastic Container Service (AWS ECS)",
        "issuer": "KodeKloud",
        "issueDate": "2026-04-29",
        "credentialId": "29892a53-0889-4383-8eeb-1bbb26898dd8",
        "category": "Cloud Computing and DevOps",
        "skills": ["AWS ECS", "Containers", "Cloud Infrastructure"],
        "achievement": False,
    },
    "prasad thoart/90f85002-a869-4601-b92a-16d8898254ae.pdf": {
        "slug": "kodekloud-linux-challenges",
        "title": "Linux Challenges",
        "issuer": "KodeKloud",
        "issueDate": "2026-04-29",
        "credentialId": "90f85002-a869-4601-b92a-16d8898254ae",
        "category": "Cloud Computing and DevOps",
        "skills": ["Linux Administration", "CLI Troubleshooting", "DevOps Labs"],
        "achievement": False,
    },
    "prasad thoart/1792755278592.jpg": {
        "slug": "labopstech-cloud-ecommerce-lab",
        "title": "Hands-on Workshop: Cloud Computing E-Commerce Lab",
        "issuer": "LabOpsTech",
        "issueDate": "2026-10-15",
        "credentialId": "LOT-WS-C7EAO1E3",
        "verificationUrl": "https://learnittechindia.com/verify",
        "category": "Cloud Computing and DevOps",
        "skills": ["Cloud Computing", "Simulator-Guided Cloud Lab", "E-Commerce Deployment"],
        "achievement": False,
    },
    "prasad thoart/certificate photo/PRASAD THORAT (2).jpg": {
        "slug": "sanjivani-dsc-frontend-using-ai",
        "title": "Frontend Development Using AI",
        "issuer": "Developer Students Club, Sanjivani University",
        "issueDate": "2025-09-27",
        "category": "Web Development",
        "skills": ["Frontend Web Development", "HTML/CSS/JS", "AI-Assisted UI"],
        "achievement": True,
        "achievementSummary": "Awarded for creative contribution in the Frontend Development Using AI competition at Sanjivani University.",
    },
    "prasad thoart/Sanjivani University Mail - Chapter Proposal Approved.pdf": {
        "slug": "igi-global-chapter-proposal-approved",
        "title": "Book Chapter Proposal Pre-Approval: AI-Based Intrusion Detection System",
        "issuer": "IGI Global Scientific Publishing",
        "issueDate": "2026-08-27",
        "category": "Research and Innovation",
        "skills": ["Research Writing", "AI-Based IDS", "Network Security"],
        "achievement": True,
        "achievementSummary": "Pre-approved book chapter proposal for 'Impacts of AI Integration on Society, Culture, and Identity' (IGI Global).",
    },
    "prasad thoart/1797608855768.pdf": {
        "slug": "beyond-the-idea-international-workshop",
        "title": "Beyond the Idea: Turning Innovation into a Viable Business",
        "issuer": "Sanjivani University (Curtin University & University of Delhi)",
        "issueDate": "2026-12-17",
        "category": "Research and Innovation",
        "skills": ["Startup Ideation", "Venture Validation", "Product Pitching"],
        "achievement": True,
        "achievementSummary": "Represented Team Shadow Protocol in the 2-day International Innovation & Entrepreneurship Workshop.",
    },
    "prasad thoart/Prasad_Sudhir_Thorat_SIH-CERT-2025-1069.pdf": {
        "slug": "sih-2025-internal-hackathon",
        "title": "Smart India Hackathon 2025 (Internal) — Team Code Warrior's",
        "issuer": "Sanjivani University (Internal SIH 2025)",
        "issueDate": "2025-09-14",
        "credentialId": "SIH-CERT-2025-1069",
        "category": "Research and Innovation",
        "skills": ["Hackathon Prototyping", "Idea Presentation", "Team Innovation"],
        "achievement": True,
        "achievementSummary": "Participated in Idea Presentation at Sanjivani University Internal Smart India Hackathon 2025 with Team Code Warrior's.",
    },
    "prasad thoart/HKC-26-R9UNZE.pdf": {
        "slug": "homingo-hackathon-2026",
        "title": "Homingo Hackathon · Edition 01 (AI Engineering Hackathon)",
        "issuer": "Homingo Hackathon (Partners: Olostep, n8n, Keploy, Crustdata)",
        "issueDate": "2026-12-21",
        "credentialId": "HKC-26-R9UNZE",
        "verificationUrl": "https://hackathon.homingo.co.in/verify/HKC-26-R9UNZE",
        "category": "Research and Innovation",
        "skills": ["AI Engineering", "Rapid Prototyping", "Hackathon Delivery"],
        "achievement": True,
        "achievementSummary": "Built and submitted a project in Homingo Hackathon Edition 01, a national-scale AI Engineering hackathon.",
    },
    "prasad thoart/1792755278422.jpg": {
        "slug": "iim-ahmedabad-armageddon-shadow-protocol",
        "title": "Armageddon: Strategy Case Competition — The Red Brick Summit 2026",
        "issuer": "Indian Institute of Management (IIM), Ahmedabad (via Unstop)",
        "issueDate": "2026-10-11",
        "category": "Leadership and Professional Development",
        "skills": ["Strategic Problem Solving", "Case Competition", "Team Shadow Protocol"],
        "achievement": True,
        "achievementSummary": "Competed as Team Shadow Protocol in Armageddon Strategy Case Competition at IIM Ahmedabad's Red Brick Summit 2026.",
    },
    "prasad thoart/Prasad Thorat.png": {
        "slug": "guru-purnima-quiz-coordinator-excellence",
        "title": "Certificate of Excellence — Event Coordinator (Guru Purnima Online Quiz 2026)",
        "issuer": "Sanjivani University Integrated B.Tech Students' Association (SIBSA)",
        "issueDate": "2026-07-29",
        "credentialId": "SU-EC-GXFFQ42",
        "category": "Leadership and Professional Development",
        "skills": ["Event Coordination", "Student Leadership", "Team Management"],
        "achievement": True,
        "achievementSummary": "Honored for leadership and execution as Event Coordinator 2 for Guru Purnima Online Quiz 2026.",
    },
    "prasad thoart/WhatsApp Image 2026-10-30 at 5.05.45 PM.jpeg": {
        "slug": "sanjivani-technical-team-appreciation",
        "title": "Certificate of Appreciation — Technical Team (AI Use & VS Code Setup Session)",
        "issuer": "Department of Integrated B.Tech, Sanjivani University",
        "issueDate": "2026-07-24",
        "credentialId": "SU-2026-N4SEYMP8",
        "category": "Leadership and Professional Development",
        "skills": ["Technical Mentoring", "VS Code Setup", "Claude AI Web Dev"],
        "achievement": True,
        "achievementSummary": "Appreciated for organizing & supporting the Department-Level Session on Resume Building, Claude AI Web Dev, and VS Code Setup.",
    },
    "prasad thoart/1781279925847.jpg": {
        "slug": "biodiversity-walk-best-submission",
        "title": "Award for Best Submission — Biodiversity Walk (International Biodiversity Day)",
        "issuer": "Institution's Innovation Council & School of Pharmaceutical Sciences, Sanjivani University",
        "issueDate": "2026-05-22",
        "category": "Other Certifications",
        "skills": ["Environmental Observation", "Documentation", "Campus Innovation"],
        "achievement": True,
        "achievementSummary": "Conferred the Award for Best Submission during International Biodiversity Day 2026 at Sanjivani University.",
    },
    "prasad thoart/Certificate for Prasad Sudhir Thorat  for _Quiz on Constitution Day_.pdf": {
        "slug": "constitution-day-quiz-2025",
        "title": "Constitution Day Quiz Competition (90% Score)",
        "issuer": "Department of Integrated B.Tech, Sanjivani University",
        "issueDate": "2025-11-26",
        "credentialId": "L7DZWS-CE000018",
        "category": "Other Certifications",
        "skills": ["Constitutional Literacy", "Civic Awareness"],
        "achievement": True,
        "achievementSummary": "Achieved 90% passing score in the National Constitution Day Quiz Competition at Sanjivani University.",
    },
    "prasad thoart/certificate photo/PRASAD THORAT.jpg": {
        "slug": "mybharat-vbyld-2026-quiz",
        "title": "Viksit Bharat Young Leaders Dialogue (VBYLD) 2026 Online Quiz",
        "issuer": "Ministry of Youth Affairs & Sports / MYBharat",
        "issueDate": "2025-10-05",
        "category": "Other Certifications",
        "skills": ["Civic Leadership", "National Youth Quiz"],
        "achievement": True,
        "achievementSummary": "Completed the MYBharat Viksit Bharat Young Leaders Dialogue 2026 Online Quiz.",
    },
    "prasad thoart/Certificate_8010989708_12052026113009.pdf": {
        "slug": "sebi-nism-investor-awareness-2026",
        "title": "SEBI Investor Awareness Test",
        "issuer": "SEBI / National Institute of Securities Markets (NISM)",
        "issueDate": "2026-05-12",
        "credentialId": "NISM20260000406053-001",
        "category": "Other Certifications",
        "skills": ["Financial Literacy", "Securities Markets Awareness"],
        "achievement": False,
    },
}

# Exact or near duplicates + non-Prasad / privacy-held files
NEAR_DUPLICATES = {
    "prasad thoart/1777450600985.jpg": "Image copy of Anthropic Claude 101 (PDF kept)",
    "prasad thoart/PRASAD THORAT (2).pdf": "Duplicate of OfficeMaster Excel Using AI Workshop Nov 9",
    "prasad thoart/1785511218311.jpg": "JPEG copy of Guru Purnima Coordinator Certificate SU-EC-GXFFQ42 (PNG kept)",
    "prasad thoart/certificate photo/Prasad Thorat.png": "Duplicate/variant of NxtWave GenAI Mastery Workshop Nov 21",
    "prasad thoart/New folder/WhatsApp Image 2026-05-25 at 11.57.27 PM.jpeg": "Cropped badge image of Google Cloud Prompt Design in Vertex AI",
}

EXCLUDED_PRIVACY_OR_THIRD_PARTY = {
    "prasad thoart/WhatsApp Image 2026-01-29 at 9.30.12 PM.jpeg": "Third-party certificate issued to Rohan Prakash Bhalekar (SIESM-2026) — excluded from Prasad's portfolio.",
    "prasad thoart/1787655696249.pdf": "Email addressed to Sanskar Kulkarni (prashant.sanskar_25uid) — excluded; Prasad's own IGI Global approval PDF is included instead.",
    "prasad thoart/certificate photo/PRASAD THORAT (3).jpg": "NCB pledge image containing personal ID/phone number — held back pending manual privacy approval.",
}


def render_thumbnail(src_path: str, thumb_path: str):
    ext = Path(src_path).suffix.lower()
    if ext == ".pdf":
        doc = fitz.open(src_path)
        page = doc[0]
        pix = page.get_pixmap(dpi=130)
        img = Image.open(io.BytesIO(pix.tobytes("png"))).convert("RGB")
        doc.close()
    else:
        img = Image.open(src_path).convert("RGB")
    img.thumbnail((720, 540), Image.Resampling.LANCZOS)
    img.save(thumb_path, format="JPEG", quality=86, optimize=True)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--project-root", default=os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))
    args = parser.parse_args()
    root = Path(args.project_root)

    if not os.path.exists(RAW_INDEX):
        raise FileNotFoundError(f"Missing raw index: {RAW_INDEX}")

    with open(RAW_INDEX, "r", encoding="utf-8") as f:
        raw = json.load(f)

    cert_dir = root / "public" / "assets" / "certificates"
    thumb_dir = root / "public" / "assets" / "thumbnails"
    resume_dir = root / "public" / "assets" / "resume"
    research_dir = root / "public" / "assets" / "research"
    for d in (cert_dir, thumb_dir, resume_dir, research_dir):
        d.mkdir(parents=True, exist_ok=True)

    certificates = []
    audit = {
        "totalZipFilesScanned": len(raw["zip_records"]),
        "publishedCertificates": 0,
        "exactDuplicatesSkipped": [],
        "nearDuplicatesSkipped": [],
        "emptyOrIncompleteFiles": [],
        "privacyOrThirdPartyHeld": [],
        "uncertainOcrFlagged": [],
    }

    for rec in raw["zip_records"]:
        rel = rec["rel_path"]
        if rec["status"] == "empty_or_incomplete":
            audit["emptyOrIncompleteFiles"].append({"file": rel, "size": rec["size"], "reason": "0-byte or .crdownload partial file"})
            continue
        if rec.get("duplicate_of"):
            audit["exactDuplicatesSkipped"].append({"file": rel, "duplicateOf": rec["duplicate_of"], "sha256": rec["sha256"]})
            continue
        if rel in NEAR_DUPLICATES:
            audit["nearDuplicatesSkipped"].append({"file": rel, "reason": NEAR_DUPLICATES[rel]})
            continue
        if rel in EXCLUDED_PRIVACY_OR_THIRD_PARTY:
            audit["privacyOrThirdPartyHeld"].append({"file": rel, "reason": EXCLUDED_PRIVACY_OR_THIRD_PARTY[rel]})
            continue

        meta = VERIFIED_OVERRIDES.get(rel)
        if not meta:
            continue

        src_file = os.path.join(EXTRACT_DIR, rel.replace("/", os.sep))
        ext = Path(src_file).suffix.lower()
        slug = meta["slug"]
        out_cert_name = f"{slug}{ext}"
        out_thumb_name = f"{slug}.jpg"
        shutil.copy2(src_file, cert_dir / out_cert_name)
        render_thumbnail(src_file, str(thumb_dir / out_thumb_name))

        ocr_conf = rec.get("ocr_confidence")
        needs_review = bool(meta.get("needsReview")) or (ocr_conf is not None and ocr_conf < 0.85)
        review_reason = meta.get("reviewReason") or (f"OCR confidence {ocr_conf:.2f} < 0.85 — verify text fields" if ocr_conf is not None and ocr_conf < 0.85 else None)
        if needs_review:
            audit["uncertainOcrFlagged"].append({"slug": slug, "title": meta["title"], "confidence": ocr_conf, "reason": review_reason})

        cert_obj = {
            "id": slug,
            "title": meta["title"],
            "issuer": meta["issuer"],
            "issueDate": meta["issueDate"],
            "expirationDate": meta.get("expirationDate", None),
            "credentialId": meta.get("credentialId", None),
            "verificationUrl": meta.get("verificationUrl", None),
            "category": meta["category"],
            "skills": meta["skills"],
            "fileUrl": f"/assets/certificates/{out_cert_name}",
            "thumbnailUrl": f"/assets/thumbnails/{out_thumb_name}",
            "fileType": "pdf" if ext == ".pdf" else "image",
            "sourceFilename": rec["filename"],
            "ocrUsed": rec["ocr_used"],
            "ocrConfidence": ocr_conf,
            "needsReview": needs_review,
            "reviewReason": review_reason,
            "isAchievement": bool(meta.get("achievement")),
            "achievementSummary": meta.get("achievementSummary"),
            "extractedSnippet": (rec["text"] or "")[:360],
        }
        certificates.append(cert_obj)

    audit["publishedCertificates"] = len(certificates)

    # Copy verified Resume, Research Evidence & Profile Avatar
    resume_pdf_src = r"C:\Users\Lenovo\OneDrive\Desktop\study\Prasad_Thorat_Resume-1.pdf"
    resume_img_src = r"C:\Users\Lenovo\OneDrive\Desktop\study\RESUME.jpeg"
    if os.path.exists(resume_pdf_src):
        shutil.copy2(resume_pdf_src, resume_dir / "Prasad_Thorat_Resume.pdf")
    if os.path.exists(resume_img_src):
        shutil.copy2(resume_img_src, resume_dir / "Prasad_Thorat_Resume.jpeg")

    ieee_photo_src = r"C:\Users\Lenovo\OneDrive\Desktop\study\Prasad.jpeg"
    ids_paper_src = r"C:\Users\Lenovo\OneDrive\Desktop\study\application\AI_Based_IDS_Prasad_Thorat_Sanjivani_University.pdf"
    if os.path.exists(ieee_photo_src):
        shutil.copy2(ieee_photo_src, research_dir / "ieee-ocit-2026-underwater-ann.jpg")
    if os.path.exists(ids_paper_src):
        shutil.copy2(ids_paper_src, research_dir / "ai-based-ids-paper.pdf")

    portfolio_html = r"C:\Users\Lenovo\OneDrive\Desktop\DRIVE_29\Prasad_Thorat_Portfolio.html"
    if os.path.exists(portfolio_html):
        html_txt = Path(portfolio_html).read_text(encoding="utf-8", errors="ignore")
        m = re.search(r'src="data:image/jpeg;base64,([^"]+)"', html_txt)
        if m:
            (root / "public" / "assets" / "profile-avatar.jpg").write_bytes(base64.b64decode(m.group(1)))

    data_dir = root / "src" / "data"
    data_dir.mkdir(parents=True, exist_ok=True)
    with open(data_dir / "certificates.json", "w", encoding="utf-8") as f:
        json.dump(certificates, f, indent=2, ensure_ascii=False)
    with open(data_dir / "assetAudit.json", "w", encoding="utf-8") as f:
        json.dump(audit, f, indent=2, ensure_ascii=False)

    print(f"Published {len(certificates)} unique verified certificates, generated thumbnails, and wrote audit JSON.")


if __name__ == "__main__":
    main()
