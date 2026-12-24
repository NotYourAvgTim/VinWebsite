# VINVerify — Free VIN Decoder & Safety Recall Checker

A free, NHTSA-backed VIN decoder and safety recall checker built with Node.js and Express.

## Features
- **Local ISO 3779 Validation:** Validates 17-character VINs, forbids `I`/`O`/`Q`, verifies the 9th check digit for North American VINs, and warns gracefully for non-North American VINs.
- **NHTSA Public Data:** Fetches factory specifications (`vPIC`), open safety recalls, 5-star NCAP crash ratings, and owner complaints.
- **Production Hardening:** Includes `helmet` security headers, IP rate limiting (`30 req/min` on `/api/vin/:vin`), and a bounded 1-hour in-memory TTL cache.
- **UX & SEO:** Shareable `?vin=` URLs, `localStorage` recent lookups, native `BarcodeDetector` camera scanner, print stylesheet, `robots.txt`, `sitemap.xml`, and Privacy/Terms pages.

## Run Locally
```bash
npm install
npm test
npm start
```
Open `http://localhost:3000`.

## Free Hosting (Render)
1. Push this repository to GitHub.
2. Create a free account on [Render](https://render.com).
3. Click **New +** -> **Blueprint** (or **Web Service**) and connect your GitHub repo.
4. Render will automatically detect `render.yaml` (`plan: free`, `npm install`, `npm start`, health check `/api/health`).
5. Once deployed, update `public/robots.txt` and `public/sitemap.xml` with your live domain.

## Future Monetization Roadmap
- **Vehicle History Report Affiliates:** Add a *"Full Accident & Title History"* CTA on the report page linking to an NMVTIS-approved affiliate partner (e.g., VinAudit, ClearVin, Bumper).
- **Car-Buyer Affiliates:** Contextual links for auto insurance quotes or OBD2 diagnostic scanners.
- **Display Ads:** Apply for Google AdSense once organic traffic grows.
- **Paid Pro Reports:** Optionally integrate a wholesale NMVTIS API + Stripe Checkout for direct report sales.
