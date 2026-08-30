# Backroad — Rural Resilient Community Hub

Backroad is a low-bandwidth, offline-first, resilient web application designed specifically for rural communities facing infrastructure constraints (intermittent 2G/3G connectivity, metered mobile data, long travel distances to regional medical centers).

## 🌟 Features
- **Zero External Assets:** Native system fonts, inline SVGs, zero remote CDNs.
- **Offline-First Architecture:** Automatically detects connectivity, queues submissions locally via `localStorage`, and auto-syncs when signal is restored.
- **Find Care:** Prioritizes healthcare facilities by urgency, estimated drive time, and mileage before names.
- **Road & Weather Hazards:** Community reports for washouts, ice, closures, and trees.
- **Ride Board:** Matches rural residents for medical trips and long-distance errands.
- **Low-Bandwidth Telehealth:** Transparent data-usage options (~1 MB/min audio vs ~15 MB/min video).
- **SMS & Voice Fallback:** Toll-free hotline and gateway text commands when data expires.
- **Resident Profile & Location:** Saved locally and displayed directly in the sticky navigation bar.
- **Continuous Scrolling:** Smooth navigation with native ScrollSpy and 3D card tilts.

## 🚀 Getting Started

### Local Development
To run the server locally:
```powershell
powershell -ExecutionPolicy Bypass -File server.ps1
```
Then open [http://localhost:3000](http://localhost:3000) in your browser.

### Deploying to GitHub Pages
1. Push this repository to GitHub.
2. Go to **Settings > Pages**.
3. Under **Source**, select **Deploy from a branch** and choose `main` / `root`.
4. Your site will be live instantly!
