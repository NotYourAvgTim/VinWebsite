const path = require('path');
const express = require('express');
const helmet = require('helmet');
const { rateLimit } = require('express-rate-limit');
const { validateVin } = require('./src/vinValidator');
const { lookupVinFromNhtsa } = require('./src/nhtsaService');
const { TtlCache } = require('./src/cache');

const app = express();
const PORT = process.env.PORT || 3000;
const vinCache = new TtlCache({
  maxEntries: 500,
  defaultTtlMs: 60 * 60 * 1000, // 1 hour
});

app.set('trust proxy', 1);
app.use(helmet());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

const vinLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many VIN lookups from this IP. Please wait a minute and try again.' },
});

app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    cacheEntries: vinCache.size,
    timestamp: new Date().toISOString(),
  });
});

app.get('/api/vin/:vin', vinLimiter, async (req, res) => {
  const validation = validateVin(req.params.vin);

  if (!validation.valid) {
    return res.status(400).json({
      vin: validation.normalized,
      validation,
      specs: null,
      recalls: [],
      complaints: { total: 0, items: [] },
      safetyRatings: null,
      nhtsaError: null,
      cached: false,
    });
  }

  const cachedResult = vinCache.get(validation.normalized);
  if (cachedResult) {
    return res.json({
      vin: validation.normalized,
      validation,
      ...cachedResult,
      cached: true,
    });
  }

  try {
    const { specs, recalls, recallsError, complaints, safetyRatings } = await lookupVinFromNhtsa(validation.normalized);
    const payload = {
      specs,
      recalls,
      complaints,
      safetyRatings,
      nhtsaError: recallsError,
    };

    if (!recallsError) {
      vinCache.set(validation.normalized, payload);
    }

    return res.json({
      vin: validation.normalized,
      validation,
      ...payload,
      cached: false,
    });
  } catch (err) {
    return res.json({
      vin: validation.normalized,
      validation,
      specs: null,
      recalls: [],
      complaints: { total: 0, items: [] },
      safetyRatings: null,
      nhtsaError: err.message || 'Unable to reach NHTSA API.',
      cached: false,
    });
  }
});

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`VINVerify running at http://localhost:${PORT}`);
  });
}

module.exports = { app, vinCache };
