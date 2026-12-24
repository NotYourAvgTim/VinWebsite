# VINVerify — Free VIN Decoder & Safety Recall Checker

A free, NHTSA-backed VIN decoder and safety recall checker built with Node.js and Express.

**Live Site:** https://vinverify.onrender.com  
**Repository:** https://github.com/NotYourAvgTim/VinWebsite

---

## Project Structure
- `server.js` — Express server with `helmet` security headers, `express-rate-limit` (30 req/min per IP on `/api/vin/:vin`), `/api/health`, and in-memory response caching.
- `src/vinValidator.js` — Local ISO 3779 VIN validation (17-character check, forbids `I`/`O`/`Q`, strict 9th check-digit math for North American `1–5` prefixes, warning badge for non-North American VINs) and structural decoding (WMI, VDS, VIS, region, model year candidates, plant, serial).
- `src/nhtsaService.js` — Fetches factory specs (`vPIC`), open safety recalls, 5-star NCAP crash ratings, and owner complaints from NHTSA's free public APIs.
- `src/cache.js` — Bounded in-memory TTL cache (500 entries, 1-hour TTL).
- `public/` — Consumer-facing website (`index.html`, `styles.css`, `app.js`), SEO guides (`guides/used-car-vin-checklist.html`, `guides/vin-decoding-guide.html`), legal pages (`privacy.html`, `terms.html`), `favicon.svg`, `robots.txt`, `sitemap.xml`, and Google Search Console verification (`google2996f0cd59482131.html`).
- `test/` — Unit tests (`npm test`) covering `vinValidator.js` and `cache.js`.

---

## Run & Test Locally
```powershell
npm install
npm test
npm start
```
Open `http://localhost:3000`.

---

## Hosting & Deployment (Render)
- Configured via `render.yaml` (`type: web`, `plan: free`, `buildCommand: npm install`, `startCommand: npm start`, `healthCheckPath: /api/health`).
- **Auto-Deploy:** Pushing to `main` on GitHub automatically builds and deploys updates to `https://vinverify.onrender.com`.
- **Free-Tier Behavior:** The service spins down after 15 minutes of inactivity and takes ~20–30 seconds to wake up on the next request.

---

## SEO & Google Search Console
- **Verification:** Both the HTML file (`public/google2996f0cd59482131.html`) and `<meta name="google-site-verification" ... />` in `public/index.html` are deployed.
- **Sitemap:** `https://vinverify.onrender.com/sitemap.xml` (referenced in `public/robots.txt`) lists the homepage, guide pages, and legal pages.

---

## Local AI / Render MCP Environment (Machine-Local)
- **Render MCP Config:** `C:\Users\thesp\.gemini\config\mcp_config.json` points the `render` server to `C:\Users\thesp\.gemini\config\render-mcp-proxy.js`, which forwards stdio MCP requests to `https://mcp.render.com/mcp` using the `RENDER_API_KEY` Windows environment variable.
- **Render Skills:** 22 Render skills (`render-deploy`, `render-blueprints`, `render-monitor`, etc.) are installed in `C:\Users\thesp\.gemini\config\skills\render-*`.

---

## Future Monetization Roadmap
1. **Vehicle History Report Affiliate CTA (Ready to Wire):**
   - Sign up for an NMVTIS history-report affiliate program (e.g., VinAudit, ClearVin, Bumper).
   - Paste your affiliate link into `HISTORY_AFFILIATE_URL` at the top of `public/app.js` (using `{vin}` as the placeholder). The report page's bottom CTA button will automatically switch to your tracked affiliate link.
2. **Additional SEO Pages:** Add brand/model-specific VIN & recall guides to grow organic search traffic.
3. **Display Ads / Pro Features:** Add Google AdSense once traffic grows, or integrate a wholesale NMVTIS API + Stripe Checkout for direct paid reports.
