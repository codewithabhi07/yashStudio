'use client';

import React from 'react';
import { useCADStore } from '@/store/useCADStore';
import { UnitType } from '@/types/cad';
import {
  Grid,
  Magnet,
  Compass,
  Crosshair,
  Layers,
  Sparkles,
  Sliders,
} from 'lucide-react';

export const CADStatusBar: React.FC = () => {
  const {
    project,
    toggleGrid,
    toggleSnap,
    toggleOrtho,
    setUnits,
    setActiveLayerId,
    setModalOpen,
  } = useCADStore();

  const gridOn = project.gridSettings.visible;
  const snapOn = project.snapSettings.enabled;
  const orthoOn = project.snapSettings.orthoMode;
  const polarOn = project.snapSettings.polarTracking;

  const activeLayer = project.layers.find((l) => l.id === project.activeLayerId);

  return (
    <footer className="flex h-7 w-full items-center justify-between border-t border-slate-800 bg-slate-900 px-3 text-[11px] font-mono text-slate-300 select-none z-10 mb-14 sm:mb-0 overflow-x-auto no-scrollbar">
      {/* Left: Quick Toggles (Grid, Snap, Ortho, Polar) */}
      <div className="flex items-center gap-1.5">
        <button
          onClick={toggleGrid}
          className={`flex items-center gap-1 rounded px-2 py-0.5 transition ${
            gridOn ? 'bg-cyan-600/30 text-cyan-400 border border-cyan-500/40' : 'text-slate-500 hover:bg-slate-800'
          }`}
          title="Toggle Grid (F7)"
        >
          <Grid className="h-3 w-3" />
          <span>GRID</span>
        </button>

        <button
          onClick={toggleSnap}
          className={`flex items-center gap-1 rounded px-2 py-0.5 transition ${
            snapOn ? 'bg-emerald-600/30 text-emerald-400 border border-emerald-500/40' : 'text-slate-500 hover:bg-slate-800'
          }`}
          title="Toggle Object Snap (F3)"
        >
          <Magnet className="h-3 w-3" />
          <span>SNAP</span>
        </button>

        <button
          onClick={toggleOrtho}
          className={`flex items-center gap-1 rounded px-2 py-0.5 transition ${
            orthoOn ? 'bg-amber-600/30 text-amber-400 border border-amber-500/40' : 'text-slate-500 hover:bg-slate-800'
          }`}
          title="Toggle Ortho Mode (F8)"
        >
          <Crosshair className="h-3 w-3" />
          <span>ORTHO</span>
        </button>

        <button
          onClick={() => {
            useCADStore.setState((s) => ({
              project: {
                ...s.project,
                snapSettings: { ...s.project.snapSettings, polarTracking: !polarOn },
              },
            }));
          }}
          className={`flex items-center gap-1 rounded px-2 py-0.5 transition ${
            polarOn ? 'bg-blue-600/30 text-blue-400 border border-blue-500/40' : 'text-slate-500 hover:bg-slate-800'
          }`}
          title="Toggle Polar Tracking (F10)"
        >
          <Compass className="h-3 w-3" />
          <span>POLAR</span>
        </button>

        <div className="h-3.5 w-[1px] bg-slate-800 mx-1" />

        {/* Quick Layer Switcher */}
        <div
          onClick={() => setModalOpen('layers', true)}
          className="flex items-center gap-1.5 rounded px-2 py-0.5 text-slate-300 hover:bg-slate-800 cursor-pointer"
          title="Click to manage layers"
        >
          <Layers className="h-3 w-3 text-cyan-400" />
          <span className="text-slate-400">Layer:</span>
          <div
            className="h-2 w-2 rounded-full"
            style={{ backgroundColor: activeLayer?.color || '#00e5ff' }}
          />
          <span className="font-semibold">{activeLayer?.name || 'Default'}</span>
        </div>
      </div>

      {/* Right: Units, Scale, Settings */}
      <div className="flex items-center gap-3">
        <div
          onClick={() => setModalOpen('settings', true)}
          className="flex items-center gap-1 cursor-pointer hover:text-cyan-400 transition"
          title="Click to open Units & Drafting Settings"
        >
          <span className="text-slate-500">Scale:</span>
          <span className="font-semibold text-slate-200">{project.settings.scale || '1:100'}</span>
        </div>

        <div
          onClick={() => setModalOpen('settings', true)}
          className="flex items-center gap-1 cursor-pointer hover:text-cyan-400 transition"
          title="Click to change Drawing Units & Precision"
        >
          <span className="text-slate-500">Units:</span>
          <span className="font-bold text-cyan-400 uppercase">{project.settings.units}</span>
        </div>

        {project.settings.autoDimension && (
          <span className="rounded bg-emerald-950 px-1.5 py-0.5 text-[9px] font-semibold text-emerald-300 border border-emerald-800">
            AUTO-DIM
          </span>
        )}

        <button
          onClick={() => setModalOpen('settings', true)}
          className="flex items-center gap-1 rounded bg-slate-800/80 px-2 py-0.5 text-slate-300 hover:bg-slate-700 hover:text-white transition"
          title="Drafting, Units & Snapping Settings"
        >
          <Sliders className="h-3 w-3 text-cyan-400" />
          <span>SETTINGS</span>
        </button>

        <div className="h-3.5 w-[1px] bg-slate-800" />

        <div className="flex items-center gap-1 text-[10px] text-purple-400">
          <Sparkles className="h-3 w-3" />
          <span>Yash CAD 2.4</span>
        </div>
      </div>
    </footer>
  );
};
