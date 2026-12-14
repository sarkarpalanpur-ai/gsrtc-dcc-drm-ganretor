import React from 'react';
import { Camera, FileSpreadsheet, Printer, Save, RefreshCw, Calendar, Eye, Download } from 'lucide-react';
import { DCCRecord, AppTab } from '../types';
import { getYesterdayDateString, getTodayDateString } from '../utils/defaultData';

interface HeaderProps {
  record: DCCRecord;
  activeTab: AppTab;
  setActiveTab: (tab: AppTab) => void;
  onOpenScanner: () => void;
  onExportExcel: () => void;
  onPrint: () => void;
  onPrintAll?: () => void;
  onSave: () => void;
  onNewTodayReport: () => void;
  onReset?: () => void;
  onViewSourcePhotos: () => void;
  onDateChange: (newDate: string) => void;
  onOpenQuickEntry?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  record,
  activeTab,
  setActiveTab,
  onOpenScanner,
  onExportExcel,
  onPrint,
  onPrintAll,
  onSave,
  onNewTodayReport,
  onReset,
  onViewSourcePhotos,
  onDateChange,
  onOpenQuickEntry,
}) => {
  return (
    <header className="bg-slate-900 text-white shadow-lg border-b border-slate-800 no-print">
      {/* Top Bar with GSRTC Branding */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <img
            src="./assets/aistudio/images_09942867.jpeg"
            alt="ગુજરાત રાજ્ય માર્ગ વાહન વ્યવહાર નિગમ લોગો"
            className="w-13 h-13 rounded-full object-contain bg-white shadow-md border-2 border-amber-400 p-0.5 shrink-0"
            onError={(e) => {
              (e.currentTarget as HTMLImageElement).src = './gsrtc-logo.jpeg';
            }}
          />
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-lg sm:text-xl font-bold tracking-tight text-white font-gujarati">
                ગુજરાત રાજ્ય માર્ગ વાહન વ્યવહાર નિગમ
              </h1>
              <span className="text-xs bg-red-600/80 text-white px-2 py-0.5 rounded font-mono uppercase tracking-wider font-semibold">
                સુરત વિભાગ
              </span>
            </div>
            <p className="text-xs sm:text-sm text-slate-300">
              Daily Cash Collection (DCC) & Daily Revenue Memo (DRM) System
            </p>
          </div>
        </div>

        {/* Date & Quick Action Buttons */}
        <div className="flex items-center flex-wrap gap-2">
          {/* Date Selector */}
          <div className="flex items-center gap-1.5 bg-slate-800 border border-slate-700 px-3 py-1.5 rounded-lg text-xs font-gujarati">
            <Calendar className="w-3.5 h-3.5 text-amber-400" />
            <span className="text-slate-400">કલેક્શન તારીખ:</span>
            <input
              type="text"
              value={record.date}
              onChange={(e) => onDateChange(e.target.value)}
              className="bg-transparent text-white font-mono font-bold w-24 focus:outline-none focus:ring-1 focus:ring-amber-400 rounded px-1 text-center"
              placeholder="DD/MM/YYYY"
            />
            <input
              type="date"
              className="w-4 h-4 bg-transparent opacity-80 hover:opacity-100 cursor-pointer text-white"
              title="કેલેન્ડરમાંથી તારીખ પસંદ કરો"
              onChange={(e) => {
                if (e.target.value) {
                  const [y, m, d] = e.target.value.split('-');
                  onDateChange(`${d}/${m}/${y}`);
                }
              }}
            />
            <button
              type="button"
              onClick={() => onDateChange(getYesterdayDateString())}
              className="text-[10px] bg-amber-500 hover:bg-amber-400 text-slate-950 px-1.5 py-0.5 rounded cursor-pointer font-bold"
              title={`DCC ગઈકાલના કલેક્શનની હોય છે (${getYesterdayDateString()})`}
            >
              ગઈકાલ કલેક્શન
            </button>
            <button
              type="button"
              onClick={() => onDateChange(getTodayDateString())}
              className="text-[10px] bg-slate-700 hover:bg-slate-600 text-slate-300 px-1.5 py-0.5 rounded cursor-pointer"
              title={`આજની તારીખ (${getTodayDateString()})`}
            >
              આજ
            </button>
          </div>

          {/* New Today Report Button */}
          <button
            onClick={onNewTodayReport}
            className="flex items-center gap-1.5 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 px-3 py-1.5 rounded-lg text-xs font-bold shadow-md transition transform active:scale-95 cursor-pointer font-gujarati"
            title="નવો રિપોર્ટ ફોટો અથવા આંકડા વડે બનાવો"
          >
            <span>➕ નવો રિપોર્ટ (ફોટો / આંકડા)</span>
          </button>

          {/* AI Scanner Button */}
          <button
            onClick={onOpenScanner}
            className="flex items-center gap-1.5 bg-gradient-to-r from-red-600 to-rose-700 hover:from-red-500 hover:to-rose-600 text-white px-3.5 py-1.5 rounded-lg text-xs font-semibold shadow-md transition transform active:scale-95 cursor-pointer font-gujarati"
          >
            <Camera className="w-4 h-4 text-amber-300" />
            <span>📸 રિપોર્ટ સ્કેનર & કેલ્ક્યુલેટર</span>
          </button>

          {/* Export to Excel */}
          <button
            onClick={onExportExcel}
            className="flex items-center gap-1.5 bg-emerald-700 hover:bg-emerald-600 text-white px-3 py-1.5 rounded-lg text-xs font-medium shadow transition cursor-pointer"
            title="Download multi-sheet Excel file (.xlsx)"
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-200" />
            <span>Excel ડાઉનલોડ</span>
          </button>

          {/* Print Current Sheet */}
          <button
            onClick={onPrint}
            className="flex items-center gap-1.5 bg-blue-700 hover:bg-blue-600 text-white px-3 py-1.5 rounded-lg text-xs font-semibold shadow transition cursor-pointer"
            title="હાલનું પત્રક A4 સાઈઝમાં પ્રિન્ટ કરો"
          >
            <Printer className="w-4 h-4 text-blue-200" />
            <span>A4 પ્રિન્ટ</span>
          </button>

          {/* Print All 3 Sheets Together */}
          {onPrintAll && (
            <button
              onClick={onPrintAll}
              className="flex items-center gap-1.5 bg-indigo-700 hover:bg-indigo-600 text-white px-3 py-1.5 rounded-lg text-xs font-bold shadow-md transition cursor-pointer"
              title="DCC Computer, DCC Gujarati અને DRM Memo ત્રણેય પત્રક ૩ પેજમાં એકસાથે પ્રિન્ટ કરો"
            >
              <span>📑 ૩ પેજ પ્રિન્ટ (All 3 A4)</span>
            </button>
          )}

          {/* Source Photos preview button */}
          <button
            onClick={onViewSourcePhotos}
            className="flex items-center gap-1.5 bg-slate-800 hover:bg-slate-700 text-amber-300 border border-slate-700 px-3 py-1.5 rounded-lg text-xs font-medium transition cursor-pointer"
            title="View uploaded photos of DCC & DRM"
          >
            <Eye className="w-3.5 h-3.5" />
            <span>મૂળ ફોટા (3)</span>
          </button>

          {/* Download updated project ZIP for GitHub */}
          <a
            href="./gsrtc-latest-code.zip"
            download="gsrtc-latest-code.zip"
            className="flex items-center gap-1.5 bg-slate-800 hover:bg-slate-700 text-teal-300 border border-slate-700 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer"
            title="Download full updated project ZIP to upload on GitHub"
          >
            <Download className="w-3.5 h-3.5" />
            <span>GitHub ZIP</span>
          </a>

          {/* Save Record */}
          <button
            onClick={onSave}
            className="flex items-center gap-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 px-2.5 py-1.5 rounded-lg text-xs font-medium transition cursor-pointer"
            title="Save to local browser history"
          >
            <Save className="w-3.5 h-3.5" />
            <span>સેવ</span>
          </button>

          {/* Reset / Clear Button */}
          {onReset && (
            <button
              onClick={onReset}
              className="flex items-center gap-1.5 bg-rose-900/60 hover:bg-rose-800 text-rose-100 border border-rose-500 px-3 py-1.5 rounded-lg text-xs font-bold transition transform active:scale-95 cursor-pointer font-gujarati"
              title="જૂનો તમામ 44 લાખ કે સેમ્પલ હિસાબ સાફ કરી નવો કોરો રિપોર્ટ બનાવો"
            >
              <span>🗑️ જૂનો હિસાબ સાફ કરો (0 કરો)</span>
            </button>
          )}
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="bg-slate-800 border-t border-slate-700/60 px-4 sm:px-6">
        <div className="max-w-7xl mx-auto flex items-center gap-1 sm:gap-2 overflow-x-auto py-1">
          <button
            onClick={() => setActiveTab('dcc-en')}
            className={`px-4 py-2 text-xs sm:text-sm font-medium rounded-t-lg transition flex items-center gap-2 whitespace-nowrap cursor-pointer ${
              activeTab === 'dcc-en'
                ? 'bg-white text-slate-900 font-bold border-t-2 border-red-600 shadow'
                : 'text-slate-300 hover:text-white hover:bg-slate-700/50'
            }`}
          >
            <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
            1. DCC Summary (Computer Print)
          </button>

          <button
            onClick={() => setActiveTab('dcc-gu')}
            className={`px-4 py-2 text-xs sm:text-sm font-medium rounded-t-lg transition flex items-center gap-2 whitespace-nowrap cursor-pointer font-gujarati ${
              activeTab === 'dcc-gu'
                ? 'bg-white text-slate-900 font-bold border-t-2 border-red-600 shadow'
                : 'text-slate-300 hover:text-white hover:bg-slate-700/50'
            }`}
          >
            <span className="w-2 h-2 rounded-full bg-amber-500"></span>
            2. ડી.સી.સી. સમરી (ગુજરાતી પરંપરાગત)
          </button>

          <button
            onClick={() => setActiveTab('drm')}
            className={`px-4 py-2 text-xs sm:text-sm font-medium rounded-t-lg transition flex items-center gap-2 whitespace-nowrap cursor-pointer ${
              activeTab === 'drm'
                ? 'bg-white text-slate-900 font-bold border-t-2 border-red-600 shadow'
                : 'text-slate-300 hover:text-white hover:bg-slate-700/50'
            }`}
          >
            <span className="w-2 h-2 rounded-full bg-blue-500"></span>
            3. Daily Revenue Memo (DRM - SBI)
          </button>

          <button
            onClick={() => setActiveTab('denomination')}
            className={`px-4 py-2 text-xs sm:text-sm font-medium rounded-t-lg transition flex items-center gap-2 whitespace-nowrap cursor-pointer font-gujarati ${
              activeTab === 'denomination'
                ? 'bg-white text-slate-900 font-bold border-t-2 border-red-600 shadow'
                : 'text-slate-300 hover:text-white hover:bg-slate-700/50'
            }`}
          >
            <span className="w-2 h-2 rounded-full bg-purple-500"></span>
            4. કેશ ટેલી / નોટ ગણતરી (Denominations)
          </button>

          <button
            onClick={() => setActiveTab('chart')}
            className={`px-4 py-2 text-xs sm:text-sm font-medium rounded-t-lg transition flex items-center gap-2 whitespace-nowrap cursor-pointer font-gujarati ${
              activeTab === 'chart'
                ? 'bg-white text-slate-900 font-bold border-t-2 border-red-600 shadow'
                : 'text-slate-300 hover:text-white hover:bg-slate-700/50'
            }`}
          >
            <span className="w-2 h-2 rounded-full bg-teal-400"></span>
            5. Page 4: તારીખ મુજબ ચાર્ટ (લગેજ/ટોલ/દિવ્યાંગ/ધાબા)
          </button>
        </div>
      </div>
    </header>
  );
};
