# Elder Medication Guide

An interactive, multi-role medication adherence platform that keeps elders, caregivers, and doctors synchronized in real time.

**[Live Demo](https://elder-med-guide.vercel.app)**

## Features
- **Elder App (Patient View):** Daily medication dashboard with status counters, urgent dose alerts, pill-count refill warnings, and one-tap `"I took it"` confirmation.
- **Caregiver Portal:** Live-synced overview showing taken, due, missed, and low-supply alerts that update immediately when the elder confirms a dose.
- **Doctor Portal:** Active medication table, a working **New Rx** prescription form that pushes new medicines straight to the patient and caregiver views, and a **28-day adherence heatmap**.

## Tech Stack
- **Framework:** Next.js (App Router) & TypeScript
- **Styling:** Tailwind CSS
- **Deployment:** Vercel (auto-deploys on push to `main`)
- **Workspace:** GitHub Codespaces

## Roadmap
- [x] Elder mobile interface with dose confirmation modal
- [x] Real-time Caregiver Portal (Overview & Alerts)
- [x] Doctor Portal (Active Rx, New Rx, 28-Day Heatmap)
- [x] Interactive **Ava** AI medication companion
- [x] Persistent **Supabase** PostgreSQL backend & RLS policies
- [x] Live deployment on Vercel (`https://elder-med-guide.vercel.app`)
- [x] One-tap `tel:` calling & Emergency button
- [x] Prescription Label OCR (`Scan Rx`)
