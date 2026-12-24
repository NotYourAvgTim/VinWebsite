const VPIC_BASE = 'https://vpic.nhtsa.dot.gov/api/vehicles/DecodeVinValuesExtended';
const RECALLS_BASE = 'https://api.nhtsa.gov/recalls/recallsByVehicle';
const COMPLAINTS_BASE = 'https://api.nhtsa.gov/complaints/complaintsByVehicle';
const SAFETY_BASE = 'https://api.nhtsa.gov/SafetyRatings';

function cleanValue(val) {
  if (val === undefined || val === null) return null;
  const trimmed = String(val).trim();
  if (!trimmed || trimmed === 'Not Applicable' || trimmed === 'Not Rated') return null;
  return trimmed;
}

async function fetchRecalls(params) {
  const res = await fetch(`${RECALLS_BASE}?${params.toString()}`, {
    headers: { Accept: 'application/json' },
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) throw new Error(`Recalls API returned HTTP ${res.status}`);
  const json = await res.json();
  return (json?.results || []).map((r) => ({
    campaignNumber: cleanValue(r.NHTSACampaignNumber),
    component: cleanValue(r.Component),
    summary: cleanValue(r.Summary),
    consequence: cleanValue(r.Consequence),
    remedy: cleanValue(r.Remedy),
    reportReceivedDate: cleanValue(r.ReportReceivedDate),
  }));
}

async function fetchComplaints(params) {
  const res = await fetch(`${COMPLAINTS_BASE}?${params.toString()}`, {
    headers: { Accept: 'application/json' },
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) throw new Error(`Complaints API returned HTTP ${res.status}`);
  const json = await res.json();
  const all = json?.results || [];
  return {
    total: json?.count ?? all.length,
    items: all.slice(0, 5).map((c) => ({
      odiNumber: cleanValue(c.odiNumber),
      dateFiled: cleanValue(c.dateComplaintFiled),
      components: cleanValue(c.components),
      summary: cleanValue(c.summary),
      crash: Boolean(c.crash),
      fire: Boolean(c.fire),
    })),
  };
}

async function fetchSafetyRatings(make, model, modelYear) {
  const listUrl = `${SAFETY_BASE}/modelyear/${encodeURIComponent(modelYear)}/make/${encodeURIComponent(make)}/model/${encodeURIComponent(model)}?format=json`;
  const listRes = await fetch(listUrl, {
    headers: { Accept: 'application/json' },
    signal: AbortSignal.timeout(8000),
  });
  if (!listRes.ok) return null;
  const listJson = await listRes.json();
  const firstVehicleId = listJson?.Results?.[0]?.VehicleId;
  if (!firstVehicleId) return null;

  const detailUrl = `${SAFETY_BASE}/VehicleId/${encodeURIComponent(firstVehicleId)}?format=json`;
  const detailRes = await fetch(detailUrl, {
    headers: { Accept: 'application/json' },
    signal: AbortSignal.timeout(8000),
  });
  if (!detailRes.ok) return null;
  const detailJson = await detailRes.json();
  const r = detailJson?.Results?.[0];
  if (!r) return null;

  return {
    vehicleDescription: cleanValue(r.VehicleDescription),
    overallRating: cleanValue(r.OverallRating),
    frontCrashRating: cleanValue(r.OverallFrontCrashRating),
    sideCrashRating: cleanValue(r.OverallSideCrashRating),
    rolloverRating: cleanValue(r.RolloverRating),
  };
}

/**
 * Fetches vehicle specifications, recalls, complaints, and safety ratings from NHTSA.
 * @param {string} vin - Validated 17-character VIN.
 */
async function lookupVinFromNhtsa(vin) {
  const vpicUrl = `${VPIC_BASE}/${encodeURIComponent(vin)}?format=json`;
  const vpicRes = await fetch(vpicUrl, {
    headers: { Accept: 'application/json' },
    signal: AbortSignal.timeout(8000),
  });

  if (!vpicRes.ok) {
    throw new Error(`NHTSA vPIC API returned HTTP ${vpicRes.status}`);
  }

  const vpicJson = await vpicRes.json();
  const raw = vpicJson?.Results?.[0];
  if (!raw) {
    throw new Error('NHTSA vPIC API returned no results.');
  }

  const specs = {
    make: cleanValue(raw.Make),
    model: cleanValue(raw.Model),
    modelYear: cleanValue(raw.ModelYear),
    trim: cleanValue(raw.Trim),
    vehicleType: cleanValue(raw.VehicleType),
    bodyClass: cleanValue(raw.BodyClass),
    driveType: cleanValue(raw.DriveType),
    fuelType: cleanValue(raw.FuelTypePrimary),
    engineCylinders: cleanValue(raw.EngineCylinders),
    displacementL: cleanValue(raw.DisplacementL),
    engineModel: cleanValue(raw.EngineModel),
    transmissionStyle: cleanValue(raw.TransmissionStyle),
    manufacturer: cleanValue(raw.Manufacturer),
    plantCity: cleanValue(raw.PlantCity),
    plantState: cleanValue(raw.PlantState),
    plantCountry: cleanValue(raw.PlantCountry),
    gvwr: cleanValue(raw.GVWR),
    errorCode: cleanValue(raw.ErrorCode),
    errorText: cleanValue(raw.ErrorText),
  };

  let recalls = [];
  let recallsError = null;
  let complaints = { total: 0, items: [] };
  let safetyRatings = null;

  if (specs.make && specs.model && specs.modelYear) {
    const params = new URLSearchParams({
      make: specs.make,
      model: specs.model,
      modelYear: specs.modelYear,
    });

    const [recallsResult, complaintsResult, safetyResult] = await Promise.allSettled([
      fetchRecalls(params),
      fetchComplaints(params),
      fetchSafetyRatings(specs.make, specs.model, specs.modelYear),
    ]);

    if (recallsResult.status === 'fulfilled') {
      recalls = recallsResult.value;
    } else {
      recallsError = recallsResult.reason?.message || 'Failed to fetch recalls.';
    }

    if (complaintsResult.status === 'fulfilled') {
      complaints = complaintsResult.value;
    }

    if (safetyResult.status === 'fulfilled') {
      safetyRatings = safetyResult.value;
    }
  }

  return { specs, recalls, recallsError, complaints, safetyRatings };
}

module.exports = {
  lookupVinFromNhtsa,
};
