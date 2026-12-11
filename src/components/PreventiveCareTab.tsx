import React, { useState } from 'react';
import {
  Activity,
  Apple,
  CalendarCheck,
  CigaretteOff,
  Moon,
  Wind,
} from 'lucide-react';

type PillarCategory = 'all' | 'cardiometabolic' | 'lifestyle' | 'environmental';

interface GuidancePillar {
  id: string;
  category: Exclude<PillarCategory, 'all'>;
  title: string;
  source: string;
  summary: string;
  actionablePoints: string[];
  icon: React.ComponentType<{ className?: string }>;
}

const PILLARS: GuidancePillar[] = [
  {
    id: 'activity',
    category: 'cardiometabolic',
    title: 'Physical Activity Awareness',
    source: 'World Health Organization (WHO) · Physical Activity Guidelines',
    summary:
      'Consistent aerobic and muscle-strengthening movement supports insulin sensitivity, vascular elasticity, and healthy blood pressure regulation.',
    actionablePoints: [
      'Aim for 150–300 minutes of moderate-intensity aerobic activity (such as brisk walking or cycling) per week, or 75–150 minutes of vigorous activity.',
      'Include muscle-strengthening activities involving major muscle groups on 2 or more days per week.',
      'Break up prolonged sedentary periods with light standing or walking intervals every 30–60 minutes.',
    ],
    icon: Activity,
  },
  {
    id: 'nutrition',
    category: 'cardiometabolic',
    title: 'Balanced Nutrition Awareness',
    source: 'WHO · American Heart Association (AHA) Dietary Guidance',
    summary:
      'Dietary patterns rich in fiber, potassium, and unsaturated fats help moderate post-prandial glucose spikes and arterial strain.',
    actionablePoints: [
      'Prioritize whole vegetables, fruits, legumes, and whole grains; target at least 400g (5 portions) of fruits and vegetables daily.',
      'Limit free sugars to under 10% of total energy intake and keep sodium intake below 2,000 mg/day (~5g salt) unless otherwise advised by a clinician.',
      'Replace saturated and trans fats with unsaturated sources such as olive oil, nuts, seeds, and fatty fish.',
    ],
    icon: Apple,
  },
  {
    id: 'sleep',
    category: 'lifestyle',
    title: 'Sleep & Well-Being',
    source: 'CDC · National Sleep Foundation Public Health Guidance',
    summary:
      'Insufficient or fragmented sleep disrupts cortisol rhythms, appetite hormones, and overnight blood pressure dipping.',
    actionablePoints: [
      'Most adults benefit from 7–9 hours of consistent, uninterrupted sleep per night.',
      'Maintain regular sleep and wake schedules—even on weekends—to stabilize circadian alignment.',
      'Keep bedrooms dark, quiet, and cool while limiting caffeine and bright screens in the evening.',
    ],
    icon: Moon,
  },
  {
    id: 'screening',
    category: 'cardiometabolic',
    title: 'Regular Health Screenings',
    source: 'USPSTF · CDC Preventive Care Schedules',
    summary:
      'Routine primary-care checks detect silent elevations in blood pressure, blood glucose, and lipids years before symptoms emerge.',
    actionablePoints: [
      'Check blood pressure at least annually (or more frequently if readings are elevated or borderlines are noted).',
      'Discuss fasting blood glucose / HbA1c screening with a healthcare provider starting at age 35 (or earlier with elevated BMI or family history).',
      'Review lipid panels and age-appropriate preventive screenings during scheduled wellness visits.',
    ],
    icon: CalendarCheck,
  },
  {
    id: 'tobacco',
    category: 'lifestyle',
    title: 'Tobacco & Smoke Avoidance',
    source: 'WHO · CDC Office on Smoking and Health',
    summary:
      'Tobacco smoke accelerates endothelial dysfunction, arterial plaque formation, and chronic airway inflammation.',
    actionablePoints: [
      'Avoid all forms of combustible tobacco and secondhand smoke exposure in indoor and vehicle environments.',
      'Evidence-based cessation support—combining behavioral counseling with clinician-guided options—significantly improves long-term quit success.',
      'Vascular and respiratory markers begin improving within weeks to months after cessation.',
    ],
    icon: CigaretteOff,
  },
  {
    id: 'environment',
    category: 'environmental',
    title: 'Air Quality & Respiratory Awareness',
    source: 'WHO Global Air Quality Guidelines · US EPA AQI Framework',
    summary:
      'Fine particulate matter (PM2.5) and nitrogen dioxide (NO2) penetrate deep into alveoli and correlate with acute cardiovascular and respiratory stress.',
    actionablePoints: [
      'Check local Air Quality Index (AQI) before prolonged outdoor exercise; shift vigorous workouts indoors when AQI exceeds 100.',
      'Use HEPA indoor air filtration and keep windows closed during wildfire smoke or high-pollution episodes.',
      'Older adults, children, and individuals with respiratory sensitivities should minimize peak traffic-corridor exposure.',
    ],
    icon: Wind,
  },
];

const SCREENING_REFERENCE = [
  {
    indicator: 'Blood Pressure (Resting)',
    referenceRange: '< 120 / < 80 mmHg (Normal)',
    cadence: 'Every 1–2 years (annually if >= 120/80)',
    source: 'AHA / ACC Guidelines',
  },
  {
    indicator: 'Fasting Plasma Glucose / HbA1c',
    referenceRange: '< 100 mg/dL fasting · < 5.7% HbA1c',
    cadence: 'Every 3 years from age 35 (earlier if risk factors)',
    source: 'ADA / USPSTF',
  },
  {
    indicator: 'Body Mass Index (BMI) Context',
    referenceRange: '18.5 – 24.9 kg/m² (general reference)',
    cadence: 'Routine primary-care wellness check',
    source: 'WHO / CDC',
  },
  {
    indicator: 'Ambient PM2.5 Exposure',
    referenceRange: '< 15 µg/m³ (WHO 24-hr guideline)',
    cadence: 'Daily local AQI monitoring in urban/industrial zones',
    source: 'WHO Air Quality Guidelines',
  },
];

export const PreventiveCareTab: React.FC = () => {
  const [filter, setFilter] = useState<PillarCategory>('all');

  const visiblePillars =
    filter === 'all' ? PILLARS : PILLARS.filter((p) => p.category === filter);

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-[#1B2A34] bg-[#0D161D] p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-base font-semibold text-white">
            Evidence-Aligned Preventive Healthcare Awareness
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Educational public-health guidance compiled from WHO, CDC, AHA, and USPSTF frameworks. Always consult a licensed clinician for individualized care.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 rounded-lg bg-[#081016] border border-[#192833] shrink-0 self-start md:self-auto">
          {(
            [
              { id: 'all', label: 'All Topics' },
              { id: 'cardiometabolic', label: 'Cardiometabolic' },
              { id: 'lifestyle', label: 'Lifestyle' },
              { id: 'environmental', label: 'Environmental' },
            ] as const
          ).map((btn) => (
            <button
              key={btn.id}
              type="button"
              onClick={() => setFilter(btn.id)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                filter === btn.id
                  ? 'bg-emerald-600 text-white'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {btn.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
        {visiblePillars.map((pillar) => {
          const Icon = pillar.icon;
          return (
            <div
              key={pillar.id}
              className="rounded-xl border border-[#1B2A34] bg-[#0D161D] p-5 flex flex-col justify-between space-y-4"
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-400 shrink-0">
                    <Icon className="h-5 w-5" />
                  </div>
                  <span className="text-[11px] text-slate-400 text-right leading-snug">
                    {pillar.source}
                  </span>
                </div>

                <div>
                  <h3 className="font-display text-base font-semibold text-white">
                    {pillar.title}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
                    {pillar.summary}
                  </p>
                </div>

                <ul className="space-y-2 border-t border-[#182832] pt-3">
                  {pillar.actionablePoints.map((pt, i) => (
                    <li key={i} className="text-xs leading-relaxed text-slate-300 flex gap-2">
                      <span className="text-emerald-400 font-semibold shrink-0">•</span>
                      <span>{pt}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          );
        })}
      </div>

      <div className="rounded-xl border border-[#1B2A34] bg-[#0D161D] overflow-hidden">
        <div className="px-5 py-4 border-b border-[#182832]">
          <h3 className="font-display text-base font-semibold text-white">
            Public-Health Reference Benchmarks & Screening Cadence
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">
            General adult population reference thresholds for educational awareness only; individual clinical targets vary.
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-[#0A1218] border-b border-[#182832] text-slate-400">
                <th className="px-5 py-3 font-semibold">Health / Environmental Indicator</th>
                <th className="px-5 py-3 font-semibold">General Reference Range</th>
                <th className="px-5 py-3 font-semibold">Typical Preventive Cadence</th>
                <th className="px-5 py-3 font-semibold">Public-Health Source</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#15222C]">
              {SCREENING_REFERENCE.map((row) => (
                <tr key={row.indicator} className="hover:bg-[#111E28]">
                  <td className="px-5 py-3 font-medium text-white">{row.indicator}</td>
                  <td className="px-5 py-3 font-mono tabular-nums text-emerald-300">
                    {row.referenceRange}
                  </td>
                  <td className="px-5 py-3 text-slate-300">{row.cadence}</td>
                  <td className="px-5 py-3 text-slate-400">{row.source}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
