export type UnitType = 'mm' | 'cm' | 'm' | 'in' | 'ft';

export interface CADPoint {
  x: number;
  y: number;
}

export interface CADVector {
  x: number;
  y: number;
}

export interface BoundingBox {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
  width: number;
  height: number;
  centerX: number;
  centerY: number;
}

export type LineType = 'solid' | 'dashed' | 'dotted' | 'dashdot';

export interface CADLayer {
  id: string;
  name: string;
  color: string;
  visible: boolean;
  locked: boolean;
  lineType: LineType;
  lineWidth: number;
  opacity: number;
  isDefault?: boolean;
}

export type CADEntityType =
  | 'line'
  | 'polyline'
  | 'rectangle'
  | 'circle'
  | 'arc'
  | 'ellipse'
  | 'polygon'
  | 'spline'
  | 'point'
  | 'text'
  | 'dimension'
  | 'leader'
  | 'hatch'
  | 'wall'
  | 'door'
  | 'window'
  | 'room'
  | 'furniture'
  | 'block';

export interface BaseCADEntity {
  id: string;
  type: CADEntityType;
  layerId: string;
  stroke?: string;
  strokeWidth?: number;
  fill?: string;
  lineType?: LineType;
  opacity?: number;
  rotation?: number; // degrees
  locked?: boolean;
  selected?: boolean;
  name?: string;
  tags?: string[];
}

export interface LineEntity extends BaseCADEntity {
  type: 'line';
  start: CADPoint;
  end: CADPoint;
}

export interface PolylineEntity extends BaseCADEntity {
  type: 'polyline';
  points: CADPoint[];
  closed: boolean;
}

export interface RectEntity extends BaseCADEntity {
  type: 'rectangle';
  x: number;
  y: number;
  width: number;
  height: number;
  cornerRadius?: number;
}

export interface CircleEntity extends BaseCADEntity {
  type: 'circle';
  cx: number;
  cy: number;
  radius: number;
}

export interface ArcEntity extends BaseCADEntity {
  type: 'arc';
  cx: number;
  cy: number;
  radius: number;
  startAngle: number; // degrees 0-360
  endAngle: number; // degrees 0-360
  counterClockwise?: boolean;
}

export interface EllipseEntity extends BaseCADEntity {
  type: 'ellipse';
  cx: number;
  cy: number;
  rx: number;
  ry: number;
}

export interface PolygonEntity extends BaseCADEntity {
  type: 'polygon';
  points: CADPoint[];
  sides: number;
  radius?: number;
}

export interface SplineEntity extends BaseCADEntity {
  type: 'spline';
  points: CADPoint[];
}

export interface PointEntity extends BaseCADEntity {
  type: 'point';
  position: CADPoint;
  size?: number;
}

export interface TextEntity extends BaseCADEntity {
  type: 'text';
  position: CADPoint;
  text: string;
  fontSize: number;
  fontFamily?: string;
  bold?: boolean;
  italic?: boolean;
  underline?: boolean;
  align?: 'left' | 'center' | 'right';
}

export type DimensionType =
  | 'aligned'
  | 'linear-h'
  | 'linear-v'
  | 'radius'
  | 'diameter'
  | 'angle';

export interface DimensionEntity extends BaseCADEntity {
  type: 'dimension';
  dimType: DimensionType;
  start: CADPoint;
  end: CADPoint;
  offset: number;
  customText?: string;
  fontSize?: number;
  arrowSize?: number;
}

export interface LeaderEntity extends BaseCADEntity {
  type: 'leader';
  points: CADPoint[];
  text: string;
  fontSize?: number;
  arrowSize?: number;
}

export type HatchPattern =
  | 'solid'
  | 'brick'
  | 'concrete'
  | 'wood'
  | 'tile'
  | 'cross'
  | 'diagonal'
  | 'dots';

export interface HatchEntity extends BaseCADEntity {
  type: 'hatch';
  boundaryPoints: CADPoint[];
  pattern: HatchPattern;
  scale: number;
  patternRotation: number;
  backgroundColor?: string;
}

export type WallType = 'exterior' | 'interior' | 'partition';
export type WallMaterial = 'brick' | 'concrete' | 'drywall' | 'wood' | 'glass';

export interface WallEntity extends BaseCADEntity {
  type: 'wall';
  start: CADPoint;
  end: CADPoint;
  thickness: number; // in project units (e.g. 200mm)
  height: number; // in project units (e.g. 2800mm)
  wallType: WallType;
  material: WallMaterial;
}

export type DoorType = 'single' | 'double' | 'sliding' | 'folding' | 'entrance' | 'pocket';

export interface DoorEntity extends BaseCADEntity {
  type: 'door';
  position: CADPoint;
  width: number; // e.g. 900mm
  wallId?: string;
  doorType: DoorType;
  swingAngle: number; // e.g. 90
  openDirection: 'left' | 'right' | 'inward' | 'outward';
}

export type WindowType = 'single' | 'double' | 'sliding' | 'bay' | 'large-glass' | 'fixed';

export interface WindowEntity extends BaseCADEntity {
  type: 'window';
  position: CADPoint;
  width: number; // e.g. 1200mm
  wallId?: string;
  windowType: WindowType;
  height: number; // e.g. 1500mm
  elevation: number; // e.g. 900mm from floor
}

export type FloorMaterial = 'hardwood' | 'tile' | 'concrete' | 'carpet' | 'marble' | 'laminate';

export interface RoomEntity extends BaseCADEntity {
  type: 'room';
  points: CADPoint[];
  name: string;
  roomNumber?: string;
  floorMaterial: FloorMaterial;
  wallMaterial?: string;
  ceilingHeight: number;
  calculatedArea?: number; // in sq m
}

export interface FurnitureEntity extends BaseCADEntity {
  type: 'furniture';
  position: CADPoint;
  width: number;
  depth: number;
  height: number;
  category: string;
  modelType: string;
  label: string;
  iconType: string;
}

export interface BlockEntity extends BaseCADEntity {
  type: 'block';
  position: CADPoint;
  definitionId: string;
  scaleX: number;
  scaleY: number;
}

export interface CADBlockDefinition {
  id: string;
  name: string;
  category: string;
  entities: CADEntity[];
  origin: CADPoint;
  width: number;
  height: number;
}

export type CADEntity =
  | LineEntity
  | PolylineEntity
  | RectEntity
  | CircleEntity
  | ArcEntity
  | EllipseEntity
  | PolygonEntity
  | SplineEntity
  | PointEntity
  | TextEntity
  | DimensionEntity
  | LeaderEntity
  | HatchEntity
  | WallEntity
  | DoorEntity
  | WindowEntity
  | RoomEntity
  | FurnitureEntity
  | BlockEntity;

export type ToolType =
  | 'select'
  | 'pan'
  | 'line'
  | 'polyline'
  | 'rectangle'
  | 'circle'
  | 'arc'
  | 'ellipse'
  | 'polygon'
  | 'spline'
  | 'point'
  | 'text'
  | 'dimension'
  | 'leader'
  | 'hatch'
  | 'wall'
  | 'door'
  | 'window'
  | 'room'
  | 'furniture'
  | 'measure-distance'
  | 'measure-area'
  | 'measure-angle'
  | 'move'
  | 'copy'
  | 'rotate'
  | 'scale'
  | 'mirror'
  | 'offset'
  | 'trim'
  | 'extend'
  | 'fillet'
  | 'chamfer';

export type SnapType =
  | 'grid'
  | 'endpoint'
  | 'midpoint'
  | 'center'
  | 'intersection'
  | 'perpendicular'
  | 'parallel'
  | 'quadrant'
  | 'nearest'
  | 'wall-align';

export interface SnapPoint {
  point: CADPoint;
  type: SnapType;
  sourceEntityId?: string;
  label?: string;
  distance?: number;
}

export interface SnapSettings {
  enabled: boolean;
  snapToGrid: boolean;
  snapToEndpoint: boolean;
  snapToMidpoint: boolean;
  snapToCenter: boolean;
  snapToIntersection: boolean;
  snapToPerpendicular: boolean;
  snapToParallel: boolean;
  snapToQuadrant: boolean;
  snapToNearest: boolean;
  orthoMode: boolean; // Shift / F8 Orthogonal locking (0, 90, 180, 270 deg)
  polarTracking: boolean; // Polar guides at 30, 45, 90 deg
  snapTolerance: number; // In screen pixels (e.g. 12px)
}

export interface GridSettings {
  visible: boolean;
  size: number; // in world units (e.g. 100mm)
  majorStep: number; // e.g. every 5 or 10 grid lines
  color: string;
  majorColor: string;
  dynamicSubdivision: boolean;
}

export interface ViewportState {
  panX: number;
  panY: number;
  zoom: number; // 1 = 100%
  rotation: number; // degrees
}

export interface TransformGizmoState {
  activeHandle: string | null;
  initialBounds: BoundingBox | null;
  initialEntities: CADEntity[];
  startPoint: CADPoint | null;
}

export interface CADProjectSettings {
  units: UnitType;
  scale: string; // e.g. "1:100", "1:50", "1:1"
  precision: number; // decimal places, e.g. 0, 1, 2, 3
  theme: 'dark' | 'light';
  backgroundColor: string;
  selectionColor: string;
  snapIndicatorColor: string;
  orthoAngleIncrement: number; // e.g. 45 or 90
  polarIncrementAngle: number; // e.g. 15, 30, 45, 90
  dynamicInputEnabled: boolean; // AutoCAD-style direct dimension input on canvas
  autoDimension: boolean; // Automatically create dimension entity when drawing lines/walls/rects
}

export interface CADProject {
  id: string;
  name: string;
  description?: string;
  category?: string;
  author?: string;
  version: string;
  createdAt: number;
  updatedAt: number;
  thumbnail?: string;
  settings: CADProjectSettings;
  gridSettings: GridSettings;
  snapSettings: SnapSettings;
  layers: CADLayer[];
  activeLayerId: string;
  entities: CADEntity[];
  blocks?: CADBlockDefinition[];
}

export interface CommandHistoryItem {
  id: string;
  type: string;
  description: string;
  timestamp: number;
  undoState: {
    entities: CADEntity[];
    layers: CADLayer[];
    selectedIds: string[];
  };
  redoState: {
    entities: CADEntity[];
    layers: CADLayer[];
    selectedIds: string[];
  };
}

export type ViewMode = '2d' | '3d' | 'split';
