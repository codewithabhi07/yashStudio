import { CADEntity, CADProject } from '@/types/cad';
import { calculateRoomMetrics } from '../geometry/architectural';

export interface AICADResult {
  message: string;
  createdEntities?: CADEntity[];
  modifiedEntities?: CADEntity[];
  deletedEntityIds?: string[];
  metrics?: Record<string, string | number>;
  suggestedAction?: string;
}

export function processAICADPrompt(prompt: string, currentProject: CADProject): AICADResult {
  const p = prompt.toLowerCase().trim();

  // 1. Calculate Area / Metrics query
  if (p.includes('calculate') || p.includes('area') || p.includes('metrics') || p.includes('size')) {
    let totalRoomArea = 0;
    let wallCount = 0;
    let doorCount = 0;
    let windowCount = 0;
    let furnitureCount = 0;

    for (const ent of currentProject.entities) {
      if (ent.type === 'room') {
        const m = calculateRoomMetrics(ent);
        totalRoomArea += m.areaSqM;
      } else if (ent.type === 'wall') {
        wallCount++;
      } else if (ent.type === 'door') {
        doorCount++;
      } else if (ent.type === 'window') {
        windowCount++;
      } else if (ent.type === 'furniture') {
        furnitureCount++;
      }
    }

    return {
      message: `Project Metrics for "${currentProject.name}":\n• Total Carpet Area: ${totalRoomArea.toFixed(1)} m² (${(totalRoomArea * 10.7639).toFixed(1)} sq ft)\n• Total Walls: ${wallCount} elements\n• Doors: ${doorCount} | Windows: ${windowCount}\n• Furniture & MEP Fixtures: ${furnitureCount}`,
      metrics: {
        totalAreaSqM: totalRoomArea,
        totalAreaSqFt: totalRoomArea * 10.7639,
        wallCount,
        doorCount,
        windowCount,
      },
    };
  }

  // 2. Room generation e.g. "create a 6m x 4m room" or "add a 5000x4000 bedroom"
  const roomMatch = p.match(/(?:create|add|draw|make)(?:\s+a)?\s+(\d+(?:\.\d+)?)\s*(?:m|meter|meters|mm)?\s*(?:x|by|\*)\s*(\d+(?:\.\d+)?)\s*(?:m|meter|meters|mm)?\s*(?:room|bedroom|kitchen|office|space|hall)?/i);
  if (roomMatch) {
    let w = parseFloat(roomMatch[1]);
    let h = parseFloat(roomMatch[2]);
    // Convert to mm if specified in meters (values < 50 are usually in meters)
    if (w < 50) w *= 1000;
    if (h < 50) h *= 1000;

    const startX = 0;
    const startY = 0;
    const layerId = currentProject.activeLayerId || 'layer_walls';

    const entities: CADEntity[] = [
      {
        id: 'ai_wall_' + Math.random().toString(36).substring(2, 7),
        type: 'wall',
        layerId,
        start: { x: startX, y: startY },
        end: { x: startX + w, y: startY },
        thickness: 200,
        height: 2800,
        wallType: 'exterior',
        material: 'brick',
      },
      {
        id: 'ai_wall_' + Math.random().toString(36).substring(2, 7),
        type: 'wall',
        layerId,
        start: { x: startX + w, y: startY },
        end: { x: startX + w, y: startY + h },
        thickness: 200,
        height: 2800,
        wallType: 'exterior',
        material: 'brick',
      },
      {
        id: 'ai_wall_' + Math.random().toString(36).substring(2, 7),
        type: 'wall',
        layerId,
        start: { x: startX + w, y: startY + h },
        end: { x: startX, y: startY + h },
        thickness: 200,
        height: 2800,
        wallType: 'exterior',
        material: 'brick',
      },
      {
        id: 'ai_wall_' + Math.random().toString(36).substring(2, 7),
        type: 'wall',
        layerId,
        start: { x: startX, y: startY + h },
        end: { x: startX, y: startY },
        thickness: 200,
        height: 2800,
        wallType: 'exterior',
        material: 'brick',
      },
      {
        id: 'ai_room_' + Math.random().toString(36).substring(2, 7),
        type: 'room',
        layerId: 'layer_rooms',
        points: [
          { x: startX, y: startY },
          { x: startX + w, y: startY },
          { x: startX + w, y: startY + h },
          { x: startX, y: startY + h },
        ],
        name: 'AI Designed Room',
        floorMaterial: 'hardwood',
        ceilingHeight: 2800,
      },
    ];

    return {
      message: `Generated a ${(w / 1000).toFixed(1)}m × ${(h / 1000).toFixed(1)}m room with 4 parametric walls and floor area of ${((w * h) / 1000000).toFixed(1)} m².`,
      createdEntities: entities,
    };
  }

  // 3. Add Door e.g. "add a 900mm door"
  if (p.includes('door')) {
    const doorEnt: CADEntity = {
      id: 'ai_door_' + Math.random().toString(36).substring(2, 7),
      type: 'door',
      layerId: 'layer_doors',
      position: { x: 2000, y: 0 },
      width: 900,
      doorType: 'single',
      swingAngle: 90,
      openDirection: 'inward',
      rotation: 0,
    };
    return {
      message: `Added a 900mm single swing architectural door at coordinates (2000, 0).`,
      createdEntities: [doorEnt],
    };
  }

  // 4. Add Window e.g. "add a window"
  if (p.includes('window')) {
    const winEnt: CADEntity = {
      id: 'ai_win_' + Math.random().toString(36).substring(2, 7),
      type: 'window',
      layerId: 'layer_doors',
      position: { x: 3500, y: 0 },
      width: 1500,
      windowType: 'double',
      height: 1400,
      elevation: 900,
      rotation: 0,
    };
    return {
      message: `Added a 1500mm double casement window at coordinates (3500, 0).`,
      createdEntities: [winEnt],
    };
  }

  // 5. Add Sofa / Furniture e.g. "add sofa", "add king bed", "add dining table"
  if (p.includes('sofa') || p.includes('couch')) {
    const f: CADEntity = {
      id: 'ai_fur_' + Math.random().toString(36).substring(2, 7),
      type: 'furniture',
      layerId: 'layer_furniture',
      position: { x: 2500, y: 2500 },
      width: 2200,
      depth: 900,
      height: 800,
      category: 'living',
      modelType: 'sofa-3seat',
      label: '3-Seat Sofa',
      iconType: 'sofa',
    };
    return {
      message: `Placed a 2.2m 3-Seat Designer Sofa at (2500, 2500).`,
      createdEntities: [f],
    };
  }

  if (p.includes('bed')) {
    const f: CADEntity = {
      id: 'ai_fur_' + Math.random().toString(36).substring(2, 7),
      type: 'furniture',
      layerId: 'layer_furniture',
      position: { x: 3000, y: 3000 },
      width: 1900,
      depth: 2100,
      height: 1000,
      category: 'bedroom',
      modelType: 'bed-king',
      label: 'King Bed',
      iconType: 'bed',
    };
    return {
      message: `Placed a King Bed (1.9m × 2.1m) at (3000, 3000).`,
      createdEntities: [f],
    };
  }

  // 6. Generic CAD command response
  return {
    message: `Analyzed instruction "${prompt}". Ready to execute structural generation. Tip: You can type "Create a 5m x 4m bedroom", "Add a 900mm door", "Place a sofa", or "Calculate total area".`,
  };
}
