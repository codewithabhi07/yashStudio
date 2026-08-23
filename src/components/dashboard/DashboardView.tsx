'use client';

import React, { useState, useRef } from 'react';
import { useCADStore } from '@/store/useCADStore';
import { CADProject } from '@/types/cad';
import { sampleProjects } from '@/lib/storage/sampleProjects';
import { getAllProjects, saveProject, deleteProject } from '@/lib/storage/projectStore';
import { parseDXF } from '@/lib/io/dxf';
import { parseSVG } from '@/lib/io/svg';
import {
  Compass,
  Plus,
  FolderOpen,
  Upload,
  LayoutTemplate,
  Building2,
  Briefcase,
  Layers,
  Sparkles,
  Search,
  Trash2,
  Copy,
  ArrowRight,
  Clock,
  CheckCircle2,
  Home,
  Utensils,
  Hotel,
  Factory,
  SlidersHorizontal,
} from 'lucide-react';

interface DashboardViewProps {
  onOpenEditor: () => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({ onOpenEditor }) => {
  const { setProject, addLog } = useCADStore();
  const [projects, setProjects] = useState<CADProject[]>(getAllProjects());
  const [searchQuery, setSearchQuery] = useState('');
  const [templateSearch, setTemplateSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleOpenProject = (p: CADProject) => {
    setProject(p);
    onOpenEditor();
  };

  const handleCreateNew = (template?: CADProject) => {
    const base = template || sampleProjects[0];
    const newProj: CADProject = {
      ...JSON.parse(JSON.stringify(base)),
      id: 'proj_' + Math.random().toString(36).substring(2, 9),
      name: template ? `${template.name} (Copy)` : 'Untitled CAD Drawing',
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
    saveProject(newProj);
    setProjects(getAllProjects());
    setProject(newProj);
    onOpenEditor();
    addLog(`Created new project "${newProj.name}"`, 'success');
  };

  const handleDeleteProject = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    deleteProject(id);
    setProjects(getAllProjects());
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
          const { entities, layers } = parseDXF(content);
          const newProj: CADProject = {
            ...sampleProjects[0],
            id: 'proj_' + Math.random().toString(36).substring(2, 9),
            name: file.name.replace(/\.dxf$/i, ''),
            entities,
            layers: layers.length > 0 ? layers : sampleProjects[0].layers,
            createdAt: Date.now(),
            updatedAt: Date.now(),
          };
          saveProject(newProj);
          setProjects(getAllProjects());
          setProject(newProj);
          onOpenEditor();
          addLog(`Imported ${file.name}`, 'success');
        } catch (err) {
          addLog(`Failed to parse DXF: ${err}`, 'error');
        }
      } else if (fname.endsWith('.svg')) {
        try {
          const { entities } = parseSVG(content);
          const newProj: CADProject = {
            ...sampleProjects[0],
            id: 'proj_' + Math.random().toString(36).substring(2, 9),
            name: file.name.replace(/\.svg$/i, ''),
            entities,
            createdAt: Date.now(),
            updatedAt: Date.now(),
          };
          saveProject(newProj);
          setProjects(getAllProjects());
          setProject(newProj);
          onOpenEditor();
          addLog(`Imported ${file.name}`, 'success');
        } catch (err) {
          addLog(`Failed to parse SVG: ${err}`, 'error');
        }
      }
    };

    reader.readAsText(file);
  };

  const filteredProjects = projects.filter((p) =>
    p.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const templateCategories = [
    { id: 'all', label: 'All 50 Demo Plans', icon: LayoutTemplate, count: sampleProjects.length },
    { id: 'residential', label: 'Apartments (10)', icon: Home, count: sampleProjects.filter(p => (p.description || '').includes('RESIDENTIAL')).length },
    { id: 'villa', label: 'Villas & Houses (10)', icon: Building2, count: sampleProjects.filter(p => (p.description || '').includes('VILLA')).length },
    { id: 'office', label: 'Offices (8)', icon: Briefcase, count: sampleProjects.filter(p => (p.description || '').includes('OFFICE')).length },
    { id: 'commercial', label: 'Commercial & Retail (8)', icon: Utensils, count: sampleProjects.filter(p => (p.description || '').includes('COMMERCIAL')).length },
    { id: 'hospitality', label: 'Hospitality & Suites (7)', icon: Hotel, count: sampleProjects.filter(p => (p.description || '').includes('HOSPITALITY')).length },
    { id: 'industrial', label: 'Industrial Facilities (7)', icon: Factory, count: sampleProjects.filter(p => (p.description || '').includes('INDUSTRIAL')).length },
  ];

  const filteredTemplates = sampleProjects.filter((tmpl) => {
    const desc = (tmpl.description || '').toLowerCase();
    const matchCategory =
      selectedCategory === 'all' ||
      desc.includes(`category: ${selectedCategory}`);
    const matchSearch =
      tmpl.name.toLowerCase().includes(templateSearch.toLowerCase()) ||
      desc.includes(templateSearch.toLowerCase());
    return matchCategory && matchSearch;
  });

  return (
    <div className="flex h-screen w-full flex-col bg-slate-950 text-slate-100 overflow-y-auto select-none">
      {/* Hidden file input */}
      <input
        ref={fileInputRef}
        type="file"
        accept=".dxf,.svg"
        onChange={handleFileUpload}
        className="hidden"
      />

      {/* Header */}
      <header className="sticky top-0 z-20 flex h-14 items-center justify-between border-b border-slate-800/80 bg-slate-950/90 px-8 backdrop-blur-md">
        <div className="flex items-center gap-3">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-cyan-500 to-blue-600 shadow-md shadow-cyan-500/20">
            <Compass className="h-5 w-5 text-slate-950 stroke-[2.5]" />
          </div>
          <div>
            <span className="font-black text-sm tracking-wider bg-gradient-to-r from-cyan-400 via-sky-300 to-amber-300 bg-clip-text text-transparent">
              YASH STUDIO PRO
            </span>
            <span className="ml-2 rounded-full bg-cyan-950/80 border border-cyan-500/30 px-2 py-0.5 font-mono text-[10px] text-cyan-400 font-bold">
              v2.4
            </span>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => handleCreateNew()}
            className="flex items-center gap-2 rounded-lg bg-gradient-to-r from-cyan-500 to-blue-600 px-4 py-1.5 font-semibold text-xs text-slate-950 shadow-lg shadow-cyan-500/20 hover:brightness-110 active:scale-95 transition"
          >
            <Plus className="h-4 w-4 stroke-[3]" />
            New Blank Drawing
          </button>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 sm:px-8 py-6 sm:py-8 space-y-8 sm:space-y-10">
        {/* Quick Launch Action Cards */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div
            onClick={() => handleCreateNew()}
            className="group flex flex-col justify-between rounded-xl border border-slate-800 bg-gradient-to-b from-slate-900 to-slate-950 p-5 hover:border-cyan-500/60 transition cursor-pointer shadow-lg hover:shadow-cyan-500/10"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-cyan-500/10 text-cyan-400 group-hover:bg-cyan-500 group-hover:text-slate-950 transition">
              <Building2 className="h-5 w-5" />
            </div>
            <div className="mt-4">
              <h3 className="font-bold text-sm text-slate-100 group-hover:text-cyan-400 transition">
                Create Floor Plan
              </h3>
              <p className="text-[11px] text-slate-400 mt-1">
                2D architectural layouts with direct AutoCAD-style length/width editing & 3D models
              </p>
            </div>
          </div>

          <div
            onClick={() => handleCreateNew(sampleProjects[3])}
            className="group flex flex-col justify-between rounded-xl border border-slate-800 bg-gradient-to-b from-slate-900 to-slate-950 p-5 hover:border-blue-500/60 transition cursor-pointer shadow-lg hover:shadow-blue-500/10"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-500/10 text-blue-400 group-hover:bg-blue-500 group-hover:text-slate-950 transition">
              <Briefcase className="h-5 w-5" />
            </div>
            <div className="mt-4">
              <h3 className="font-bold text-sm text-slate-100 group-hover:text-blue-400 transition">
                3 BHK Family Suite
              </h3>
              <p className="text-[11px] text-slate-400 mt-1">
                Grand living, dining, master bedroom, kitchen & bathrooms
              </p>
            </div>
          </div>

          <div
            onClick={() => handleCreateNew(sampleProjects[4])}
            className="group flex flex-col justify-between rounded-xl border border-slate-800 bg-gradient-to-b from-slate-900 to-slate-950 p-5 hover:border-amber-500/60 transition cursor-pointer shadow-lg hover:shadow-amber-500/10"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-amber-500/10 text-amber-400 group-hover:bg-amber-500 group-hover:text-slate-950 transition">
              <LayoutTemplate className="h-5 w-5" />
            </div>
            <div className="mt-4">
              <h3 className="font-bold text-sm text-slate-100 group-hover:text-amber-400 transition">
                Luxury Villa & Pool
              </h3>
              <p className="text-[11px] text-slate-400 mt-1">
                Double-fronted estate with jacuzzi, kitchen island, and garage
              </p>
            </div>
          </div>

          <div
            onClick={() => fileInputRef.current?.click()}
            className="group flex flex-col justify-between rounded-xl border border-slate-800 bg-gradient-to-b from-slate-900 to-slate-950 p-5 hover:border-purple-500/60 transition cursor-pointer shadow-lg hover:shadow-purple-500/10"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-purple-500/10 text-purple-400 group-hover:bg-purple-500 group-hover:text-slate-950 transition">
              <Upload className="h-5 w-5" />
            </div>
            <div className="mt-4">
              <h3 className="font-bold text-sm text-slate-100 group-hover:text-purple-400 transition">
                Import CAD / DXF
              </h3>
              <p className="text-[11px] text-slate-400 mt-1">
                Open AutoCAD DXF or SVG floor plans directly into Yash Studio
              </p>
            </div>
          </div>
        </section>

        {/* 50 Architectural Demo Plans Library */}
        <section className="space-y-4 rounded-2xl border border-slate-800 bg-slate-900/40 p-6">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between border-b border-slate-800/80 pb-5">
            <div>
              <div className="flex items-center gap-2">
                <LayoutTemplate className="h-5 w-5 text-amber-400" />
                <h2 className="font-bold text-lg text-slate-100">50 Architectural Demo Plans Library</h2>
                <span className="rounded-full bg-amber-500/20 border border-amber-500/40 px-2.5 py-0.5 text-xs font-bold text-amber-300">
                  50 Ready Plans
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-1">
                Explore, measure, and open complete furnished 2D and 3D architectural floor plans
              </p>
            </div>

            <div className="relative">
              <Search className="h-4 w-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                placeholder="Search 50 demo plans..."
                value={templateSearch}
                onChange={(e) => setTemplateSearch(e.target.value)}
                className="rounded-lg border border-slate-700 bg-slate-900 pl-9 pr-4 py-2 text-xs text-slate-100 placeholder-slate-400 outline-none w-72 focus:border-cyan-500"
              />
            </div>
          </div>

          {/* Category Tabs */}
          <div className="flex items-center gap-2 overflow-x-auto pb-2">
            {templateCategories.map((cat) => {
              const Icon = cat.icon;
              const isSelected = selectedCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  onClick={() => setSelectedCategory(cat.id)}
                  className={`flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-medium whitespace-nowrap transition ${
                    isSelected
                      ? 'bg-cyan-500/20 text-cyan-300 font-bold border border-cyan-500/60 shadow-md shadow-cyan-500/10'
                      : 'bg-slate-900 border border-slate-800 text-slate-400 hover:bg-slate-800 hover:text-slate-200'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{cat.label}</span>
                </button>
              );
            })}
          </div>

          {/* Templates Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 max-h-[560px] overflow-y-auto pr-1">
            {filteredTemplates.map((tmpl) => (
              <div
                key={tmpl.id}
                onClick={() => handleCreateNew(tmpl)}
                className="group flex flex-col justify-between rounded-xl border border-slate-800 bg-slate-900/80 p-4 hover:border-cyan-500/60 hover:bg-slate-900 cursor-pointer transition shadow-md"
              >
                <div>
                  <div className="flex items-start justify-between">
                    <span className="font-bold text-sm text-slate-100 group-hover:text-cyan-400 transition">
                      {tmpl.name}
                    </span>
                    <span className="rounded bg-slate-800 px-2 py-0.5 font-mono text-[10px] text-cyan-400 uppercase font-bold">
                      2D + 3D
                    </span>
                  </div>

                  <p className="text-xs text-slate-400 mt-2 line-clamp-2 leading-relaxed">
                    {tmpl.description}
                  </p>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-slate-800/80 pt-3 text-[11px] text-slate-400">
                  <span className="font-mono text-amber-300 font-medium">
                    {tmpl.entities.length} CAD Elements
                  </span>
                  <span className="flex items-center gap-1 text-cyan-400 font-bold group-hover:translate-x-1 transition">
                    Open Plan <ArrowRight className="h-3.5 w-3.5" />
                  </span>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* My Saved CAD Projects */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-bold text-base text-slate-100">My Saved Drawings</h2>
              <p className="text-xs text-slate-400">Local drawings saved in your browser</p>
            </div>

            <div className="relative">
              <Search className="h-4 w-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                placeholder="Search saved projects..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="rounded-lg border border-slate-800 bg-slate-900 pl-9 pr-3 py-1.5 text-xs text-slate-200 placeholder-slate-500 outline-none w-64 focus:border-cyan-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            {filteredProjects.map((p) => (
              <div
                key={p.id}
                onClick={() => handleOpenProject(p)}
                className="group flex flex-col justify-between rounded-xl border border-slate-800 bg-slate-900/80 p-4 hover:border-cyan-500/60 hover:bg-slate-900 cursor-pointer transition shadow-md"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <h3 className="font-bold text-sm text-slate-100 group-hover:text-cyan-400 transition">
                      {p.name}
                    </h3>
                    <div className="flex items-center gap-1 text-slate-500">
                      <button
                        onClick={(e) => handleDeleteProject(e, p.id)}
                        className="rounded p-1 hover:bg-red-500/20 hover:text-red-400 transition"
                        title="Delete project"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  <p className="text-xs text-slate-400 mt-1 line-clamp-1">
                    {p.description || 'Custom CAD design layout'}
                  </p>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-slate-800/60 pt-3 text-[11px] text-slate-400">
                  <span className="flex items-center gap-1">
                    <Clock className="h-3 w-3" />
                    {new Date(p.updatedAt).toLocaleDateString()}
                  </span>
                  <span className="font-mono text-cyan-400">{p.entities.length} elements</span>
                </div>
              </div>
            ))}

            {filteredProjects.length === 0 && (
              <div className="col-span-2 flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-800 py-12 text-slate-500">
                <FolderOpen className="h-8 w-8 mb-2" />
                <p className="text-sm">No saved projects found. Create or open one from the 50 templates above!</p>
              </div>
            )}
          </div>
        </section>
      </main>
    </div>
  );
};
