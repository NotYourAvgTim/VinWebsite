const form = document.getElementById('vin-form');
const input = document.getElementById('vin-input');
const submitBtn = document.getElementById('submit-btn');
const charCount = document.getElementById('char-count');
const hint = document.getElementById('vin-hint');
const banner = document.getElementById('status-banner');
const resultsSection = document.getElementById('results');
const vehicleHeading = document.getElementById('vehicle-heading');
const regionPill = document.getElementById('region-pill');
const vinDisplay = document.getElementById('vin-display');
const copyVinBtn = document.getElementById('copy-vin-btn');
const copyLinkBtn = document.getElementById('copy-link-btn');
const printBtn = document.getElementById('print-btn');
const recentContainer = document.getElementById('recent-container');
const recentList = document.getElementById('recent-list');
const clearRecentBtn = document.getElementById('clear-recent-btn');
const scanBtn = document.getElementById('scan-btn');
const scannerModal = document.getElementById('scanner-modal');
const closeScannerBtn = document.getElementById('close-scanner-btn');
const scannerVideo = document.getElementById('scanner-video');
const scannerStatus = document.getElementById('scanner-status');

// Paste your NMVTIS/history-report affiliate URL here (use {vin} as placeholder), e.g.:
// const HISTORY_AFFILIATE_URL = 'https://www.vinaudit.com/vin-search?vin={vin}&aid=YOUR_ID';
const HISTORY_AFFILIATE_URL = '';

const RECENT_KEY = 'vinverify_recent';
const historyCtaBtn = document.getElementById('history-cta-btn');
let scannerStream = null;
let scannerTimer = null;
const kpiRecalls = document.getElementById('kpi-recalls');
const kpiComplaints = document.getElementById('kpi-complaints');
const kpiYear = document.getElementById('kpi-year');
const validationPill = document.getElementById('validation-pill');
const vinSegments = document.getElementById('vin-segments');
const structureGrid = document.getElementById('structure-grid');
const specsGrid = document.getElementById('specs-grid');
const safetyGrid = document.getElementById('safety-grid');
const recallsCount = document.getElementById('recalls-count');
const recallsList = document.getElementById('recalls-list');
const complaintsCount = document.getElementById('complaints-count');
const complaintsList = document.getElementById('complaints-list');

function showBanner(message, type = 'error') {
  banner.textContent = message;
  banner.className = `banner ${type}`;
}

function hideBanner() {
  banner.className = 'banner hidden';
  banner.textContent = '';
}

function renderKeyValues(container, items) {
  container.innerHTML = '';
  const validItems = items.filter((item) => item.value !== null && item.value !== undefined && item.value !== '');
  if (validItems.length === 0) {
    const empty = document.createElement('p');
    empty.className = 'empty-state';
    empty.textContent = 'No data returned.';
    container.appendChild(empty);
    return;
  }

  for (const { label, value } of validItems) {
    const box = document.createElement('div');
    box.className = 'kv';

    const labelEl = document.createElement('div');
    labelEl.className = 'kv-label';
    labelEl.textContent = label;

    const valueEl = document.createElement('div');
    valueEl.className = 'kv-value';
    valueEl.textContent = value;

    box.appendChild(labelEl);
    box.appendChild(valueEl);
    container.appendChild(box);
  }
}

function renderVinSegments(structure, checkDigit) {
  vinSegments.innerHTML = '';
  const segments = [
    { label: 'WMI (1–3)', value: structure.wmi },
    { label: 'VDS (4–8)', value: structure.vds.slice(0, 5) },
    { label: 'Check (9)', value: checkDigit },
    { label: 'Year (10)', value: structure.modelYearCode },
    { label: 'Plant (11)', value: structure.plantCode },
    { label: 'Serial (12–17)', value: structure.serialNumber },
  ];

  for (const seg of segments) {
    const chip = document.createElement('div');
    chip.className = 'seg-chip';

    const label = document.createElement('span');
    label.textContent = seg.label;

    const val = document.createElement('strong');
    val.textContent = seg.value;

    chip.appendChild(label);
    chip.appendChild(val);
    vinSegments.appendChild(chip);
  }
}

function renderRecalls(recalls) {
  recallsList.innerHTML = '';
  recallsCount.textContent = String(recalls.length);
  recallsCount.className = `pill ${recalls.length > 0 ? 'pill-danger' : 'pill-success'}`;

  if (recalls.length === 0) {
    const p = document.createElement('p');
    p.className = 'empty-state';
    p.textContent = 'No open NHTSA recalls found for this vehicle.';
    recallsList.appendChild(p);
    return;
  }

  for (const recall of recalls) {
    const item = document.createElement('article');
    item.className = 'recall-item';

    const title = document.createElement('h4');
    title.textContent = recall.component || 'Safety Recall';

    const meta = document.createElement('div');
    meta.className = 'recall-meta';
    meta.textContent = [
      recall.campaignNumber ? `Campaign: ${recall.campaignNumber}` : null,
      recall.reportReceivedDate ? `Reported: ${recall.reportReceivedDate}` : null,
    ].filter(Boolean).join(' • ');

    item.appendChild(title);
    if (meta.textContent) item.appendChild(meta);

    if (recall.summary) {
      const summary = document.createElement('p');
      summary.innerHTML = '<strong>Summary:</strong> ';
      summary.appendChild(document.createTextNode(recall.summary));
      item.appendChild(summary);
    }

    if (recall.remedy) {
      const remedy = document.createElement('p');
      remedy.innerHTML = '<strong>Remedy:</strong> ';
      remedy.appendChild(document.createTextNode(recall.remedy));
      item.appendChild(remedy);
    }

    recallsList.appendChild(item);
  }
}

function formatStars(rating) {
  if (!rating) return null;
  const num = Number(rating);
  if (!Number.isFinite(num) || num < 1 || num > 5) return rating;
  return `${'★'.repeat(num)}${'☆'.repeat(5 - num)} (${num}/5)`;
}

function renderSafetyRatings(ratings) {
  if (!ratings) {
    renderKeyValues(safetyGrid, []);
    return;
  }
  renderKeyValues(safetyGrid, [
    { label: 'Overall Rating', value: formatStars(ratings.overallRating) },
    { label: 'Frontal Crash', value: formatStars(ratings.frontCrashRating) },
    { label: 'Side Crash', value: formatStars(ratings.sideCrashRating) },
    { label: 'Rollover', value: formatStars(ratings.rolloverRating) },
    { label: 'Tested Trim', value: ratings.vehicleDescription },
  ]);
}

function renderComplaints(complaints) {
  const total = complaints?.total ?? 0;
  const items = complaints?.items || [];
  complaintsList.innerHTML = '';
  complaintsCount.textContent = `${total} total`;
  complaintsCount.className = `pill ${total > 0 ? 'pill-warning' : 'pill-success'}`;

  if (items.length === 0) {
    const p = document.createElement('p');
    p.className = 'empty-state';
    p.textContent = 'No NHTSA owner complaints found for this vehicle.';
    complaintsList.appendChild(p);
    return;
  }

  for (const c of items) {
    const item = document.createElement('article');
    item.className = 'recall-item complaint-item';

    const title = document.createElement('h4');
    title.textContent = c.components || 'Owner Complaint';

    const flags = [
      c.odiNumber ? `ODI #${c.odiNumber}` : null,
      c.dateFiled ? `Filed: ${c.dateFiled}` : null,
      c.crash ? 'Crash Reported' : null,
      c.fire ? 'Fire Reported' : null,
    ].filter(Boolean);

    const meta = document.createElement('div');
    meta.className = 'recall-meta';
    meta.textContent = flags.join(' • ');

    item.appendChild(title);
    if (meta.textContent) item.appendChild(meta);

    if (c.summary) {
      const summary = document.createElement('p');
      summary.textContent = c.summary;
      item.appendChild(summary);
    }

    complaintsList.appendChild(item);
  }
}

async function lookupVin(vin) {
  hideBanner();
  submitBtn.disabled = true;
  submitBtn.textContent = 'Decoding...';

  try {
    const res = await fetch(`/api/vin/${encodeURIComponent(vin)}`);
    const data = await res.json();

    if (!res.ok) {
      resultsSection.classList.add('hidden');
      showBanner(data?.validation?.error || 'Invalid VIN.', 'error');
      return;
    }

    const { structure } = data.validation;
    const s = data.specs || {};
    const titleParts = [s.modelYear, s.make, s.model].filter(Boolean);
    vehicleHeading.textContent = titleParts.length > 0 ? titleParts.join(' ') : 'Decoded Vehicle Report';
    regionPill.textContent = structure.region;
    vinDisplay.textContent = data.vin;
    kpiRecalls.textContent = String((data.recalls || []).length);
    kpiComplaints.textContent = String(data.complaints?.total ?? 0);
    kpiYear.textContent = s.modelYear || structure.possibleModelYears[0] || '—';

    if (data.validation.checkDigitValid) {
      validationPill.textContent = 'Valid ISO 3779';
      validationPill.className = 'pill pill-success';
    } else {
      validationPill.textContent = 'Non-NA Check Digit';
      validationPill.className = 'pill pill-warning';
    }

    renderVinSegments(structure, data.validation.actualCheckDigit);
    renderKeyValues(structureGrid, [
      { label: 'Region', value: structure.region },
      {
        label: 'Check Digit (Pos 9)',
        value: data.validation.checkDigitValid
          ? `${data.validation.actualCheckDigit} (Valid)`
          : `${data.validation.actualCheckDigit} (Unverified)`,
      },
      { label: 'Model Year Candidates', value: structure.possibleModelYears.join(' / ') || 'Unknown' },
      { label: 'Assembly Plant Code', value: structure.plantCode },
      { label: 'Serial Number', value: structure.serialNumber },
    ]);

    if (data.specs) {
      renderKeyValues(specsGrid, [
        { label: 'Year', value: s.modelYear },
        { label: 'Make', value: s.make },
        { label: 'Model', value: s.model },
        { label: 'Trim', value: s.trim },
        { label: 'Body Class', value: s.bodyClass },
        { label: 'Vehicle Type', value: s.vehicleType },
        { label: 'Drive Type', value: s.driveType },
        { label: 'Fuel Type', value: s.fuelType },
        {
          label: 'Engine',
          value: [
            s.engineCylinders ? `${s.engineCylinders} cyl` : null,
            s.displacementL ? `${s.displacementL}L` : null,
          ].filter(Boolean).join(' • '),
        },
        { label: 'Transmission', value: s.transmissionStyle },
        { label: 'Manufacturer', value: s.manufacturer },
        { label: 'Plant', value: [s.plantCity, s.plantState, s.plantCountry].filter(Boolean).join(', ') },
      ]);
    } else {
      renderKeyValues(specsGrid, []);
    }

    renderRecalls(data.recalls || []);
    renderSafetyRatings(data.safetyRatings);
    renderComplaints(data.complaints);

    if (data.nhtsaError) {
      showBanner(`Local decode succeeded, but NHTSA lookup had an issue: ${data.nhtsaError}`, 'warning');
    } else if (data.validation.checkDigitWarning) {
      showBanner(data.validation.checkDigitWarning, 'warning');
    }

    const label = titleParts.length > 0 ? titleParts.join(' ') : data.vin;
    saveRecent(data.vin, label);
    window.history.replaceState(null, '', `?vin=${encodeURIComponent(data.vin)}`);

    if (HISTORY_AFFILIATE_URL) {
      historyCtaBtn.href = HISTORY_AFFILIATE_URL.replace('{vin}', encodeURIComponent(data.vin));
      historyCtaBtn.target = '_blank';
      historyCtaBtn.rel = 'noopener noreferrer sponsored';
      historyCtaBtn.textContent = 'Check Full History Report →';
    }

    resultsSection.classList.remove('hidden');
    resultsSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
  } catch (err) {
    resultsSection.classList.add('hidden');
    showBanner(`Request failed: ${err.message}`, 'error');
  } finally {
    submitBtn.disabled = false;
    submitBtn.textContent = 'Decode VIN';
  }
}

input.addEventListener('input', () => {
  const clean = input.value.toUpperCase().replace(/[^A-Z0-9]/g, '');
  input.value = clean;
  charCount.textContent = `${clean.length} / 17`;

  if (/[IOQ]/.test(clean)) {
    hint.textContent = 'VINs cannot contain I, O, or Q.';
    hint.className = 'hint error-text';
  } else {
    hint.textContent = '17 characters • Letters I, O, and Q are never used';
    hint.className = 'hint';
  }
});

form.addEventListener('submit', (e) => {
  e.preventDefault();
  const vin = input.value.trim().toUpperCase();
  lookupVin(vin);
});

document.querySelectorAll('.sample-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    const vin = btn.dataset.vin;
    input.value = vin;
    input.dispatchEvent(new Event('input'));
    lookupVin(vin);
  });
});

copyVinBtn.addEventListener('click', async () => {
  const vin = vinDisplay.textContent;
  if (!vin) return;
  try {
    await navigator.clipboard.writeText(vin);
    copyVinBtn.textContent = 'Copied!';
    setTimeout(() => {
      copyVinBtn.textContent = 'Copy VIN';
    }, 1500);
  } catch {
    copyVinBtn.textContent = 'Copy failed';
  }
});

copyLinkBtn.addEventListener('click', async () => {
  const url = window.location.href;
  try {
    await navigator.clipboard.writeText(url);
    copyLinkBtn.textContent = 'Link Copied!';
    setTimeout(() => {
      copyLinkBtn.textContent = 'Share Link';
    }, 1500);
  } catch {
    copyLinkBtn.textContent = 'Copy failed';
  }
});

printBtn.addEventListener('click', () => {
  window.print();
});

function loadRecent() {
  try {
    const raw = localStorage.getItem(RECENT_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveRecent(vin, label) {
  try {
    const list = loadRecent().filter((item) => item.vin !== vin);
    list.unshift({ vin, label });
    localStorage.setItem(RECENT_KEY, JSON.stringify(list.slice(0, 5)));
    renderRecent();
  } catch {
    // Ignore storage errors
  }
}

function renderRecent() {
  const list = loadRecent();
  recentList.innerHTML = '';
  if (list.length === 0) {
    recentContainer.classList.add('hidden');
    return;
  }

  for (const item of list) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'sample-btn';
    btn.textContent = item.label && item.label !== item.vin ? `${item.label} (${item.vin.slice(-6)})` : item.vin;
    btn.title = item.vin;
    btn.addEventListener('click', () => {
      input.value = item.vin;
      input.dispatchEvent(new Event('input'));
      lookupVin(item.vin);
    });
    recentList.appendChild(btn);
  }
  recentContainer.classList.remove('hidden');
}

clearRecentBtn.addEventListener('click', () => {
  try {
    localStorage.removeItem(RECENT_KEY);
  } catch {
    // Ignore
  }
  renderRecent();
});

function stopScanner() {
  if (scannerTimer) {
    clearTimeout(scannerTimer);
    scannerTimer = null;
  }
  if (scannerStream) {
    scannerStream.getTracks().forEach((track) => track.stop());
    scannerStream = null;
  }
  scannerVideo.srcObject = null;
  scannerModal.classList.add('hidden');
}

async function startScanner() {
  scannerModal.classList.remove('hidden');

  if (!('BarcodeDetector' in window) || !navigator.mediaDevices?.getUserMedia) {
    scannerStatus.textContent = 'Camera barcode scanning requires Chrome or Edge with BarcodeDetector support. Please enter the VIN manually.';
    return;
  }

  try {
    scannerStatus.textContent = 'Requesting camera access...';
    scannerStream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: 'environment' },
    });
    scannerVideo.srcObject = scannerStream;
    await scannerVideo.play();
    scannerStatus.textContent = 'Scanning for 17-character VIN barcode...';

    const detector = new window.BarcodeDetector({
      formats: ['code_39', 'code_128', 'qr_code', 'data_matrix'],
    });

    const scanFrame = async () => {
      if (!scannerStream) return;
      try {
        const codes = await detector.detect(scannerVideo);
        for (const code of codes) {
          const candidate = String(code.rawValue || '').trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
          if (candidate.length === 17 && !/[IOQ]/.test(candidate)) {
            stopScanner();
            input.value = candidate;
            input.dispatchEvent(new Event('input'));
            lookupVin(candidate);
            return;
          }
        }
      } catch {
        // Ignore single-frame detection errors
      }
      scannerTimer = setTimeout(scanFrame, 250);
    };

    scanFrame();
  } catch (err) {
    scannerStatus.textContent = `Unable to access camera: ${err.message}`;
  }
}

scanBtn.addEventListener('click', startScanner);
closeScannerBtn.addEventListener('click', stopScanner);
scannerModal.addEventListener('click', (e) => {
  if (e.target === scannerModal) stopScanner();
});

renderRecent();
const initialVin = new URLSearchParams(window.location.search).get('vin');
if (initialVin) {
  const clean = initialVin.trim().toUpperCase();
  input.value = clean;
  input.dispatchEvent(new Event('input'));
  lookupVin(clean);
}
