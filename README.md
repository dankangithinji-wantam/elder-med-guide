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
- [ ] Interactive **Ava** AI companion chat for medication reminders and Q&A
- [ ] Persistent database and real-time sync with Supabase
- [ ] Prescription label OCR scanning
- [ ] PDF adherence report export

## Running Locally
```bash
npm install
npm run dev
