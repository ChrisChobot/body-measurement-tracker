import {
  createEmptyFormValues,
  formatDateDisplay,
  formatDelta,
  getDelta,
  parseMeasurementInput,
} from './measurements';
import type { Measurement } from '../types/measurement';

describe('parseMeasurementInput', () => {
  it('accepts a decimal comma and leaves blank measurements empty', () => {
    const values = createEmptyFormValues();
    values.weight = '94';
    values.upperThigh = '63,5';

    expect(parseMeasurementInput('2021-08-19', values)).toEqual({
      date: '2021-08-19',
      weight: 94,
      upperThigh: 63.5,
    });
  });

  it('requires at least one measurement', () => {
    expect(() => parseMeasurementInput('2021-08-19', createEmptyFormValues()))
      .toThrow('Enter at least one measurement');
  });

  it('rejects zero, negative and non-numeric values', () => {
    const values = createEmptyFormValues();
    values.calf = '-2';
    expect(() => parseMeasurementInput('2021-08-19', values)).toThrow('Calf must be a number');

    values.calf = 'not-a-number';
    expect(() => parseMeasurementInput('2021-08-19', values)).toThrow('Calf must be a number');
  });

  it('requires a valid date', () => {
    const values = createEmptyFormValues();
    values.weight = '80';
    expect(() => parseMeasurementInput('', values)).toThrow('valid measurement date');
  });
});

describe('measurement display helpers', () => {
  const latest: Measurement = { id: '2', date: '2024-02-01', weight: 91.5 };
  const previous: Measurement = { id: '1', date: '2024-01-01', weight: 93 };

  it('formats an ISO date in day-month-year order', () => {
    expect(formatDateDisplay('2021-08-19')).toBe('19.08.2021');
  });

  it('calculates the difference against the previous record', () => {
    expect(getDelta(latest, previous, 'weight')).toBe(-1.5);
    expect(formatDelta(-1.5, 'kg')).toBe('−1.5 kg vs previous');
  });
});
