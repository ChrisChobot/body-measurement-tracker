import { useRef, useState, type FormEvent } from 'react';
import { BODY_FIELDS, MEASUREMENT_FIELDS, type MeasurementField, type MeasurementValues } from '../types/measurement';
import {
  createEmptyFormValues,
  getLocalDateInputValue,
  parseMeasurementInput,
  type MeasurementFormValues,
} from '../lib/measurements';
import { BodyMap } from './BodyMap';

interface MeasurementFormProps {
  saving: boolean;
  onSave: (measurement: MeasurementValues) => Promise<void>;
}

export function MeasurementForm({ saving, onSave }: MeasurementFormProps) {
  const [date, setDate] = useState(getLocalDateInputValue());
  const [values, setValues] = useState<MeasurementFormValues>(createEmptyFormValues);
  const [error, setError] = useState<string | null>(null);
  const [activeField, setActiveField] = useState<MeasurementField | null>(null);
  const inputRefs = useRef<Partial<Record<MeasurementField, HTMLInputElement | null>>>({});

  const focusField = (field: MeasurementField) => {
    setActiveField(field);
    inputRefs.current[field]?.focus();
  };

  const updateValue = (field: MeasurementField, value: string) => {
    setValues((current) => ({ ...current, [field]: value }));
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);

    try {
      const measurement = parseMeasurementInput(date, values);
      await onSave(measurement);
      setValues(createEmptyFormValues());
      setDate(getLocalDateInputValue());
      setActiveField(null);
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : 'Could not save this measurement.');
    }
  };

  const weightField = MEASUREMENT_FIELDS.find((field) => field.key === 'weight');

  return (
    <section className="panel form-panel" aria-labelledby="new-measurement-title">
      <div className="panel-heading">
        <div>
          <p className="eyebrow">NEW ENTRY</p>
          <h2 id="new-measurement-title">Add measurements</h2>
          <p className="panel-description">Record what you measured today. Empty fields are allowed.</p>
        </div>
        <span className="panel-icon" aria-hidden="true">＋</span>
      </div>

      <form onSubmit={handleSubmit}>
        <div className="top-fields">
          <label className="form-field date-field">
            <span>Measurement date</span>
            <input type="date" value={date} onChange={(event) => setDate(event.target.value)} required />
          </label>
          {weightField && (
            <label className="form-field weight-field">
              <span>{weightField.label} <small>({weightField.unit})</small></span>
              <input
                ref={(element) => { inputRefs.current.weight = element; }}
                type="text"
                inputMode="decimal"
                autoComplete="off"
                placeholder="e.g. 82.5"
                value={values.weight}
                onChange={(event) => updateValue('weight', event.target.value)}
                onFocus={() => setActiveField('weight')}
                aria-label="Weight in kilograms"
              />
            </label>
          )}
        </div>

        <div className="measurement-entry-layout">
          <div className="body-map-column">
            <BodyMap activeField={activeField} onSelect={focusField} />
          </div>
          <div className="body-fields-grid">
            {BODY_FIELDS.map((field, index) => (
              <label className={`form-field${activeField === field.key ? ' is-focused' : ''}`} key={field.key}>
                <span className="field-label"><i className="field-number">{index + 1}</i>{field.label} <small>({field.unit})</small></span>
                <input
                  ref={(element) => { inputRefs.current[field.key] = element; }}
                  type="text"
                  inputMode="decimal"
                  autoComplete="off"
                  placeholder="—"
                  value={values[field.key]}
                  onChange={(event) => updateValue(field.key, event.target.value)}
                  onFocus={() => setActiveField(field.key)}
                  aria-label={`${field.label} in centimetres`}
                />
              </label>
            ))}
          </div>
        </div>

        {error && <p className="form-error" role="alert">{error}</p>}
        <div className="form-footer">
          <p>All body circumferences are in centimetres.</p>
          <button className="primary-button save-button" type="submit" disabled={saving}>
            {saving ? <><span className="spinner" /> Saving…</> : 'Save measurement'}
          </button>
        </div>
      </form>
    </section>
  );
}
