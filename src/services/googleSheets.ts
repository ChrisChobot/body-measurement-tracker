import type { Measurement, MeasurementField, MeasurementValues } from '../types/measurement';

type SheetCell = string | number | boolean | null;

interface SheetsValuesResponse {
  values?: SheetCell[][];
}

interface SheetsApiErrorResponse {
  error?: {
    message?: string;
  };
}

const COLUMN_ALIASES: Record<keyof MeasurementValues, string[]> = {
  date: ['date', 'data'],
  weight: ['weightkg', 'weight', 'waga'],
  calf: ['calfcm', 'calf', 'lydka'],
  lowerThigh: ['lowerthighcm', 'lowerthigh', 'udodol'],
  upperThigh: ['upperthighcm', 'upperthigh', 'udogora'],
  hips: ['hipscm', 'hips', 'hipsbuttocks', 'butt', 'tylek'],
  waist: ['waistcm', 'waist', 'waistabdomen', 'abdomen', 'belly', 'brzuch'],
  underbust: ['underbustcm', 'underbust', 'podpiersia'],
  bust: ['bustcm', 'bust', 'piers'],
  upperArm: ['upperarmcm', 'upperarm', 'arm', 'ramie'],
  forearm: ['forearmcm', 'forearm', 'przedramie'],
};

const FIELD_ORDER: (keyof MeasurementValues)[] = [
  'date',
  'weight',
  'calf',
  'lowerThigh',
  'upperThigh',
  'hips',
  'waist',
  'underbust',
  'bust',
  'upperArm',
  'forearm',
];

function normalizeHeader(value: string): string {
  return value
    .replace(/[łŁ]/g, (character) => character === 'Ł' ? 'L' : 'l')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
}

function buildHeaderIndexes(headerRow: SheetCell[]): Record<keyof MeasurementValues, number> {
  const normalizedHeaders = headerRow.map((value) => normalizeHeader(String(value)));
  const indexes = {} as Record<keyof MeasurementValues, number>;
  const missing: string[] = [];

  for (const field of FIELD_ORDER) {
    const aliases = COLUMN_ALIASES[field].map(normalizeHeader);
    const index = normalizedHeaders.findIndex((header) => aliases.includes(header));
    if (index < 0) missing.push(field);
    else indexes[field] = index;
  }

  if (missing.length > 0) {
    throw new Error(
      `The first row in your sheet is missing these columns: ${missing.join(', ')}. ` +
      'Use the header row from README.md, or the Polish headers from your example.',
    );
  }

  return indexes;
}

function parseSheetDate(value: SheetCell): string {
  if (typeof value === 'number' && Number.isFinite(value)) {
    const serialDate = new Date(Date.UTC(1899, 11, 30) + Math.round(value) * 86_400_000);
    return `${serialDate.getUTCFullYear()}-${String(serialDate.getUTCMonth() + 1).padStart(2, '0')}-${String(serialDate.getUTCDate()).padStart(2, '0')}`;
  }

  const trimmed = String(value).trim();
  const isoMatch = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(trimmed);
  if (isoMatch) {
    return `${isoMatch[1]}-${isoMatch[2].padStart(2, '0')}-${isoMatch[3].padStart(2, '0')}`;
  }

  const europeanMatch = /^(\d{1,2})[./-](\d{1,2})[./-](\d{4})$/.exec(trimmed);
  if (europeanMatch) {
    const first = Number(europeanMatch[1]);
    const second = Number(europeanMatch[2]);
    // If the second part is > 12, the string is almost certainly M/D/YYYY.
    const day = second > 12 ? second : first;
    const month = second > 12 ? first : second;
    return `${europeanMatch[3]}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
  }

  const parsedDate = new Date(trimmed);
  if (Number.isNaN(parsedDate.getTime())) return trimmed;
  return `${parsedDate.getFullYear()}-${String(parsedDate.getMonth() + 1).padStart(2, '0')}-${String(parsedDate.getDate()).padStart(2, '0')}`;
}

function parseOptionalNumber(value: SheetCell | undefined): number | undefined {
  if (value === undefined || value === null || String(value).trim() === '') return undefined;
  const parsed = Number(String(value).trim().replace(',', '.'));
  return Number.isFinite(parsed) ? parsed : undefined;
}

function quoteSheetName(sheetName: string): string {
  return `'${sheetName.replace(/'/g, "''")}'`;
}

async function sheetsRequest<T>(url: string, accessToken: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    ...init,
    headers: {
      Authorization: `Bearer ${accessToken}`,
      ...(init?.body ? { 'Content-Type': 'application/json' } : {}),
      ...init?.headers,
    },
  });

  const responseBody = await response.json().catch(() => ({})) as T & SheetsApiErrorResponse;
  if (!response.ok) {
    const message = responseBody.error?.message || `Google Sheets request failed (${response.status}).`;
    throw new Error(message);
  }

  return responseBody;
}

function getValuesUrl(spreadsheetId: string, range: string): string {
  return `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(spreadsheetId)}/values/${encodeURIComponent(range)}`;
}

async function getHeaderIndexes(
  accessToken: string,
  spreadsheetId: string,
  sheetName: string,
): Promise<Record<keyof MeasurementValues, number>> {
  const range = `${quoteSheetName(sheetName)}!A1:K1`;
  const response = await sheetsRequest<SheetsValuesResponse>(
    getValuesUrl(spreadsheetId, range),
    accessToken,
  );
  const headerRow = response.values?.[0];
  if (!headerRow?.length) {
    throw new Error(`The tab "${sheetName}" is empty. Add the column headers in row 1 first.`);
  }
  return buildHeaderIndexes(headerRow);
}

export async function fetchMeasurements(
  accessToken: string,
  spreadsheetId: string,
  sheetName: string,
): Promise<Measurement[]> {
  const range = `${quoteSheetName(sheetName)}!A1:K`;
  const response = await sheetsRequest<SheetsValuesResponse>(
    `${getValuesUrl(spreadsheetId, range)}?valueRenderOption=UNFORMATTED_VALUE&dateTimeRenderOption=SERIAL_NUMBER`,
    accessToken,
  );
  const rows = response.values ?? [];

  if (rows.length === 0) {
    throw new Error(`The tab "${sheetName}" is empty. Add the column headers in row 1 first.`);
  }

  const indexes = buildHeaderIndexes(rows[0]);
  return rows.slice(1).flatMap((row, rowIndex) => {
    const rawDate = row[indexes.date];
    if (rawDate === undefined || rawDate === null || String(rawDate).trim() === '') return [];

    const measurement: Measurement = {
      id: `${String(rawDate)}-${rowIndex}`,
      date: parseSheetDate(rawDate),
    };

    for (const field of FIELD_ORDER) {
      if (field === 'date') continue;
      const measurementField = field as MeasurementField;
      measurement[measurementField] = parseOptionalNumber(row[indexes[field]]);
    }

    return [measurement];
  }).sort((a, b) => b.date.localeCompare(a.date));
}

function formatDateForSheet(isoDate: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate);
  if (!match) return isoDate;
  return `${match[3]}.${match[2]}.${match[1]}`;
}

export async function appendMeasurement(
  accessToken: string,
  spreadsheetId: string,
  sheetName: string,
  measurement: MeasurementValues,
): Promise<void> {
  const indexes = await getHeaderIndexes(accessToken, spreadsheetId, sheetName);
  const row: (string | number)[] = Array(FIELD_ORDER.length).fill('');

  row[indexes.date] = formatDateForSheet(measurement.date);
  for (const field of FIELD_ORDER) {
    if (field === 'date') continue;
    const value = measurement[field as MeasurementField];
    row[indexes[field]] = value ?? '';
  }

  const range = `${quoteSheetName(sheetName)}!A:K`;
  const url = `${getValuesUrl(spreadsheetId, range)}:append?valueInputOption=RAW&insertDataOption=INSERT_ROWS`;

  await sheetsRequest(url, accessToken, {
    method: 'POST',
    body: JSON.stringify({
      majorDimension: 'ROWS',
      values: [row],
    }),
  });
}
