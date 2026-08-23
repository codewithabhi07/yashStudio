'use client';

import React, { useState } from 'react';
import { useCADStore } from '@/store/useCADStore';
import { exportToPDF, PDFExportOptions } from '@/lib/io/pdf';
import {
  Printer,
  Download,
  FileText,
  X,
  Check,
  LayoutTemplate,
} from 'lucide-react';

export const PrintLayoutModal: React.FC = () => {
  const { printModalOpen, project, setModalOpen, addLog } = useCADStore();

  const [paperSize, setPaperSize] = useState<'a4' | 'a3' | 'a2' | 'a1' | 'a0'>('a3');
  const [orientation, setOrientation] = useState<'landscape' | 'portrait'>('landscape');
  const [title, setTitle] = useState(project.name);
  const [projectNumber, setProjectNumber] = useState('PRJ-2026-08');
  const [author, setAuthor] = useState(project.author || 'Lead Architect');
  const [revision, setRevision] = useState('1.0');
  const [scaleText, setScaleText] = useState(project.settings.scale || '1:100');
  const [includeTitleBlock, setIncludeTitleBlock] = useState(true);

  if (!printModalOpen) return null;

  const handleDownloadPDF = () => {
    const opts: PDFExportOptions = {
      paperSize,
      orientation,
      title,
      projectNumber,
      author,
      revision,
      scaleText,
      includeTitleBlock,
    };

    const doc = exportToPDF(project, opts);
    doc.save(`${project.name.replace(/\s+/g, '_')}_Sheet_${paperSize.toUpperCase()}.pdf`);
    addLog(`Generated professional PDF Sheet (${paperSize.toUpperCase()})`, 'success');
    setModalOpen('print', false);
  };

  const handleBrowserPrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm select-none">
      <div className="flex w-full max-w-2xl flex-col rounded-xl border border-slate-700 bg-slate-900 text-slate-100 shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 px-5 py-3.5 bg-slate-950/60">
          <div className="flex items-center gap-2.5">
            <Printer className="h-5 w-5 text-cyan-400" />
            <div>
              <h2 className="font-bold text-sm">Engineering Print & Sheet Setup</h2>
              <p className="text-[11px] text-slate-400">
                Configure architectural title blocks, sheet scales, and export ready-to-print vector PDFs
              </p>
            </div>
          </div>
          <button
            onClick={() => setModalOpen('print', false)}
            className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-slate-200"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Content Form */}
        <div className="p-5 space-y-4 text-xs">
          {/* Paper & Orientation */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="font-semibold text-slate-300">Sheet / Paper Size</label>
              <select
                value={paperSize}
                onChange={(e) => setPaperSize(e.target.value as 'a4' | 'a3' | 'a2' | 'a1' | 'a0')}
                className="w-full rounded-md border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs text-slate-100 outline-none focus:border-cyan-500"
              >
                <option value="a4">A4 (210 × 297 mm) — Standard Office</option>
                <option value="a3">A3 (297 × 420 mm) — Architectural Standard</option>
                <option value="a2">A2 (420 × 594 mm) — Medium Drawing Sheet</option>
                <option value="a1">A1 (594 × 841 mm) — Large Construction Plan</option>
                <option value="a0">A0 (841 × 1189 mm) — Full Size Master Plan</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="font-semibold text-slate-300">Orientation</label>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setOrientation('landscape')}
                  className={`flex-1 rounded-md py-1.5 font-medium transition ${
                    orientation === 'landscape'
                      ? 'bg-cyan-600 text-white'
                      : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  Landscape (Horizontal)
                </button>
                <button
                  type="button"
                  onClick={() => setOrientation('portrait')}
                  className={`flex-1 rounded-md py-1.5 font-medium transition ${
                    orientation === 'portrait'
                      ? 'bg-cyan-600 text-white'
                      : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  Portrait (Vertical)
                </button>
              </div>
            </div>
          </div>

          {/* Title Block Metadata */}
          <div className="rounded-lg bg-slate-950/60 p-3.5 border border-slate-800 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 font-semibold text-slate-300">
                <LayoutTemplate className="h-4 w-4 text-cyan-400" />
                <span>Title Block Information</span>
              </div>
              <label className="flex items-center gap-1.5 cursor-pointer text-[11px] text-slate-400">
                <input
                  type="checkbox"
                  checked={includeTitleBlock}
                  onChange={(e) => setIncludeTitleBlock(e.target.checked)}
                  className="rounded border-slate-700 text-cyan-600"
                />
                Include Title Block on Sheet
              </label>
            </div>

            {includeTitleBlock && (
              <div className="grid grid-cols-2 gap-3 pt-1">
                <div>
                  <label className="text-[10px] text-slate-400">Drawing Title</label>
                  <input
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className="w-full rounded bg-slate-800 px-2.5 py-1 text-xs border border-slate-700"
                  />
                </div>

                <div>
                  <label className="text-[10px] text-slate-400">Project Number</label>
                  <input
                    type="text"
                    value={projectNumber}
                    onChange={(e) => setProjectNumber(e.target.value)}
                    className="w-full rounded bg-slate-800 px-2.5 py-1 text-xs border border-slate-700"
                  />
                </div>

                <div>
                  <label className="text-[10px] text-slate-400">Author / Designer</label>
                  <input
                    type="text"
                    value={author}
                    onChange={(e) => setAuthor(e.target.value)}
                    className="w-full rounded bg-slate-800 px-2.5 py-1 text-xs border border-slate-700"
                  />
                </div>

                <div>
                  <label className="text-[10px] text-slate-400">Scale / Revision</label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={scaleText}
                      onChange={(e) => setScaleText(e.target.value)}
                      placeholder="1:100"
                      className="w-1/2 rounded bg-slate-800 px-2.5 py-1 text-xs border border-slate-700"
                    />
                    <input
                      type="text"
                      value={revision}
                      onChange={(e) => setRevision(e.target.value)}
                      placeholder="1.0"
                      className="w-1/2 rounded bg-slate-800 px-2.5 py-1 text-xs border border-slate-700"
                    />
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex items-center justify-between border-t border-slate-800 bg-slate-950/80 px-5 py-3">
          <button
            onClick={handleBrowserPrint}
            className="flex items-center gap-1.5 rounded-md bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-700 transition"
          >
            <Printer className="h-4 w-4" />
            Quick Browser Print
          </button>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setModalOpen('print', false)}
              className="rounded-md px-3 py-1.5 text-xs font-medium text-slate-400 hover:bg-slate-800 hover:text-slate-200"
            >
              Cancel
            </button>
            <button
              onClick={handleDownloadPDF}
              className="flex items-center gap-1.5 rounded-md bg-cyan-600 px-4 py-1.5 text-xs font-semibold text-white hover:bg-cyan-500 transition shadow-md shadow-cyan-600/30"
            >
              <Download className="h-4 w-4" />
              Download Vector PDF
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
