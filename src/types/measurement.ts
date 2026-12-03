export interface MeasurementValues {
  date: string;
  weight?: number;
  calf?: number;
  lowerThigh?: number;
  upperThigh?: number;
  hips?: number;
  waist?: number;
  underbust?: number;
  bust?: number;
  upperArm?: number;
  forearm?: number;
}

export interface Measurement extends MeasurementValues {
  id: string;
}

export type MeasurementField = Exclude<keyof MeasurementValues, 'date'>;

export interface MeasurementFieldDefinition {
  key: MeasurementField;
  label: string;
  unit: 'kg' | 'cm';
  shortLabel: string;
}

export const MEASUREMENT_FIELDS: MeasurementFieldDefinition[] = [
  { key: 'weight', label: 'Weight', unit: 'kg', shortLabel: 'Weight' },
  { key: 'calf', label: 'Calf', unit: 'cm', shortLabel: 'Calf' },
  { key: 'lowerThigh', label: 'Lower thigh', unit: 'cm', shortLabel: 'Lower thigh' },
  { key: 'upperThigh', label: 'Upper thigh', unit: 'cm', shortLabel: 'Upper thigh' },
  { key: 'hips', label: 'Hips / buttocks', unit: 'cm', shortLabel: 'Hips' },
  { key: 'waist', label: 'Waist / abdomen', unit: 'cm', shortLabel: 'Waist' },
  { key: 'underbust', label: 'Underbust', unit: 'cm', shortLabel: 'Underbust' },
  { key: 'bust', label: 'Bust', unit: 'cm', shortLabel: 'Bust' },
  { key: 'upperArm', label: 'Upper arm', unit: 'cm', shortLabel: 'Upper arm' },
  { key: 'forearm', label: 'Forearm', unit: 'cm', shortLabel: 'Forearm' },
];

const BODY_FIELD_ORDER: MeasurementField[] = [
  'upperArm',
  'forearm',
  'bust',
  'underbust',
  'waist',
  'hips',
  'upperThigh',
  'lowerThigh',
  'calf',
];

export const BODY_FIELDS = BODY_FIELD_ORDER.map((key) =>
  MEASUREMENT_FIELDS.find((field) => field.key === key)!,
);
