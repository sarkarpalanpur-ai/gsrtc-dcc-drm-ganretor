import React from 'react';
import { DCCRecord, DRMG12DetailRow } from '../types';
import { formatIndianInteger, numberToIndianCurrencyWords } from '../utils/numberToWords';
import { getNextDayDateString } from '../utils/defaultData';
import { GSRTC_LOGO_BASE64 } from '../utils/logoBase64';

interface DRMMemoProps {
  record: DCCRecord;
  onChange: (updated: DCCRecord) => void;
  isPrintMode?: boolean;
}

export const DRMMemo: React.FC<DRMMemoProps> = ({
  record,
  onChange,
  isPrintMode = false,
}) => {
  const holidayDrmAmount = Number(record.drmSlip?.drm) || 0;
  const g12FromOtherItem = record.gujaratiOtherIncomes?.find((o) => o.headNo === '140');
  const g12Amt =
    Number(record.g12Amount) ||
    Number(record.drmSlip?.g12) ||
    Number(g12FromOtherItem?.amount) ||
    0;
  const g12NumFromTitle = (() => {
    const t = g12FromOtherItem?.titleGu || '';
    const m = t.match(/G-?12\s*(?:નં\.?|No\.?)?\s*[:\-]?\s*([A-Za-z0-9\-\/]+)/i);
    return m?.[1]?.trim() || '';
  })();
  const resolvedG12Number = (record.g12Number || '').trim() || g12NumFromTitle;
  const todayCash = Number(record.ruralIncome) || 0;
  const ccDepAmt = Number(record.drmSlip?.ccDeposit ?? record.ccAmount) || 0;
  const diwaliExtAmt = Number(record.drmSlip?.diwaliExt ?? record.diwaliExtra) || 0;
  const ccRefAmt = Number(record.drmSlip?.ccRefund) || 0;
  const urbanAmt = Number(record.urbanIncome) || 0;

  // USER RULE: junu (holiday DRM) ane navu (today's cash) banne drm plus thay + G-12 + adjustments
  const totalAmount =
    todayCash + holidayDrmAmount + urbanAmt + g12Amt + ccDepAmt + diwaliExtAmt - ccRefAmt;
  const rawWords = numberToIndianCurrencyWords(totalAmount);
  const words = rawWords.startsWith('RS:-') ? rawWords : `RS:- ${rawWords}`;

  const handleRuralChange = (val: number) => {
    const clean = isNaN(val) ? 0 : val;
    onChange({ ...record, ruralIncome: clean });
  };

  const handleG12AmountChange = (val: number) => {
    const clean = isNaN(val) ? 0 : val;
    const nextDetails = (record.drmG12Details || []).map((row, idx) => {
      if (idx !== 0) return row;
      const { amount: _ignored, ...rest } = row || {};
      return rest;
    });
    onChange({
      ...record,
      g12Amount: clean,
      ...(record.drmG12Details ? { drmG12Details: nextDetails } : {}),
      drmSlip: {
        ...record.drmSlip,
        g12: clean,
        total:
          (record.drmSlip.pos || 0) +
          (record.drmSlip.drm || 0) +
          (record.drmSlip.diwaliExt || 0) -
          (record.drmSlip.ccRefund || 0) +
          clean +
          (record.drmSlip.ccDeposit || 0),
      },
    });
  };

  const handleG12NumberChange = (val: string) => {
    const nextDetails = (record.drmG12Details || []).map((row, idx) => {
      if (idx !== 0) return row;
      const { g12No: _ignored, ...rest } = row || {};
      return rest;
    });
    onChange({
      ...record,
      g12Number: val,
      ...(record.drmG12Details ? { drmG12Details: nextDetails } : {}),
    });
  };

  const handleDateChange = (val: string) => {
    onChange({ ...record, date: val });
  };

  const defaultRowCount = 6;
  const savedG12Details: DRMG12DetailRow[] = record.drmG12Details || [];
  const totalDetailRows = Math.max(defaultRowCount, savedG12Details.length);
  const g12DetailRows = Array.from({ length: totalDetailRows }, (_, idx) => {
    const saved = savedG12Details[idx];
    const autoNo = idx === 0 ? resolvedG12Number : '';
    const autoAmt = idx === 0 && g12Amt > 0 ? String(g12Amt) : '';
    return {
      g12No: saved?.g12No?.trim() ? saved.g12No : autoNo,
      detail: saved?.detail || '',
      amount: saved?.amount?.trim() ? saved.amount : autoAmt,
    };
  });

  const handleG12DetailChange = (
    rowIdx: number,
    field: keyof DRMG12DetailRow,
    val: string
  ) => {
    const nextRows: DRMG12DetailRow[] = Array.from({ length: totalDetailRows }, (_, idx) => {
      const existing = savedG12Details[idx] || {};
      return idx === rowIdx ? { ...existing, [field]: val } : existing;
    });
    onChange({
      ...record,
      drmG12Details: nextRows,
    });
  };

  const handleAddG12DetailRow = () => {
    const existingRows: DRMG12DetailRow[] = Array.from(
      { length: totalDetailRows },
      (_, idx) => savedG12Details[idx] || {}
    );
    onChange({
      ...record,
      drmG12Details: [...existingRows, {}],
    });
  };

  const formatDetailAmountForPrint = (raw: string): string => {
    const trimmed = (raw || '').trim();
    if (!trimmed) return '';
    const cleaned = trimmed.replace(/,/g, '').replace(/\/-$/, '');
    const num = Number(cleaned);
    if (!isNaN(num) && cleaned !== '') {
      return `${formatIndianInteger(num)}/-`;
    }
    return trimmed.endsWith('/-') ? trimmed : `${trimmed}/-`;
  };

  // Extra non-zero rows placed inside the 3-column upper ledger section
  interface ExtraLedgerRow {
    key: string;
    label: string;
    amountText: string;
    isNegative?: boolean;
  }

  const extraUpperRows: ExtraLedgerRow[] = [];
  if (holidayDrmAmount > 0) {
    extraUpperRows.push({
      key: 'holiday-drm',
      label: 'PREVIOUS HOLIDAY DRM',
      amountText: `${formatIndianInteger(holidayDrmAmount)}/-`,
    });
  }
  if (urbanAmt > 0) {
    extraUpperRows.push({
      key: 'urban',
      label: 'URBAN / LOCAL INCOME',
      amountText: `${formatIndianInteger(urbanAmt)}/-`,
    });
  }
  if (ccDepAmt > 0) {
    extraUpperRows.push({
      key: 'cc-dep',
      label: 'CC DEPOSIT (+)',
      amountText: `${formatIndianInteger(ccDepAmt)}/-`,
    });
  }
  if (diwaliExtAmt > 0) {
    extraUpperRows.push({
      key: 'diwali-ext',
      label: 'DIWALI EXTRA (+)',
      amountText: `${formatIndianInteger(diwaliExtAmt)}/-`,
    });
  }
  if (ccRefAmt > 0) {
    extraUpperRows.push({
      key: 'cc-ref',
      label: 'LESS: CC / DIWALI REFUND (-)',
      amountText: `- ${formatIndianInteger(ccRefAmt)}/-`,
      isNegative: true,
    });
  }

  const showG12InPrint = g12Amt > 0 || Boolean(resolvedG12Number);
  const usedRowsCount =
    1 + extraUpperRows.length + (!isPrintMode || showG12InPrint ? 1 : 0);
  const blankThreeColCount = Math.max(0, 4 - usedRowsCount);

  return (
    <div className="bg-white rounded-xl shadow-lg border-2 border-slate-300 print-card drm-sheet-clean overflow-hidden max-w-4xl mx-auto my-4 text-black font-sans">
      <div className="p-6 sm:p-8 print:p-4 print:pt-3 print:pb-3 flex-1 flex flex-col justify-between min-h-[1080px] print:min-h-0 print:h-full">
        <div>
          {/* Top Logo - DAILY REVENUE MEMO - Logo Header */}
          <div className="flex items-center justify-between gap-4 pb-2.5 mb-3 border-b-2 border-black">
            <img
              src={GSRTC_LOGO_BASE64}
              alt="GSRTC Logo Left"
              className="w-16 h-16 print:w-14 print:h-14 rounded-full object-contain border-2 border-black p-0.5 bg-white shrink-0"
              onError={(e) => {
                (e.currentTarget as HTMLImageElement).src = './gsrtc-logo.jpeg';
              }}
            />
            <div className="flex-1 text-center px-2">
              <h2 className="text-xl sm:text-2xl print:text-[22px] font-black tracking-wider uppercase text-black">
                DAILY REVENUE MEMO
              </h2>
            </div>
            <img
              src={GSRTC_LOGO_BASE64}
              alt="GSRTC Logo Right"
              className="w-16 h-16 print:w-14 print:h-14 rounded-full object-contain border-2 border-black p-0.5 bg-white shrink-0"
              onError={(e) => {
                (e.currentTarget as HTMLImageElement).src = './gsrtc-logo.jpeg';
              }}
            />
          </div>

          {/* Top Official Header matching Word Form A508 */}
          <div className="space-y-1 text-sm sm:text-base print:text-[13.5px] font-black uppercase tracking-wide">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p>STATE TRANSPORT GUJARAT</p>
                <p className="pl-6 sm:pl-10 print:pl-8">{record.division}</p>
              </div>
              <div className="text-right">{record.depotCode}</div>
            </div>

            {/* Depot + Rectangular Box + DATE- */}
            <div className="flex items-center justify-between gap-4 pt-3 print:pt-2.5">
              <div className="flex items-center gap-4 sm:gap-6">
                <span className="pl-2 sm:pl-4 print:pl-3">{record.depotCityNum}</span>
                <div className="w-36 sm:w-44 print:w-44 h-8 print:h-7 border-[1.5px] border-black bg-white"></div>
              </div>

              <div className="flex items-center gap-2 pr-2 sm:pr-8 print:pr-6">
                <span>DATE-</span>
                {isPrintMode ? (
                  <span className="font-mono text-base sm:text-lg print:text-[16px] font-black">
                    {record.date}
                  </span>
                ) : (
                  <input
                    type="text"
                    value={record.date}
                    onChange={(e) => handleDateChange(e.target.value)}
                    className="font-mono text-base sm:text-lg font-black border-b-2 border-black w-32 text-center bg-transparent focus:outline-none"
                  />
                )}
              </div>
            </div>
          </div>

          {/* Addressed To & Remittance Line */}
          <div className="mt-4 print:mt-3.5 text-xs sm:text-sm print:text-[12.5px] font-black uppercase">
            <p className="text-right pr-2 sm:pr-10 print:pr-8 mb-1.5">
              {record.auditorTitle}
            </p>
            <p className="pl-8 sm:pl-16 print:pl-14 leading-relaxed">
              THE UNDERNOTED ARE PARTICULARS OF THE REVENUE REMITTED TO {record.bankName} ON{' '}
              <span className="font-mono text-sm sm:text-base print:text-[14.5px] font-black underline">
                {getNextDayDateString(record.date)}
              </span>{' '}
              <span className="underline">NET CASH RECEIPTS ON PASSENGER BUS SERVICE.</span>{' '}
              VIDE COL.
            </p>
          </div>

          {/* Table 1: Upper Income & Total Table (full width matching Word Form A508) */}
          <div className="mt-4 print:mt-3 w-full">
            <table className="w-full table-fixed border-collapse border-[1.5px] border-black text-black">
              <colgroup>
                <col className="w-[24%]" />
                <col className="w-[40%]" />
                <col className="w-[36%]" />
              </colgroup>
              <tbody>
                {/* Row 1: RURAL INCOME */}
                <tr className="border-b border-black h-11 print:h-[42px]">
                  <td className="border-r border-black px-2 py-2"></td>
                  <td className="border-r border-black px-3 py-2 font-black uppercase text-sm sm:text-[15px] print:text-[14.5px]">
                    RURAL INCOME
                  </td>
                  <td className="px-3 py-2 text-center font-mono font-black text-[18px] sm:text-[19px] print:text-[18.5px] tabular-nums">
                    {isPrintMode ? (
                      `${formatIndianInteger(record.ruralIncome)}/-`
                    ) : (
                      <div className="flex items-center justify-center gap-1 min-w-0">
                        <input
                          type="number"
                          value={record.ruralIncome}
                          onChange={(e) => handleRuralChange(parseFloat(e.target.value))}
                          className="w-32 sm:w-36 max-w-full min-w-0 text-right font-mono font-black text-[18px] sm:text-[19px] bg-transparent hover:bg-slate-100 focus:bg-amber-100 rounded px-1 text-black"
                        />
                        <span className="shrink-0 font-black">/-</span>
                      </div>
                    )}
                  </td>
                </tr>

                {/* Dynamic non-zero adjustment rows */}
                {extraUpperRows.map((row) => (
                  <tr key={row.key} className="border-b border-black h-11 print:h-[42px]">
                    <td className="border-r border-black px-2 py-2"></td>
                    <td
                      className={`border-r border-black px-3 py-2 font-black uppercase text-xs sm:text-[13.5px] print:text-[13.5px] ${
                        row.isNegative ? 'text-rose-800' : 'text-black'
                      }`}
                    >
                      {row.label}
                    </td>
                    <td
                      className={`px-3 py-2 text-center font-mono font-black text-[18px] sm:text-[19px] print:text-[18.5px] tabular-nums ${
                        row.isNegative ? 'text-rose-800' : 'text-black'
                      }`}
                    >
                      {row.amountText}
                    </td>
                  </tr>
                ))}

                {/* G-12 REMITTANCE (Interactive on screen; shown in print only when filled) */}
                {(!isPrintMode || showG12InPrint) && (
                  <tr className="border-b border-black h-11 print:h-[42px]">
                    <td className="border-r border-black px-2 py-2"></td>
                    <td className="border-r border-black px-3 py-2 font-extrabold uppercase text-xs sm:text-[13px] print:text-[13px]">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span>G-12</span>
                        {isPrintMode ? (
                          resolvedG12Number ? (
                            <span className="font-mono underline font-bold">
                              ({resolvedG12Number})
                            </span>
                          ) : null
                        ) : (
                          <input
                            type="text"
                            value={record.g12Number || resolvedG12Number}
                            placeholder="No."
                            onChange={(e) => handleG12NumberChange(e.target.value)}
                            className="w-20 border-b border-blue-600 font-mono font-bold text-blue-900 bg-blue-50/40 px-1 py-0.5 rounded text-xs focus:bg-amber-100 focus:outline-none"
                          />
                        )}
                      </div>
                    </td>
                    <td className="px-3 py-2 text-center font-mono font-black text-[18px] sm:text-[19px] print:text-[18.5px] tabular-nums text-blue-950">
                      {isPrintMode ? (
                        g12Amt > 0 ? `${formatIndianInteger(g12Amt)}/-` : ''
                      ) : (
                        <div className="flex items-center justify-center gap-1 min-w-0">
                          <input
                            type="number"
                            value={g12Amt === 0 ? '' : g12Amt}
                            placeholder="0"
                            onChange={(e) => handleG12AmountChange(parseFloat(e.target.value))}
                            className="w-28 sm:w-32 max-w-full min-w-0 text-right font-mono font-black text-[18px] sm:text-[19px] bg-transparent hover:bg-slate-100 focus:bg-amber-100 rounded px-1 text-blue-900"
                          />
                          <span className="shrink-0 font-black">/-</span>
                        </div>
                      )}
                    </td>
                  </tr>
                )}

                {/* Pad 3-column portion to at least 4 rows */}
                {Array.from({ length: blankThreeColCount }).map((_, idx) => (
                  <tr key={`blank3-${idx}`} className="border-b border-black h-11 print:h-[40px]">
                    <td className="border-r border-black"></td>
                    <td className="border-r border-black"></td>
                    <td></td>
                  </tr>
                ))}

                {/* 3 merged 2-column blank ledger rows matching Word Form */}
                <tr className="border-b border-black h-11 print:h-[40px]">
                  <td colSpan={2} className="border-r border-black"></td>
                  <td></td>
                </tr>
                <tr className="border-b border-black h-11 print:h-[40px]">
                  <td colSpan={2} className="border-r border-black"></td>
                  <td></td>
                </tr>
                <tr className="border-b border-black h-11 print:h-[40px]">
                  <td colSpan={2} className="border-r border-black"></td>
                  <td></td>
                </tr>

                {/* TOTAL ROW */}
                <tr className="border-t-[1.5px] border-black h-12 print:h-[44px]">
                  <td
                    colSpan={2}
                    className="border-r border-black px-3 py-2 text-center font-black tracking-widest text-base sm:text-lg print:text-[16px]"
                  >
                    TOTAL
                  </td>
                  <td className="px-3 py-2 text-center font-mono font-black text-[19px] sm:text-[21px] print:text-[20px] tabular-nums text-black">
                    {formatIndianInteger(totalAmount)}/-
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* RS:- Amount in Words Box */}
          <div className="border-[1.5px] border-black -mt-[1.5px] px-3 py-2 print:py-2 font-black uppercase text-xs sm:text-[13.5px] print:text-[12.5px] tracking-wide">
            {words}
          </div>

          {/* Middle 1 skipped stub line below RS:- + 6-row x 3-column G-12 detail grid */}
          <table className="w-full table-fixed border-collapse text-black">
            <colgroup>
              <col className="w-[24%]" />
              <col className="w-[34%]" />
              <col className="w-[18%]" />
              <col className="w-[24%]" />
            </colgroup>
            <tbody>
              {/* Upper 2-cell stub row (1 blank line skipped below amount-in-words) */}
              <tr className="h-11 print:h-[40px]">
                <td colSpan={2} className="border-l-[1.5px] border-r border-b border-black"></td>
                <td className="border-r border-b border-black"></td>
                <td className="border-b border-black"></td>
              </tr>

              {/* G-12 Detail rows x 3 columns (1st: G-12 No, 2nd: Detail/Reason, 3rd: Amount) */}
              {g12DetailRows.map((row, rIdx) => {
                const hasAnyValue = Boolean(row.g12No.trim() || row.detail.trim() || row.amount.trim());
                return (
                  <tr key={`mid-${rIdx}`} className="h-11 print:h-[40px] border-b border-black">
                    {/* 1st box: G-12 No */}
                    <td className="border-l-[1.5px] border-r border-black px-2 py-1 text-center font-mono font-black text-sm sm:text-[15px] print:text-[14px]">
                      {isPrintMode ? (
                        row.g12No
                      ) : (
                        <input
                          type="text"
                          value={row.g12No}
                          onChange={(e) => handleG12DetailChange(rIdx, 'g12No', e.target.value)}
                          placeholder={rIdx === 0 ? 'G-12 નં.' : ''}
                          className="w-full text-center font-mono font-black text-sm sm:text-[15px] text-black bg-transparent hover:bg-slate-100 focus:bg-amber-100 focus:outline-none rounded px-1 placeholder:text-slate-400 placeholder:font-normal placeholder:text-xs print:placeholder-transparent"
                        />
                      )}
                    </td>

                    {/* 2nd box: Reason / Detail */}
                    <td
                      colSpan={2}
                      className="border-r border-black px-2.5 py-1 text-left font-bold text-sm sm:text-[14.5px] print:text-[13.5px]"
                    >
                      {isPrintMode ? (
                        row.detail
                      ) : (
                        <input
                          type="text"
                          value={row.detail}
                          onChange={(e) => handleG12DetailChange(rIdx, 'detail', e.target.value)}
                          placeholder={rIdx === 0 ? 'અહીં વિગત લખો (દા.ત. ગાડી નો કાચ નુકસાની)' : ''}
                          className="w-full text-left font-bold text-sm sm:text-[14.5px] text-black bg-transparent hover:bg-slate-100 focus:bg-amber-100 focus:outline-none rounded px-1 placeholder:text-slate-400 placeholder:font-normal placeholder:text-xs print:placeholder-transparent"
                        />
                      )}
                    </td>

                    {/* 3rd box: Amount */}
                    <td className="border-r-[1.5px] border-black px-2 py-1 text-center font-mono font-black text-[16px] sm:text-[17px] print:text-[16.5px] tabular-nums">
                      {isPrintMode ? (
                        hasAnyValue && row.amount.trim() ? formatDetailAmountForPrint(row.amount) : ''
                      ) : (
                        <div className="flex items-center justify-center gap-0.5 min-w-0">
                          <input
                            type="text"
                            inputMode="decimal"
                            value={row.amount}
                            onChange={(e) => handleG12DetailChange(rIdx, 'amount', e.target.value)}
                            placeholder={rIdx === 0 ? 'રકમ (2000)' : ''}
                            className="w-full min-w-0 text-center font-mono font-black text-[16px] sm:text-[17px] text-black bg-transparent hover:bg-slate-100 focus:bg-amber-100 focus:outline-none rounded px-1 placeholder:text-slate-400 placeholder:font-normal placeholder:text-xs print:placeholder-transparent"
                          />
                          {row.amount.trim() && !row.amount.trim().endsWith('/-') && (
                            <span className="shrink-0 font-black">/-</span>
                          )}
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {!isPrintMode &&
            Boolean(
              g12DetailRows[g12DetailRows.length - 1]?.g12No.trim() ||
                g12DetailRows[g12DetailRows.length - 1]?.detail.trim() ||
                g12DetailRows[g12DetailRows.length - 1]?.amount.trim()
            ) && (
              <div className="no-print flex justify-end mt-1">
                <button
                  type="button"
                  onClick={handleAddG12DetailRow}
                  className="text-xs font-bold text-blue-700 hover:text-blue-900 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded px-2 py-0.5 cursor-pointer"
                >
                  + વધુ G-12 વિગત ઉમેરો
                </button>
              </div>
            )}
        </div>

        {/* Bottom Large Bordered Box with Signatures at the very bottom ("last ma sahi") */}
        <div className="border-[1.5px] border-t-0 border-black flex-1 min-h-[175px] print:min-h-[120px] flex flex-col justify-end px-6 sm:px-10 print:px-8 pb-4 pt-10">
          <div className="grid grid-cols-3 text-center font-gujarati font-extrabold text-sm sm:text-[15px] print:text-[14px] gap-4">
            <div>
              <p>{record.cashierName || 'કેશીયર'}</p>
              <p className="text-xs font-bold text-slate-800 mt-0.5">એસ.ટી. સુરત સીટી-૨</p>
            </div>
            <div>
              <p>{record.trafficSupervisorName || 'ટ્રાફિક સુપરવાઈઝર'}</p>
              <p className="text-xs font-bold text-slate-800 mt-0.5">એસ.ટી. સુરત સીટી-૨</p>
            </div>
            <div>
              <p>{record.seniorDepotManagerName || "સિનિ. ડેપો મેનેજર 'એ'"}</p>
              <p className="text-xs font-bold text-slate-800 mt-0.5">એસ.ટી. સુરત સીટી-૨</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
