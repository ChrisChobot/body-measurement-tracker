import { useEffect, useState } from 'react';
import { MeasurementForm } from './components/MeasurementForm';
import { MeasurementHistory } from './components/MeasurementHistory';
import { StatCard } from './components/StatCard';
import { formatDateDisplay, formatDelta, formatMeasurementValue, getDelta, getLatestMeasurements } from './lib/measurements';
import { preloadGoogleIdentity, requestGoogleAccessToken } from './services/googleAuth';
import { appendMeasurement, fetchMeasurements } from './services/googleSheets';
import type { Measurement, MeasurementField, MeasurementValues } from './types/measurement';
import './styles.css';

const CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID?.trim() ?? '';
const SPREADSHEET_ID = import.meta.env.VITE_GOOGLE_SPREADSHEET_ID?.trim() ?? '';
const SHEET_NAME = import.meta.env.VITE_GOOGLE_SHEET_NAME?.trim() || 'Measurements';

function isAuthenticationError(message: string): boolean {
  return /401|unauthorized|invalid credentials|authentication/i.test(message);
}

export default function App() {
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [googleReady, setGoogleReady] = useState(false);
  const [measurements, setMeasurements] = useState<Measurement[]>([]);
  const [connecting, setConnecting] = useState(false);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const configured = Boolean(CLIENT_ID && SPREADSHEET_ID && !CLIENT_ID.includes('YOUR_GOOGLE') && !SPREADSHEET_ID.includes('YOUR_GOOGLE'));
  const latest = measurements[0];

  useEffect(() => {
    let mounted = true;
    preloadGoogleIdentity()
      .then(() => {
        if (mounted) setGoogleReady(true);
      })
      .catch((loadError: unknown) => {
        if (mounted) {
          setError(loadError instanceof Error ? loadError.message : 'Could not load Google sign-in.');
        }
      });

    return () => {
      mounted = false;
    };
  }, []);

  const handleConnect = async () => {
    if (!configured) {
      setError('Configuration is incomplete. Follow the Google setup steps in README.md, then fill in .env.local.');
      return;
    }

    setConnecting(true);
    setLoading(true);
    setError(null);
    setSuccess(null);

    try {
      const token = await requestGoogleAccessToken(CLIENT_ID);
      const rows = await fetchMeasurements(token, SPREADSHEET_ID, SHEET_NAME);
      setAccessToken(token);
      setMeasurements(rows);
      setSuccess(`Connected to the “${SHEET_NAME}” tab.`);
    } catch (connectError) {
      const message = connectError instanceof Error ? connectError.message : 'Could not connect to Google Sheets.';
      setError(message);
      setAccessToken(null);
    } finally {
      setConnecting(false);
      setLoading(false);
    }
  };

  const handleSave = async (measurement: MeasurementValues) => {
    if (!accessToken) {
      setError('Reconnect to Google Sheets before saving.');
      return;
    }

    setSaving(true);
    setError(null);
    setSuccess(null);

    try {
      await appendMeasurement(accessToken, SPREADSHEET_ID, SHEET_NAME, measurement);
      setSuccess('Measurement saved to Google Sheets.');

      // The write has succeeded at this point. A failed refresh must not make
      // the form look unsaved, otherwise the user might submit a duplicate row.
      try {
        const updatedRows = await fetchMeasurements(accessToken, SPREADSHEET_ID, SHEET_NAME);
        setMeasurements(updatedRows);
      } catch (refreshError) {
        const message = refreshError instanceof Error ? refreshError.message : 'Could not reload the spreadsheet.';
        setError(`The row was saved, but the history could not be refreshed: ${message}`);
        if (isAuthenticationError(message)) setAccessToken(null);
      }
    } catch (saveError) {
      const message = saveError instanceof Error ? saveError.message : 'Could not save this measurement.';
      setError(message);
      if (isAuthenticationError(message)) setAccessToken(null);
      throw saveError;
    } finally {
      setSaving(false);
    }
  };

  const visibleMeasurements = getLatestMeasurements(measurements);
  const stat = (field: MeasurementField, unit: string) => {
    // Measurements may be entered gradually, so compare the latest two
    // records that actually contain this particular value.
    const recordsWithValue = measurements.filter((row) => row[field] !== undefined);
    const current = recordsWithValue[0];
    const previousValue = recordsWithValue[1];
    return {
      value: formatMeasurementValue(current?.[field]),
      detail: formatDelta(getDelta(current, previousValue, field), unit),
    };
  };
  const weight = stat('weight', 'kg');
  const waist = stat('waist', 'cm');
  const hips = stat('hips', 'cm');

  return (
    <div className="app-shell">
      <header className="app-header">
        <a className="brand" href="#top" aria-label="Form and Figure home">
          <span className="brand-mark" aria-hidden="true"><span /><span /><span /></span>
          <span className="brand-name">form<span>&</span>figure</span>
        </a>
        <div className="header-actions">
          {accessToken ? (
            <>
              <span className="connection-state"><span className="connection-dot" /> Google Sheets connected</span>
              <button className="quiet-button" onClick={handleConnect} disabled={connecting || loading}>
                {connecting ? 'Connecting…' : 'Reconnect'}
              </button>
            </>
          ) : (
            <button className="primary-button connect-button" onClick={handleConnect} disabled={connecting || loading || !configured || !googleReady}>
              {connecting ? <><span className="spinner" /> Connecting…</> : !googleReady ? 'Loading Google sign-in…' : 'Connect Google Sheets'}
            </button>
          )}
        </div>
      </header>

      <main id="top" className="main-content">
        <section className="page-intro">
          <div>
            <p className="eyebrow">A CLEARER PICTURE OF YOUR PROGRESS</p>
            <h1>Small measurements.<br /><span>Meaningful progress.</span></h1>
            <p className="intro-copy">Keep your measurements in one place and follow how they change over time.</p>
          </div>
          <div className="intro-decoration" aria-hidden="true">
            <div className="intro-orbit orbit-one" />
            <div className="intro-orbit orbit-two" />
            <div className="intro-orbit orbit-three" />
            <span className="intro-sparkle sparkle-one">✳</span>
            <span className="intro-sparkle sparkle-two">✦</span>
          </div>
        </section>

        {error && <div className="notice notice-error" role="alert"><span>!</span>{error}<button onClick={() => setError(null)} aria-label="Dismiss error">×</button></div>}
        {success && <div className="notice notice-success" role="status"><span>✓</span>{success}<button onClick={() => setSuccess(null)} aria-label="Dismiss message">×</button></div>}

        {!configured && (
          <section className="setup-banner">
            <div className="setup-banner-icon" aria-hidden="true">↗</div>
            <div>
              <h2>One-time setup needed</h2>
              <p>Copy <code>.env.example</code> to <code>.env.local</code>, add your Google OAuth client ID and spreadsheet ID, then restart the dev server. Full instructions are in README.md.</p>
            </div>
          </section>
        )}

        {!accessToken ? (
          <section className="connect-card">
            <div className="connect-card-art" aria-hidden="true">
              <div className="sheet-art"><div /><div /><div /><div /><div /><div /></div>
              <div className="link-art">↔</div>
              <div className="figure-art"><span /><span /><span /><span /></div>
            </div>
            <div className="connect-card-content">
              <p className="eyebrow">YOUR DATA, YOUR GOOGLE ACCOUNT</p>
              <h2>Connect your measurement sheet</h2>
              <p>Authorize access to the Google account that owns or can edit your spreadsheet. Your measurements are read and written directly through Google Sheets.</p>
              <button className="primary-button" onClick={handleConnect} disabled={!configured || connecting || loading || !googleReady}>
                {connecting || loading ? <><span className="spinner" /> Connecting…</> : !googleReady ? 'Loading Google sign-in…' : 'Connect Google Sheets'}
              </button>
              <p className="privacy-note">The access token stays in memory in this browser tab. You’ll reconnect after a page refresh.</p>
            </div>
          </section>
        ) : (
          <>
            <section className="stats-grid" aria-label="Latest measurements">
              <StatCard label="Latest weight" value={weight.value} unit="kg" detail={weight.detail} icon="↕" accent="violet" />
              <StatCard label="Waist" value={waist.value} unit="cm" detail={waist.detail} icon="⌁" accent="blue" />
              <StatCard label="Hips / buttocks" value={hips.value} unit="cm" detail={hips.detail} icon="◌" accent="peach" />
              <article className="stat-card stat-date">
                <div className="stat-card-top"><span className="stat-label">Last entry</span><span className="stat-icon" aria-hidden="true">◷</span></div>
                <div className="stat-date-value">{latest ? formatDateDisplay(latest.date) : '—'}</div>
                <p className="stat-detail">{measurements.length} recorded {measurements.length === 1 ? 'entry' : 'entries'}</p>
              </article>
            </section>

            <div className="workspace-grid">
              <MeasurementForm saving={saving} onSave={handleSave} />
              <MeasurementHistory measurements={visibleMeasurements} />
            </div>
            {loading && <p className="loading-line">Refreshing your spreadsheet…</p>}
          </>
        )}

        <footer className="app-footer">
          <span>FORM & FIGURE</span>
          <span>Measurements are personal. Keep your Google Sheet shared only with people you trust.</span>
        </footer>
      </main>
    </div>
  );
}
