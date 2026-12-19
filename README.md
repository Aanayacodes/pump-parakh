# PumpParakh

**Measure it. Improve it. Prove it.**

A phone-assisted irrigation pump performance assessment prototype for the Adaptics 2026 Open Innovation Hackathon (Round 2). It estimates how many cubic metres of water a diesel irrigation pump delivers per litre of fuel, and compares performance before and after a repair.

**DEMO MODE:** all sample records and results are simulated. Nothing has been experimentally verified or tested on real farms.

## Features
- Dashboard with demo KPIs, a performance chart and recent assessments
- New pump assessment form with validation and live results
- Step-by-step performance calculator (SI units, result in m³/L)
- Editable before/after comparison with a live bar chart
- Printable report (use the browser's Save as PDF) with an estimated-savings illustration
- About and roadmap pages

## Method (idealised)
- Jet velocity: `v = X × √(g / 2Y)`
- Pipe area: `A = π × d² / 4`
- Water flow: `Q = A × v`
- Water delivered: `Volume = Q × time`
- Performance: `Volume / fuel` in m³/L

Assumes a horizontal, freely discharging outlet running full, with no air drag or jet contraction. Results need field validation. Fuel measurement and physical testing must be done by a qualified adult mechanic.

## Not implemented
Photo-based jet measurement and its calibration (planned, needs validation), live sensor integration, real-time AI image analysis.

## Run locally
Open `index.html` in a browser. Charts load Chart.js from a CDN, so the first load needs internet.

## Deploy with GitHub Pages
1. Create a free account at github.com and click **New repository**. Name it `pumpparakh`, keep it **Public**, and create it.
2. Upload the files:
   - **No-code way:** on the repository page click **Add file → Upload files**, drag in `index.html`, `style.css`, `script.js` and `README.md`, then **Commit changes**.
   - **Command line:**
     ```
     git init
     git add .
     git commit -m "PumpParakh prototype"
     git branch -M main
     git remote add origin https://github.com/YOUR-USERNAME/pumpparakh.git
     git push -u origin main
     ```
3. Open **Settings → Pages**. Under **Build and deployment**, set Source to **Deploy from a branch**, choose branch `main` and folder `/ (root)`, then **Save**.
4. Wait one or two minutes. Your site will be at `https://YOUR-USERNAME.github.io/pumpparakh/`.
