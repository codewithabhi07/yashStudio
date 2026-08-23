'use client';

import React, { useState } from 'react';
import { useCADStore } from '@/store/useCADStore';
import { ToolType } from '@/types/cad';
import {
  MousePointer,
  Hand,
  Minus,
  Spline,
  Square,
  Circle,
  CircleDot,
  Building2,
  DoorOpen,
  AppWindow,
  Ruler,
  Maximize,
  Move,
  Copy,
  RotateCw,
  Scaling,
  FlipHorizontal,
  Layers,
  Armchair,
  Sparkles,
} from 'lucide-react';

interface ToolItem {
  id: ToolType;
  name: string;
  shortcut: string;
  icon: React.ComponentType<{ className?: string }>;
  category: 'draw' | 'arch' | 'measure' | 'modify';
}

const tools: ToolItem[] = [
  { id: 'select', name: 'Select / Pick', shortcut: 'Esc', icon: MousePointer, category: 'draw' },
  { id: 'pan', name: 'Pan View', shortcut: 'Space', icon: Hand, category: 'draw' },
  { id: 'line', name: 'Line', shortcut: 'L', icon: Minus, category: 'draw' },
  { id: 'polyline', name: 'Polyline', shortcut: 'PL', icon: Spline, category: 'draw' },
  { id: 'rectangle', name: 'Rectangle', shortcut: 'REC', icon: Square, category: 'draw' },
  { id: 'circle', name: 'Circle', shortcut: 'C', icon: Circle, category: 'draw' },
  { id: 'arc', name: '3-Point Arc', shortcut: 'A', icon: CircleDot, category: 'draw' },

  // Architectural Tools
  { id: 'wall', name: 'Architectural Wall', shortcut: 'WALL', icon: Building2, category: 'arch' },
  { id: 'door', name: 'Door Component', shortcut: 'DOOR', icon: DoorOpen, category: 'arch' },
  { id: 'window', name: 'Window Component', shortcut: 'WIN', icon: AppWindow, category: 'arch' },
  { id: 'room', name: 'Room & Floor Area', shortcut: 'ROOM', icon: Layers, category: 'arch' },
  { id: 'furniture', name: 'Place Furniture', shortcut: 'LIB', icon: Armchair, category: 'arch' },

  // Measurement & Dimensions
  { id: 'dimension', name: 'Dimension Line', shortcut: 'DIM', icon: Ruler, category: 'measure' },
  { id: 'measure-distance', name: 'Measure Distance', shortcut: 'DIST', icon: Maximize, category: 'measure' },

  // Modify Operations
  { id: 'move', name: 'Move Objects', shortcut: 'M', icon: Move, category: 'modify' },
  { id: 'copy', name: 'Copy Objects', shortcut: 'CO', icon: Copy, category: 'modify' },
  { id: 'rotate', name: 'Rotate Objects', shortcut: 'RO', icon: RotateCw, category: 'modify' },
  { id: 'scale', name: 'Scale Objects', shortcut: 'SC', icon: Scaling, category: 'modify' },
  { id: 'mirror', name: 'Mirror Objects', shortcut: 'MI', icon: FlipHorizontal, category: 'modify' },
];

export const CADToolbar: React.FC = () => {
  const { activeTool, setActiveTool, setModalOpen, setModifyAction, selectedIds, addLog } = useCADStore();

  const handleToolClick = (tool: ToolItem) => {
    if (tool.category === 'modify') {
      if (selectedIds.length === 0) {
        addLog(`Select objects first before using ${tool.name}`, 'info');
      }
      setModifyAction(tool.id as 'move' | 'copy' | 'rotate' | 'scale' | 'mirror' | 'offset');
      setActiveTool(tool.id);
    } else if (tool.id === 'furniture') {
      setModalOpen('library', true);
      setActiveTool('furniture');
    } else {
      setActiveTool(tool.id);
    }
  };

  return (
    <>
      {/* 1. Desktop & Tablet Vertical Sidebar */}
      <aside className="hidden sm:flex flex-col w-12 border-r border-slate-800 bg-slate-900/90 py-2 items-center gap-1 select-none z-10 overflow-y-auto">
        {tools.map((t, idx) => {
          const Icon = t.icon;
          const isActive = activeTool === t.id;
          const isNewGroup = idx === 2 || idx === 7 || idx === 12 || idx === 14;

          return (
            <React.Fragment key={t.id}>
              {isNewGroup && <div className="my-1 h-[1px] w-7 bg-slate-800" />}
              <button
                onClick={() => handleToolClick(t)}
                className={`group relative flex h-9 w-9 items-center justify-center rounded-lg transition ${
                  isActive
                    ? 'bg-cyan-600 text-white shadow-md shadow-cyan-600/30'
                    : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'
                }`}
                title={`${t.name} (${t.shortcut})`}
              >
                <Icon className="h-4 w-4" />

                {/* Tooltip */}
                <div className="pointer-events-none absolute left-full ml-2 hidden items-center rounded bg-slate-950 px-2 py-1 text-xs whitespace-nowrap text-slate-200 shadow-xl border border-slate-800 group-hover:flex z-50">
                  <span className="font-medium">{t.name}</span>
                  <span className="ml-1.5 rounded bg-slate-800 px-1 py-0.2 font-mono text-[10px] text-cyan-400">
                    {t.shortcut}
                  </span>
                </div>
              </button>
            </React.Fragment>
          );
        })}

        <div className="mt-auto flex flex-col items-center gap-1">
          <div className="my-1 h-[1px] w-7 bg-slate-800" />
          <button
            onClick={() => setModalOpen('ai', true)}
            className="flex h-9 w-9 items-center justify-center rounded-lg bg-purple-950/60 border border-purple-500/40 text-purple-300 hover:bg-purple-900 transition"
            title="AI CAD Copilot"
          >
            <Sparkles className="h-4 w-4 text-purple-400" />
          </button>
        </div>
      </aside>

      {/* 2. Mobile Responsive Bottom Toolbar Dock */}
      <div className="flex sm:hidden fixed bottom-0 left-0 right-0 h-14 border-t border-slate-800 bg-slate-900/95 backdrop-blur-md px-2 items-center gap-1.5 select-none z-40 overflow-x-auto no-scrollbar shadow-2xl">
        {tools.map((t) => {
          const Icon = t.icon;
          const isActive = activeTool === t.id;

          return (
            <button
              key={t.id}
              onClick={() => handleToolClick(t)}
              className={`flex flex-col items-center justify-center min-w-[44px] h-11 px-2 rounded-lg transition shrink-0 ${
                isActive
                  ? 'bg-cyan-600 text-white shadow-md shadow-cyan-600/40'
                  : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'
              }`}
            >
              <Icon className="h-4 w-4" />
              <span className="text-[9px] font-medium leading-tight mt-0.5 whitespace-nowrap">{t.name.split(' ')[0]}</span>
            </button>
          );
        })}
      </div>
    </>
  );
};
