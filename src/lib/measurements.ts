import {
  MEASUREMENT_FIELDS,
  type Measurement,
  type MeasurementField,
  type MeasurementValues,
} from '../types/measurement';

export type MeasurementFormValues = Record<MeasurementField, string>;

export function createEmptyFormValues(): MeasurementFormValues {
  return {
    weight: '',
    calf: '',
    lowerThigh: '',
    upperThigh: '',
    hips: '',
    waist: '',
    underbust: '',
    bust: '',
    upperArm: '',
    forearm: '',
  };
}

export function parseMeasurementInput(
  date: string,
  formValues: MeasurementFormValues,
): MeasurementValues {
  const dateMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
  if (!dateMatch) throw new Error('Please choose a valid measurement date.');
  const parsedDate = new Date(Date.UTC(Number(dateMatch[1]), Number(dateMatch[2]) - 1, Number(dateMatch[3])));
  if (parsedDate.getUTCFullYear() !== Number(dateMatch[1]) ||
      parsedDate.getUTCMonth() !== Number(dateMatch[2]) - 1 ||
      parsedDate.getUTCDate() !== Number(dateMatch[3])) {
    throw new Error('Please choose a valid measurement date.');
  }

  const result: MeasurementValues = { date };
  let enteredValues = 0;

  for (const field of MEASUREMENT_FIELDS) {
    const rawValue = formValues[field.key].trim();
    if (!rawValue) continue;

    const normalizedValue = rawValue.replace(',', '.');
    const numericValue = Number(normalizedValue);

    if (!Number.isFinite(numericValue) || numericValue <= 0) {
      throw new Error(`${field.label} must be a number greater than zero.`);
    }

    result[field.key] = numericValue;
    enteredValues += 1;
  }

  if (enteredValues === 0) {
    throw new Error('Enter at least one measurement before saving.');
  }

  return result;
}

export function formatDateDisplay(isoDate: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate);
  if (!match) return isoDate;
  return `${match[3]}.${match[2]}.${match[1]}`;
}

export function getLocalDateInputValue(date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function formatMeasurementValue(value: number | undefined): string {
  if (value === undefined) return '—';
  return new Intl.NumberFormat('en-GB', {
    maximumFractionDigits: 2,
  }).format(value);
}

export function getLatestMeasurements(rows: Measurement[]): Measurement[] {
  return [...rows].sort((a, b) => b.date.localeCompare(a.date));
}

export function getDelta(
  latest: Measurement | undefined,
  previous: Measurement | undefined,
  field: MeasurementField,
): number | undefined {
  const currentValue = latest?.[field];
  const previousValue = previous?.[field];
  if (currentValue === undefined || previousValue === undefined) return undefined;
  return Number((currentValue - previousValue).toFixed(2));
}

export function formatDelta(delta: number | undefined, unit: string): string {
  if (delta === undefined) return 'Not enough data yet';
  if (delta === 0) return `No change vs previous · ${unit}`;
  const sign = delta > 0 ? '+' : '−';
  return `${sign}${formatMeasurementValue(Math.abs(delta))} ${unit} vs previous`;
}
