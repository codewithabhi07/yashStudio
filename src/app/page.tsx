'use client';

import React, { useState, useEffect } from 'react';
import { useCADStore } from '@/store/useCADStore';
import { CADHeader } from '@/components/layout/CADHeader';
import { CADToolbar } from '@/components/layout/CADToolbar';
import { CADPropertiesPanel } from '@/components/layout/CADPropertiesPanel';
import { CADCommandLine } from '@/components/layout/CADCommandLine';
import { CADStatusBar } from '@/components/layout/CADStatusBar';
import { CADLayersModal } from '@/components/layout/CADLayersModal';
import { CADLibraryModal } from '@/components/layout/CADLibraryModal';
import { CADShortcutsModal } from '@/components/layout/CADShortcutsModal';
import { PrintLayoutModal } from '@/components/print/PrintLayoutModal';
import { AICADAssistantModal } from '@/components/ai/AICADAssistantModal';
import { CADUnitsDraftingModal } from '@/components/layout/CADUnitsDraftingModal';
import { CADCanvas } from '@/components/canvas/CADCanvas';
import { CAD3DViewer } from '@/components/three/CAD3DViewer';
import { DashboardView } from '@/components/dashboard/DashboardView';

export default function CADStudioApp() {
  const [currentScreen, setCurrentScreen] = useState<'dashboard' | 'editor'>('editor');
  const {
    viewMode,
    undo,
    redo,
    selectAll,
    deleteSelected,
    zoomFit,
    toggleGrid,
    toggleSnap,
    toggleOrtho,
    setActiveTool,
    deselectAll,
  } = useCADStore();

  // Global Keyboard Shortcuts Listener
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Don't intercept if user is typing inside an input/textarea
      const tag = (e.target as HTMLElement)?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select') return;

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) redo();
        else undo();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        redo();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'a') {
        e.preventDefault();
        selectAll();
      } else if (e.key === 'Delete' || e.key === 'Backspace') {
        deleteSelected();
      } else if (e.key === 'Escape') {
        deselectAll();
        setActiveTool('select');
      } else if (e.key === 'F7') {
        e.preventDefault();
        toggleGrid();
      } else if (e.key === 'F3') {
        e.preventDefault();
        toggleSnap();
      } else if (e.key === 'F8') {
        e.preventDefault();
        toggleOrtho();
      } else if (e.key === 'F10') {
        e.preventDefault();
        useCADStore.setState((s) => ({
          project: {
            ...s.project,
            snapSettings: {
              ...s.project.snapSettings,
              polarTracking: !s.project.snapSettings.polarTracking,
            },
          },
        }));
      } else if (e.key === 'F12') {
        e.preventDefault();
        useCADStore.setState((s) => ({
          project: {
            ...s.project,
            settings: {
              ...s.project.settings,
              dynamicInputEnabled: !s.project.settings.dynamicInputEnabled,
            },
          },
        }));
      } else if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) {
        const { selectedIds, moveSelectedEntities, pushHistory } = useCADStore.getState();
        if (selectedIds.length > 0) {
          e.preventDefault();
          const step = e.shiftKey ? 500 : e.altKey ? 10 : 100;
          let dx = 0;
          let dy = 0;
          if (e.key === 'ArrowLeft') dx = -step;
          if (e.key === 'ArrowRight') dx = step;
          if (e.key === 'ArrowUp') dy = -step;
          if (e.key === 'ArrowDown') dy = step;
          moveSelectedEntities(dx, dy);
          pushHistory(`Nudge ${selectedIds.length} object(s)`);
        }
      } else if (e.key === '+' || e.key === '=') {
        const { selectedIds, scaleSelectedEntities, pushHistory, addLog } = useCADStore.getState();
        if (selectedIds.length > 0) {
          e.preventDefault();
          const factor = e.shiftKey ? 1.5 : 1.25;
          scaleSelectedEntities(factor);
          pushHistory(`Scale Up ${selectedIds.length} object(s)`);
          addLog(`Increased size to ${(factor * 100).toFixed(0)}%`, 'success');
        }
      } else if (e.key === '-' || e.key === '_') {
        const { selectedIds, scaleSelectedEntities, pushHistory, addLog } = useCADStore.getState();
        if (selectedIds.length > 0) {
          e.preventDefault();
          const factor = e.shiftKey ? 0.67 : 0.8;
          scaleSelectedEntities(factor);
          pushHistory(`Scale Down ${selectedIds.length} object(s)`);
          addLog(`Decreased size to ${(factor * 100).toFixed(0)}%`, 'success');
        }
      } else if (e.key.toLowerCase() === 'z' && !e.ctrlKey && !e.metaKey) {
        zoomFit();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [undo, redo, selectAll, deleteSelected, deselectAll, setActiveTool, toggleGrid, toggleSnap, toggleOrtho, zoomFit]);

  if (currentScreen === 'dashboard') {
    return <DashboardView onOpenEditor={() => setCurrentScreen('editor')} />;
  }

  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden bg-slate-950 text-slate-100 select-none">
      {/* 1. Top Header */}
      <CADHeader onOpenDashboard={() => setCurrentScreen('dashboard')} />

      {/* 2. Middle Main Workspace (Toolbar + Canvas/3D + Properties Panel) */}
      <div className="flex flex-1 w-full overflow-hidden relative">
        {/* Left Vertical CAD Toolbar */}
        <CADToolbar />

        {/* Center Drawing Canvas / 3D Visualization */}
        <main className="flex-1 h-full w-full relative flex overflow-hidden">
          {viewMode === '2d' && <CADCanvas />}
          {viewMode === '3d' && <CAD3DViewer />}
          {viewMode === 'split' && (
            <div className="flex h-full w-full">
              <div className="w-1/2 h-full border-r border-slate-800 relative">
                <CADCanvas />
              </div>
              <div className="w-1/2 h-full relative">
                <CAD3DViewer />
              </div>
            </div>
          )}
        </main>

        {/* Right Properties Inspector */}
        <CADPropertiesPanel />
      </div>

      {/* 3. Bottom Command Line & Status Bar */}
      <CADCommandLine />
      <CADStatusBar />

      {/* 4. Global Modals & Overlays */}
      <CADLayersModal />
      <CADLibraryModal />
      <CADUnitsDraftingModal />
      <PrintLayoutModal />
      <AICADAssistantModal />
      <CADShortcutsModal />
    </div>
  );
}
