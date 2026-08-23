'use client';

import React from 'react';
import { useCADStore } from '@/store/useCADStore';
import { HelpCircle, X, Keyboard } from 'lucide-react';

const SHORTCUT_GROUPS = [
  {
    group: 'Drawing Tools',
    items: [
      { key: 'L', desc: 'Line Tool' },
      { key: 'PL', desc: 'Polyline Tool' },
      { key: 'REC', desc: 'Rectangle Tool' },
      { key: 'C', desc: 'Circle Tool' },
      { key: 'A', desc: 'Arc Tool' },
      { key: 'WALL', desc: 'Architectural Wall' },
      { key: 'DOOR', desc: 'Door Component' },
      { key: 'WIN', desc: 'Window Component' },
      { key: 'ROOM', desc: 'Room Floor & Area' },
      { key: 'DIM', desc: 'Dimension Tool' },
    ],
  },
  {
    group: 'Modify & Edit',
    items: [
      { key: 'M', desc: 'Move Objects' },
      { key: 'CO', desc: 'Copy Objects' },
      { key: 'RO', desc: 'Rotate Objects' },
      { key: 'SC', desc: 'Scale Objects' },
      { key: 'MI', desc: 'Mirror Objects' },
      { key: 'O', desc: 'Offset Objects' },
      { key: 'X', desc: 'Explode Compound Entity' },
      { key: 'Del', desc: 'Delete Selected' },
      { key: 'Ctrl + Z', desc: 'Undo' },
      { key: 'Ctrl + Y', desc: 'Redo' },
      { key: 'Ctrl + A', desc: 'Select All' },
    ],
  },
  {
    group: 'Navigation & View',
    items: [
      { key: 'Middle Drag / Space', desc: 'Pan Viewport' },
      { key: 'Mouse Wheel', desc: 'Zoom at Cursor' },
      { key: 'Z', desc: 'Zoom Extents (Fit)' },
      { key: 'F7', desc: 'Toggle Grid' },
      { key: 'F3', desc: 'Toggle Object Snap' },
      { key: 'F8 / Shift', desc: 'Toggle Ortho Mode' },
      { key: '3D', desc: 'Switch 2D / 3D Mode' },
      { key: 'Esc', desc: 'Cancel Tool / Deselect' },
    ],
  },
];

export const CADShortcutsModal: React.FC = () => {
  const { shortcutsModalOpen, setModalOpen } = useCADStore();

  if (!shortcutsModalOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm select-none">
      <div className="flex w-full max-w-2xl flex-col rounded-xl border border-slate-700 bg-slate-900 text-slate-100 shadow-2xl overflow-hidden max-h-[85vh]">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 px-5 py-3.5 bg-slate-950/60">
          <div className="flex items-center gap-2.5">
            <Keyboard className="h-5 w-5 text-cyan-400" />
            <div>
              <h2 className="font-bold text-sm">Keyboard Shortcuts & Commands</h2>
              <p className="text-[11px] text-slate-400">AutoCAD-compatible standard shortcuts and hotkeys</p>
            </div>
          </div>
          <button
            onClick={() => setModalOpen('shortcuts', false)}
            className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-slate-200"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Content */}
        <div className="grid grid-cols-3 gap-4 p-5 overflow-y-auto">
          {SHORTCUT_GROUPS.map((grp) => (
            <div key={grp.group} className="space-y-2">
              <h3 className="font-semibold text-cyan-400 text-xs border-b border-slate-800 pb-1">
                {grp.group}
              </h3>
              <div className="space-y-1.5 text-xs">
                {grp.items.map((item) => (
                  <div key={item.key} className="flex items-center justify-between">
                    <span className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[10px] text-amber-300 font-semibold border border-slate-700">
                      {item.key}
                    </span>
                    <span className="text-slate-300 text-[11px] text-right">{item.desc}</span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
