import React, { useMemo, useState } from 'react';
import { DCCRecord, DateWiseChartRow } from '../types';
import { formatIndianInteger } from '../utils/numberToWords';
import { GSRTC_LOGO_BASE64 } from '../utils/logoBase64';
import {
  extractChartMetricsFromRecord,
  getMonthKey,
  normalizeChartDate,
  sortChartRowsByDate,
  exportDateWiseChartToExcel,
  unmarkDateDeletedInChart,
} from '../utils/dateWiseChart';
import { RefreshCw, Plus, Trash2, Printer, FileSpreadsheet, Calendar } from 'lucide-react';

interface DateWiseChartProps {
  record: DCCRecord;
  rows: DateWiseChartRow[];
  onChangeRows: (updated: DateWiseChartRow[], deletedDate?: string) => void;
  onPrint?: () => void;
  isPrintMode?: boolean;
}

export const DateWiseChart: React.FC<DateWiseChartProps> = ({
  record,
  rows,
  onChangeRows,
  onPrint,
  isPrintMode = false,
}) => {
  const [selectedMonth, setSelectedMonth] = useState<string>(() => {
    try {
      return localStorage.getItem('gsrtc_chart_month_filter') || 'ALL';
    } catch {
      return 'ALL';
    }
  });
  const [newDateInput, setNewDateInput] = useState<string>('');

  const handleMonthChange = (val: string) => {
    setSelectedMonth(val);
    try {
      localStorage.setItem('gsrtc_chart_month_filter', val);
    } catch {
      // ignore storage errors
    }
  };

  const liveMetrics = useMemo(() => extractChartMetricsFromRecord(record), [record]);

  // Unique MM/YYYY months sorted descending (newest month first in filter)
  const availableMonths = useMemo(() => {
    const set = new Set<string>();
    rows.forEach((r) => {
      const mk = getMonthKey(r.date);
      if (mk) set.add(mk);
    });
    const curMk = getMonthKey(record.date);
    if (curMk) set.add(curMk);
    return Array.from(set).sort((a, b) => {
      const [am, ay] = a.split('/').map(Number);
      const [bm, by] = b.split('/').map(Number);
      return (by * 100 + bm) - (ay * 100 + am);
    });
  }, [rows, record.date]);

  const filteredRows = useMemo(() => {
    const sorted = sortChartRowsByDate(rows);
    if (selectedMonth === 'ALL') return sorted;
    return sorted.filter((r) => getMonthKey(r.date) === selectedMonth);
  }, [rows, selectedMonth]);

  const totals = useMemo(() => {
    return filteredRows.reduce(
      (acc, r) => ({
        luggage: acc.luggage + (Number(r.luggage) || 0),
        toll: acc.toll + (Number(r.toll) || 0),
        divyang: acc.divyang + (Number(r.divyang) || 0),
        dhaba: acc.dhaba + (Number(r.dhaba) || 0),
      }),
      { luggage: 0, toll: 0, divyang: 0, dhaba: 0 }
    );
  }, [filteredRows]);

  const grandTotal = totals.luggage + totals.toll + totals.divyang + totals.dhaba;

  const handleSyncFromDCC = () => {
    if (!liveMetrics.date) return;
    unmarkDateDeletedInChart(liveMetrics.date);
    const idx = rows.findIndex((r) => normalizeChartDate(r.date) === liveMetrics.date);
    const next = [...rows];
    if (idx >= 0) {
      next[idx] = liveMetrics;
    } else {
      next.push(liveMetrics);
    }
    onChangeRows(sortChartRowsByDate(next));
  };

  const handleAddManualDate = () => {
    const norm = normalizeChartDate(newDateInput || record.date);
    if (!norm) return;
    unmarkDateDeletedInChart(norm);
    const exists = rows.some((r) => normalizeChartDate(r.date) === norm);
    if (exists) {
      setNewDateInput('');
      return;
    }
    const next = sortChartRowsByDate([
      ...rows,
      {
        date: norm,
        luggage: 0,
        toll: 0,
        divyang: 0,
        dhaba: 0,
        updatedAt: new Date().toISOString(),
      },
    ]);
    onChangeRows(next);
    setNewDateInput('');
  };

  const handleCellChange = (
    targetDate: string,
    field: 'date' | 'luggage' | 'toll' | 'divyang' | 'dhaba',
    rawValue: string
  ) => {
    const next = rows.map((row) => {
      if (row.date !== targetDate) return row;
      if (field === 'date') {
        return { ...row, date: rawValue };
      }
      const num = parseFloat(rawValue);
      return {
        ...row,
        [field]: isNaN(num) ? 0 : num,
        updatedAt: new Date().toISOString(),
      };
    });
    onChangeRows(field === 'date' ? next : sortChartRowsByDate(next));
  };

  const handleDeleteRow = (targetDate: string) => {
    const next = rows.filter((r) => r.date !== targetDate);
    onChangeRows(next, targetDate);
  };

  const handleDateBlurSort = () => {
    const normalized = rows.map((r) => ({ ...r, date: normalizeChartDate(r.date) }));
    onChangeRows(sortChartRowsByDate(normalized));
  };

  const monthLabel = selectedMonth === 'ALL' ? 'બધી તારીખ (All Dates)' : `માસ: ${selectedMonth}`;

  return (
    <div className="space-y-4 print:space-y-0 font-gujarati">
      {/* Screen Controls Bar (hidden in print) */}
      {!isPrintMode && (
        <div className="no-print bg-white border border-slate-200 rounded-xl p-3 sm:p-4 shadow-xs space-y-3">
          {/* Live Current DCC Preview + Quick Sync */}
          <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-50 border border-slate-200 rounded-lg p-2.5">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="font-bold text-slate-800">
                હાલની DCC ({liveMetrics.date}):
              </span>
              <span className="bg-blue-100 text-blue-900 px-2 py-0.5 rounded font-mono font-bold">
                લગેજ: ₹{formatIndianInteger(liveMetrics.luggage)}
              </span>
              <span className="bg-emerald-100 text-emerald-900 px-2 py-0.5 rounded font-mono font-bold">
                ટોલ: ₹{formatIndianInteger(liveMetrics.toll)}
              </span>
              <span className="bg-amber-100 text-amber-900 px-2 py-0.5 rounded font-mono font-bold">
                દિવ્યાંગ: ₹{formatIndianInteger(liveMetrics.divyang)}
              </span>
              <span className="bg-purple-100 text-purple-900 px-2 py-0.5 rounded font-mono font-bold">
                ધાબા: ₹{formatIndianInteger(liveMetrics.dhaba)}
              </span>
            </div>

            <button
              type="button"
              onClick={handleSyncFromDCC}
              className="bg-blue-700 hover:bg-blue-800 text-white px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-xs transition active:scale-95"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>DCC માંથી આ તારીખ ઉમેરો / અપડેટ કરો</span>
            </button>
          </div>

          {/* Filter, Add Date, Export & Print Actions */}
          <div className="flex flex-wrap items-center justify-between gap-2.5 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <label className="flex items-center gap-1.5 font-bold text-slate-700 bg-slate-100 border border-slate-300 rounded-lg px-2.5 py-1.5">
                <Calendar className="w-3.5 h-3.5 text-slate-600" />
                <span>મહિનો:</span>
                <select
                  value={selectedMonth}
                  onChange={(e) => handleMonthChange(e.target.value)}
                  className="bg-transparent font-mono font-bold text-slate-900 focus:outline-none cursor-pointer"
                >
                  <option value="ALL">બધી તારીખ ({rows.length})</option>
                  {availableMonths.map((mk) => (
                    <option key={mk} value={mk}>
                      {mk}
                    </option>
                  ))}
                </select>
              </label>

              <div className="flex items-center gap-1 bg-slate-100 border border-slate-300 rounded-lg px-2 py-1">
                <input
                  type="text"
                  value={newDateInput}
                  onChange={(e) => setNewDateInput(e.target.value)}
                  placeholder="DD/MM/YYYY"
                  className="w-24 bg-white border border-slate-300 rounded px-1.5 py-0.5 font-mono text-xs text-center focus:outline-none focus:border-blue-500"
                />
                <input
                  type="date"
                  className="w-4 h-4 bg-transparent cursor-pointer"
                  title="કેલેન્ડરમાંથી તારીખ પસંદ કરો"
                  onChange={(e) => {
                    if (e.target.value) {
                      const [y, m, d] = e.target.value.split('-');
                      setNewDateInput(`${d}/${m}/${y}`);
                    }
                  }}
                />
                <button
                  type="button"
                  onClick={handleAddManualDate}
                  className="bg-slate-800 hover:bg-slate-900 text-white px-2 py-1 rounded text-xs font-bold flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>નવી તારીખ</span>
                </button>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => exportDateWiseChartToExcel(filteredRows, record, monthLabel)}
                className="bg-emerald-700 hover:bg-emerald-800 text-white px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-xs"
              >
                <FileSpreadsheet className="w-3.5 h-3.5" />
                <span>Excel</span>
              </button>
              {onPrint && (
                <button
                  type="button"
                  onClick={onPrint}
                  className="bg-indigo-700 hover:bg-indigo-800 text-white px-3.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-xs"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>A4 પ્રિન્ટ</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Printable Official A4 Register Sheet */}
      <div className="bg-white rounded-xl shadow-lg border-2 border-black print-card overflow-hidden max-w-5xl mx-auto my-4 print:my-0 text-black">
        {/* Official GSRTC Header */}
        <div className="border-b-2 border-black px-4 py-3 print:px-3 print:py-2 bg-white">
          <div className="flex items-center justify-center gap-3.5">
            <img
              src={GSRTC_LOGO_BASE64}
              alt="GSRTC Logo"
              className="w-14 h-14 print:w-12 print:h-12 object-contain rounded-full border-2 border-black p-0.5 bg-white shrink-0"
              onError={(e) => {
                (e.currentTarget as HTMLImageElement).src = './gsrtc-logo.jpeg';
              }}
            />
            <div className="text-center">
              <h2 className="text-xl sm:text-2xl print:text-[20px] font-black tracking-wide text-black leading-tight">
                ગુજરાત રાજ્ય માર્ગ વાહન વ્યવહાર નિગમ, સુરત વિભાગ
              </h2>
              <h3 className="text-base sm:text-lg print:text-[15px] font-extrabold text-black mt-0.5">
                તારીખ મુજબ રજીસ્ટર ચાર્ટ (લગેજ • ટોલટેક્ષ • દિવ્યાંગ • ધાબા)
              </h3>
            </div>
          </div>

          <div className="flex justify-between items-center text-xs sm:text-sm print:text-[12.5px] font-bold mt-2 pt-1.5 border-t border-black px-1">
            <span>{record.division || 'સુરત વિભાગ'} • એસ.ટી. સુરત સીટી ડેપો-૨</span>
            <span>{monthLabel}</span>
            <span>કુલ દિવસ: <span className="font-mono font-black">{filteredRows.length}</span></span>
          </div>
        </div>

        {/* Date-Wise Register Table */}
        <div className="overflow-x-auto print:overflow-visible">
          <table className="w-full table-fixed border-collapse text-xs sm:text-sm print:text-[12px]">
            <thead>
              <tr className="bg-slate-200 border-b-2 border-black font-extrabold">
                <th className="w-10 print:w-9 border-r border-black py-2 print:py-1.5 px-1 text-center">
                  ક્રમ
                </th>
                <th className="w-28 print:w-24 border-r border-black py-2 print:py-1.5 px-2 text-center">
                  તારીખ<br />
                  <span className="text-[10px] font-bold text-slate-700">(Date)</span>
                </th>
                <th className="border-r border-black py-2 print:py-1.5 px-2 text-right">
                  લગેજ<br />
                  <span className="text-[10px] font-bold text-slate-700">(Luggage - 105)</span>
                </th>
                <th className="border-r border-black py-2 print:py-1.5 px-2 text-right">
                  ટોલટેક્ષ<br />
                  <span className="text-[10px] font-bold text-slate-700">(Toll - 102 H)</span>
                </th>
                <th className="border-r border-black py-2 print:py-1.5 px-2 text-right">
                  દિવ્યાંગ<br />
                  <span className="text-[10px] font-bold text-slate-700">(Divyang - 102 G)</span>
                </th>
                <th className="border-r border-black py-2 print:py-1.5 px-2 text-right">
                  ધાબા<br />
                  <span className="text-[10px] font-bold text-slate-700">(Dhaba - 140 K)</span>
                </th>
                <th className="py-2 print:py-1.5 px-2 text-right">
                  કુલ<br />
                  <span className="text-[10px] font-bold text-slate-700">(Total)</span>
                </th>
                {!isPrintMode && (
                  <th className="no-print w-12 border-l border-black py-2 px-1 text-center">
                    કાઢો
                  </th>
                )}
              </tr>
            </thead>
            <tbody>
              {filteredRows.length === 0 ? (
                <tr>
                  <td
                    colSpan={isPrintMode ? 7 : 8}
                    className="py-8 text-center text-slate-500 font-semibold border-b border-black"
                  >
                    હજુ સુધી કોઈ તારીખ ઉમેરેલી નથી. ઉપર "DCC માંથી આ તારીખ ઉમેરો / અપડેટ કરો" દબાવો.
                  </td>
                </tr>
              ) : (
                filteredRows.map((row, idx) => {
                  const rowSum =
                    (Number(row.luggage) || 0) +
                    (Number(row.toll) || 0) +
                    (Number(row.divyang) || 0) +
                    (Number(row.dhaba) || 0);
                  return (
                    <tr
                      key={row.date}
                      className="border-b border-black hover:bg-amber-50/40 print:h-[24px]"
                    >
                      <td className="border-r border-black py-1.5 print:py-[3px] px-1 text-center font-mono text-xs print:text-[11.5px]">
                        {idx + 1}
                      </td>
                      <td className="border-r border-black py-1 print:py-[3px] px-1.5 text-center font-mono font-bold text-xs print:text-[12px]">
                        {isPrintMode ? (
                          row.date
                        ) : (
                          <input
                            type="text"
                            value={row.date}
                            onChange={(e) => handleCellChange(row.date, 'date', e.target.value)}
                            onBlur={handleDateBlurSort}
                            className="w-full text-center font-mono font-bold bg-transparent hover:bg-white focus:bg-amber-100 rounded px-1 py-0.5 focus:outline-none"
                          />
                        )}
                      </td>
                      <td className="border-r border-black py-1 print:py-[3px] px-2 text-right font-mono font-bold tabular-nums">
                        {isPrintMode ? (
                          row.luggage > 0 ? formatIndianInteger(row.luggage) : ''
                        ) : (
                          <input
                            type="number"
                            value={row.luggage === 0 ? '' : row.luggage}
                            onChange={(e) => handleCellChange(row.date, 'luggage', e.target.value)}
                            className="w-full text-right font-mono font-bold bg-transparent hover:bg-white focus:bg-amber-100 rounded px-1 py-0.5 focus:outline-none tabular-nums"
                          />
                        )}
                      </td>
                      <td className="border-r border-black py-1 print:py-[3px] px-2 text-right font-mono font-bold tabular-nums">
                        {isPrintMode ? (
                          row.toll > 0 ? formatIndianInteger(row.toll) : ''
                        ) : (
                          <input
                            type="number"
                            value={row.toll === 0 ? '' : row.toll}
                            onChange={(e) => handleCellChange(row.date, 'toll', e.target.value)}
                            className="w-full text-right font-mono font-bold bg-transparent hover:bg-white focus:bg-amber-100 rounded px-1 py-0.5 focus:outline-none tabular-nums"
                          />
                        )}
                      </td>
                      <td className="border-r border-black py-1 print:py-[3px] px-2 text-right font-mono font-bold tabular-nums">
                        {isPrintMode ? (
                          row.divyang > 0 ? formatIndianInteger(row.divyang) : ''
                        ) : (
                          <input
                            type="number"
                            value={row.divyang === 0 ? '' : row.divyang}
                            onChange={(e) => handleCellChange(row.date, 'divyang', e.target.value)}
                            className="w-full text-right font-mono font-bold bg-transparent hover:bg-white focus:bg-amber-100 rounded px-1 py-0.5 focus:outline-none tabular-nums"
                          />
                        )}
                      </td>
                      <td className="border-r border-black py-1 print:py-[3px] px-2 text-right font-mono font-bold tabular-nums">
                        {isPrintMode ? (
                          row.dhaba > 0 ? formatIndianInteger(row.dhaba) : ''
                        ) : (
                          <input
                            type="number"
                            value={row.dhaba === 0 ? '' : row.dhaba}
                            onChange={(e) => handleCellChange(row.date, 'dhaba', e.target.value)}
                            className="w-full text-right font-mono font-bold bg-transparent hover:bg-white focus:bg-amber-100 rounded px-1 py-0.5 focus:outline-none tabular-nums"
                          />
                        )}
                      </td>
                      <td className="py-1 print:py-[3px] px-2 text-right font-mono font-extrabold text-slate-900 tabular-nums">
                        {rowSum > 0 ? formatIndianInteger(rowSum) : ''}
                      </td>
                      {!isPrintMode && (
                        <td className="no-print border-l border-black py-1 px-1 text-center">
                          <button
                            type="button"
                            onClick={() => handleDeleteRow(row.date)}
                            className="p-1 text-rose-600 hover:bg-rose-50 rounded cursor-pointer"
                            title="આ તારીખ કાઢી નાખો"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      )}
                    </tr>
                  );
                })
              )}
            </tbody>
            <tfoot>
              <tr className="bg-amber-50 border-t-2 border-b-2 border-black font-black text-xs sm:text-sm print:text-[13px]">
                <td colSpan={2} className="border-r border-black py-2 print:py-1.5 px-2 text-center">
                  કુલ સરવાળો (TOTAL)
                </td>
                <td className="border-r border-black py-2 print:py-1.5 px-2 text-right font-mono tabular-nums">
                  {formatIndianInteger(totals.luggage)}
                </td>
                <td className="border-r border-black py-2 print:py-1.5 px-2 text-right font-mono tabular-nums">
                  {formatIndianInteger(totals.toll)}
                </td>
                <td className="border-r border-black py-2 print:py-1.5 px-2 text-right font-mono tabular-nums">
                  {formatIndianInteger(totals.divyang)}
                </td>
                <td className="border-r border-black py-2 print:py-1.5 px-2 text-right font-mono tabular-nums">
                  {formatIndianInteger(totals.dhaba)}
                </td>
                <td className="py-2 print:py-1.5 px-2 text-right font-mono text-red-700 font-black tabular-nums">
                  {formatIndianInteger(grandTotal)}
                </td>
                {!isPrintMode && <td className="no-print border-l border-black"></td>}
              </tr>
            </tfoot>
          </table>
        </div>

        {/* Official Signatures Bar */}
        <div className="p-4 pt-6 print:p-3 print:pt-4 grid grid-cols-3 print-cols-3 gap-4 print:gap-2 text-center text-xs print:text-[12px] font-bold bg-white">
          <div className="space-y-1">
            <div className="h-9 print:h-7"></div>
            <div className="border-t border-dashed border-black pt-1">
              <p>કેશીયર</p>
              <p className="text-[11px] text-slate-700">એસ.ટી. સુરત સીટી-ડેપો-૨</p>
            </div>
          </div>
          <div className="space-y-1">
            <div className="h-9 print:h-7"></div>
            <div className="border-t border-dashed border-black pt-1">
              <p>ટ્રાફિક સુપરવાઈઝર</p>
              <p className="text-[11px] text-slate-700">એસ.ટી. સુરત સીટી-ડેપો-૨</p>
            </div>
          </div>
          <div className="space-y-1">
            <div className="h-9 print:h-7"></div>
            <div className="border-t border-dashed border-black pt-1">
              <p>સિનિ. ડેપો મેનેજર 'એ'</p>
              <p className="text-[11px] text-slate-700">એસ.ટી. સુરત સીટી ડેપો-૨</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
