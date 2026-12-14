import * as XLSX from 'xlsx';
import { DCCRecord, DateWiseChartRow } from '../types';

export const CHART_STORAGE_KEY = 'gsrtc_datewise_chart_rows_v1';
export const CHART_DELETED_DATES_KEY = 'gsrtc_datewise_chart_deleted_v1';

export function normalizeChartDate(dateStr: string): string {
  if (!dateStr) return '';
  const cleaned = String(dateStr).trim().replace(/-/g, '/');
  const m = cleaned.match(/^(\d{1,2})\/(\d{1,2})\/(\d{2,4})$/);
  if (!m) return cleaned;
  const d = m[1].padStart(2, '0');
  const mo = m[2].padStart(2, '0');
  const y = m[3].length === 2 ? `20${m[3]}` : m[3];
  return `${d}/${mo}/${y}`;
}

export function dateSortKey(dateStr: string): number {
  const norm = normalizeChartDate(dateStr);
  const m = norm.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (!m) return 0;
  return parseInt(`${m[3]}${m[2]}${m[1]}`, 10);
}

export function getMonthKey(dateStr: string): string {
  const norm = normalizeChartDate(dateStr);
  const m = norm.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (!m) return '';
  return `${m[2]}/${m[3]}`;
}

export function sortChartRowsByDate(rows: DateWiseChartRow[]): DateWiseChartRow[] {
  return [...rows].sort((a, b) => dateSortKey(a.date) - dateSortKey(b.date));
}

export function extractChartMetricsFromRecord(record: DCCRecord): DateWiseChartRow {
  const gujIncomes = record.gujaratiIncomes || [];
  const gujDeductions = record.gujaratiDeductions || [];
  const revItems = record.revenueItems || [];
  const dedItems = record.deductionItems || [];

  const gujTotalA = gujIncomes.reduce((s, i) => s + (Number(i.amount) || 0), 0);

  // 1. Luggage (લગેજ - Head 105)
  const gujLuggageItem = gujIncomes.find(
    (i) => i.headNo === '105' || i.id === 'g-rev-10' || i.titleGu === 'લગેજ'
  );
  const engLuggageItem = revItems.find(
    (i) => i.headNo === '105' || i.id === 'rev-4' || /^luggage amount$/i.test(i.titleEn.trim())
  );
  const gujLuggage = Number(gujLuggageItem?.amount) || 0;
  const engLuggage = Number(engLuggageItem?.amount) || 0;

  // 2. Toll (ટોલટેક્ષ - Head 102 H)
  const gujTollItem = gujIncomes.find(
    (i) => i.headNo === '102 H' || i.id === 'g-rev-23' || i.titleGu.includes('ટોલટેક્ષ')
  );
  const engToll = revItems
    .filter((i) => i.headNo === '102 H' || /toll amount/i.test(i.titleEn))
    .reduce((s, i) => s + (Number(i.amount) || 0), 0);
  const gujToll = Number(gujTollItem?.amount) || 0;

  // 3. Divyang (દિવ્યાંગ - Head 102 G / 620 G)
  const gujDivyangInc = gujIncomes.find(
    (i) => i.headNo === '102 G' || i.id === 'g-rev-16' || i.titleGu === 'દિવ્યાંગ'
  );
  const gujDivyangDed = gujDeductions.find(
    (i) => i.headNo === '620 G' || i.id === 'g-ded-9' || i.titleGu === 'દિવ્યાંગ'
  );
  const engConcession =
    Number(
      dedItems.find(
        (d) => d.headNo === '620 G' || d.id === 'ded-5' || /uncollected concession/i.test(d.titleEn)
      )?.amount
    ) || 0;
  const engUncollectedSleeper =
    Number(
      dedItems.find(
        (d) => d.id === 'ded-13' || /uncollected\s*sleeper/i.test(d.titleEn)
      )?.amount
    ) || 0;
  const gujDivyang = Number(gujDivyangInc?.amount) || Number(gujDivyangDed?.amount) || 0;
  const engDivyang = engConcession + engUncollectedSleeper;

  // 4. Dhaba (ધાબા કલેક્શન - Head 140 K)
  const gujDhabaItem = gujIncomes.find(
    (i) => i.headNo === '140 K' || i.id === 'g-rev-21' || i.titleGu.includes('ધાબા')
  );
  const engDhaba =
    Number(
      revItems.find(
        (r) => r.headNo === '140 K' || r.id === 'rev-10' || /dhabha\s*collection/i.test(r.titleEn)
      )?.amount
    ) || 0;
  const gujDhaba = Number(gujDhabaItem?.amount) || 0;

  const useEngFallback = gujTotalA === 0;

  return {
    date: normalizeChartDate(record.date),
    luggage: useEngFallback ? engLuggage : gujLuggage || engLuggage,
    toll: useEngFallback ? engToll : gujToll || engToll,
    divyang: useEngFallback ? engDivyang : gujDivyang || engDivyang,
    dhaba: useEngFallback ? engDhaba : gujDhaba || engDhaba,
    updatedAt: new Date().toISOString(),
  };
}

export function getDeletedChartDates(): string[] {
  try {
    const raw = localStorage.getItem(CHART_DELETED_DATES_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.map(normalizeChartDate) : [];
  } catch {
    return [];
  }
}

export function markDateDeletedInChart(dateStr: string): void {
  const norm = normalizeChartDate(dateStr);
  if (!norm) return;
  try {
    const existing = new Set(getDeletedChartDates());
    existing.add(norm);
    localStorage.setItem(CHART_DELETED_DATES_KEY, JSON.stringify(Array.from(existing)));
  } catch (e) {
    console.error(e);
  }
}

export function unmarkDateDeletedInChart(dateStr: string): void {
  const norm = normalizeChartDate(dateStr);
  if (!norm) return;
  try {
    const filtered = getDeletedChartDates().filter((d) => d !== norm);
    localStorage.setItem(CHART_DELETED_DATES_KEY, JSON.stringify(filtered));
  } catch (e) {
    console.error(e);
  }
}

export function loadSavedChartRows(): DateWiseChartRow[] {
  const rowMap = new Map<string, DateWiseChartRow>();
  const deleted = new Set(getDeletedChartDates());

  try {
    const raw = localStorage.getItem(CHART_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        for (const item of parsed) {
          const normDate = normalizeChartDate(item?.date || '');
          if (!normDate) continue;
          rowMap.set(normDate, {
            date: normDate,
            luggage: Number(item.luggage) || 0,
            toll: Number(item.toll) || 0,
            divyang: Number(item.divyang) || 0,
            dhaba: Number(item.dhaba) || 0,
            updatedAt: item.updatedAt,
          });
        }
      }
    }

    // Seed any historical saved gsrtc_history_* entries that are not already in the chart
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (!key || !key.startsWith('gsrtc_history_')) continue;
      try {
        const histRaw = localStorage.getItem(key);
        if (!histRaw) continue;
        const histRec = JSON.parse(histRaw) as DCCRecord;
        if (!histRec?.date) continue;
        const metrics = extractChartMetricsFromRecord(histRec);
        if (!metrics.date || deleted.has(metrics.date) || rowMap.has(metrics.date)) continue;
        if (metrics.luggage + metrics.toll + metrics.divyang + metrics.dhaba > 0) {
          rowMap.set(metrics.date, metrics);
        }
      } catch {
        // Ignore malformed history item
      }
    }
  } catch (e) {
    console.error(e);
  }

  return sortChartRowsByDate(Array.from(rowMap.values()));
}

export function saveChartRows(rows: DateWiseChartRow[]): void {
  try {
    localStorage.setItem(CHART_STORAGE_KEY, JSON.stringify(sortChartRowsByDate(rows)));
  } catch (e) {
    console.error(e);
  }
}

export function upsertRowFromDCC(rows: DateWiseChartRow[], record: DCCRecord): DateWiseChartRow[] {
  const metrics = extractChartMetricsFromRecord(record);
  if (!metrics.date) return rows;
  const idx = rows.findIndex((r) => normalizeChartDate(r.date) === metrics.date);
  if (idx >= 0) {
    const next = [...rows];
    next[idx] = metrics;
    return sortChartRowsByDate(next);
  }
  return sortChartRowsByDate([...rows, metrics]);
}

export function exportDateWiseChartToExcel(
  rows: DateWiseChartRow[],
  record: DCCRecord,
  monthLabel: string
): void {
  const wb = XLSX.utils.book_new();
  const sorted = sortChartRowsByDate(rows);

  const totals = sorted.reduce(
    (acc, r) => ({
      luggage: acc.luggage + (Number(r.luggage) || 0),
      toll: acc.toll + (Number(r.toll) || 0),
      divyang: acc.divyang + (Number(r.divyang) || 0),
      dhaba: acc.dhaba + (Number(r.dhaba) || 0),
    }),
    { luggage: 0, toll: 0, divyang: 0, dhaba: 0 }
  );

  const sheetRows: (string | number)[][] = [
    ['ગુજરાત રાજ્ય માર્ગ વાહન વ્યવહાર નિગમ, સુરત વિભાગ'],
    [`${record.depotCityNum || 'SURAT CITY-2'} • તારીખ મુજબ પત્રક (${monthLabel})`],
    ['લગેજ (105) • ટોલટેક્ષ (102 H) • દિવ્યાંગ (102 G) • ધાબા કલેક્શન (140 K)'],
    [],
    ['ક્રમ', 'તારીખ (Date)', 'લગેજ (Luggage)', 'ટોલટેક્ષ (Toll)', 'દિવ્યાંગ (Divyang)', 'ધાબા (Dhaba)', 'કુલ (Total)'],
    ...sorted.map((r, i) => {
      const rowTotal = (Number(r.luggage) || 0) + (Number(r.toll) || 0) + (Number(r.divyang) || 0) + (Number(r.dhaba) || 0);
      return [
        i + 1,
        r.date,
        r.luggage || 0,
        r.toll || 0,
        r.divyang || 0,
        r.dhaba || 0,
        rowTotal,
      ];
    }),
    [
      '',
      'કુલ સરવાળો (TOTAL)',
      totals.luggage,
      totals.toll,
      totals.divyang,
      totals.dhaba,
      totals.luggage + totals.toll + totals.divyang + totals.dhaba,
    ],
  ];

  const ws = XLSX.utils.aoa_to_sheet(sheetRows);
  XLSX.utils.book_append_sheet(wb, ws, 'DateWise_Chart');
  const safeLabel = monthLabel.replace(/[\/\\\s]+/g, '-');
  XLSX.writeFile(wb, `GSRTC_DateWise_Chart_${safeLabel}.xlsx`);
}
