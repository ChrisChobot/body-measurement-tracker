import { formatDateDisplay, formatMeasurementValue } from '../lib/measurements';
import { MEASUREMENT_FIELDS, type Measurement } from '../types/measurement';

interface MeasurementHistoryProps {
  measurements: Measurement[];
}

export function MeasurementHistory({ measurements }: MeasurementHistoryProps) {
  return (
    <section className="panel history-panel" aria-labelledby="history-title">
      <div className="panel-heading">
        <div>
          <p className="eyebrow">YOUR RECORDS</p>
          <h2 id="history-title">Measurement history</h2>
          <p className="panel-description">Newest entries appear first.</p>
        </div>
        <span className="record-count">{measurements.length} {measurements.length === 1 ? 'entry' : 'entries'}</span>
      </div>

      {measurements.length === 0 ? (
        <div className="empty-history">
          <span className="empty-history-icon" aria-hidden="true">◷</span>
          <h3>No measurements yet</h3>
          <p>Your saved entries will appear here.</p>
        </div>
      ) : (
        <div className="table-scroll" role="region" aria-label="Measurement history table" tabIndex={0}>
          <table>
            <thead>
              <tr>
                <th scope="col">Date</th>
                {MEASUREMENT_FIELDS.map((field) => (
                  <th scope="col" key={field.key}>{field.shortLabel}<small>{field.unit}</small></th>
                ))}
              </tr>
            </thead>
            <tbody>
              {measurements.map((measurement) => (
                <tr key={measurement.id}>
                  <th scope="row" className="date-cell">{formatDateDisplay(measurement.date)}</th>
                  {MEASUREMENT_FIELDS.map((field) => (
                    <td key={field.key}>{formatMeasurementValue(measurement[field.key])}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
