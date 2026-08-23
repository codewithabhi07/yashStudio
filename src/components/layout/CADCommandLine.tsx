'use client';

import React, { useState, useRef, useEffect } from 'react';
import { useCADStore } from '@/store/useCADStore';
import { Terminal, ChevronUp, ChevronDown, Trash2, CornerDownLeft } from 'lucide-react';

const COMMON_COMMANDS = [
  { cmd: 'LINE', alias: 'L', desc: 'Draw straight line segments' },
  { cmd: 'POLYLINE', alias: 'PL', desc: 'Draw 2D polyline' },
  { cmd: 'RECTANGLE', alias: 'REC', desc: 'Draw rectangular box' },
  { cmd: 'CIRCLE', alias: 'C', desc: 'Draw circle with center and radius' },
  { cmd: 'ARC', alias: 'A', desc: 'Draw 3-point arc' },
  { cmd: 'WALL', alias: 'WALL', desc: 'Draw parametric architectural wall' },
  { cmd: 'DOOR', alias: 'DOOR', desc: 'Insert architectural swing/sliding door' },
  { cmd: 'WINDOW', alias: 'WIN', desc: 'Insert architectural window' },
  { cmd: 'ROOM', alias: 'ROOM', desc: 'Create room boundary & calculate area' },
  { cmd: 'DIMENSION', alias: 'DIM', desc: 'Create aligned or linear dimension' },
  { cmd: 'DISTANCE', alias: 'DIST', desc: 'Measure distance between points' },
  { cmd: 'AREA', alias: 'AREA', desc: 'Calculate floor and polygon area' },
  { cmd: 'MOVE', alias: 'M', desc: 'Displace objects at specified distance' },
  { cmd: 'COPY', alias: 'CO', desc: 'Duplicate objects' },
  { cmd: 'ROTATE', alias: 'RO', desc: 'Rotate objects around base point' },
  { cmd: 'SCALE', alias: 'SC', desc: 'Enlarge or reduce objects' },
  { cmd: 'MIRROR', alias: 'MI', desc: 'Create mirrored copy of objects' },
  { cmd: 'OFFSET', alias: 'O', desc: 'Create concentric circles or parallel lines' },
  { cmd: 'EXPLODE', alias: 'X', desc: 'Break compound object into simple lines' },
  { cmd: 'DELETE', alias: 'DEL', desc: 'Erase selected objects' },
  { cmd: 'UNDO', alias: 'U', desc: 'Reverse the most recent action' },
  { cmd: 'REDO', alias: 'REDO', desc: 'Reapply undone action' },
  { cmd: 'ZOOM', alias: 'Z', desc: 'Zoom extents to fit drawing' },
  { cmd: 'PAN', alias: 'PAN', desc: 'Pan canvas workspace' },
  { cmd: '3D', alias: '3D', desc: 'Toggle 3D visual model' },
  { cmd: 'AI', alias: 'AI', desc: 'Open AI CAD Assistant copilot' },
  { cmd: 'PRINT', alias: 'PLOT', desc: 'Generate PDF engineering sheet' },
];

export const CADCommandLine: React.FC = () => {
  const {
    commandInput,
    commandPrompt,
    commandLogs,
    commandHistory,
    setCommandInput,
    executeCommand,
  } = useCADStore();

  const [expanded, setExpanded] = useState(false);
  const [historyIndex, setHistoryIndex] = useState(-1);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const logEndRef = useRef<HTMLDivElement | null>(null);

  // Auto-scroll command logs to bottom
  useEffect(() => {
    logEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [commandLogs]);

  // Autocomplete matching
  const suggestions = commandInput.trim()
    ? COMMON_COMMANDS.filter(
        (c) =>
          c.cmd.startsWith(commandInput.toUpperCase()) ||
          c.alias.startsWith(commandInput.toUpperCase())
      ).slice(0, 5)
    : [];

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      executeCommand(commandInput);
      setHistoryIndex(-1);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (commandHistory.length > 0) {
        const nextIdx =
          historyIndex === -1
            ? commandHistory.length - 1
            : Math.max(0, historyIndex - 1);
        setHistoryIndex(nextIdx);
        setCommandInput(commandHistory[nextIdx]);
      }
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (historyIndex >= 0) {
        const nextIdx = historyIndex + 1;
        if (nextIdx < commandHistory.length) {
          setHistoryIndex(nextIdx);
          setCommandInput(commandHistory[nextIdx]);
        } else {
          setHistoryIndex(-1);
          setCommandInput('');
        }
      }
    } else if (e.key === 'Escape') {
      setCommandInput('');
      useCADStore.getState().setActiveTool('select');
    } else if (e.key === 'Tab' && suggestions.length > 0) {
      e.preventDefault();
      setCommandInput(suggestions[0].cmd);
    }
  };

  return (
    <div className="flex flex-col border-t border-slate-800 bg-slate-950 font-mono text-xs text-slate-200 select-none z-10 shadow-lg">
      {/* Expandable Log History Tray */}
      {expanded && (
        <div className="max-h-40 overflow-y-auto p-2.5 space-y-1 bg-slate-950/95 border-b border-slate-800 text-[11px]">
          {commandLogs.map((log) => (
            <div
              key={log.id}
              className={`leading-relaxed ${
                log.type === 'cmd'
                  ? 'text-cyan-400 font-semibold'
                  : log.type === 'error'
                  ? 'text-rose-400'
                  : log.type === 'success'
                  ? 'text-emerald-400'
                  : 'text-slate-400'
              }`}
            >
              {log.text}
            </div>
          ))}
          <div ref={logEndRef} />
        </div>
      )}

      {/* Autocomplete Suggestions Popup */}
      {suggestions.length > 0 && (
        <div className="absolute bottom-12 left-16 bg-slate-900 border border-slate-700 rounded-md shadow-2xl p-1 z-50 text-xs w-64">
          <div className="px-2 py-0.5 text-[10px] text-slate-500 font-semibold uppercase">
            Suggested Commands (Press Tab)
          </div>
          {suggestions.map((s, idx) => (
            <div
              key={s.cmd}
              onClick={() => {
                setCommandInput(s.cmd);
                inputRef.current?.focus();
              }}
              className={`flex items-center justify-between px-2 py-1 rounded cursor-pointer ${
                idx === 0 ? 'bg-cyan-950 text-cyan-300' : 'hover:bg-slate-800 text-slate-300'
              }`}
            >
              <div className="flex items-center gap-1.5">
                <span className="font-bold">{s.cmd}</span>
                <span className="text-[10px] text-slate-500 font-normal">({s.alias})</span>
              </div>
              <span className="text-[10px] text-slate-400">{s.desc}</span>
            </div>
          ))}
        </div>
      )}

      {/* Main Command Input Bar */}
      <div className="flex h-9 items-center gap-2 px-3 bg-slate-900/90">
        <div className="flex items-center gap-1.5 text-cyan-400 font-semibold">
          <Terminal className="h-4 w-4" />
          <span className="text-slate-400">Command:</span>
        </div>

        <input
          ref={inputRef}
          type="text"
          value={commandInput}
          onChange={(e) => setCommandInput(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={commandPrompt}
          className="flex-1 bg-transparent text-slate-100 placeholder-slate-500 outline-none text-xs"
        />

        <button
          onClick={() => executeCommand(commandInput)}
          className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-cyan-400"
          title="Execute Command"
        >
          <CornerDownLeft className="h-3.5 w-3.5" />
        </button>

        <button
          onClick={() => setExpanded(!expanded)}
          className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-slate-200"
          title={expanded ? 'Collapse Log' : 'Expand Log'}
        >
          {expanded ? <ChevronDown className="h-4 w-4" /> : <ChevronUp className="h-4 w-4" />}
        </button>
      </div>
    </div>
  );
};
