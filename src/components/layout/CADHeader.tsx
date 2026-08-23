'use client';

import React, { useState, useRef } from 'react';
import { useCADStore } from '@/store/useCADStore';
import { exportToDXF, parseDXF } from '@/lib/io/dxf';
import { exportToSVG, parseSVG } from '@/lib/io/svg';
import { exportToPDF } from '@/lib/io/pdf';
import { downloadTextFile } from '@/lib/io/image';
import { saveProject } from '@/lib/storage/projectStore';
import { sampleProjects } from '@/lib/storage/sampleProjects';
import {
  Compass,
  FolderOpen,
  Save,
  Download,
  Upload,
  Printer,
  Undo2,
  Redo2,
  Box,
  Layers,
  Sparkles,
  Sun,
  Moon,
  Grid,
  Maximize2,
  HelpCircle,
  Settings,
  Sliders,
  ChevronDown,
  FileCode,
  LayoutDashboard,
  Menu,
  X,
} from 'lucide-react';

interface CADHeaderProps {
  onOpenDashboard: () => void;
}

export const CADHeader: React.FC<CADHeaderProps> = ({ onOpenDashboard }) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const {
    project,
    viewMode,
    historyPointer,
    historyStack,
    setViewMode,
    undo,
    redo,
    zoomFit,
    zoomIn,
    zoomOut,
    toggleTheme,
    toggleGrid,
    toggleOrtho,
    toggleSnap,
    setModalOpen,
    setProject,
    addEntities,
    addLog,
  } = useCADStore();

  const [activeMenu, setActiveMenu] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const canUndo = historyPointer >= 0;
  const canRedo = historyPointer < historyStack.length - 1;
  const isDark = project.settings.theme === 'dark';

  const handleExportDXF = () => {
    const dxf = exportToDXF(project);
    downloadTextFile(dxf, `${project.name.replace(/\s+/g, '_')}.dxf`, 'application/dxf');
    addLog(`Exported ${project.name}.dxf successfully`, 'success');
  };

  const handleExportSVG = () => {
    const svg = exportToSVG(project);
    downloadTextFile(svg, `${project.name.replace(/\s+/g, '_')}.svg`, 'image/svg+xml');
    addLog(`Exported ${project.name}.svg successfully`, 'success');
  };

  const handleExportJSON = () => {
    const json = JSON.stringify(project, null, 2);
    downloadTextFile(json, `${project.name.replace(/\s+/g, '_')}.cadproj`, 'application/json');
    addLog(`Saved project backup package`, 'success');
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    const fname = file.name.toLowerCase();

    reader.onload = (event) => {
      const content = event.target?.result as string;
      if (!content) return;

      if (fname.endsWith('.dxf')) {
        try {
          const { entities } = parseDXF(content);
          addEntities(entities);
          addLog(`Imported ${entities.length} entities from ${file.name}`, 'success');
        } catch (err) {
          addLog(`Failed to parse DXF: ${err}`, 'error');
        }
      } else if (fname.endsWith('.svg')) {
        try {
          const { entities } = parseSVG(content);
          addEntities(entities);
          addLog(`Imported ${entities.length} entities from ${file.name}`, 'success');
        } catch (err) {
          addLog(`Failed to parse SVG: ${err}`, 'error');
        }
      } else if (fname.endsWith('.cadproj') || fname.endsWith('.json')) {
        try {
          const loaded = JSON.parse(content);
          if (loaded.entities && loaded.layers) {
            setProject(loaded);
            addLog(`Loaded project "${loaded.name}"`, 'success');
          }
        } catch (err) {
          addLog(`Failed to parse project JSON: ${err}`, 'error');
        }
      }
    };

    reader.readAsText(file);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  return (
    <header className="flex h-12 w-full items-center justify-between border-b border-slate-800 bg-slate-900/95 px-3 select-none text-slate-200">
      {/* Hidden File Input for Imports */}
      <input
        ref={fileInputRef}
        type="file"
        accept=".dxf,.svg,.json,.cadproj"
        onChange={handleFileUpload}
        className="hidden"
      />

      {/* Left: Branding & Main CAD Menus */}
      <div className="flex items-center gap-4">
        {/* Brand / Logo */}
        <div className="flex items-center gap-2 cursor-pointer" onClick={onOpenDashboard}>
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-tr from-cyan-600 to-blue-500 text-white shadow-md shadow-cyan-500/20">
            <Compass className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-1.5 leading-none">
              <span className="font-bold tracking-tight text-white">YASH STUDIO</span>
              <span className="rounded bg-cyan-500/20 px-1 py-0.2 text-[9px] font-bold text-cyan-400">PRO</span>
            </div>
            <span className="text-[10px] text-slate-400 font-mono">{project.name}</span>
          </div>
        </div>

        {/* Mobile Hamburger Button */}
        <button
          onClick={() => setMobileMenuOpen(true)}
          className="flex lg:hidden items-center justify-center p-1.5 rounded-md bg-slate-850 text-slate-300 hover:bg-slate-800 hover:text-white"
          title="Open Menu"
        >
          <Menu className="h-4 w-4 text-cyan-400" />
        </button>

        {/* Desktop Dropdown Menus */}
        <nav className="hidden lg:flex items-center gap-1 text-xs">
          {/* File Menu */}
          <div className="relative">
            <button
              onClick={() => setActiveMenu(activeMenu === 'file' ? null : 'file')}
              className={`rounded px-2.5 py-1 transition ${
                activeMenu === 'file' ? 'bg-slate-800 text-cyan-400' : 'hover:bg-slate-800'
              }`}
            >
              File
            </button>
            {activeMenu === 'file' && (
              <div
                className="absolute left-0 top-full mt-1 w-52 rounded-md border border-slate-700 bg-slate-900 py-1 shadow-2xl z-50 text-xs"
                onMouseLeave={() => setActiveMenu(null)}
              >
                <button
                  onClick={() => {
                    onOpenDashboard();
                    setActiveMenu(null);
                  }}
                  className="flex w-full items-center gap-2 px-3 py-1.5 hover:bg-slate-800 text-amber-300 font-semibold"
                >
                  <LayoutDashboard className="h-4 w-4 text-amber-400" />
                  50 Demo Plans Library
                </button>
                <button
                  onClick={() => {
                    onOpenDashboard();
                    setActiveMenu(null);
                  }}
                  className="flex w-full items-center gap-2 px-3 py-1.5 hover:bg-slate-800"
                >
                  <LayoutDashboard className="h-4 w-4 text-cyan-400" />
                  Dashboard / My Drawings
                </button>
                <button
                  onClick={() => {
                    setProject(sampleProjects[0]);
                    setActiveMenu(null);
                  }}
                  className="flex w-full items-center gap-2 px-3 py-1.5 hover:bg-slate-800"
                >
                  <FolderOpen className="h-4 w-4 text-amber-400" />
                  New Project
                </button>
                <button
                  onClick={() => {
                    saveProject(project);
                    addLog(`Saved project "${project.name}" locally`, 'success');
                    setActiveMenu(null);
                  }}
                  className="flex w-full items-center gap-2 px-3 py-1.5 hover:bg-slate-800"
                >
                  <Save className="h-4 w-4 text-emerald-400" />
                  Save Project
                </button>
                <div className="my-1 border-t border-slate-800" />
                <button
                  onClick={() => {
                    fileInputRef.current?.click();
                    setActiveMenu(null);
                  }}
                  className="flex w-full items-center gap-2 px-3 py-1.5 hover:bg-slate-800"
                >
                  <Upload className="h-4 w-4 text-blue-400" />
                  Import DXF / SVG...
                </button>
                <button
                  onClick={() => {
                    handleExportDXF();
                    setActiveMenu(null);
                  }}
                  className="flex w-full items-center gap-2 px-3 py-1.5 hover:bg-slate-800"
                >
                  <Download className="h-4 w-4 text-purple-400" />
                  Export DXF (AutoCAD)
                </button>
                <button
                  onClick={() => {
                    handleExportSVG();
                    setActiveMenu(null);
                  }}
                  className="flex w-full items-center gap-2 px-3 py-1.5 hover:bg-slate-800"
                >
                  <FileCode className="h-4 w-4 text-orange-400" />
                  Export SVG Vector
                </button>
                <button
                  onClick={() => {
                    setModalOpen('print', true);
                    setActiveMenu(null);
                  }}
                  className="flex w-full items-center gap-2 px-3 py-1.5 hover:bg-slate-800"
                >
                  <Printer className="h-4 w-4 text-cyan-400" />
                  Print / PDF Sheet...
                </button>
                <button
                  onClick={() => {
                    handleExportJSON();
                    setActiveMenu(null);
                  }}
                  className="flex w-full items-center gap-2 px-3 py-1.5 hover:bg-slate-800"
                >
                  <Download className="h-4 w-4 text-slate-400" />
                  Save Backup Package
                </button>
              </div>
            )}
          </div>

          {/* Edit Menu */}
          <div className="relative">
            <button
              onClick={() => setActiveMenu(activeMenu === 'edit' ? null : 'edit')}
              className={`rounded px-2.5 py-1 transition ${
                activeMenu === 'edit' ? 'bg-slate-800 text-cyan-400' : 'hover:bg-slate-800'
              }`}
            >
              Edit
            </button>
            {activeMenu === 'edit' && (
              <div
                className="absolute left-0 top-full mt-1 w-48 rounded-md border border-slate-700 bg-slate-900 py-1 shadow-2xl z-50 text-xs"
                onMouseLeave={() => setActiveMenu(null)}
              >
                <button
                  onClick={() => {
                    undo();
                    setActiveMenu(null);
                  }}
                  disabled={!canUndo}
                  className="flex w-full items-center justify-between px-3 py-1.5 hover:bg-slate-800 disabled:opacity-40"
                >
                  <span>Undo</span>
                  <span className="text-[10px] text-slate-500 font-mono">Ctrl+Z</span>
                </button>
                <button
                  onClick={() => {
                    redo();
                    setActiveMenu(null);
                  }}
                  disabled={!canRedo}
                  className="flex w-full items-center justify-between px-3 py-1.5 hover:bg-slate-800 disabled:opacity-40"
                >
                  <span>Redo</span>
                  <span className="text-[10px] text-slate-500 font-mono">Ctrl+Y</span>
                </button>
                <div className="my-1 border-t border-slate-800" />
                <button
                  onClick={() => {
                    useCADStore.getState().selectAll();
                    setActiveMenu(null);
                  }}
                  className="flex w-full items-center justify-between px-3 py-1.5 hover:bg-slate-800"
                >
                  <span>Select All</span>
                  <span className="text-[10px] text-slate-500 font-mono">Ctrl+A</span>
                </button>
                <button
                  onClick={() => {
                    useCADStore.getState().deleteSelected();
                    setActiveMenu(null);
                  }}
                  className="flex w-full items-center justify-between px-3 py-1.5 text-rose-400 hover:bg-slate-800"
                >
                  <span>Delete Selected</span>
                  <span className="text-[10px] text-slate-500 font-mono">Del</span>
                </button>
              </div>
            )}
          </div>

          {/* View Menu */}
          <div className="relative">
            <button
              onClick={() => setActiveMenu(activeMenu === 'view' ? null : 'view')}
              className={`rounded px-2.5 py-1 transition ${
                activeMenu === 'view' ? 'bg-slate-800 text-cyan-400' : 'hover:bg-slate-800'
              }`}
            >
              View
            </button>
            {activeMenu === 'view' && (
              <div
                className="absolute left-0 top-full mt-1 w-48 rounded-md border border-slate-700 bg-slate-900 py-1 shadow-2xl z-50 text-xs"
                onMouseLeave={() => setActiveMenu(null)}
              >
                <button
                  onClick={() => {
                    zoomFit();
                    setActiveMenu(null);
                  }}
                  className="flex w-full items-center justify-between px-3 py-1.5 hover:bg-slate-800"
                >
                  <span>Zoom Extents (Fit)</span>
                  <span className="text-[10px] text-slate-500 font-mono">Z</span>
                </button>
                <button
                  onClick={() => {
                    zoomIn();
                    setActiveMenu(null);
                  }}
                  className="flex w-full items-center justify-between px-3 py-1.5 hover:bg-slate-800"
                >
                  <span>Zoom In</span>
                  <span className="text-[10px] text-slate-500 font-mono">+</span>
                </button>
                <button
                  onClick={() => {
                    zoomOut();
                    setActiveMenu(null);
                  }}
                  className="flex w-full items-center justify-between px-3 py-1.5 hover:bg-slate-800"
                >
                  <span>Zoom Out</span>
                  <span className="text-[10px] text-slate-500 font-mono">-</span>
                </button>
                <div className="my-1 border-t border-slate-800" />
                <button
                  onClick={() => {
                    toggleGrid();
                    setActiveMenu(null);
                  }}
                  className="flex w-full items-center justify-between px-3 py-1.5 hover:bg-slate-800"
                >
                  <span>Grid Visible</span>
                  <span className="text-cyan-400 font-mono">
                    {project.gridSettings.visible ? 'ON' : 'OFF'}
                  </span>
                </button>
                <button
                  onClick={() => {
                    setViewMode(viewMode === '3d' ? '2d' : '3d');
                    setActiveMenu(null);
                  }}
                  className="flex w-full items-center justify-between px-3 py-1.5 hover:bg-slate-800"
                >
                  <span>3D View Mode</span>
                  <span className="text-cyan-400 font-mono">{viewMode.toUpperCase()}</span>
                </button>
              </div>
            )}
          </div>

          {/* Layers Trigger */}
          <button
            onClick={() => setModalOpen('layers', true)}
            className="flex items-center gap-1 rounded px-2.5 py-1 hover:bg-slate-800 transition"
          >
            <Layers className="h-3.5 w-3.5 text-cyan-400" />
            Layers
          </button>

          {/* 50 Demo Plans Gallery Trigger */}
          <button
            onClick={onOpenDashboard}
            className="flex items-center gap-1.5 rounded bg-amber-500/15 border border-amber-500/30 px-2.5 py-1 text-amber-300 hover:bg-amber-500/25 transition font-semibold"
            title="Browse and open from the 50 Architectural Demo Plans Library"
          >
            <LayoutDashboard className="h-3.5 w-3.5 text-amber-400" />
            <span>Demo Plans (50)</span>
          </button>

          {/* Library Trigger */}
          <button
            onClick={() => setModalOpen('library', true)}
            className="flex items-center gap-1 rounded px-2.5 py-1 hover:bg-slate-800 transition"
          >
            <Box className="h-3.5 w-3.5 text-amber-400" />
            Block Catalog
          </button>

          {/* Units & Drafting Settings Trigger */}
          <button
            onClick={() => setModalOpen('settings', true)}
            className="flex items-center gap-1 rounded px-2.5 py-1 text-slate-300 hover:bg-slate-800 hover:text-cyan-400 transition"
            title="Drawing Units, Ortho, Polar & Object Snap Settings"
          >
            <Sliders className="h-3.5 w-3.5 text-emerald-400" />
            Drafting Settings
          </button>

          {/* AI CAD Assistant Trigger */}
          <button
            onClick={() => setModalOpen('ai', true)}
            className="flex items-center gap-1 rounded bg-gradient-to-r from-purple-900/60 to-cyan-900/60 border border-purple-500/30 px-2.5 py-1 text-purple-200 hover:bg-purple-800/40 transition shadow-sm"
          >
            <Sparkles className="h-3.5 w-3.5 text-purple-400 animate-pulse" />
            AI Copilot
          </button>
        </nav>
      </div>

      {/* Center: Quick Undo / Redo & 2D / 3D Switch */}
      <div className="flex items-center gap-2">
        <div className="flex items-center rounded-lg bg-slate-950 p-0.5 border border-slate-800">
          <button
            onClick={() => setViewMode('2d')}
            className={`rounded px-3 py-1 text-xs font-semibold transition ${
              viewMode === '2d' ? 'bg-cyan-600 text-white shadow-sm' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            2D CAD
          </button>
          <button
            onClick={() => setViewMode('3d')}
            className={`flex items-center gap-1 rounded px-3 py-1 text-xs font-semibold transition ${
              viewMode === '3d' ? 'bg-cyan-600 text-white shadow-sm' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Box className="h-3.5 w-3.5" />
            3D Model
          </button>
        </div>

        <div className="flex items-center gap-0.5 border-l border-slate-800 pl-2">
          <button
            onClick={undo}
            disabled={!canUndo}
            className="rounded p-1.5 text-slate-300 hover:bg-slate-800 disabled:opacity-30"
            title="Undo (Ctrl+Z)"
          >
            <Undo2 className="h-4 w-4" />
          </button>
          <button
            onClick={redo}
            disabled={!canRedo}
            className="rounded p-1.5 text-slate-300 hover:bg-slate-800 disabled:opacity-30"
            title="Redo (Ctrl+Y)"
          >
            <Redo2 className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Right: Print, Help, Settings & Theme */}
      <div className="flex items-center gap-2">
        <button
          onClick={() => setModalOpen('print', true)}
          className="hidden sm:flex items-center gap-1.5 rounded bg-slate-800 px-2.5 py-1 text-xs font-medium text-slate-200 hover:bg-slate-700 transition"
          title="Print / Export PDF Sheet"
        >
          <Printer className="h-3.5 w-3.5 text-cyan-400" />
          <span>Print / PDF</span>
        </button>

        <button
          onClick={() => setModalOpen('shortcuts', true)}
          className="hidden sm:block rounded p-1.5 text-slate-400 hover:bg-slate-800 hover:text-slate-200"
          title="Keyboard Shortcuts & Help"
        >
          <HelpCircle className="h-4 w-4" />
        </button>

        <button
          onClick={toggleTheme}
          className="rounded p-1.5 text-slate-400 hover:bg-slate-800 hover:text-slate-200"
          title="Toggle Dark / Light Theme"
        >
          {isDark ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4" />}
        </button>
      </div>

      {/* Mobile Slide-Over Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm transition-opacity"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative flex w-full max-w-xs flex-1 flex-col bg-slate-900 border-r border-slate-800 p-4 text-slate-100 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3 mb-3">
              <div className="flex items-center gap-2">
                <div className="flex h-7 w-7 items-center justify-center rounded-md bg-gradient-to-br from-cyan-500 to-blue-600 text-white font-bold">
                  <Compass className="h-4 w-4 animate-spin-slow" />
                </div>
                <div>
                  <div className="font-bold text-sm text-white">YASH STUDIO</div>
                  <div className="text-[10px] text-slate-400 font-mono">Mobile Workspace</div>
                </div>
              </div>
              <button
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto space-y-2 text-xs">
              <button
                onClick={() => {
                  onOpenDashboard();
                  setMobileMenuOpen(false);
                }}
                className="flex w-full items-center gap-2.5 rounded-lg bg-amber-500/20 border border-amber-500/30 p-2.5 text-amber-300 font-semibold hover:bg-amber-500/30"
              >
                <LayoutDashboard className="h-4 w-4 text-amber-400" />
                <span>50 Demo Plans Library</span>
              </button>

              <button
                onClick={() => {
                  setModalOpen('library', true);
                  setMobileMenuOpen(false);
                }}
                className="flex w-full items-center gap-2.5 rounded-lg bg-slate-800/80 p-2.5 text-slate-200 hover:bg-slate-800"
              >
                <Box className="h-4 w-4 text-amber-400" />
                <span>Block & Furniture Catalog</span>
              </button>

              <button
                onClick={() => {
                  setModalOpen('layers', true);
                  setMobileMenuOpen(false);
                }}
                className="flex w-full items-center gap-2.5 rounded-lg bg-slate-800/80 p-2.5 text-slate-200 hover:bg-slate-800"
              >
                <Layers className="h-4 w-4 text-cyan-400" />
                <span>Layers Manager</span>
              </button>

              <button
                onClick={() => {
                  setModalOpen('settings', true);
                  setMobileMenuOpen(false);
                }}
                className="flex w-full items-center gap-2.5 rounded-lg bg-slate-800/80 p-2.5 text-slate-200 hover:bg-slate-800"
              >
                <Sliders className="h-4 w-4 text-emerald-400" />
                <span>Drafting & Units Settings</span>
              </button>

              <button
                onClick={() => {
                  setModalOpen('print', true);
                  setMobileMenuOpen(false);
                }}
                className="flex w-full items-center gap-2.5 rounded-lg bg-slate-800/80 p-2.5 text-slate-200 hover:bg-slate-800"
              >
                <Printer className="h-4 w-4 text-cyan-400" />
                <span>Print & Export PDF</span>
              </button>

              <button
                onClick={() => {
                  setModalOpen('ai', true);
                  setMobileMenuOpen(false);
                }}
                className="flex w-full items-center gap-2.5 rounded-lg bg-gradient-to-r from-purple-900/60 to-cyan-900/60 border border-purple-500/30 p-2.5 text-purple-200 hover:bg-purple-800/40"
              >
                <Sparkles className="h-4 w-4 text-purple-400 animate-pulse" />
                <span>AI CAD Copilot</span>
              </button>

              <div className="my-2 border-t border-slate-800 pt-2 space-y-1">
                <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">Export & Storage</span>
                <button
                  onClick={() => {
                    handleExportDXF();
                    setMobileMenuOpen(false);
                  }}
                  className="flex w-full items-center gap-2 rounded p-2 text-slate-300 hover:bg-slate-800"
                >
                  <Download className="h-4 w-4 text-purple-400" />
                  <span>Export DXF (AutoCAD)</span>
                </button>
                <button
                  onClick={() => {
                    handleExportSVG();
                    setMobileMenuOpen(false);
                  }}
                  className="flex w-full items-center gap-2 rounded p-2 text-slate-300 hover:bg-slate-800"
                >
                  <FileCode className="h-4 w-4 text-orange-400" />
                  <span>Export SVG Vector</span>
                </button>
                <button
                  onClick={() => {
                    handleExportJSON();
                    setMobileMenuOpen(false);
                  }}
                  className="flex w-full items-center gap-2 rounded p-2 text-slate-300 hover:bg-slate-800"
                >
                  <Save className="h-4 w-4 text-emerald-400" />
                  <span>Save Backup Package</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </header>
  );
};
