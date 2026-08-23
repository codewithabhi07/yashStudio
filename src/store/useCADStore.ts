import { create } from 'zustand';
import {
  CADProject,
  CADEntity,
  CADLayer,
  ToolType,
  CADPoint,
  SnapPoint,
  ViewportState,
  ViewMode,
  CommandHistoryItem,
  UnitType,
} from '@/types/cad';
import { sampleProjects } from '@/lib/storage/sampleProjects';
import { saveProject } from '@/lib/storage/projectStore';
import {
  getEntitiesBoundingBox,
  parseCoordinateInput,
  formatUnit,
} from '@/lib/geometry/math2d';
import {
  moveEntity,
  copyEntities,
  rotateEntity,
  scaleEntity,
  mirrorEntity,
  offsetEntity,
  explodeEntity,
} from '@/lib/geometry/modify';
import { processAICADPrompt } from '@/lib/ai/cadAssistant';

export interface CADStoreState {
  // Current Project
  project: CADProject;
  viewMode: ViewMode;

  // Viewport
  viewport: ViewportState;

  // Tools & Drawing
  activeTool: ToolType;
  drawingPoints: CADPoint[];
  previewPoint: CADPoint | null;
  activeSnapPoint: SnapPoint | null;
  guideAngle: number | null;

  // Furniture placement buffer
  furnitureToPlace: {
    category: string;
    modelType: string;
    width: number;
    depth: number;
    height: number;
    label: string;
    iconType: string;
  } | null;

  // Selection
  selectedIds: string[];
  selectionBox: {
    start: CADPoint;
    current: CADPoint;
    type: 'window' | 'crossing';
  } | null;

  // Modify tool state
  modifyAction: 'move' | 'copy' | 'rotate' | 'scale' | 'mirror' | 'offset' | null;
  modifyBasePoint: CADPoint | null;

  // Command line & Logs
  commandInput: string;
  commandPrompt: string;
  commandHistory: string[];
  historyIndex: number;
  commandLogs: { id: string; text: string; type: 'cmd' | 'info' | 'error' | 'success' }[];

  // Undo / Redo
  historyStack: CommandHistoryItem[];
  historyPointer: number; // index of current state

  // Modals & UI panels
  layersModalOpen: boolean;
  libraryModalOpen: boolean;
  printModalOpen: boolean;
  aiModalOpen: boolean;
  shortcutsModalOpen: boolean;
  projectSettingsModalOpen: boolean;

  // Actions
  setProject: (project: CADProject) => void;
  updateProject: (fn: (prev: CADProject) => CADProject) => void;
  setViewMode: (mode: ViewMode) => void;
  setActiveTool: (tool: ToolType) => void;
  setViewport: (vp: Partial<ViewportState>) => void;
  zoomFit: (canvasW?: number, canvasH?: number) => void;
  zoomIn: () => void;
  zoomOut: () => void;

  // Selection Actions
  selectEntity: (id: string, multi?: boolean) => void;
  setSelectedIds: (ids: string[]) => void;
  selectAll: () => void;
  deselectAll: () => void;
  deleteSelected: () => void;

  // Entity Actions
  addEntity: (entity: CADEntity, pushUndo?: boolean) => void;
  addEntities: (entities: CADEntity[], pushUndo?: boolean) => void;
  updateEntity: (id: string, updates: Partial<CADEntity>, pushUndo?: boolean) => void;
  deleteEntity: (id: string, pushUndo?: boolean) => void;

  // Layer Actions
  setActiveLayerId: (id: string) => void;
  addLayer: (layer: CADLayer) => void;
  updateLayer: (id: string, updates: Partial<CADLayer>) => void;
  deleteLayer: (id: string) => void;
  toggleLayerVisibility: (id: string) => void;
  toggleLayerLock: (id: string) => void;

  // Drawing & Snap State
  setDrawingPoints: (pts: CADPoint[]) => void;
  addDrawingPoint: (pt: CADPoint) => void;
  setPreviewPoint: (pt: CADPoint | null) => void;
  setActiveSnapPoint: (snap: SnapPoint | null) => void;
  setGuideAngle: (angle: number | null) => void;
  setFurnitureToPlace: (fur: CADStoreState['furnitureToPlace']) => void;
  setSelectionBox: (box: CADStoreState['selectionBox']) => void;

  // Modify Actions
  setModifyAction: (action: CADStoreState['modifyAction'], basePoint?: CADPoint | null) => void;
  applyModifyOperation: (targetPoint: CADPoint) => void;
  moveSelectedEntities: (dx: number, dy: number) => void;
  scaleSelectedEntities: (factorX: number, factorY?: number) => void;

  // History Actions
  pushHistory: (description: string) => void;
  undo: () => void;
  redo: () => void;

  // Command Console Actions
  setCommandInput: (val: string) => void;
  setCommandPrompt: (val: string) => void;
  addLog: (text: string, type?: 'cmd' | 'info' | 'error' | 'success') => void;
  executeCommand: (cmd: string) => void;

  // Modals Actions
  setModalOpen: (
    modal: 'layers' | 'library' | 'print' | 'ai' | 'shortcuts' | 'settings',
    open: boolean
  ) => void;

  // Units & Settings
  setUnits: (units: UnitType) => void;
  toggleTheme: () => void;
  toggleOrtho: () => void;
  toggleGrid: () => void;
  toggleSnap: () => void;
}

export const useCADStore = create<CADStoreState>((set, get) => ({
  project: sampleProjects[0],
  viewMode: '2d',
  viewport: {
    panX: 5000,
    panY: 4000,
    zoom: 0.1,
    rotation: 0,
  },

  activeTool: 'select',
  drawingPoints: [],
  previewPoint: null,
  activeSnapPoint: null,
  guideAngle: null,
  furnitureToPlace: null,

  selectedIds: [],
  selectionBox: null,

  modifyAction: null,
  modifyBasePoint: null,

  commandInput: '',
  commandPrompt: 'Command: (Type a command or shortcut, e.g. L, REC, C, WALL, DIM, or @x,y)',
  commandHistory: [],
  historyIndex: -1,
  commandLogs: [
    {
      id: 'log_welcome',
      text: 'Yash Studio v2.4 initialized. Ready. Type HELP or click tools on the left.',
      type: 'info',
    },
  ],

  historyStack: [],
  historyPointer: -1,

  layersModalOpen: false,
  libraryModalOpen: false,
  printModalOpen: false,
  aiModalOpen: false,
  shortcutsModalOpen: false,
  projectSettingsModalOpen: false,

  setProject: (project) => {
    set({
      project,
      selectedIds: [],
      drawingPoints: [],
      previewPoint: null,
      historyStack: [],
      historyPointer: -1,
    });
    get().zoomFit();
    saveProject(project);
  },

  updateProject: (fn) => {
    const next = fn(get().project);
    set({ project: next });
    saveProject(next);
  },

  setViewMode: (viewMode) => set({ viewMode }),

  setActiveTool: (activeTool) => {
    set({
      activeTool,
      drawingPoints: [],
      previewPoint: null,
      modifyAction: null,
      modifyBasePoint: null,
      commandPrompt: `Tool: ${activeTool.toUpperCase()} — Click to start drawing or enter coordinates`,
    });
  },

  setViewport: (vp) =>
    set((state) => ({
      viewport: { ...state.viewport, ...vp },
    })),

  zoomFit: (canvasW = 1200, canvasH = 800) => {
    const { project } = get();
    const bbox = getEntitiesBoundingBox(project.entities);
    if (!bbox || bbox.width <= 0 || bbox.height <= 0) {
      set({
        viewport: { panX: 0, panY: 0, zoom: 0.2, rotation: 0 },
      });
      return;
    }

    const pad = 1.3;
    const zoomX = canvasW / (bbox.width * pad);
    const zoomY = canvasH / (bbox.height * pad);
    const fitZoom = Math.max(0.02, Math.min(2.0, Math.min(zoomX, zoomY)));

    set({
      viewport: {
        panX: bbox.centerX,
        panY: bbox.centerY,
        zoom: fitZoom,
        rotation: 0,
      },
    });
  },

  zoomIn: () => {
    set((state) => ({
      viewport: { ...state.viewport, zoom: Math.min(10, state.viewport.zoom * 1.25) },
    }));
  },

  zoomOut: () => {
    set((state) => ({
      viewport: { ...state.viewport, zoom: Math.max(0.01, state.viewport.zoom / 1.25) },
    }));
  },

  selectEntity: (id, multi = false) => {
    set((state) => {
      if (multi) {
        const exists = state.selectedIds.includes(id);
        const next = exists
          ? state.selectedIds.filter((item) => item !== id)
          : [...state.selectedIds, id];
        return { selectedIds: next };
      }
      return { selectedIds: [id] };
    });
  },

  setSelectedIds: (selectedIds) => set({ selectedIds }),

  selectAll: () => {
    const { project } = get();
    const ids = project.entities.filter((e) => !e.locked).map((e) => e.id);
    set({ selectedIds: ids });
  },

  deselectAll: () => set({ selectedIds: [] }),

  deleteSelected: () => {
    const { project, selectedIds } = get();
    if (selectedIds.length === 0) return;

    get().pushHistory(`Delete ${selectedIds.length} object(s)`);

    const remaining = project.entities.filter((e) => !selectedIds.includes(e.id));
    const nextProject = { ...project, entities: remaining };
    set({ project: nextProject, selectedIds: [] });
    saveProject(nextProject);
    get().addLog(`Deleted ${selectedIds.length} object(s)`, 'info');
  },

  addEntity: (entity, pushUndo = true) => {
    if (pushUndo) get().pushHistory(`Add ${entity.type}`);
    set((state) => {
      const nextEntities = [...state.project.entities, entity];
      const nextProject = { ...state.project, entities: nextEntities };
      saveProject(nextProject);
      return { project: nextProject };
    });
  },

  addEntities: (entities, pushUndo = true) => {
    if (pushUndo) get().pushHistory(`Add ${entities.length} object(s)`);
    set((state) => {
      const nextEntities = [...state.project.entities, ...entities];
      const nextProject = { ...state.project, entities: nextEntities };
      saveProject(nextProject);
      return { project: nextProject };
    });
  },

  updateEntity: (id, updates, pushUndo = true) => {
    if (pushUndo) get().pushHistory(`Modify object`);
    set((state) => {
      const nextEntities = state.project.entities.map((e) =>
        e.id === id ? ({ ...e, ...updates } as CADEntity) : e
      );
      const nextProject = { ...state.project, entities: nextEntities };
      saveProject(nextProject);
      return { project: nextProject };
    });
  },

  deleteEntity: (id, pushUndo = true) => {
    if (pushUndo) get().pushHistory(`Delete object`);
    set((state) => {
      const nextEntities = state.project.entities.filter((e) => e.id !== id);
      const nextSelected = state.selectedIds.filter((selId) => selId !== id);
      const nextProject = { ...state.project, entities: nextEntities };
      saveProject(nextProject);
      return { project: nextProject, selectedIds: nextSelected };
    });
  },

  setActiveLayerId: (activeLayerId) => {
    set((state) => {
      const nextProject = { ...state.project, activeLayerId };
      saveProject(nextProject);
      return { project: nextProject };
    });
  },

  addLayer: (layer) => {
    set((state) => {
      const nextLayers = [...state.project.layers, layer];
      const nextProject = { ...state.project, layers: nextLayers };
      saveProject(nextProject);
      return { project: nextProject };
    });
  },

  updateLayer: (id, updates) => {
    set((state) => {
      const nextLayers = state.project.layers.map((l) =>
        l.id === id ? { ...l, ...updates } : l
      );
      const nextProject = { ...state.project, layers: nextLayers };
      saveProject(nextProject);
      return { project: nextProject };
    });
  },

  deleteLayer: (id) => {
    set((state) => {
      if (state.project.layers.length <= 1) return state; // Keep at least one
      const nextLayers = state.project.layers.filter((l) => l.id !== id);
      const activeId =
        state.project.activeLayerId === id ? nextLayers[0].id : state.project.activeLayerId;
      const nextProject = { ...state.project, layers: nextLayers, activeLayerId: activeId };
      saveProject(nextProject);
      return { project: nextProject };
    });
  },

  toggleLayerVisibility: (id) => {
    set((state) => {
      const nextLayers = state.project.layers.map((l) =>
        l.id === id ? { ...l, visible: !l.visible } : l
      );
      const nextProject = { ...state.project, layers: nextLayers };
      saveProject(nextProject);
      return { project: nextProject };
    });
  },

  toggleLayerLock: (id) => {
    set((state) => {
      const nextLayers = state.project.layers.map((l) =>
        l.id === id ? { ...l, locked: !l.locked } : l
      );
      const nextProject = { ...state.project, layers: nextLayers };
      saveProject(nextProject);
      return { project: nextProject };
    });
  },

  setDrawingPoints: (drawingPoints) => set({ drawingPoints }),
  addDrawingPoint: (pt) =>
    set((state) => ({ drawingPoints: [...state.drawingPoints, pt] })),
  setPreviewPoint: (previewPoint) => set({ previewPoint }),
  setActiveSnapPoint: (activeSnapPoint) => set({ activeSnapPoint }),
  setGuideAngle: (guideAngle) => set({ guideAngle }),
  setFurnitureToPlace: (furnitureToPlace) => set({ furnitureToPlace }),
  setSelectionBox: (selectionBox) => set({ selectionBox }),

  setModifyAction: (modifyAction, basePoint = null) => {
    set({ modifyAction, modifyBasePoint: basePoint });
  },

  moveSelectedEntities: (dx, dy) => {
    const { project, selectedIds } = get();
    if (selectedIds.length === 0 || (dx === 0 && dy === 0)) return;
    const updated = project.entities.map((e) => {
      if (selectedIds.includes(e.id) && !e.locked) {
        return moveEntity(e, dx, dy);
      }
      return e;
    });
    set({ project: { ...project, entities: updated } });
  },

  scaleSelectedEntities: (factorX, factorY) => {
    const { project, selectedIds } = get();
    if (selectedIds.length === 0 || factorX <= 0) return;
    const fy = factorY !== undefined ? factorY : factorX;
    const selectedEntities = project.entities.filter((e) => selectedIds.includes(e.id));
    const bbox = getEntitiesBoundingBox(selectedEntities);
    if (!bbox) return;
    const center = {
      x: (bbox.minX + bbox.maxX) / 2,
      y: (bbox.minY + bbox.maxY) / 2,
    };
    const updated = project.entities.map((e) => {
      if (selectedIds.includes(e.id) && !e.locked) {
        return scaleEntity(e, center, factorX, fy);
      }
      return e;
    });
    set({ project: { ...project, entities: updated } });
  },

  applyModifyOperation: (targetPoint) => {
    const { modifyAction, modifyBasePoint, selectedIds, project } = get();
    if (!modifyAction || !modifyBasePoint || selectedIds.length === 0) return;

    const dx = targetPoint.x - modifyBasePoint.x;
    const dy = targetPoint.y - modifyBasePoint.y;

    const selectedEntities = project.entities.filter((e) => selectedIds.includes(e.id));
    const unselectedEntities = project.entities.filter((e) => !selectedIds.includes(e.id));

    get().pushHistory(`${modifyAction.toUpperCase()} ${selectedIds.length} object(s)`);

    let newEntities: CADEntity[] = [];

    switch (modifyAction) {
      case 'move':
        newEntities = [
          ...unselectedEntities,
          ...selectedEntities.map((e) => moveEntity(e, dx, dy)),
        ];
        break;

      case 'copy': {
        const copies = copyEntities(selectedEntities, dx, dy);
        newEntities = [...project.entities, ...copies];
        break;
      }

      case 'rotate': {
        const angle = (Math.atan2(dy, dx) * 180) / Math.PI;
        newEntities = [
          ...unselectedEntities,
          ...selectedEntities.map((e) => rotateEntity(e, modifyBasePoint, angle)),
        ];
        break;
      }

      case 'scale': {
        const dStart = Math.hypot(modifyBasePoint.x, modifyBasePoint.y) || 1;
        const dEnd = Math.hypot(targetPoint.x, targetPoint.y) || 1;
        const factor = Math.max(0.1, dEnd / dStart);
        newEntities = [
          ...unselectedEntities,
          ...selectedEntities.map((e) => scaleEntity(e, modifyBasePoint, factor, factor)),
        ];
        break;
      }

      case 'mirror':
        newEntities = [
          ...project.entities,
          ...selectedEntities.map((e) => mirrorEntity(e, modifyBasePoint, targetPoint)),
        ];
        break;

      default:
        return;
    }

    const nextProject = { ...project, entities: newEntities };
    set({
      project: nextProject,
      modifyAction: null,
      modifyBasePoint: null,
      activeTool: 'select',
    });
    saveProject(nextProject);
    get().addLog(`Applied ${modifyAction.toUpperCase()} transformation`, 'success');
  },

  pushHistory: (description) => {
    const { project, selectedIds, historyStack, historyPointer } = get();
    const clonedEntities = JSON.parse(JSON.stringify(project.entities));
    const clonedLayers = JSON.parse(JSON.stringify(project.layers));

    const item: CommandHistoryItem = {
      id: 'hist_' + Date.now(),
      type: 'state',
      description,
      timestamp: Date.now(),
      undoState: {
        entities: clonedEntities,
        layers: clonedLayers,
        selectedIds: [...selectedIds],
      },
      redoState: {
        entities: clonedEntities,
        layers: clonedLayers,
        selectedIds: [...selectedIds],
      },
    };

    // Slice any undone history ahead of pointer
    const truncated = historyStack.slice(0, historyPointer + 1);
    const newStack = [...truncated, item].slice(-50); // Keep last 50

    set({
      historyStack: newStack,
      historyPointer: newStack.length - 1,
    });
  },

  undo: () => {
    const { historyStack, historyPointer, project } = get();
    if (historyPointer < 0) {
      get().addLog('Nothing to undo', 'info');
      return;
    }

    const item = historyStack[historyPointer];
    const prevEntities = item.undoState.entities;
    const prevLayers = item.undoState.layers;

    const nextProject = {
      ...project,
      entities: prevEntities,
      layers: prevLayers,
    };

    set({
      project: nextProject,
      selectedIds: item.undoState.selectedIds,
      historyPointer: historyPointer - 1,
    });
    saveProject(nextProject);
    get().addLog(`Undo: ${item.description}`, 'info');
  },

  redo: () => {
    const { historyStack, historyPointer, project } = get();
    if (historyPointer >= historyStack.length - 1) {
      get().addLog('Nothing to redo', 'info');
      return;
    }

    const nextPointer = historyPointer + 1;
    const item = historyStack[nextPointer];

    const nextProject = {
      ...project,
      entities: item.redoState.entities,
      layers: item.redoState.layers,
    };

    set({
      project: nextProject,
      selectedIds: item.redoState.selectedIds,
      historyPointer: nextPointer,
    });
    saveProject(nextProject);
    get().addLog(`Redo: ${item.description}`, 'info');
  },

  setCommandInput: (commandInput) => set({ commandInput }),
  setCommandPrompt: (commandPrompt) => set({ commandPrompt }),

  addLog: (text, type = 'info') => {
    set((state) => ({
      commandLogs: [
        ...state.commandLogs.slice(-100),
        { id: 'log_' + Date.now() + Math.random(), text, type },
      ],
    }));
  },

  executeCommand: (cmdRaw) => {
    const cmd = cmdRaw.trim();
    if (!cmd) return;

    const { project, activeTool, drawingPoints } = get();
    get().addLog(`> ${cmd}`, 'cmd');

    // Add to history
    set((state) => ({
      commandHistory: [...state.commandHistory, cmd],
      historyIndex: -1,
      commandInput: '',
    }));

    // Dynamic Coordinate Input while in drawing mode
    if (drawingPoints.length > 0 && (cmd.startsWith('@') || cmd.includes(',') || cmd.includes('<') || !isNaN(Number(cmd)))) {
      const lastPt = drawingPoints[drawingPoints.length - 1];
      const parsed = parseCoordinateInput(cmd, lastPt);
      if (parsed) {
        get().addDrawingPoint(parsed.point);
        get().addLog(`Specified point: (${parsed.point.x.toFixed(1)}, ${parsed.point.y.toFixed(1)})`, 'info');
        return;
      }
    }

    const upper = cmd.toUpperCase();

    // Command Dispatch
    switch (upper) {
      case 'L':
      case 'LINE':
        get().setActiveTool('line');
        break;

      case 'PL':
      case 'PLINE':
      case 'POLYLINE':
        get().setActiveTool('polyline');
        break;

      case 'REC':
      case 'RECT':
      case 'RECTANGLE':
        get().setActiveTool('rectangle');
        break;

      case 'C':
      case 'CIRCLE':
        get().setActiveTool('circle');
        break;

      case 'A':
      case 'ARC':
        get().setActiveTool('arc');
        break;

      case 'WALL':
        get().setActiveTool('wall');
        break;

      case 'DOOR':
        get().setActiveTool('door');
        break;

      case 'WIN':
      case 'WINDOW':
        get().setActiveTool('window');
        break;

      case 'ROOM':
        get().setActiveTool('room');
        break;

      case 'DIM':
      case 'DIMENSION':
        get().setActiveTool('dimension');
        break;

      case 'DIST':
      case 'DISTANCE':
      case 'MEASURE':
        get().setActiveTool('measure-distance');
        break;

      case 'AREA':
        get().setActiveTool('measure-area');
        break;

      case 'M':
      case 'MOVE':
        get().setModifyAction('move');
        get().setActiveTool('move');
        break;

      case 'CO':
      case 'CP':
      case 'COPY':
        get().setModifyAction('copy');
        get().setActiveTool('copy');
        break;

      case 'RO':
      case 'ROTATE':
        get().setModifyAction('rotate');
        get().setActiveTool('rotate');
        break;

      case 'SC':
      case 'SCALE':
        get().setModifyAction('scale');
        get().setActiveTool('scale');
        break;

      case 'MI':
      case 'MIRROR':
        get().setModifyAction('mirror');
        get().setActiveTool('mirror');
        break;

      case 'O':
      case 'OFFSET':
        get().setModifyAction('offset');
        get().setActiveTool('offset');
        break;

      case 'X':
      case 'EXPLODE': {
        const sel = get().selectedIds;
        if (sel.length === 0) {
          get().addLog('Select objects to explode first', 'error');
          return;
        }
        const ents = project.entities.filter((e) => sel.includes(e.id));
        const exploded: CADEntity[] = [];
        for (const e of ents) {
          exploded.push(...explodeEntity(e));
        }
        const remaining = project.entities.filter((e) => !sel.includes(e.id));
        get().pushHistory('Explode objects');
        const nextPrj = { ...project, entities: [...remaining, ...exploded] };
        set({ project: nextPrj, selectedIds: [] });
        saveProject(nextPrj);
        get().addLog(`Exploded ${ents.length} object(s) into ${exploded.length} line segments`, 'success');
        break;
      }

      case 'DEL':
      case 'DELETE':
      case 'ERASE':
        get().deleteSelected();
        break;

      case 'U':
      case 'UNDO':
        get().undo();
        break;

      case 'REDO':
        get().redo();
        break;

      case 'Z':
      case 'ZOOM':
      case 'ZOOMFIT':
      case 'ZOOM ALL':
        get().zoomFit();
        get().addLog('Zoom to extents / fit', 'info');
        break;

      case 'PAN':
        get().setActiveTool('pan');
        break;

      case '3D':
        get().setViewMode(get().viewMode === '3d' ? '2d' : '3d');
        break;

      case 'AI':
        get().setModalOpen('ai', true);
        break;

      case 'PRINT':
      case 'PLOT':
        get().setModalOpen('print', true);
        break;

      case 'LAYER':
      case 'LAYERS':
        get().setModalOpen('layers', true);
        break;

      case 'LIB':
      case 'BLOCKS':
      case 'LIBRARY':
        get().setModalOpen('library', true);
        break;

      case 'HELP':
      case '?':
        get().setModalOpen('shortcuts', true);
        break;

      default: {
        // Test natural language AI query if not an exact CAD command
        if (cmd.length > 4 && cmd.includes(' ')) {
          const res = processAICADPrompt(cmd, project);
          get().addLog(res.message, 'info');
          if (res.createdEntities && res.createdEntities.length > 0) {
            get().addEntities(res.createdEntities);
          }
        } else {
          get().addLog(`Unknown command "${cmd}". Type HELP for available commands.`, 'error');
        }
        break;
      }
    }
  },

  setModalOpen: (modal, open) => {
    switch (modal) {
      case 'layers':
        set({ layersModalOpen: open });
        break;
      case 'library':
        set({ libraryModalOpen: open });
        break;
      case 'print':
        set({ printModalOpen: open });
        break;
      case 'ai':
        set({ aiModalOpen: open });
        break;
      case 'shortcuts':
        set({ shortcutsModalOpen: open });
        break;
      case 'settings':
        set({ projectSettingsModalOpen: open });
        break;
    }
  },

  setUnits: (units) => {
    set((state) => {
      const nextSettings = { ...state.project.settings, units };
      const nextProject = { ...state.project, settings: nextSettings };
      saveProject(nextProject);
      return { project: nextProject };
    });
  },

  toggleTheme: () => {
    set((state) => {
      const nextTheme: 'dark' | 'light' = state.project.settings.theme === 'dark' ? 'light' : 'dark';
      const bg = nextTheme === 'dark' ? '#121316' : '#f8fafc';
      const nextSettings = {
        ...state.project.settings,
        theme: nextTheme,
        backgroundColor: bg,
      };
      const nextProject = { ...state.project, settings: nextSettings };
      saveProject(nextProject);
      return { project: nextProject };
    });
  },

  toggleOrtho: () => {
    set((state) => {
      const nextSnap = {
        ...state.project.snapSettings,
        orthoMode: !state.project.snapSettings.orthoMode,
      };
      const nextProject = { ...state.project, snapSettings: nextSnap };
      saveProject(nextProject);
      return { project: nextProject };
    });
  },

  toggleGrid: () => {
    set((state) => {
      const nextGrid = {
        ...state.project.gridSettings,
        visible: !state.project.gridSettings.visible,
      };
      const nextProject = { ...state.project, gridSettings: nextGrid };
      saveProject(nextProject);
      return { project: nextProject };
    });
  },

  toggleSnap: () => {
    set((state) => {
      const nextSnap = {
        ...state.project.snapSettings,
        enabled: !state.project.snapSettings.enabled,
      };
      const nextProject = { ...state.project, snapSettings: nextSnap };
      saveProject(nextProject);
      return { project: nextProject };
    });
  },
}));
