import { DataRow, DatasetId, DatasetMetadata } from '../types/analytics';

export const DATASET_CATALOG: Record<Exclude<DatasetId, 'custom'>, DatasetMetadata> = {
  stroke: {
    id: 'stroke',
    name: 'Stroke Risk Indicators (Illustrative Sample Cohort)',
    shortName: 'Stroke Risk Sample',
    isSample: true,
    sourceLabel: 'Illustrative Sample Modeled on Public Stroke Prediction Schema',
    sourceUrlLabel: 'Reference Schema: Kaggle Stroke Prediction Dataset (De-identified)',
    description:
      'De-identified illustrative cohort (n = 360) capturing demographic, cardiometabolic, and lifestyle indicators associated with stroke events. Includes realistic missing BMI entries (~4.4%) to demonstrate preprocessing.',
    defaultTarget: 'stroke',
    positiveLabel: 'Stroke Event Recorded',
    negativeLabel: 'No Stroke Event',
    keyIndicators: ['age', 'avg_glucose_level', 'bmi', 'hypertension'],
    limitations: [
      'Built-in sample cohort is illustrative synthetic data structured after public schemas; upload a verified CSV for real population inference.',
      'Class imbalance (minority positive events) affects precision/recall trade-offs.',
      'Cross-sectional snapshots cannot establish temporal causality.',
    ],
  },
  diabetes: {
    id: 'diabetes',
    name: 'Diabetes Health Indicators (Illustrative Sample Cohort)',
    shortName: 'Diabetes Indicators Sample',
    isSample: true,
    sourceLabel: 'Illustrative Sample Modeled on CDC BRFSS Diabetes Schema',
    sourceUrlLabel: 'Reference Schema: CDC Behavioral Risk Factor Surveillance System',
    description:
      'Illustrative metabolic and behavioral health cohort (n = 360) tracking BMI, blood pressure, cholesterol, fasting glucose, physical activity, dietary intake, and family history.',
    defaultTarget: 'diabetes_risk',
    positiveLabel: 'Elevated Glycemic / Diabetes Indicator',
    negativeLabel: 'Normal Glycemic Indicator',
    keyIndicators: ['bmi', 'fasting_glucose', 'high_bp', 'phys_activity'],
    limitations: [
      'Built-in sample cohort is illustrative synthetic data; upload real BRFSS or clinical CSV files for empirical research.',
      'Self-reported lifestyle indicators (diet, activity) are subject to recall variance.',
      'Statistical associations reflect cohort patterns and are not diagnostic criteria.',
    ],
  },
  air_quality: {
    id: 'air_quality',
    name: 'Air Quality & Health Impact (Illustrative Sample Cohort)',
    shortName: 'Air Quality & Health Sample',
    isSample: true,
    sourceLabel: 'Illustrative Sample Modeled on Environmental Health Impact Schema',
    sourceUrlLabel: 'Reference Schema: Urban AQI & Respiratory Health Impact Dataset',
    description:
      'Illustrative environmental health dataset (n = 360) pairing ambient particulate matter (PM2.5, PM10), NO2, Ozone, and AQI levels with age, outdoor exposure hours, and elevated respiratory impact indicators.',
    defaultTarget: 'health_impact_high',
    positiveLabel: 'High Respiratory Impact',
    negativeLabel: 'Baseline Respiratory Impact',
    keyIndicators: ['aqi', 'pm25', 'no2', 'outdoor_exposure_hrs'],
    limitations: [
      'Built-in sample cohort is illustrative synthetic data; upload local monitoring station CSVs for regional analysis.',
      'Ambient AQI readings may differ from personal indoor exposure levels.',
      'Multi-pollutant collinearity (AQI, PM2.5, PM10) requires careful interpretation of linear weights.',
    ],
  },
};

// Deterministic pseudo-random generator (Mulberry32) so sample cohorts remain reproducible
function createRng(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function normalRandom(rng: () => number, mean: number, std: number): number {
  const u1 = Math.max(1e-7, rng());
  const u2 = rng();
  const z = Math.sqrt(-2.0 * Math.log(u1)) * Math.cos(2.0 * Math.PI * u2);
  return mean + z * std;
}

function clamp(val: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, val));
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function generateStrokeSample(): DataRow[] {
  const rng = createRng(202601);
  const rows: DataRow[] = [];
  const workTypes = ['Private', 'Self-employed', 'Govt_job', 'Children/Student'];
  const smokingOptions = ['never smoked', 'formerly smoked', 'smokes', 'Unknown'];

  for (let i = 0; i < 360; i++) {
    const monthIdx = i % 12;
    const seasonalShift = Math.sin((monthIdx / 12) * Math.PI * 2) * 0.25;
    const age = Math.round(clamp(normalRandom(rng, 49, 17), 18, 85));
    const gender = rng() < 0.54 ? 'Female' : 'Male';
    const hypertensionProb = clamp(0.04 + (age - 25) * 0.0055, 0.02, 0.45);
    const hypertension = rng() < hypertensionProb ? 1 : 0;
    const heartDiseaseProb = clamp(0.01 + Math.max(0, age - 45) * 0.004, 0.01, 0.25);
    const heartDisease = rng() < heartDiseaseProb ? 1 : 0;
    const everMarried = age > 26 && rng() < 0.78 ? 'Yes' : 'No';
    const workType = age < 22 ? 'Children/Student' : workTypes[Math.floor(rng() * 3)];
    const residenceType = rng() < 0.52 ? 'Urban' : 'Rural';
    const smokingStatus = smokingOptions[Math.floor(rng() * (rng() < 0.85 ? 3 : 4))];
    const physicalActivityHrs = Number(
      clamp(normalRandom(rng, 3.6 - (age - 45) * 0.02, 1.8), 0, 10).toFixed(1)
    );
    const baseGlucose = 92 + (age - 40) * 0.45 + hypertension * 18 + (smokingStatus === 'smokes' ? 8 : 0);
    const avgGlucose = Number(clamp(normalRandom(rng, baseGlucose, 26), 58, 255).toFixed(1));
    const rawBmi = clamp(
      normalRandom(rng, 26.8 + hypertension * 2.4 - physicalActivityHrs * 0.45, 5.1),
      17.2,
      48.5
    );
    // ~4.4% missing BMI values to mirror real dataset missingness
    const bmi = rng() < 0.044 ? null : Number(rawBmi.toFixed(1));

    const logit =
      -5.4 +
      0.068 * age +
      0.85 * hypertension +
      0.95 * heartDisease +
      0.016 * (avgGlucose - 100) +
      0.045 * ((bmi ?? 27) - 25) +
      (smokingStatus === 'smokes' ? 0.55 : smokingStatus === 'formerly smoked' ? 0.25 : 0) -
      0.16 * physicalActivityHrs +
      seasonalShift;

    const prob = 1 / (1 + Math.exp(-logit));
    const stroke = rng() < prob ? 1 : 0;

    rows.push({
      id: 1001 + i,
      month: MONTHS[monthIdx],
      gender,
      age,
      hypertension,
      heart_disease: heartDisease,
      ever_married: everMarried,
      work_type: workType,
      residence_type: residenceType,
      avg_glucose_level: avgGlucose,
      bmi,
      smoking_status: smokingStatus,
      physical_activity_hrs: physicalActivityHrs,
      stroke,
    });
  }
  return rows;
}

function generateDiabetesSample(): DataRow[] {
  const rng = createRng(202602);
  const rows: DataRow[] = [];

  for (let i = 0; i < 360; i++) {
    const monthIdx = i % 12;
    const age = Math.round(clamp(normalRandom(rng, 47, 15), 20, 82));
    const gender = rng() < 0.51 ? 'Female' : 'Male';
    const familyHistory = rng() < 0.28 ? 1 : 0;
    const physActivity = rng() < clamp(0.72 - (age - 35) * 0.004, 0.35, 0.85) ? 1 : 0;
    const fruitsVeggies = rng() < 0.64 ? 1 : 0;
    const smoker = rng() < 0.21 ? 1 : 0;
    const bmiVal = clamp(
      normalRandom(rng, 27.9 + (physActivity === 0 ? 3.2 : -1.2) + familyHistory * 1.1, 5.4),
      17.5,
      49.0
    );
    const bmi = rng() < 0.025 ? null : Number(bmiVal.toFixed(1));
    const highBp = rng() < clamp(0.12 + (age - 30) * 0.008 + ((bmi ?? 28) - 25) * 0.015, 0.05, 0.72) ? 1 : 0;
    const highChol = rng() < clamp(0.16 + (age - 35) * 0.007, 0.08, 0.65) ? 1 : 0;
    const fastingGlucoseRaw = clamp(
      normalRandom(
        rng,
        94 + ((bmi ?? 28) - 25) * 1.8 + familyHistory * 14 + highBp * 9 - physActivity * 7,
        19
      ),
      68,
      235
    );
    const fastingGlucose = rng() < 0.03 ? null : Math.round(fastingGlucoseRaw);
    const genHlth = Math.round(clamp(2.2 + highBp * 0.7 + (1 - physActivity) * 0.6 + normalRandom(rng, 0, 0.8), 1, 5));

    const logit =
      -5.8 +
      0.042 * age +
      0.13 * ((bmi ?? 28) - 24) +
      0.036 * ((fastingGlucose ?? 100) - 95) +
      0.78 * highBp +
      0.52 * highChol +
      0.88 * familyHistory -
      0.65 * physActivity +
      0.28 * smoker -
      0.25 * fruitsVeggies;

    const prob = 1 / (1 + Math.exp(-logit));
    const diabetesRisk = rng() < prob ? 1 : 0;

    rows.push({
      id: 2001 + i,
      month: MONTHS[monthIdx],
      age,
      gender,
      bmi,
      high_bp: highBp,
      high_chol: highChol,
      fasting_glucose: fastingGlucose,
      phys_activity: physActivity,
      fruits_veggies: fruitsVeggies,
      smoker,
      family_history: familyHistory,
      gen_hlth: genHlth,
      diabetes_risk: diabetesRisk,
    });
  }
  return rows;
}

function generateAirQualitySample(): DataRow[] {
  const rng = createRng(202603);
  const rows: DataRow[] = [];
  const regions = ['Metro Core', 'Industrial Corridor', 'Suburban Ring', 'Coastal Zone'];

  for (let i = 0; i < 360; i++) {
    const monthIdx = i % 12;
    // Winter/late-autumn inversion spike in AQI
    const winterSpike = monthIdx === 0 || monthIdx === 1 || monthIdx === 10 || monthIdx === 11 ? 38 : 0;
    const region = regions[i % regions.length];
    const regionBase =
      region === 'Industrial Corridor' ? 128 : region === 'Metro Core' ? 102 : region === 'Suburban Ring' ? 68 : 48;

    const pm25Raw = clamp(normalRandom(rng, regionBase * 0.44 + winterSpike * 0.6, 18), 8, 165);
    const pm25 = Number(pm25Raw.toFixed(1));
    const pm10 = rng() < 0.035 ? null : Number(clamp(pm25 * 1.65 + normalRandom(rng, 10, 9), 15, 260).toFixed(1));
    const no2 = Number(clamp(normalRandom(rng, regionBase * 0.36 + winterSpike * 0.25, 11), 6, 115).toFixed(1));
    const o3 = Number(clamp(normalRandom(rng, 44 + (monthIdx >= 4 && monthIdx <= 8 ? 22 : 0), 14), 12, 120).toFixed(1));
    const aqi = Math.round(clamp(pm25 * 1.95 + no2 * 0.35 + o3 * 0.2 + normalRandom(rng, 0, 10), 22, 310));
    const temperatureC = Number(
      clamp(16 + Math.sin(((monthIdx - 3) / 12) * Math.PI * 2) * 11 + normalRandom(rng, 0, 2.5), -2, 39).toFixed(1)
    );
    const humidityPct = Math.round(clamp(normalRandom(rng, 58, 15), 22, 94));
    const age = Math.round(clamp(normalRandom(rng, 43, 19), 8, 84));
    const outdoorExposureHrs = Number(clamp(normalRandom(rng, 2.6, 1.4), 0.3, 8.5).toFixed(1));

    const logit =
      -4.6 +
      0.022 * aqi +
      0.028 * pm25 +
      0.018 * no2 +
      0.024 * Math.abs(age - 38) +
      0.26 * outdoorExposureHrs;

    const prob = 1 / (1 + Math.exp(-logit));
    const healthImpactHigh = rng() < prob ? 1 : 0;

    rows.push({
      id: 3001 + i,
      month: MONTHS[monthIdx],
      region,
      aqi,
      pm25,
      pm10,
      no2,
      o3,
      temperature_c: temperatureC,
      humidity_pct: humidityPct,
      age,
      outdoor_exposure_hrs: outdoorExposureHrs,
      health_impact_high: healthImpactHigh,
    });
  }
  return rows;
}

export const SAMPLE_DATASETS: Record<Exclude<DatasetId, 'custom'>, DataRow[]> = {
  stroke: generateStrokeSample(),
  diabetes: generateDiabetesSample(),
  air_quality: generateAirQualitySample(),
};
