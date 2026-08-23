import * as THREE from 'three';
import { CADProject, WallEntity, RoomEntity, FurnitureEntity } from '@/types/cad';
import { getWallPolygon } from '@/lib/geometry/architectural';

export interface Generated3DScene {
  group: THREE.Group;
  materials: THREE.Material[];
  geometries: THREE.BufferGeometry[];
}

export function generate3DSceneFromCAD(
  project: CADProject,
  renderMode: 'realistic' | 'clay' | 'wireframe' = 'realistic'
): Generated3DScene {
  const root = new THREE.Group();
  const materials: THREE.Material[] = [];
  const geometries: THREE.BufferGeometry[] = [];

  // Material helpers
  const getWallMaterial = (wall: WallEntity): THREE.Material => {
    if (renderMode === 'wireframe') {
      const mat = new THREE.MeshBasicMaterial({ wireframe: true, color: 0x00e5ff });
      materials.push(mat);
      return mat;
    }
    if (renderMode === 'clay') {
      const mat = new THREE.MeshStandardMaterial({
        color: 0xf1f5f9,
        roughness: 0.85,
        metalness: 0.05,
      });
      materials.push(mat);
      return mat;
    }

    // Realistic
    let color = 0xd1d5db;
    if (wall.material === 'brick') color = 0x991b1b;
    else if (wall.material === 'concrete') color = 0x64748b;
    else if (wall.material === 'glass') color = 0x60a5fa;
    else if (wall.material === 'wood') color = 0xb45309;

    const mat = new THREE.MeshStandardMaterial({
      color,
      roughness: wall.material === 'glass' ? 0.1 : 0.7,
      metalness: wall.material === 'glass' ? 0.9 : 0.1,
      transparent: wall.material === 'glass',
      opacity: wall.material === 'glass' ? 0.45 : 1.0,
    });
    materials.push(mat);
    return mat;
  };

  const getFloorMaterial = (room: RoomEntity): THREE.Material => {
    if (renderMode === 'wireframe') {
      const mat = new THREE.MeshBasicMaterial({ wireframe: true, color: 0x3b82f6 });
      materials.push(mat);
      return mat;
    }
    if (renderMode === 'clay') {
      const mat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.9 });
      materials.push(mat);
      return mat;
    }

    let color = 0x94a3b8;
    if (room.floorMaterial === 'hardwood') color = 0xd97706;
    else if (room.floorMaterial === 'tile') color = 0xf8fafc;
    else if (room.floorMaterial === 'marble') color = 0xe0e7ff;
    else if (room.floorMaterial === 'carpet') color = 0x475569;

    const mat = new THREE.MeshStandardMaterial({
      color,
      roughness: room.floorMaterial === 'tile' || room.floorMaterial === 'marble' ? 0.2 : 0.8,
      metalness: room.floorMaterial === 'marble' ? 0.2 : 0.05,
    });
    materials.push(mat);
    return mat;
  };

  // Convert CAD mm to Three.js meters (scale factor 0.001)
  const SCALE = 0.001;

  // 1. Generate 3D Walls
  for (const entity of project.entities) {
    if (entity.type === 'wall') {
      const poly = getWallPolygon(entity);
      const height = (entity.height || 2800) * SCALE;

      const shape = new THREE.Shape();
      shape.moveTo(poly.p1.x * SCALE, -poly.p1.y * SCALE);
      shape.lineTo(poly.p2.x * SCALE, -poly.p2.y * SCALE);
      shape.lineTo(poly.p3.x * SCALE, -poly.p3.y * SCALE);
      shape.lineTo(poly.p4.x * SCALE, -poly.p4.y * SCALE);
      shape.closePath();

      const extrudeSettings: THREE.ExtrudeGeometryOptions = {
        depth: height,
        bevelEnabled: false,
      };

      const geo = new THREE.ExtrudeGeometry(shape, extrudeSettings);
      geo.rotateX(-Math.PI / 2); // Orient UP along Y axis

      const mesh = new THREE.Mesh(geo, getWallMaterial(entity));
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      root.add(mesh);

      geometries.push(geo);

      // Edge outline
      const edges = new THREE.EdgesGeometry(geo);
      const lineMat = new THREE.LineBasicMaterial({ color: 0x1e293b, linewidth: 1 });
      const wireframeLines = new THREE.LineSegments(edges, lineMat);
      root.add(wireframeLines);
      geometries.push(edges);
      materials.push(lineMat);
    }

    // 2. Generate 3D Floors / Rooms
    if (entity.type === 'room' && entity.points.length > 2) {
      const shape = new THREE.Shape();
      shape.moveTo(entity.points[0].x * SCALE, -entity.points[0].y * SCALE);
      for (let i = 1; i < entity.points.length; i++) {
        shape.lineTo(entity.points[i].x * SCALE, -entity.points[i].y * SCALE);
      }
      shape.closePath();

      const geo = new THREE.ShapeGeometry(shape);
      geo.rotateX(-Math.PI / 2); // Floor lies flat in X-Z plane

      const mesh = new THREE.Mesh(geo, getFloorMaterial(entity));
      mesh.position.y = 0.01; // Slightly above ground grid
      mesh.receiveShadow = true;
      root.add(mesh);

      geometries.push(geo);
    }

    // 3. Generate 3D Doors
    if (entity.type === 'door') {
      const dw = (entity.width || 900) * SCALE;
      const dh = 2.1; // 2.1m standard door height
      const dt = 0.05; // 50mm door thickness

      const doorGroup = new THREE.Group();
      doorGroup.position.set(entity.position.x * SCALE, 0, entity.position.y * SCALE);
      doorGroup.rotation.y = (-(entity.rotation || 0) * Math.PI) / 180;

      const woodDoorMat = new THREE.MeshStandardMaterial({ color: 0x854d0e, roughness: 0.6 });
      const chromeKnobMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.9, roughness: 0.1 });
      materials.push(woodDoorMat, chromeKnobMat);

      // Frame / Outer casing
      const frameGeo = new THREE.BoxGeometry(dw + 0.1, dh + 0.05, dt + 0.05);
      frameGeo.translate(0, (dh + 0.05) / 2, 0);
      const frameMesh = new THREE.Mesh(frameGeo, woodDoorMat);

      // Swung Door Leaf (opened 30 deg)
      const leafGroup = new THREE.Group();
      leafGroup.position.set(-dw / 2, 0, 0); // Hinge at left jamb
      leafGroup.rotation.y = -Math.PI / 6; // 30 deg open

      const leafGeo = new THREE.BoxGeometry(dw, dh - 0.05, dt);
      leafGeo.translate(dw / 2, (dh - 0.05) / 2, 0);
      const leafMesh = new THREE.Mesh(leafGeo, woodDoorMat);

      // Door Handle / Knob
      const handleGeo = new THREE.CylinderGeometry(0.015, 0.015, 0.12, 16);
      handleGeo.rotateX(Math.PI / 2);
      handleGeo.translate(dw * 0.85, 1.0, dt / 2 + 0.04);
      const handleMesh = new THREE.Mesh(handleGeo, chromeKnobMat);

      leafGroup.add(leafMesh, handleMesh);
      doorGroup.add(frameMesh, leafGroup);
      root.add(doorGroup);
    }

    // 4. Generate 3D Windows
    if (entity.type === 'window') {
      const ww = (entity.width || 1400) * SCALE;
      const wh = (entity.height || 1200) * SCALE;
      const sillH = (entity.elevation || 900) * SCALE;
      const wt = 0.08;

      const winGroup = new THREE.Group();
      winGroup.position.set(entity.position.x * SCALE, sillH, entity.position.y * SCALE);
      winGroup.rotation.y = (-(entity.rotation || 0) * Math.PI) / 180;

      const frameMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.5 });
      const glassMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, metalness: 0.9, roughness: 0.1, transparent: true, opacity: 0.4 });
      materials.push(frameMat, glassMat);

      // Window Frame
      const winFrameGeo = new THREE.BoxGeometry(ww, wh, wt);
      winFrameGeo.translate(0, wh / 2, 0);
      winGroup.add(new THREE.Mesh(winFrameGeo, frameMat));

      // Window Glass Pane
      const glassGeo = new THREE.BoxGeometry(ww - 0.1, wh - 0.1, 0.02);
      glassGeo.translate(0, wh / 2, 0);
      winGroup.add(new THREE.Mesh(glassGeo, glassMat));

      root.add(winGroup);
    }

    // 5. Generate 3D Furniture & Home Fixtures (Procedural Detailed Models)
    if (entity.type === 'furniture') {
      const fw = (entity.width || 1000) * SCALE;
      const fd = (entity.depth || 1000) * SCALE;
      const fh = (entity.height || 750) * SCALE;
      const posX = entity.position.x * SCALE;
      const posZ = entity.position.y * SCALE;
      const rotY = -(entity.rotation || 0) * (Math.PI / 180);

      const itemGroup = new THREE.Group();
      itemGroup.position.set(posX, 0, posZ);
      itemGroup.rotation.y = rotY;

      const model = entity.modelType?.toLowerCase() || '';

      // Standard materials
      const woodMat = new THREE.MeshStandardMaterial({ color: 0x854d0e, roughness: 0.6 });
      const mattressMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.9 });
      const pillowMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.8 });
      const fabricMat = new THREE.MeshStandardMaterial({ color: 0x3b82f6, roughness: 0.8 });
      const leatherMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.4 });
      const chromeMat = new THREE.MeshStandardMaterial({ color: 0xd1d5db, metalness: 0.9, roughness: 0.2 });
      const porcelainMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.1 });
      const glassMat = new THREE.MeshStandardMaterial({ color: 0x93c5fd, transparent: true, opacity: 0.5, roughness: 0.1 });
      const plantMat = new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.6 });
      const stoneMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.5 });

      materials.push(woodMat, mattressMat, pillowMat, fabricMat, leatherMat, chromeMat, porcelainMat, glassMat, plantMat, stoneMat);

      if (model.includes('bed')) {
        // BED: Base frame + Mattress + Headboard + Pillows
        const baseGeo = new THREE.BoxGeometry(fw, 0.25, fd);
        baseGeo.translate(0, 0.125, 0);
        itemGroup.add(new THREE.Mesh(baseGeo, woodMat));

        const matGeo = new THREE.BoxGeometry(fw * 0.95, 0.25, fd * 0.92);
        matGeo.translate(0, 0.375, 0.05);
        itemGroup.add(new THREE.Mesh(matGeo, mattressMat));

        const headGeo = new THREE.BoxGeometry(fw, fh, 0.1);
        headGeo.translate(0, fh / 2, -fd / 2 + 0.05);
        itemGroup.add(new THREE.Mesh(headGeo, woodMat));

        // 2 Pillows
        const pGeo = new THREE.BoxGeometry(fw * 0.35, 0.1, fd * 0.2);
        const p1 = new THREE.Mesh(pGeo, pillowMat);
        p1.position.set(-fw * 0.22, 0.55, -fd * 0.3);
        const p2 = new THREE.Mesh(pGeo, pillowMat);
        p2.position.set(fw * 0.22, 0.55, -fd * 0.3);
        itemGroup.add(p1, p2);
      } else if (model.includes('sofa') || model.includes('armchair')) {
        // SOFA / ARMCHAIR: Seat + Backrest + Armrests
        const seatGeo = new THREE.BoxGeometry(fw, 0.4, fd * 0.85);
        seatGeo.translate(0, 0.2, 0.05);
        itemGroup.add(new THREE.Mesh(seatGeo, fabricMat));

        const backGeo = new THREE.BoxGeometry(fw, fh, 0.2);
        backGeo.translate(0, fh / 2, -fd / 2 + 0.1);
        itemGroup.add(new THREE.Mesh(backGeo, leatherMat));

        // Armrests
        const armGeo = new THREE.BoxGeometry(0.15, fh * 0.7, fd);
        const armL = new THREE.Mesh(armGeo, leatherMat);
        armL.position.set(-fw / 2 + 0.075, (fh * 0.7) / 2, 0);
        const armR = new THREE.Mesh(armGeo, leatherMat);
        armR.position.set(fw / 2 - 0.075, (fh * 0.7) / 2, 0);
        itemGroup.add(armL, armR);
      } else if (model.includes('toilet')) {
        // TOILET WC: Tank + Bowl + Chrome Flush Button
        const tankGeo = new THREE.BoxGeometry(fw, 0.45, fd * 0.35);
        tankGeo.translate(0, 0.55, -fd * 0.3);
        itemGroup.add(new THREE.Mesh(tankGeo, porcelainMat));

        const bowlGeo = new THREE.CylinderGeometry(fw * 0.45, fw * 0.35, 0.4, 16);
        bowlGeo.translate(0, 0.2, 0.1);
        itemGroup.add(new THREE.Mesh(bowlGeo, porcelainMat));

        const flushBtn = new THREE.CylinderGeometry(0.03, 0.03, 0.02, 12);
        const flushMesh = new THREE.Mesh(flushBtn, chromeMat);
        flushMesh.position.set(0, 0.78, -fd * 0.3);
        itemGroup.add(flushMesh);
      } else if (model.includes('bathtub') || model.includes('jacuzzi')) {
        // BATHTUB: Oval Porcelain Tub + Chrome Faucet Tap
        const tubGeo = new THREE.CylinderGeometry(fw * 0.48, fw * 0.4, fh, 32);
        tubGeo.scale(1, 1, fd / fw);
        tubGeo.translate(0, fh / 2, 0);
        itemGroup.add(new THREE.Mesh(tubGeo, porcelainMat));

        // Tap Faucet
        const tapGeo = new THREE.CylinderGeometry(0.02, 0.02, 0.2, 12);
        const tapMesh = new THREE.Mesh(tapGeo, chromeMat);
        tapMesh.position.set(0, fh + 0.1, -fd * 0.35);
        itemGroup.add(tapMesh);
      } else if (model.includes('sink') || model.includes('vanity')) {
        // SINK & VANITY BASIN + TAP
        const vanGeo = new THREE.BoxGeometry(fw, fh * 0.85, fd);
        vanGeo.translate(0, (fh * 0.85) / 2, 0);
        itemGroup.add(new THREE.Mesh(vanGeo, woodMat));

        const basinGeo = new THREE.BoxGeometry(fw * 0.7, 0.05, fd * 0.6);
        basinGeo.translate(0, fh * 0.85 + 0.025, 0);
        itemGroup.add(new THREE.Mesh(basinGeo, porcelainMat));

        // Goose-neck Chrome Tap
        const tapSpout = new THREE.TorusGeometry(0.08, 0.015, 8, 16, Math.PI);
        tapSpout.rotateZ(Math.PI / 2);
        const tapSpoutMesh = new THREE.Mesh(tapSpout, chromeMat);
        tapSpoutMesh.position.set(0, fh * 0.85 + 0.15, -fd * 0.15);
        itemGroup.add(tapSpoutMesh);
      } else if (model.includes('shower')) {
        // GLASS SHOWER ENCLOSURE
        const glassGeo = new THREE.BoxGeometry(fw, fh, fd);
        glassGeo.translate(0, fh / 2, 0);
        itemGroup.add(new THREE.Mesh(glassGeo, glassMat));

        const headGeo = new THREE.CylinderGeometry(0.1, 0.1, 0.03, 16);
        const headMesh = new THREE.Mesh(headGeo, chromeMat);
        headMesh.position.set(0, fh - 0.2, 0);
        itemGroup.add(headMesh);
      } else if (model.includes('table') || model.includes('dining') || model.includes('desk')) {
        // TABLE & DESK: Top + 4 Legs
        const topGeo = new THREE.BoxGeometry(fw, 0.06, fd);
        topGeo.translate(0, fh - 0.03, 0);
        itemGroup.add(new THREE.Mesh(topGeo, woodMat));

        const legGeo = new THREE.CylinderGeometry(0.03, 0.03, fh, 12);
        const l1 = new THREE.Mesh(legGeo, chromeMat);
        l1.position.set(-fw / 2 + 0.08, fh / 2, -fd / 2 + 0.08);
        const l2 = new THREE.Mesh(legGeo, chromeMat);
        l2.position.set(fw / 2 - 0.08, fh / 2, -fd / 2 + 0.08);
        const l3 = new THREE.Mesh(legGeo, chromeMat);
        l3.position.set(-fw / 2 + 0.08, fh / 2, fd / 2 - 0.08);
        const l4 = new THREE.Mesh(legGeo, chromeMat);
        l4.position.set(fw / 2 - 0.08, fh / 2, fd / 2 - 0.08);
        itemGroup.add(l1, l2, l3, l4);
      } else if (model.includes('car')) {
        // High-End Luxury Executive Sports Sedan / SUV
        const carPaintMat = new THREE.MeshStandardMaterial({
          color: 0x0f172a, // Obsidian Deep Gloss Black
          metalness: 0.9,
          roughness: 0.15,
        });
        const chromeAlloyMat = new THREE.MeshStandardMaterial({
          color: 0xf1f5f9,
          metalness: 0.95,
          roughness: 0.1,
        });
        const brakeCaliperMat = new THREE.MeshStandardMaterial({
          color: 0xef4444, // Red Brembo sports brake caliper
          metalness: 0.6,
          roughness: 0.3,
        });
        const tireRubberMat = new THREE.MeshStandardMaterial({
          color: 0x020617,
          roughness: 0.85,
        });
        const darkTintGlassMat = new THREE.MeshStandardMaterial({
          color: 0x1e293b,
          metalness: 0.95,
          roughness: 0.05,
          transparent: true,
          opacity: 0.75,
        });
        const ledHeadlightMat = new THREE.MeshStandardMaterial({
          color: 0xffffff,
          emissive: 0x38bdf8,
          emissiveIntensity: 0.6,
          roughness: 0.1,
        });
        const oledTaillightMat = new THREE.MeshStandardMaterial({
          color: 0xef4444,
          emissive: 0xdc2626,
          emissiveIntensity: 0.8,
          roughness: 0.1,
        });
        materials.push(carPaintMat, chromeAlloyMat, brakeCaliperMat, tireRubberMat, darkTintGlassMat, ledHeadlightMat, oledTaillightMat);

        // 1. Lower Sculpted Aerodynamic Chassis
        const chassisGeo = new THREE.BoxGeometry(fw, 0.4, fd * 0.92);
        chassisGeo.translate(0, 0.35, 0);
        itemGroup.add(new THREE.Mesh(chassisGeo, carPaintMat));

        // 2. Sloping Front Hood & Rear Trunk Lid
        const hoodGeo = new THREE.BoxGeometry(fw * 0.32, 0.28, fd * 0.88);
        hoodGeo.translate(-fw * 0.32, 0.45, 0);
        const trunkGeo = new THREE.BoxGeometry(fw * 0.22, 0.32, fd * 0.86);
        trunkGeo.translate(fw * 0.38, 0.45, 0);
        itemGroup.add(new THREE.Mesh(hoodGeo, carPaintMat), new THREE.Mesh(trunkGeo, carPaintMat));

        // 3. Tinted Greenhouse Cabin & Fastback Roof
        const cabinGeo = new THREE.BoxGeometry(fw * 0.48, 0.48, fd * 0.8);
        cabinGeo.translate(fw * 0.04, 0.78, 0);
        itemGroup.add(new THREE.Mesh(cabinGeo, darkTintGlassMat));

        // Roof Panel
        const roofGeo = new THREE.BoxGeometry(fw * 0.42, 0.04, fd * 0.76);
        roofGeo.translate(fw * 0.04, 1.02, 0);
        itemGroup.add(new THREE.Mesh(roofGeo, carPaintMat));

        // 4. 4 Realistic Alloy Rim Sports Wheels & Calipers
        const wheelRadius = 0.32;
        const wheelThick = 0.14;
        const wheelPositions = [
          { x: -fw * 0.32, z: -fd * 0.45 },
          { x: -fw * 0.32, z: fd * 0.45 },
          { x: fw * 0.32, z: -fd * 0.45 },
          { x: fw * 0.32, z: fd * 0.45 },
        ];

        wheelPositions.forEach((wp) => {
          // Tire
          const tireGeo = new THREE.CylinderGeometry(wheelRadius, wheelRadius, wheelThick, 24);
          tireGeo.rotateX(Math.PI / 2);
          const tireMesh = new THREE.Mesh(tireGeo, tireRubberMat);
          tireMesh.position.set(wp.x, wheelRadius, wp.z);

          // Chrome Rim Disk
          const rimGeo = new THREE.CylinderGeometry(wheelRadius * 0.65, wheelRadius * 0.65, wheelThick + 0.02, 16);
          rimGeo.rotateX(Math.PI / 2);
          const rimMesh = new THREE.Mesh(rimGeo, chromeAlloyMat);
          rimMesh.position.set(wp.x, wheelRadius, wp.z);

          // Red Caliper
          const calGeo = new THREE.BoxGeometry(0.08, 0.12, 0.04);
          const calMesh = new THREE.Mesh(calGeo, brakeCaliperMat);
          calMesh.position.set(wp.x + 0.08, wheelRadius + 0.08, wp.z + (wp.z > 0 ? -0.06 : 0.06));

          itemGroup.add(tireMesh, rimMesh, calMesh);
        });

        // 5. Dual Side Wing Mirrors
        const mirrorGeo = new THREE.BoxGeometry(0.08, 0.06, 0.12);
        const m1 = new THREE.Mesh(mirrorGeo, carPaintMat);
        m1.position.set(-fw * 0.12, 0.72, -fd * 0.44);
        const m2 = new THREE.Mesh(mirrorGeo, carPaintMat);
        m2.position.set(-fw * 0.12, 0.72, fd * 0.44);
        itemGroup.add(m1, m2);

        // 6. LED Matrix Projector Headlights
        const hlGeo = new THREE.BoxGeometry(0.06, 0.1, 0.22);
        const hl1 = new THREE.Mesh(hlGeo, ledHeadlightMat);
        hl1.position.set(-fw * 0.48, 0.45, -fd * 0.32);
        const hl2 = new THREE.Mesh(hlGeo, ledHeadlightMat);
        hl2.position.set(-fw * 0.48, 0.45, fd * 0.32);
        itemGroup.add(hl1, hl2);

        // 7. Full-Width Rear OLED Taillight Lightbar
        const tlGeo = new THREE.BoxGeometry(0.04, 0.08, fd * 0.78);
        const tlMesh = new THREE.Mesh(tlGeo, oledTaillightMat);
        tlMesh.position.set(fw * 0.49, 0.52, 0);
        itemGroup.add(tlMesh);

        // 8. Dual Polished Chrome Exhaust Tips
        const exGeo = new THREE.CylinderGeometry(0.035, 0.035, 0.08, 12);
        exGeo.rotateZ(Math.PI / 2);
        const ex1 = new THREE.Mesh(exGeo, chromeAlloyMat);
        ex1.position.set(fw * 0.49, 0.18, -fd * 0.25);
        const ex2 = new THREE.Mesh(exGeo, chromeAlloyMat);
        ex2.position.set(fw * 0.49, 0.18, fd * 0.25);
        itemGroup.add(ex1, ex2);
      } else if (model.includes('plant')) {
        // POTTED PLANT
        const potGeo = new THREE.CylinderGeometry(0.2, 0.15, 0.35, 16);
        potGeo.translate(0, 0.175, 0);
        itemGroup.add(new THREE.Mesh(potGeo, stoneMat));

        const leafGeo = new THREE.SphereGeometry(fw * 0.45, 16, 16);
        leafGeo.translate(0, 0.6, 0);
        itemGroup.add(new THREE.Mesh(leafGeo, plantMat));
      } else {
        // Generic fixture block
        const genGeo = new THREE.BoxGeometry(fw, fh, fd);
        genGeo.translate(0, fh / 2, 0);
        itemGroup.add(new THREE.Mesh(genGeo, woodMat));
      }

      root.add(itemGroup);
    }
  }

  return { group: root, materials, geometries };
}
