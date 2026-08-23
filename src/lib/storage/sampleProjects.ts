import { CADProject, CADLayer, WallEntity, RoomEntity, DoorEntity, WindowEntity, FurnitureEntity, DimensionEntity } from '@/types/cad';

export const defaultLayers: CADLayer[] = [
  {
    id: 'layer_walls',
    name: 'Walls & Structure',
    color: '#00e5ff',
    visible: true,
    locked: false,
    lineType: 'solid',
    lineWidth: 2.0,
    opacity: 1,
  },
  {
    id: 'layer_doors',
    name: 'Doors & Windows',
    color: '#38bdf8',
    visible: true,
    locked: false,
    lineType: 'solid',
    lineWidth: 1.5,
    opacity: 1,
  },
  {
    id: 'layer_rooms',
    name: 'Rooms & Area',
    color: '#a855f7',
    visible: true,
    locked: false,
    lineType: 'solid',
    lineWidth: 1.0,
    opacity: 0.85,
  },
  {
    id: 'layer_furniture',
    name: 'Furniture & Fixtures',
    color: '#fbbf24',
    visible: true,
    locked: false,
    lineType: 'solid',
    lineWidth: 1.2,
    opacity: 1,
  },
  {
    id: 'layer_dimensions',
    name: 'Dimensions',
    color: '#22c55e',
    visible: true,
    locked: false,
    lineType: 'solid',
    lineWidth: 1.0,
    opacity: 1,
  },
  {
    id: 'layer_annotations',
    name: 'Annotations',
    color: '#f43f5e',
    visible: true,
    locked: false,
    lineType: 'solid',
    lineWidth: 1.0,
    opacity: 1,
  },
];

const DEFAULT_SETTINGS = {
  units: 'mm' as const,
  scale: '1:100',
  precision: 0,
  theme: 'dark' as const,
  backgroundColor: '#121316',
  selectionColor: '#00e5ff',
  snapIndicatorColor: '#22c55e',
  orthoAngleIncrement: 90,
  polarIncrementAngle: 45,
  dynamicInputEnabled: true,
  autoDimension: false,
};

const DEFAULT_GRID = {
  visible: true,
  size: 500,
  majorStep: 5,
  color: '#22252a',
  majorColor: '#2f3542',
  dynamicSubdivision: true,
};

const DEFAULT_SNAP = {
  enabled: true,
  snapToGrid: true,
  snapToEndpoint: true,
  snapToMidpoint: true,
  snapToCenter: true,
  snapToIntersection: true,
  snapToPerpendicular: true,
  snapToParallel: true,
  snapToQuadrant: true,
  snapToNearest: false,
  orthoMode: false,
  polarTracking: true,
  snapTolerance: 12,
};

export interface RoomDef {
  name: string;
  x: number;
  y: number;
  rw: number;
  rh: number;
  mat: 'hardwood' | 'tile' | 'marble' | 'carpet' | 'concrete';
  doors?: { x: number; y: number; dir?: 'inward' | 'outward' | 'left' | 'right'; w?: number }[];
  windows?: { x: number; y: number; w?: number; h?: number }[];
  furniture?: {
    type: string;
    label: string;
    cat: string;
    x: number;
    y: number;
    w: number;
    d: number;
    h?: number;
    icon?: string;
  }[];
}

// Base Project Assembler
function createCADPlan(
  id: string,
  name: string,
  category: 'residential' | 'villa' | 'office' | 'commercial' | 'hospitality' | 'industrial',
  description: string,
  w: number,
  h: number,
  rooms: RoomDef[],
  options?: {
    hasPorch?: boolean;
    porchW?: number;
    porchH?: number;
    doubleGarage?: boolean;
    hasGarden?: boolean;
    hasPool?: boolean;
  }
): CADProject {
  const entities: any[] = [];

  // 1. Exterior Boundary Walls (230mm Masonry)
  entities.push(
    { id: `${id}_w_top`, type: 'wall', layerId: 'layer_walls', start: { x: 0, y: 0 }, end: { x: w, y: 0 }, thickness: 230, height: 3000, wallType: 'exterior', material: 'brick' },
    { id: `${id}_w_right`, type: 'wall', layerId: 'layer_walls', start: { x: w, y: 0 }, end: { x: w, y: h }, thickness: 230, height: 3000, wallType: 'exterior', material: 'brick' },
    { id: `${id}_w_bottom`, type: 'wall', layerId: 'layer_walls', start: { x: w, y: h }, end: { x: 0, y: h }, thickness: 230, height: 3000, wallType: 'exterior', material: 'brick' },
    { id: `${id}_w_left`, type: 'wall', layerId: 'layer_walls', start: { x: 0, y: h }, end: { x: 0, y: 0 }, thickness: 230, height: 3000, wallType: 'exterior', material: 'brick' }
  );

  // 2. Full 4-Sided Overall CAD Dimensions
  entities.push(
    {
      id: `${id}_dim_top_w`,
      type: 'dimension',
      layerId: 'layer_dimensions',
      dimType: 'linear-h',
      start: { x: 0, y: -450 },
      end: { x: w, y: -450 },
      offset: -450,
      customText: `Building Width: ${w} mm`,
    },
    {
      id: `${id}_dim_left_h`,
      type: 'dimension',
      layerId: 'layer_dimensions',
      dimType: 'linear-v',
      start: { x: -450, y: 0 },
      end: { x: -450, y: h },
      offset: -450,
      customText: `Building Depth: ${h} mm`,
    }
  );

  // 3. Covered Car Porch / Executive Garage (with high-end car vehicle)
  if (options?.hasPorch !== false) {
    const pw = options?.porchW || (options?.doubleGarage ? Math.min(7000, w * 0.55) : Math.min(5500, w * 0.42));
    const ph = options?.porchH || 3600;

    entities.push({
      id: `${id}_porch_room`,
      type: 'room',
      layerId: 'layer_rooms',
      points: [
        { x: 0, y: h },
        { x: pw, y: h },
        { x: pw, y: h + ph },
        { x: 0, y: h + ph },
      ],
      name: options?.doubleGarage ? 'Covered Double Car Portico' : 'Executive Covered Car Porch',
      roomNumber: 'P1',
      floorMaterial: 'concrete',
      ceilingHeight: 2800,
      calculatedArea: parseFloat(((pw * ph) / 1000000).toFixed(2)),
    });

    // Luxury Sedan / SUV Vehicle 1
    entities.push({
      id: `${id}_car_vehicle_1`,
      type: 'furniture',
      layerId: 'layer_furniture',
      position: { x: options?.doubleGarage ? pw * 0.28 : pw / 2, y: h + ph / 2 },
      width: 4800,
      depth: 1950,
      height: 1450,
      category: 'mep',
      modelType: 'car',
      label: 'Luxury Executive Sedan',
      iconType: 'car',
    });

    // Optional 2nd Vehicle for Double Garage
    if (options?.doubleGarage) {
      entities.push({
        id: `${id}_car_vehicle_2`,
        type: 'furniture',
        layerId: 'layer_furniture',
        position: { x: pw * 0.72, y: h + ph / 2 },
        width: 4900,
        depth: 2050,
        height: 1700,
        category: 'mep',
        modelType: 'car',
        label: 'Luxury Executive SUV',
        iconType: 'car',
      });
    }

    // Structural RCC Pillars
    entities.push(
      {
        id: `${id}_col_p1`,
        type: 'furniture',
        layerId: 'layer_furniture',
        position: { x: 300, y: h + ph - 300 },
        width: 450,
        depth: 450,
        height: 3000,
        category: 'mep',
        modelType: 'col-square',
        label: 'RCC Pillar Column',
        iconType: 'pillar',
      },
      {
        id: `${id}_col_p2`,
        type: 'furniture',
        layerId: 'layer_furniture',
        position: { x: pw - 300, y: h + ph - 300 },
        width: 450,
        depth: 450,
        height: 3000,
        category: 'mep',
        modelType: 'col-square',
        label: 'RCC Pillar Column',
        iconType: 'pillar',
      }
    );

    // Front Landscape Garden Lawn
    const gw = w - pw - 200;
    if (gw > 1200 && options?.hasGarden !== false) {
      const gx = pw + 200;
      entities.push({
        id: `${id}_garden_room`,
        type: 'room',
        layerId: 'layer_rooms',
        points: [
          { x: gx, y: h },
          { x: w, y: h },
          { x: w, y: h + ph },
          { x: gx, y: h + ph },
        ],
        name: 'Landscaped Garden & Lawn',
        roomNumber: 'G1',
        floorMaterial: 'carpet',
        ceilingHeight: 0,
        calculatedArea: parseFloat(((gw * ph) / 1000000).toFixed(2)),
      });

      entities.push(
        {
          id: `${id}_plant_g1`,
          type: 'furniture',
          layerId: 'layer_furniture',
          position: { x: gx + 500, y: h + 600 },
          width: 600,
          depth: 600,
          height: 1200,
          category: 'mep',
          modelType: 'plant',
          label: 'Garden Ficus Planter',
          iconType: 'plant',
        },
        {
          id: `${id}_plant_g2`,
          type: 'furniture',
          layerId: 'layer_furniture',
          position: { x: w - 600, y: h + 600 },
          width: 600,
          depth: 600,
          height: 1200,
          category: 'mep',
          modelType: 'plant',
          label: 'Garden Ficus Planter',
          iconType: 'plant',
        }
      );
    }
  }

  // 4. Process all Architectural Rooms
  rooms.forEach((r, idx) => {
    const rx = r.x;
    const ry = r.y;
    const rw = r.rw;
    const rh = r.rh;

    // Room Entity (Area & Metrics)
    entities.push({
      id: `${id}_room_${idx}`,
      type: 'room',
      layerId: 'layer_rooms',
      points: [
        { x: rx, y: ry },
        { x: rx + rw, y: ry },
        { x: rx + rw, y: ry + rh },
        { x: rx, y: ry + rh },
      ],
      name: r.name,
      roomNumber: `R${idx + 1}`,
      floorMaterial: r.mat,
      ceilingHeight: 3000,
      calculatedArea: parseFloat(((rw * rh) / 1000000).toFixed(2)),
    });

    // Interior Divider Walls (150mm Drywall / Partition)
    if (rx > 0 && rx < w) {
      entities.push({
        id: `${id}_w_div_v_${idx}`,
        type: 'wall',
        layerId: 'layer_walls',
        start: { x: rx, y: ry },
        end: { x: rx, y: ry + rh },
        thickness: 150,
        height: 3000,
        wallType: 'interior',
        material: 'drywall',
      });
    }
    if (ry > 0 && ry < h) {
      entities.push({
        id: `${id}_w_div_h_${idx}`,
        type: 'wall',
        layerId: 'layer_walls',
        start: { x: rx, y: ry },
        end: { x: rx + rw, y: ry },
        thickness: 150,
        height: 3000,
        wallType: 'interior',
        material: 'drywall',
      });
    }

    // Room Architectural Doors
    r.doors?.forEach((d, dIdx) => {
      entities.push({
        id: `${id}_door_${idx}_${dIdx}`,
        type: 'door',
        layerId: 'layer_doors',
        position: { x: d.x, y: d.y },
        width: d.w || 900,
        doorType: d.w && d.w > 1400 ? 'double' : d.w && d.w >= 1200 ? 'entrance' : 'single',
        swingAngle: 90,
        openDirection: d.dir || 'inward',
        rotation: 0,
      });
    });

    // Room Architectural Windows
    r.windows?.forEach((win, wIdx) => {
      entities.push({
        id: `${id}_win_${idx}_${wIdx}`,
        type: 'window',
        layerId: 'layer_doors',
        position: { x: win.x, y: win.y },
        width: win.w || 1400,
        windowType: win.w && win.w > 1600 ? 'sliding' : 'double',
        height: win.h || 1400,
        elevation: 900,
        rotation: 0,
      });
    });

    // Room Furnishings & High-End Interior Fixtures
    r.furniture?.forEach((fur, fIdx) => {
      entities.push({
        id: `${id}_fur_${idx}_${fIdx}`,
        type: 'furniture',
        layerId: 'layer_furniture',
        position: { x: fur.x, y: fur.y },
        width: fur.w,
        depth: fur.d,
        height: fur.h || 800,
        category: fur.cat as any,
        modelType: fur.type,
        label: fur.label,
        iconType: fur.icon || 'chair',
      });
    });
  });

  return {
    id,
    name,
    description,
    category,
    author: 'Yash Studio Senior Architecture Practice',
    version: '2.5.0',
    createdAt: 1700000000000,
    updatedAt: 1700000000000,
    settings: { ...DEFAULT_SETTINGS },
    gridSettings: { ...DEFAULT_GRID },
    snapSettings: { ...DEFAULT_SNAP },
    layers: defaultLayers,
    activeLayerId: 'layer_walls',
    entities,
  };
}

// =========================================================================
// 1. RESIDENTIAL APARTMENTS & CONDOS BUILDER
// =========================================================================
function buildResidentialPlan(
  id: string,
  name: string,
  desc: string,
  w: number,
  h: number,
  bedrooms: number,
  hasPenthouseDeck = false
): CADProject {
  const rooms: RoomDef[] = [];
  const midX = Math.floor(w * 0.55);
  const midY = Math.floor(h * 0.52);

  // 1. Grand Foyer & Great Living Room
  rooms.push({
    name: 'Foyer & Grand Living Room',
    x: 0,
    y: 0,
    rw: midX,
    rh: midY,
    mat: 'marble',
    doors: [
      { x: 1200, y: 0, w: 1200, dir: 'inward' }, // Main Entrance Grand Door
      { x: Math.floor(midX * 0.5), y: 0, w: 1800, dir: 'outward' }, // Balcony French Door
    ],
    windows: [{ x: Math.floor(midX * 0.75), y: 0, w: 2000 }],
    furniture: [
      { type: 'sofa-l', label: 'L-Shaped Sectional Sofa', cat: 'living', x: 1400, y: 1400, w: 2600, d: 1800, h: 850, icon: 'sofa' },
      { type: 'coffee-table', label: 'Marble Central Coffee Table', cat: 'living', x: 2000, y: 2200, w: 1200, d: 600, h: 450, icon: 'table' },
      { type: 'tv-unit', label: 'Media Entertainment Console', cat: 'living', x: 1400, y: midY - 350, w: 2000, d: 450, h: 550, icon: 'tv' },
      { type: 'armchair', label: 'Velvet Accent Armchair', cat: 'living', x: 3800, y: 1600, w: 900, d: 850, h: 800, icon: 'armchair' },
      { type: 'lamp', label: 'Floor Standing Arc Lamp', cat: 'living', x: 400, y: 400, w: 450, d: 450, h: 1600, icon: 'lamp' },
    ],
  });

  // 2. Formal Dining Hall
  const diningW = Math.floor(w * 0.35);
  rooms.push({
    name: 'Formal Dining Hall',
    x: 0,
    y: midY,
    rw: diningW,
    rh: h - midY,
    mat: 'hardwood',
    doors: [{ x: 600, y: midY, w: 1000 }],
    windows: [{ x: Math.floor(diningW * 0.5), y: h, w: 1600 }],
    furniture: [
      { type: 'dining-6', label: '6-8 Seat Dining Table & Chairs', cat: 'dining', x: Math.floor(diningW / 2), y: midY + Math.floor((h - midY) / 2), w: 2000, d: 1000, h: 750, icon: 'table' },
      { type: 'plant', label: 'Dining Ficus Planter', cat: 'mep', x: 400, y: midY + 400, w: 500, d: 500, h: 1200, icon: 'plant' },
    ],
  });

  // 3. Gourmet Chef Kitchen with Island & Double Sink
  const kitchenW = Math.floor(w * 0.35);
  rooms.push({
    name: 'Gourmet Chef Kitchen',
    x: diningW,
    y: midY,
    rw: kitchenW,
    rh: h - midY,
    mat: 'tile',
    doors: [{ x: diningW + 400, y: midY, w: 900 }],
    windows: [{ x: diningW + Math.floor(kitchenW * 0.5), y: h, w: 1400 }],
    furniture: [
      { type: 'kitchen-island', label: 'Waterfall Quartz Kitchen Island', cat: 'dining', x: diningW + Math.floor(kitchenW / 2), y: midY + 900, w: 2200, d: 900, h: 900, icon: 'counter' },
      { type: 'sink-double', label: 'Undermount Double Sink & Swan Tap', cat: 'dining', x: diningW + 800, y: h - 500, w: 900, d: 550, h: 850, icon: 'sink' },
      { type: 'stove', label: '4-Burner Induction Cooktop & Oven', cat: 'dining', x: diningW + 1900, y: h - 500, w: 750, d: 600, h: 850, icon: 'appliance' },
      { type: 'fridge', label: 'Double Door Refrigerator', cat: 'dining', x: diningW + kitchenW - 600, y: h - 600, w: 900, d: 750, h: 1800, icon: 'appliance' },
    ],
  });

  // 4. Primary Master Sanctuary Suite
  const masterW = w - midX;
  rooms.push({
    name: 'Primary Master Suite',
    x: midX,
    y: 0,
    rw: masterW,
    rh: midY,
    mat: 'hardwood',
    doors: [{ x: midX, y: Math.floor(midY * 0.3), w: 900 }],
    windows: [{ x: midX + Math.floor(masterW * 0.5), y: 0, w: 2200 }],
    furniture: [
      { type: 'bed-king', label: 'King Master Bed (1.9m × 2.1m)', cat: 'bedroom', x: midX + Math.floor(masterW / 2), y: 900, w: 1900, d: 2100, h: 1100, icon: 'bed' },
      { type: 'nightstand', label: 'Floating Bedside Nightstand', cat: 'bedroom', x: midX + Math.floor(masterW / 2) - 1300, y: 900, w: 500, d: 450, h: 550, icon: 'cabinet' },
      { type: 'nightstand', label: 'Floating Bedside Nightstand', cat: 'bedroom', x: midX + Math.floor(masterW / 2) + 1300, y: 900, w: 500, d: 450, h: 550, icon: 'cabinet' },
      { type: 'wardrobe', label: 'Walk-in Wardrobe Closet', cat: 'bedroom', x: midX + 1200, y: midY - 450, w: 2200, d: 600, h: 2200, icon: 'wardrobe' },
      { type: 'dressing-table', label: 'Dressing Vanity & LED Mirror', cat: 'bedroom', x: w - 800, y: midY - 450, w: 1200, d: 500, h: 1600, icon: 'desk' },
    ],
  });

  // 5. Spa Master Bathroom with Freestanding Bathtub & Tap
  const bathW = w - (diningW + kitchenW);
  const bathH = Math.floor((h - midY) * 0.55);
  rooms.push({
    name: '5-Fixture Spa Ensuite',
    x: diningW + kitchenW,
    y: midY,
    rw: bathW,
    rh: bathH,
    mat: 'tile',
    doors: [{ x: diningW + kitchenW, y: midY + 400, w: 800 }],
    windows: [{ x: w, y: midY + 400, w: 800 }],
    furniture: [
      { type: 'toilet', label: 'Wall-Hung Porcelain Toilet WC', cat: 'bath', x: diningW + kitchenW + 500, y: midY + bathH - 450, w: 450, d: 700, h: 800, icon: 'toilet' },
      { type: 'vanity', label: 'Dual Vessel Basin Vanity & Taps', cat: 'bath', x: diningW + kitchenW + 1400, y: midY + bathH - 450, w: 1100, d: 500, h: 850, icon: 'sink' },
      { type: 'bathtub', label: 'Freestanding Soaking Tub & Tap', cat: 'bath', x: w - 800, y: midY + 500, w: 1600, d: 800, h: 600, icon: 'bath' },
    ],
  });

  // 6. Laundry / Utility Storage Room
  const utilH = (h - midY) - bathH;
  rooms.push({
    name: 'Laundry & Utility Storage',
    x: diningW + kitchenW,
    y: midY + bathH,
    rw: Math.floor(bathW * 0.5),
    rh: utilH,
    mat: 'tile',
    doors: [{ x: diningW + kitchenW, y: midY + bathH + 300, w: 750 }],
    furniture: [
      { type: 'washer', label: 'Front-Load Washing Machine', cat: 'office', x: diningW + kitchenW + 400, y: midY + bathH + 450, w: 600, d: 650, h: 850, icon: 'appliance' },
      { type: 'geyser', label: 'Water Heater Boiler (Geyser)', cat: 'office', x: diningW + kitchenW + 1000, y: midY + bathH + 350, w: 450, d: 450, h: 750, icon: 'appliance' },
    ],
  });

  // 7. Viewing Gallery Balcony Deck
  rooms.push({
    name: 'Viewing Balcony & Deck',
    x: diningW + kitchenW + Math.floor(bathW * 0.5),
    y: midY + bathH,
    rw: bathW - Math.floor(bathW * 0.5),
    rh: utilH,
    mat: 'hardwood',
    doors: [{ x: diningW + kitchenW + Math.floor(bathW * 0.5) + 250, y: midY + bathH, w: 900 }],
    furniture: [
      { type: 'armchair', label: 'Balcony Lounge Chair', cat: 'living', x: w - 600, y: midY + bathH + 450, w: 750, d: 750, h: 750, icon: 'armchair' },
      { type: 'plant', label: 'Balcony Ficus Planter', cat: 'mep', x: diningW + kitchenW + Math.floor(bathW * 0.5) + 400, y: midY + bathH + 450, w: 500, d: 500, h: 1000, icon: 'plant' },
    ],
  });

  return createCADPlan(id, name, 'residential', desc, w, h, rooms, {
    hasPorch: true,
    porchW: Math.min(6000, w * 0.45),
    doubleGarage: bedrooms >= 3,
  });
}

// =========================================================================
// 2. LUXURY VILLAS & ESTATES BUILDER (Pool, Lanai, Double Garage, Courtyard)
// =========================================================================
function buildLuxuryVillaPlan(
  id: string,
  name: string,
  desc: string,
  w: number,
  h: number
): CADProject {
  const rooms: RoomDef[] = [];
  const midX = Math.floor(w * 0.5);
  const midY = Math.floor(h * 0.48);

  // 1. Double-Height Grand Great Room
  rooms.push({
    name: 'Double-Height Grand Great Room',
    x: 0,
    y: 0,
    rw: midX,
    rh: midY,
    mat: 'marble',
    doors: [
      { x: 1500, y: 0, w: 1600, dir: 'inward' }, // Grand Double Entrance Door
      { x: Math.floor(midX * 0.6), y: 0, w: 2400, dir: 'outward' }, // Patio Sliding Glass
    ],
    windows: [{ x: Math.floor(midX * 0.3), y: 0, w: 2400 }],
    furniture: [
      { type: 'sofa-l', label: 'Grand Velvet Sectional Sofa', cat: 'living', x: 1600, y: 1500, w: 3200, d: 2200, h: 850, icon: 'sofa' },
      { type: 'coffee-table', label: 'Italian Statuario Marble Coffee Table', cat: 'living', x: 2200, y: 2400, w: 1400, d: 800, h: 450, icon: 'table' },
      { type: 'tv-unit', label: 'Architectural Fireplace & Media Console', cat: 'living', x: 1800, y: midY - 400, w: 2400, d: 500, h: 600, icon: 'tv' },
      { type: 'armchair', label: 'Lounge Chaise Armchair', cat: 'living', x: 4200, y: 1800, w: 950, d: 900, h: 800, icon: 'armchair' },
      { type: 'plant', label: 'Grand Ficus Tree Planter', cat: 'mep', x: 500, y: 500, w: 700, d: 700, h: 1800, icon: 'plant' },
    ],
  });

  // 2. Primary Ground-Floor Master Retreat
  const masterW = w - midX;
  rooms.push({
    name: 'Primary Master Sanctuary',
    x: midX,
    y: 0,
    rw: masterW,
    rh: midY,
    mat: 'hardwood',
    doors: [{ x: midX, y: Math.floor(midY * 0.3), w: 1000 }],
    windows: [{ x: midX + Math.floor(masterW * 0.5), y: 0, w: 2400 }],
    furniture: [
      { type: 'bed-king', label: 'California King Master Bed', cat: 'bedroom', x: midX + Math.floor(masterW / 2), y: 1000, w: 2000, d: 2150, h: 1200, icon: 'bed' },
      { type: 'nightstand', label: 'Designer Floating Nightstand', cat: 'bedroom', x: midX + Math.floor(masterW / 2) - 1400, y: 1000, w: 550, d: 450, h: 550, icon: 'cabinet' },
      { type: 'nightstand', label: 'Designer Floating Nightstand', cat: 'bedroom', x: midX + Math.floor(masterW / 2) + 1400, y: 1000, w: 550, d: 450, h: 550, icon: 'cabinet' },
      { type: 'wardrobe', label: 'Custom Walk-In Dressing Wardrobe', cat: 'bedroom', x: midX + 1400, y: midY - 500, w: 2600, d: 650, h: 2400, icon: 'wardrobe' },
      { type: 'dressing-table', label: 'Executive Vanity Mirror Station', cat: 'bedroom', x: w - 900, y: midY - 500, w: 1300, d: 550, h: 1600, icon: 'desk' },
    ],
  });

  // 3. Formal Dining & Show Kitchen
  const diningW = Math.floor(w * 0.45);
  rooms.push({
    name: 'Formal Banquet Dining & Show Kitchen',
    x: 0,
    y: midY,
    rw: diningW,
    rh: h - midY,
    mat: 'marble',
    doors: [{ x: 800, y: midY, w: 1200 }],
    windows: [{ x: Math.floor(diningW * 0.5), y: h, w: 2000 }],
    furniture: [
      { type: 'conf-table', label: '8-10 Seater Executive Dining Table', cat: 'dining', x: Math.floor(diningW / 2), y: midY + 1200, w: 2600, d: 1100, h: 750, icon: 'table' },
      { type: 'kitchen-island', label: 'Gourmet Waterfall Show Island', cat: 'dining', x: Math.floor(diningW / 2), y: h - 900, w: 2600, d: 1000, h: 900, icon: 'counter' },
      { type: 'sink-double', label: 'Double Basin Sink & Goose Tap', cat: 'dining', x: 800, y: h - 500, w: 900, d: 550, h: 850, icon: 'sink' },
      { type: 'stove', label: '6-Burner Professional Range Stove', cat: 'dining', x: 2000, y: h - 500, w: 900, d: 650, h: 850, icon: 'appliance' },
      { type: 'fridge', label: 'Sub-Zero Built-in Refrigerator', cat: 'dining', x: diningW - 600, y: h - 600, w: 1000, d: 800, h: 1900, icon: 'appliance' },
    ],
  });

  // 4. Resort Poolside Cabana & Sun Deck
  const poolW = w - diningW;
  rooms.push({
    name: 'Swimming Pool Deck & Sun Lanai',
    x: diningW,
    y: midY,
    rw: poolW,
    rh: h - midY,
    mat: 'hardwood',
    doors: [{ x: diningW + 600, y: midY, w: 1800 }],
    furniture: [
      { type: 'jacuzzi', label: 'Heated Hydrotherapy Jacuzzi Spa', cat: 'bath', x: diningW + Math.floor(poolW / 2), y: midY + 1200, w: 2000, d: 2000, h: 750, icon: 'bath' },
      { type: 'armchair', label: 'Poolside Teak Sun Lounger', cat: 'living', x: diningW + 900, y: h - 900, w: 800, d: 1800, h: 450, icon: 'armchair' },
      { type: 'armchair', label: 'Poolside Teak Sun Lounger', cat: 'living', x: w - 900, y: h - 900, w: 800, d: 1800, h: 450, icon: 'armchair' },
      { type: 'plant', label: 'Tropical Palm Planter', cat: 'mep', x: w - 600, y: midY + 600, w: 600, d: 600, h: 1600, icon: 'plant' },
    ],
  });

  return createCADPlan(id, name, 'villa', desc, w, h, rooms, {
    hasPorch: true,
    doubleGarage: true,
    porchW: 6500,
    hasGarden: true,
  });
}

// =========================================================================
// 3. COMMERCIAL OFFICES & WORKSPACES BUILDER
// =========================================================================
function buildCommercialOfficePlan(
  id: string,
  name: string,
  desc: string,
  w: number,
  h: number,
  officeType: 'tech' | 'hq' | 'clinic' | 'cowork'
): CADProject {
  const rooms: RoomDef[] = [];
  const midX = Math.floor(w * 0.45);
  const midY = Math.floor(h * 0.5);

  // 1. Corporate Reception Lobby & Visitor Lounge
  rooms.push({
    name: 'Corporate Reception & Greeting Lobby',
    x: 0,
    y: 0,
    rw: midX,
    rh: midY,
    mat: 'marble',
    doors: [
      { x: 1200, y: 0, w: 1600, dir: 'inward' }, // Main Entrance Glass Door
      { x: Math.floor(midX * 0.5), y: midY, w: 1200 },
    ],
    windows: [{ x: Math.floor(midX * 0.75), y: 0, w: 2000 }],
    furniture: [
      { type: 'kitchen-island', label: 'Curved Reception Concierge Desk', cat: 'office', x: Math.floor(midX / 2), y: 1200, w: 2400, d: 800, h: 1050, icon: 'counter' },
      { type: 'sofa-3', label: 'Visitor Waiting Leather Sofa', cat: 'living', x: 1200, y: midY - 600, w: 2200, d: 850, h: 800, icon: 'sofa' },
      { type: 'coffee-table', label: 'Lobby Magazine Coffee Table', cat: 'living', x: 1200, y: midY - 1200, w: 1100, d: 550, h: 450, icon: 'table' },
      { type: 'plant', label: 'Lobby Ficus Planter', cat: 'mep', x: 400, y: 400, w: 500, d: 500, h: 1400, icon: 'plant' },
    ],
  });

  // 2. Executive Boardroom Suite
  const boardW = w - midX;
  rooms.push({
    name: 'Executive Boardroom & Video Suite',
    x: midX,
    y: 0,
    rw: boardW,
    rh: midY,
    mat: 'carpet',
    doors: [{ x: midX, y: 800, w: 1200 }],
    windows: [{ x: midX + Math.floor(boardW * 0.5), y: 0, w: 2400 }],
    furniture: [
      { type: 'conf-table', label: '12-Person Conference Table & Chairs', cat: 'office', x: midX + Math.floor(boardW / 2), y: Math.floor(midY / 2), w: 3200, d: 1200, h: 750, icon: 'table' },
      { type: 'tv-unit', label: '4K Ultra-HD Video Conference Wall', cat: 'office', x: w - 400, y: Math.floor(midY / 2), w: 2000, d: 350, h: 600, icon: 'tv' },
      { type: 'plant', label: 'Boardroom Acoustic Planter', cat: 'mep', x: midX + 500, y: 500, w: 500, d: 500, h: 1200, icon: 'plant' },
    ],
  });

  // 3. Open Collaborative Workstation Bay
  const workW = Math.floor(w * 0.65);
  rooms.push({
    name: 'Open Collaborative Workstation Bay',
    x: 0,
    y: midY,
    rw: workW,
    rh: h - midY,
    mat: 'carpet',
    doors: [{ x: 800, y: midY, w: 1000 }],
    windows: [{ x: Math.floor(workW * 0.5), y: h, w: 2400 }],
    furniture: [
      { type: 'desk-exec', label: '4-Pod Agile Workstation Cluster 1', cat: 'office', x: 1600, y: midY + 1200, w: 2400, d: 1200, h: 750, icon: 'desk' },
      { type: 'desk-exec', label: '4-Pod Agile Workstation Cluster 2', cat: 'office', x: 1600, y: h - 1200, w: 2400, d: 1200, h: 750, icon: 'desk' },
      { type: 'chair', label: 'Ergonomic Task Swivel Chair', cat: 'office', x: 3800, y: midY + 1200, w: 600, d: 600, h: 950, icon: 'chair' },
      { type: 'plant', label: 'Air-Purifying Office Ficus', cat: 'mep', x: 400, y: h - 500, w: 500, d: 500, h: 1200, icon: 'plant' },
    ],
  });

  // 4. Breakout Pantry Café & Restrooms
  const cafeW = w - workW;
  rooms.push({
    name: 'Pantry Café & Executive Restrooms',
    x: workW,
    y: midY,
    rw: cafeW,
    rh: h - midY,
    mat: 'tile',
    doors: [{ x: workW, y: midY + 600, w: 900 }],
    windows: [{ x: w, y: midY + 800, w: 1200 }],
    furniture: [
      { type: 'kitchen-island', label: 'Barista Espresso Bar & Counter', cat: 'dining', x: workW + Math.floor(cafeW / 2), y: midY + 800, w: 2000, d: 750, h: 900, icon: 'counter' },
      { type: 'sink-double', label: 'Pantry Stainless Double Sink & Tap', cat: 'dining', x: workW + 600, y: h - 500, w: 850, d: 500, h: 850, icon: 'sink' },
      { type: 'toilet', label: 'Executive Restroom WC', cat: 'bath', x: w - 500, y: h - 500, w: 450, d: 700, h: 800, icon: 'toilet' },
      { type: 'vanity', label: 'Washroom Vanity Basin & Tap', cat: 'bath', x: w - 1200, y: h - 500, w: 750, d: 500, h: 850, icon: 'sink' },
    ],
  });

  return createCADPlan(id, name, 'office', desc, w, h, rooms, {
    hasPorch: true,
    porchW: Math.min(5500, w * 0.4),
    doubleGarage: false,
  });
}

// =========================================================================
// 4. COMMERCIAL, RETAIL & HOSPITALITY BUILDER (Restaurants, Cafes, Spas)
// =========================================================================
function buildHospitalityRetailPlan(
  id: string,
  name: string,
  desc: string,
  w: number,
  h: number,
  kind: 'dining' | 'hotel' | 'spa' | 'retail'
): CADProject {
  const rooms: RoomDef[] = [];
  const midX = Math.floor(w * 0.55);
  const midY = Math.floor(h * 0.5);

  // 1. Main Guest Dining / Salon Hall
  rooms.push({
    name: kind === 'dining' ? 'Main Guest Dining & Banquettes' : kind === 'hotel' ? 'Presidential Suite Parlor' : 'Luxury Spa Relaxation Lounge',
    x: 0,
    y: 0,
    rw: midX,
    rh: h,
    mat: 'marble',
    doors: [
      { x: 1200, y: 0, w: 1600, dir: 'inward' }, // Main Entrance
      { x: midX, y: 1200, w: 1000 },
    ],
    windows: [{ x: Math.floor(midX * 0.5), y: 0, w: 2400 }, { x: Math.floor(midX * 0.5), y: h, w: 2400 }],
    furniture: [
      { type: 'dining-6', label: 'VIP Banquette Dining Table 1', cat: 'dining', x: 1400, y: 1400, w: 1800, d: 900, h: 750, icon: 'table' },
      { type: 'dining-6', label: 'VIP Banquette Dining Table 2', cat: 'dining', x: 1400, y: h - 1400, w: 1800, d: 900, h: 750, icon: 'table' },
      { type: 'sofa-3', label: 'Plush Velvet Lounge Sofa', cat: 'living', x: 3800, y: Math.floor(h / 2), w: 2200, d: 850, h: 800, icon: 'sofa' },
      { type: 'plant', label: 'Architectural Ficus Planter', cat: 'mep', x: 400, y: Math.floor(h / 2), w: 600, d: 600, h: 1400, icon: 'plant' },
    ],
  });

  // 2. Commercial Kitchen / Spa Treatment Suite
  const backW = w - midX;
  rooms.push({
    name: kind === 'dining' ? 'Commercial Chef Kitchen & Prep' : kind === 'hotel' ? 'Master King Sanctuary' : 'Hydrotherapy Treatment Suite',
    x: midX,
    y: 0,
    rw: backW,
    rh: midY,
    mat: 'tile',
    doors: [{ x: midX, y: 800, w: 1000 }],
    windows: [{ x: w, y: Math.floor(midY / 2), w: 1600 }],
    furniture: [
      { type: 'kitchen-island', label: 'Stainless Cook Line & Prep Table', cat: 'dining', x: midX + Math.floor(backW / 2), y: 800, w: 2400, d: 900, h: 900, icon: 'counter' },
      { type: 'sink-double', label: 'Commercial Double Pot Sink & Tap', cat: 'dining', x: midX + 800, y: midY - 450, w: 1000, d: 600, h: 850, icon: 'sink' },
      { type: 'stove', label: 'Heavy Duty 6-Burner Gas Range', cat: 'dining', x: w - 800, y: midY - 450, w: 900, d: 700, h: 850, icon: 'appliance' },
    ],
  });

  // 3. Luxury Restrooms & Facilities
  rooms.push({
    name: 'Luxury Powder Rooms & Storage',
    x: midX,
    y: midY,
    rw: backW,
    rh: h - midY,
    mat: 'tile',
    doors: [{ x: midX, y: midY + 800, w: 900 }],
    windows: [{ x: w, y: midY + Math.floor((h - midY) / 2), w: 1000 }],
    furniture: [
      { type: 'toilet', label: 'Enclosed Porcelain Toilet WC 1', cat: 'bath', x: midX + 600, y: h - 500, w: 450, d: 700, h: 800, icon: 'toilet' },
      { type: 'toilet', label: 'Enclosed Porcelain Toilet WC 2', cat: 'bath', x: midX + 1300, y: h - 500, w: 450, d: 700, h: 800, icon: 'toilet' },
      { type: 'vanity', label: 'Dual Basin Vanity Wash Station & Taps', cat: 'bath', x: w - 800, y: h - 500, w: 1200, d: 500, h: 850, icon: 'sink' },
      { type: 'bathtub', label: 'Spa Soaking Tub / Jacuzzi', cat: 'bath', x: w - 900, y: midY + 800, w: 1600, d: 800, h: 600, icon: 'bath' },
    ],
  });

  return createCADPlan(id, name, kind === 'hotel' ? 'hospitality' : 'commercial', desc, w, h, rooms, {
    hasPorch: true,
    porchW: Math.min(6000, w * 0.45),
  });
}

// =========================================================================
// 50 COMPLETE ARCHITECTURAL DEMO PLANS (FULLY FURNISHED WITH ALL FUNCTIONS)
// =========================================================================
export const sampleProjects: CADProject[] = [
  // ----------------------------------------------------
  // CATEGORY 1: RESIDENTIAL APARTMENTS (10 PLANS)
  // ----------------------------------------------------
  buildResidentialPlan(
    'proj_studio_compact',
    '1. Modern Studio Loft (30 sqm)',
    'Compact open-concept urban studio apartment with fold-out queen bed, modular kitchenette, study nook, storage, gallery, and ensuite bathroom.',
    7000,
    5500,
    1
  ),

  buildResidentialPlan(
    'proj_1bhk_urban',
    '2. 1 BHK Urban Living (56 sqm)',
    'Practical 1-bedroom flat layout with private master bedroom, dedicated living/dining, open kitchen, storage pantry, gallery balcony, and car porch.',
    8000,
    7500,
    1
  ),

  buildResidentialPlan(
    'proj_2bhk_modern',
    '3. 2 BHK Modern Residence (80 sqm)',
    'Contemporary 2-bedroom residential apartment with living room, dining hall, gourmet kitchen, master suite with attached bath, storage utility, and viewing balcony.',
    10000,
    8000,
    2
  ),

  buildResidentialPlan(
    'proj_3bhk_family',
    '4. 3 BHK Family Apartment (140 sqm)',
    'Spacious 3-bedroom floor plan with grand foyer, living hall, formal dining, modular kitchen, storage room, gallery balcony, and 3 attached bathrooms.',
    14000,
    10000,
    3
  ),

  buildResidentialPlan(
    'proj_1bhk_deluxe',
    '5. 1 BHK Deluxe with Balcony (65 sqm)',
    'Spacious single bedroom with walk-in wardrobe, open kitchen island, storage utility, viewing balcony gallery, and parking bay.',
    8500,
    7500,
    1
  ),

  buildResidentialPlan(
    'proj_2bhk_luxury',
    '6. 2 BHK Luxury Corner Flat (96 sqm)',
    'Premium dual-balcony corner apartment with foyer entrance, 2 master suites, dining table, kitchen, and storage room.',
    12000,
    8000,
    2
  ),

  buildResidentialPlan(
    'proj_3bhk_penthouse',
    '7. 3 BHK Sky Penthouse (180 sqm)',
    'Top-floor penthouse with private rooftop terrace gallery, wrap-around glazing, living lounge, dining hall, and jacuzzi master bath.',
    15000,
    12000,
    3,
    true
  ),

  buildResidentialPlan(
    'proj_4bhk_duplex',
    '8. 4 BHK Duplex Residence (220 sqm)',
    'Grand double-height residence with 4 luxury bedrooms, family TV lounge, dining hall, storage room, gallery balcony, and staff quarters.',
    18000,
    12000,
    4
  ),

  buildResidentialPlan(
    'proj_micro_studio',
    '9. Micro Studio Minimalist (22 sqm)',
    'Space-saving micro-apartment with Murphy fold bed, compact galley kitchen, fold-down study desk, and wet bathroom.',
    5500,
    4500,
    1
  ),

  buildResidentialPlan(
    'proj_industrial_loft',
    '10. Industrial Loft Apartment (110 sqm)',
    'Exposed brick wall aesthetic loft with open bedroom mezzanine, island bar kitchen, dining table, gallery, and luxury bathtub.',
    13000,
    8500,
    2
  ),

  // ----------------------------------------------------
  // CATEGORY 2: VILLAS & HOUSES (10 PLANS)
  // ----------------------------------------------------
  buildLuxuryVillaPlan(
    'proj_villa_luxury_pool',
    '11. 3 BHK Luxury Villa with Pool (280 sqm)',
    'Double-fronted luxury estate with private swimming pool, sun loungers, car porch with sedan, grand living, dining, and master retreat.'
  , 16000, 11000),

  buildLuxuryVillaPlan(
    'proj_bungalow_garden',
    '12. 2 BHK Garden Bungalow (160 sqm)',
    'Single-storey bungalow with perimeter landscape garden lawns, car portico, living hall, gourmet kitchen, and 2 ensuite bedrooms.'
  , 13000, 9500),

  buildLuxuryVillaPlan(
    'proj_grand_mansion',
    '13. 4 BHK Grand Estate Mansion (450 sqm)',
    'Executive presidential mansion with double car garage, grand double-height foyer, banquet dining, swimming pool, and 4 master suites.'
  , 20000, 14000),

  buildLuxuryVillaPlan(
    'proj_eco_courtyard',
    '14. Eco Courtyard Passive Home (210 sqm)',
    'Sustainable residence centered around a central open-sky courtyard with natural cross-ventilation, solar shading, and garden deck.'
  , 14000, 10000),

  buildLuxuryVillaPlan(
    'proj_beach_house',
    '15. Mediterranean Beach House (250 sqm)',
    'Coastal villa with expansive ocean-view glass sliding doors, outdoor infinity deck, whitewashed walls, and open kitchen bar.'
  , 16000, 10500),

  buildLuxuryVillaPlan(
    'proj_modern_farmhouse',
    '16. Modern Farmhouse (320 sqm)',
    'Rustic-modern farmhouse with wrap-around porch, vaulted living room, double fireplace, kitchen island, and car garage.'
  , 17000, 12000),

  buildLuxuryVillaPlan(
    'proj_townhouse',
    '17. Contemporary Townhouse (180 sqm)',
    'Multi-level urban townhouse with ground-floor car parking, second-floor open living/dining, and top-floor master suite with balcony.'
  , 9000, 14000),

  buildLuxuryVillaPlan(
    'proj_twin_villa',
    '18. G+1 Twin Villa / Semi-Detached (240 sqm)',
    'Symmetric twin villa layout with private driveway, landscaped front yard, living lounge, dining, and upper sleeping quarters.'
  , 14000, 11000),

  buildLuxuryVillaPlan(
    'proj_row_house',
    '19. Urban Row House (150 sqm)',
    'Narrow-lot urban row house optimizing natural light with skylights, open-plan living, kitchen island, and rooftop terrace.'
  , 8000, 13000),

  buildLuxuryVillaPlan(
    'proj_zen_pavilion',
    '20. Japanese Zen Pavilion (190 sqm)',
    'Minimalist residence with tatami-inspired aesthetic, sliding shoji screens, rock garden, tea room, and cedar soaking tub.'
  , 13000, 10000),

  // ----------------------------------------------------
  // CATEGORY 3: OFFICES & WORKSPACES (8 PLANS)
  // ----------------------------------------------------
  buildCommercialOfficePlan(
    'proj_tech_startup',
    '21. Open-Plan Tech Startup Office (200 sqm)',
    'Agile office layout with 16 hot-desk workstations, glass phone booths, collaborative scrum lounge, and barista coffee bar.'
  , 15000, 10000, 'tech'),

  buildCommercialOfficePlan(
    'proj_corporate_hq',
    '22. Executive Corporate HQ (350 sqm)',
    'High-end corporate office suite with corner CEO office, 14-person executive boardroom, reception lobby, and private terrace.'
  , 18000, 13000, 'hq'),

  buildCommercialOfficePlan(
    'proj_legal_chambers',
    '23. Legal Chambers & Partner Suites (180 sqm)',
    'Traditional law firm layout with 4 private partner offices, legal library, paralegal workstations, and client conference room.'
  , 14000, 9500, 'hq'),

  buildCommercialOfficePlan(
    'proj_coworking_hub',
    '24. Modern Co-Working Community Hub (300 sqm)',
    'Flexible shared workspace with dedicated desks, private 4-person team pods, event amphitheater, and community kitchen.'
  , 17000, 12000, 'cowork'),

  buildCommercialOfficePlan(
    'proj_creative_agency',
    '25. Creative Agency Design Studio (220 sqm)',
    'Inspiring open studio with moodboard pinup walls, brainstorm bleachers, editing suites, and client presentation lounge.'
  , 15000, 11000, 'tech'),

  buildCommercialOfficePlan(
    'proj_bank_branch',
    '26. Retail Bank Branch & Wealth Center (260 sqm)',
    'Financial branch layout with teller counters, ATM vestibule, private wealth advisory rooms, secure vault, and customer lounge.'
  , 16000, 11500, 'hq'),

  buildCommercialOfficePlan(
    'proj_agile_scrum_suite',
    '27. Agile Scrum Software Suite (190 sqm)',
    'Engineering workspace with 3 scrum team pods, standup board areas, continuous integration server rack, and relaxation room.'
  , 14000, 10000, 'tech'),

  buildCommercialOfficePlan(
    'proj_medical_clinic',
    '28. Medical Specialists Clinic (240 sqm)',
    'Healthcare facility with patient reception, 4 examination suites with wash sinks, minor procedure room, and pharmacy counter.'
  , 16000, 11000, 'clinic'),

  // ----------------------------------------------------
  // CATEGORY 4: COMMERCIAL & RETAIL (8 PLANS)
  // ----------------------------------------------------
  buildHospitalityRetailPlan(
    'proj_specialty_cafe',
    '29. Specialty Coffee Shop & Bakery (120 sqm)',
    'Artisanal café with front espresso bar, pastry display, banquet booth seating, outdoor patio dining, and commercial kitchen.'
  , 12000, 8000, 'dining'),

  buildHospitalityRetailPlan(
    'proj_fine_dining',
    '30. Fine Dining Restaurant (280 sqm)',
    'Upscale restaurant layout with greeting host stand, cocktail bar counter, 60-cover dining room, and professional chef kitchen.'
  , 17000, 12000, 'dining'),

  buildHospitalityRetailPlan(
    'proj_fashion_boutique',
    '31. Designer Fashion Boutique (150 sqm)',
    'Luxury apparel boutique with perimeter garment display racks, central accessory island, fitting suites, and cashier desk.'
  , 13000, 9000, 'retail'),

  buildHospitalityRetailPlan(
    'proj_supermarket',
    '32. Neighborhood Supermarket (380 sqm)',
    'Retail grocery store with organized gondola aisles, fresh produce display, refrigerated dairy cases, and 3 checkout lanes.'
  , 20000, 14000, 'retail'),

  buildHospitalityRetailPlan(
    'proj_pharmacy',
    '33. Modern Community Pharmacy (110 sqm)',
    'Healthcare pharmacy with OTC retail shelves, prescription dispensing counter, consultation room, and secure drug storage.'
  , 11000, 8000, 'retail'),

  buildHospitalityRetailPlan(
    'proj_jewelry_store',
    '34. Luxury Jewelry & Watch Store (90 sqm)',
    'High-security luxury store with glass display vitrines, VIP consultation room, reinforced vault room, and security guard station.'
  , 10000, 7500, 'retail'),

  buildHospitalityRetailPlan(
    'proj_electronics_store',
    '35. Consumer Electronics Store (220 sqm)',
    'Tech showroom with interactive product demonstration tables, accessory display walls, technical support desk, and warehouse stockroom.'
  , 15000, 11000, 'retail'),

  buildHospitalityRetailPlan(
    'proj_fitness_gym',
    '36. Fitness Gym & Yoga Studio (320 sqm)',
    'Health club with cardio machine zone, free-weights area, wood-floored yoga/pilates studio, and locker shower rooms.'
  , 18000, 13000, 'spa'),

  // ----------------------------------------------------
  // CATEGORY 5: HOSPITALITY & SUITES (7 PLANS)
  // ----------------------------------------------------
  buildHospitalityRetailPlan(
    'proj_hotel_suite_5star',
    '37. 5-Star Hotel Executive Suite (85 sqm)',
    'Luxury hospitality suite with foyer, wet bar, living parlor, king bedroom, and 5-fixture marble bathroom with freestanding tub.'
  , 11000, 8000, 'hotel'),

  buildHospitalityRetailPlan(
    'proj_presidential_suite',
    '38. Presidential VIP Hotel Suite (240 sqm)',
    'Ultra-luxury presidential suite with grand salon, 8-seater dining, butler pantry, king master with panoramic balcony, and spa bathroom.'
  , 17000, 12000, 'hotel'),

  buildHospitalityRetailPlan(
    'proj_day_spa',
    '39. Day Spa & Wellness Retreat (260 sqm)',
    'Soothing spa with hydrotherapy vitality pool, steam sauna rooms, 4 private massage treatment rooms, and tea relaxation lounge.'
  , 16000, 11500, 'spa'),

  buildHospitalityRetailPlan(
    'proj_boutique_bb',
    '40. Boutique Bed & Breakfast (300 sqm)',
    'Charming 4-key inn with communal country kitchen, fireside guest salon, breakfast veranda, and 4 private ensuite guest rooms.'
  , 17000, 12000, 'hotel'),

  buildHospitalityRetailPlan(
    'proj_poolside_cabana',
    '41. Resort Poolside VIP Cabana (60 sqm)',
    'Private poolside cabana with daybed lounge, wet bar, outdoor rain shower, and private plunge pool access.'
  , 8500, 7000, 'hotel'),

  buildHospitalityRetailPlan(
    'proj_airport_lounge',
    '42. Airport VIP First-Class Lounge (350 sqm)',
    'Exclusive airline lounge with private sleep pods, buffet dining line, shower suites, business workstations, and cocktail bar.'
  , 19000, 13000, 'hotel'),

  buildHospitalityRetailPlan(
    'proj_beach_resort_villa',
    '43. Overwater Beach Resort Villa (160 sqm)',
    'Tropical overwater bungalow with glass floor viewing panels, outdoor infinity plunge pool, catamaran net, and sunset daybed.'
  , 13000, 9500, 'hotel'),

  // ----------------------------------------------------
  // CATEGORY 6: INDUSTRIAL & SPECIALTY (7 PLANS)
  // ----------------------------------------------------
  buildCommercialOfficePlan(
    'proj_fab_lab',
    '44. High-Tech Fab Lab & Maker Space (250 sqm)',
    'Digital fabrication workshop with 3D printer farm, CNC laser cutter room, electronics assembly benches, and design software lab.'
  , 16000, 11000, 'tech'),

  buildCommercialOfficePlan(
    'proj_architecture_studio',
    '45. Architecture & Design Studio (280 sqm)',
    'Creative architectural firm with physical model shop, material sample library, large-format drawing pinup boards, and CAD workstations.'
  , 17000, 12000, 'tech'),

  buildCommercialOfficePlan(
    'proj_logistics_hub',
    '46. Logistics Warehouse & Distribution (400 sqm)',
    'Industrial distribution depot with 2 loading dock bays, high-bay pallet racking, forklift staging zone, and logistics dispatch office.'
  , 22000, 15000, 'hq'),

  buildCommercialOfficePlan(
    'proj_photo_studio',
    '47. Photography & Video Soundstage (220 sqm)',
    'Production studio with infinity cyclorama wall, ceiling lighting grid, makeup & wardrobe room, client viewing lounge, and gear storage.'
  , 15000, 11000, 'tech'),

  buildHospitalityRetailPlan(
    'proj_microbrewery',
    '48. Microbrewery & Tasting Taproom (320 sqm)',
    'Craft brewery layout with visible stainless fermentation tanks, brewhouse, cold storage keg room, and rustic taproom bar.'
  , 18000, 12500, 'dining'),

  buildCommercialOfficePlan(
    'proj_auto_service',
    '49. Automobile Service & Tuning Center (380 sqm)',
    'Automotive repair facility with 4 hydraulic service lifts, diagnostic computer bay, tire alignment zone, customer waiting lounge, and parts counter.'
  , 20000, 14000, 'hq'),

  buildHospitalityRetailPlan(
    'proj_art_gallery',
    '50. Contemporary Art Gallery & Exhibition (300 sqm)',
    'Minimalist gallery with museum-standard track lighting, moveable display partition walls, sculpture pedestals, reception desk, and secure art vault.'
  , 17000, 12500, 'retail'),
];
