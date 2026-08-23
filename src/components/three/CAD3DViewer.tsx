'use client';

import React, { useRef, useEffect, useState } from 'react';
import * as THREE from 'three';
import { useCADStore } from '@/store/useCADStore';
import { generate3DSceneFromCAD, Generated3DScene } from './MeshGenerator';
import {
  Layers,
  Box,
  Eye,
  Camera,
  Maximize2,
  Sun,
  RotateCcw,
  Compass,
} from 'lucide-react';

export const CAD3DViewer: React.FC = () => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const { project, setViewMode } = useCADStore();

  const [renderMode, setRenderMode] = useState<'realistic' | 'clay' | 'wireframe'>('realistic');
  const [cameraPreset, setCameraPreset] = useState<'iso' | 'top' | 'front' | 'side'>('iso');

  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const modelGroupRef = useRef<Generated3DScene | null>(null);

  // Orbit control state variables
  const isDraggingRef = useRef(false);
  const isPanningRef = useRef(false);
  const mousePosRef = useRef({ x: 0, y: 0 });
  const sphericalRef = useRef({ radius: 25, theta: Math.PI / 4, phi: Math.PI / 3 });
  const targetRef = useRef(new THREE.Vector3(5, 0, 4));

  useEffect(() => {
    if (!containerRef.current) return;
    const container = containerRef.current;
    const width = container.clientWidth;
    const height = container.clientHeight;

    // 1. Scene
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(project.settings.theme === 'dark' ? 0x0f172a : 0xf8fafc);
    sceneRef.current = scene;

    // 2. Camera
    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 1000);
    cameraRef.current = camera;
    updateCameraPosition();

    // 3. Renderer
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;

    container.innerHTML = '';
    container.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    // 4. Lighting
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
    scene.add(ambientLight);

    const dirLight = new THREE.DirectionalLight(0xfff7ed, 1.4);
    dirLight.position.set(20, 40, 20);
    dirLight.castShadow = true;
    dirLight.shadow.mapSize.width = 2048;
    dirLight.shadow.mapSize.height = 2048;
    dirLight.shadow.camera.near = 0.5;
    dirLight.shadow.camera.far = 100;
    dirLight.shadow.camera.left = -25;
    dirLight.shadow.camera.right = 25;
    dirLight.shadow.camera.top = 25;
    dirLight.shadow.camera.bottom = -25;
    scene.add(dirLight);

    const fillLight = new THREE.DirectionalLight(0x93c5fd, 0.4);
    fillLight.position.set(-20, 20, -20);
    scene.add(fillLight);

    // 5. Ground Grid
    const gridHelper = new THREE.GridHelper(50, 50, 0x38bdf8, 0x334155);
    gridHelper.position.y = -0.01;
    scene.add(gridHelper);

    // 6. Generate CAD 3D Model
    const model = generate3DSceneFromCAD(project, renderMode);
    scene.add(model.group);
    modelGroupRef.current = model;

    // Animation Loop
    let animId: number;
    const animate = () => {
      animId = requestAnimationFrame(animate);
      if (rendererRef.current && sceneRef.current && cameraRef.current) {
        rendererRef.current.render(sceneRef.current, cameraRef.current);
      }
    };
    animate();

    const handleResize = () => {
      if (!containerRef.current || !rendererRef.current || !cameraRef.current) return;
      const w = containerRef.current.clientWidth;
      const h = containerRef.current.clientHeight;
      cameraRef.current.aspect = w / h;
      cameraRef.current.updateProjectionMatrix();
      rendererRef.current.setSize(w, h);
    };

    window.addEventListener('resize', handleResize);

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', handleResize);
      renderer.dispose();
    };
  }, [project.settings.theme]);

  // Re-generate model when project or renderMode changes
  useEffect(() => {
    if (!sceneRef.current) return;

    if (modelGroupRef.current) {
      sceneRef.current.remove(modelGroupRef.current.group);
      modelGroupRef.current.geometries.forEach((g) => g.dispose());
      modelGroupRef.current.materials.forEach((m) => m.dispose());
    }

    const model = generate3DSceneFromCAD(project, renderMode);
    sceneRef.current.add(model.group);
    modelGroupRef.current = model;
  }, [project, renderMode]);

  function updateCameraPosition() {
    if (!cameraRef.current) return;
    const s = sphericalRef.current;
    const t = targetRef.current;

    const x = t.x + s.radius * Math.sin(s.phi) * Math.sin(s.theta);
    const y = t.y + s.radius * Math.cos(s.phi);
    const z = t.z + s.radius * Math.sin(s.phi) * Math.cos(s.theta);

    cameraRef.current.position.set(x, y, z);
    cameraRef.current.lookAt(t);
  }

  // Camera Presets
  const setPreset = (preset: 'iso' | 'top' | 'front' | 'side') => {
    setCameraPreset(preset);
    switch (preset) {
      case 'iso':
        sphericalRef.current = { radius: 25, theta: Math.PI / 4, phi: Math.PI / 3 };
        break;
      case 'top':
        sphericalRef.current = { radius: 30, theta: 0, phi: 0.001 };
        break;
      case 'front':
        sphericalRef.current = { radius: 25, theta: 0, phi: Math.PI / 2 };
        break;
      case 'side':
        sphericalRef.current = { radius: 25, theta: Math.PI / 2, phi: Math.PI / 2 };
        break;
    }
    updateCameraPosition();
  };

  // Mouse Interaction Handlers for 3D Orbit & Pan
  const handleMouseDown = (e: React.MouseEvent) => {
    mousePosRef.current = { x: e.clientX, y: e.clientY };
    if (e.button === 0) {
      isDraggingRef.current = true;
    } else if (e.button === 1 || e.button === 2) {
      isPanningRef.current = true;
    }
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    const dx = e.clientX - mousePosRef.current.x;
    const dy = e.clientY - mousePosRef.current.y;
    mousePosRef.current = { x: e.clientX, y: e.clientY };

    if (isDraggingRef.current) {
      sphericalRef.current.theta -= dx * 0.008;
      sphericalRef.current.phi = Math.max(
        0.01,
        Math.min(Math.PI / 2 - 0.02, sphericalRef.current.phi - dy * 0.008)
      );
      updateCameraPosition();
    } else if (isPanningRef.current && cameraRef.current) {
      const panSpeed = sphericalRef.current.radius * 0.0015;
      const forward = new THREE.Vector3();
      cameraRef.current.getWorldDirection(forward);
      const right = new THREE.Vector3().crossVectors(forward, new THREE.Vector3(0, 1, 0)).normalize();

      targetRef.current.addScaledVector(right, -dx * panSpeed);
      targetRef.current.y += dy * panSpeed;
      updateCameraPosition();
    }
  };

  const handleMouseUp = () => {
    isDraggingRef.current = false;
    isPanningRef.current = false;
  };

  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    const zoomFactor = e.deltaY > 0 ? 1.1 : 0.9;
    sphericalRef.current.radius = Math.max(3, Math.min(100, sphericalRef.current.radius * zoomFactor));
    updateCameraPosition();
  };

  return (
    <div className="relative flex-1 w-full h-full bg-slate-950 overflow-hidden select-none">
      {/* 3D Canvas Mount */}
      <div
        ref={containerRef}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onWheel={handleWheel}
        onContextMenu={(e) => e.preventDefault()}
        className="w-full h-full cursor-grab active:cursor-grabbing"
      />

      {/* Floating 3D Controls Toolbar */}
      <div className="absolute top-4 left-4 z-20 flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-900/90 p-1.5 shadow-xl backdrop-blur-md">
        {/* Render Modes */}
        <button
          onClick={() => setRenderMode('realistic')}
          className={`flex items-center gap-1.5 rounded px-2.5 py-1 text-xs font-medium transition ${
            renderMode === 'realistic'
              ? 'bg-cyan-600 text-white shadow-sm'
              : 'text-slate-300 hover:bg-slate-800'
          }`}
        >
          <Sun className="h-3.5 w-3.5" />
          Realistic
        </button>

        <button
          onClick={() => setRenderMode('clay')}
          className={`flex items-center gap-1.5 rounded px-2.5 py-1 text-xs font-medium transition ${
            renderMode === 'clay'
              ? 'bg-cyan-600 text-white shadow-sm'
              : 'text-slate-300 hover:bg-slate-800'
          }`}
        >
          <Box className="h-3.5 w-3.5" />
          Clay
        </button>

        <button
          onClick={() => setRenderMode('wireframe')}
          className={`flex items-center gap-1.5 rounded px-2.5 py-1 text-xs font-medium transition ${
            renderMode === 'wireframe'
              ? 'bg-cyan-600 text-white shadow-sm'
              : 'text-slate-300 hover:bg-slate-800'
          }`}
        >
          <Layers className="h-3.5 w-3.5" />
          Wireframe
        </button>

        <div className="h-4 w-[1px] bg-slate-700 mx-1" />

        {/* View Presets */}
        <button
          onClick={() => setPreset('iso')}
          className={`rounded p-1.5 text-xs transition ${
            cameraPreset === 'iso' ? 'bg-slate-700 text-cyan-400' : 'text-slate-400 hover:bg-slate-800'
          }`}
          title="Isometric View"
        >
          <Compass className="h-4 w-4" />
        </button>

        <button
          onClick={() => setPreset('top')}
          className={`rounded px-2 py-1 text-xs font-mono transition ${
            cameraPreset === 'top' ? 'bg-slate-700 text-cyan-400' : 'text-slate-400 hover:bg-slate-800'
          }`}
          title="Top Plan View"
        >
          TOP
        </button>

        <button
          onClick={() => setPreset('front')}
          className={`rounded px-2 py-1 text-xs font-mono transition ${
            cameraPreset === 'front' ? 'bg-slate-700 text-cyan-400' : 'text-slate-400 hover:bg-slate-800'
          }`}
          title="Front Elevation"
        >
          FRONT
        </button>

        <button
          onClick={() => setPreset('side')}
          className={`rounded px-2 py-1 text-xs font-mono transition ${
            cameraPreset === 'side' ? 'bg-slate-700 text-cyan-400' : 'text-slate-400 hover:bg-slate-800'
          }`}
          title="Side Elevation"
        >
          SIDE
        </button>

        <div className="h-4 w-[1px] bg-slate-700 mx-1" />

        {/* Return to 2D Mode */}
        <button
          onClick={() => setViewMode('2d')}
          className="flex items-center gap-1.5 rounded bg-slate-800 px-2.5 py-1 text-xs font-medium text-slate-200 hover:bg-slate-700 transition"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Return to 2D CAD
        </button>
      </div>

      {/* 3D Navigation Guide Badge */}
      <div className="absolute bottom-4 left-4 z-20 rounded bg-slate-900/80 px-3 py-1.5 text-[11px] text-slate-400 border border-slate-800 backdrop-blur-sm">
        <span>Left Drag: Orbit • Right / Middle Drag: Pan • Scroll: Zoom</span>
      </div>
    </div>
  );
};
