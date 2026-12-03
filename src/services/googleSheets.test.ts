import { appendMeasurement, fetchMeasurements } from './googleSheets';

const polishHeaders = [
  'data', 'waga', 'łydka', 'udo - dół', 'udo - góra',
  'tyłek', 'brzuch', 'pod piersią', 'pierś', 'ramię', 'przedramię',
];

function mockFetchResponse(body: unknown): Response {
  return {
    ok: true,
    status: 200,
    json: async () => body,
  } as Response;
}

describe('Google Sheets adapter', () => {
  const originalFetch = globalThis.fetch;
  let fetchMock: jest.Mock;

  beforeEach(() => {
    fetchMock = jest.fn();
    Object.defineProperty(globalThis, 'fetch', {
      configurable: true,
      writable: true,
      value: fetchMock,
    });
  });

  afterEach(() => {
    Object.defineProperty(globalThis, 'fetch', {
      configurable: true,
      writable: true,
      value: originalFetch,
    });
  });

  it('reads the original Polish columns and converts decimal commas', async () => {
    fetchMock.mockResolvedValue(mockFetchResponse({
      values: [
        polishHeaders,
        ['19.8.2021', '94', '42', '55', '63,5', '100', '100', '100', '118', '46', '41'],
      ],
    }));

    const result = await fetchMeasurements('access-token', 'sheet-id', 'Measurements');

    expect(result).toHaveLength(1);
    expect(result[0]).toMatchObject({
      date: '2021-08-19',
      weight: 94,
      calf: 42,
      lowerThigh: 55,
      upperThigh: 63.5,
      hips: 100,
      waist: 100,
      underbust: 100,
      bust: 118,
      upperArm: 46,
      forearm: 41,
    });
  });

  it('converts Google Sheets date serials to ISO dates', async () => {
    const sheetEpoch = Date.UTC(1899, 11, 30);
    const augustNineteenth2021 = (Date.UTC(2021, 7, 19) - sheetEpoch) / 86_400_000;
    fetchMock.mockResolvedValue(mockFetchResponse({
      values: [polishHeaders, [augustNineteenth2021, 94, 42, 55, 63.5, 100, 100, 100, 118, 46, 41]],
    }));

    const result = await fetchMeasurements('access-token', 'sheet-id', 'Measurements');
    expect(result[0].date).toBe('2021-08-19');
  });

  it('appends a row while preserving the Polish sheet column order', async () => {
    fetchMock
      .mockResolvedValueOnce(mockFetchResponse({ values: [polishHeaders] }))
      .mockResolvedValueOnce(mockFetchResponse({ spreadsheetId: 'sheet-id' }));

    await appendMeasurement('access-token', 'sheet-id', 'Measurements', {
      date: '2021-08-19',
      weight: 94,
      upperThigh: 63.5,
      forearm: 41,
    });

    expect(fetchMock).toHaveBeenCalledTimes(2);
    const appendCall = fetchMock.mock.calls[1];
    expect(String(appendCall[0])).toContain(':append?valueInputOption=RAW&insertDataOption=INSERT_ROWS');
    expect(JSON.parse(appendCall[1].body as string).values[0]).toEqual([
      '19.08.2021', 94, '', '', 63.5, '', '', '', '', '', 41,
    ]);
  });
});
