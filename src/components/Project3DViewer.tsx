import React, {useEffect, useRef, useState} from 'react';
import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {Camera, ChevronDown, ChevronUp, Layers, Pause, Play, RotateCcw} from 'lucide-react';
import {Project} from '../types';
import {buildProjectAssembly, AssemblyHandle} from '../three/assemblyBuilder';
import {createContactShadowTexture, createDeskMatTexture} from '../three/proceduralTextures';

interface Project3DViewerProps {
  project: Project;
  onNotify?: (text: string, tone?: 'cyan' | 'emerald' | 'amber' | 'rose') => void;
}

type CamPreset = 'iso' | 'top' | 'front' | 'side';

const CAM_PRESETS: Record<CamPreset, {pos: [number, number, number]; target: [number, number, number]}> = {
  iso: {pos: [7.6, 6.2, 8.2], target: [0, 1.35, 0]},
  top: {pos: [0.01, 12.2, 0.01], target: [0, 1.0, 0]},
  front: {pos: [0, 3.0, 10.6], target: [0, 1.4, 0]},
  side: {pos: [10.4, 3.2, 0.01], target: [0, 1.4, 0]},
};

// Module-scope reusable math helpers (zero per-frame allocations)
const _camGoal = new THREE.Vector3();
const _targetGoal = new THREE.Vector3();
const _mouse = new THREE.Vector2();

function detectSoftwareGl(): boolean {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export function Project3DViewer({project, onNotify}: Project3DViewerProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [explodePct, setExplodePct] = useState(0);
  const [dockOpen, setDockOpen] = useState(true);
  const [motionOn, setMotionOn] = useState(true);
  const [activeCam, setActiveCam] = useState<CamPreset>('iso');
  const [hoveredPart, setHoveredPart] = useState<{name: string; role: string} | null>(null);
  const [stats, setStats] = useState<{parts: number; layers: string[]; modelLabel: string}>({
    parts: 0,
    layers: [],
    modelLabel: project.title,
  });
  const [webglError, setWebglError] = useState<string | null>(null);

  const explodeTargetRef = useRef(explodePct / 100);
  const motionRef = useRef(motionOn);
  const camTransitionRef = useRef<{pos: THREE.Vector3; target: THREE.Vector3} | null>(null);
  const requestRenderRef = useRef<() => void>(() => {});
  const snapshotRef = useRef<() => void>(() => {});
  const assemblyRef = useRef<AssemblyHandle | null>(null);
  const projectRef = useRef<Project>(project);

  useEffect(() => {
    explodeTargetRef.current = explodePct / 100;
    requestRenderRef.current();
  }, [explodePct]);

  useEffect(() => {
    motionRef.current = motionOn;
    requestRenderRef.current();
  }, [motionOn]);

  useEffect(() => {
    projectRef.current = project;
  }, [project]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === 'h' || e.key === 'H') {
        setDockOpen((v) => !v);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareGl();
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglError('WebGL is unavailable in this browser context.');
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.appendChild(renderer.domElement);

    const maxAniso = renderer.capabilities.getMaxAnisotropy();

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#050A13');
    scene.fog = new THREE.Fog('#050A13', 15, 36);

    const width = Math.max(container.clientWidth, 320);
    const height = Math.max(container.clientHeight, 320);
    renderer.setSize(width, height, false);

    const camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 80);
    camera.position.set(...CAM_PRESETS.iso.pos);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmrem.dispose();

    // Studio 3-point warm/cool lighting rig
    const hemi = new THREE.HemisphereLight('#9AD0FF', '#0E1726', 0.85);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight('#FFF3E0', 1.85);
    keyLight.position.set(8, 12, 7);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 2;
    keyLight.shadow.camera.far = 30;
    const d = 6.5;
    keyLight.shadow.camera.left = -d;
    keyLight.shadow.camera.right = d;
    keyLight.shadow.camera.top = d;
    keyLight.shadow.camera.bottom = -d;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight('#38BDF8', 0.85);
    rimLight.position.set(-8, 6, -7);
    scene.add(rimLight);

    // ESD workbench mat floor
    const floorTex = createDeskMatTexture(maxAniso);
    const floorGeo = new THREE.PlaneGeometry(34, 34);
    const floorMat = new THREE.MeshStandardMaterial({
      map: floorTex,
      roughness: 0.88,
      metalness: 0.06,
    });
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -0.02;
    floor.receiveShadow = true;
    scene.add(floor);

    // Soft radial contact shadow plane directly beneath hardware
    const contactTex = createContactShadowTexture();
    const contactGeo = new THREE.PlaneGeometry(11, 8.5);
    const contactMat = new THREE.MeshBasicMaterial({
      map: contactTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.55,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    const contact = new THREE.Mesh(contactGeo, contactMat);
    contact.rotation.x = -Math.PI / 2;
    contact.position.y = -0.005;
    scene.add(contact);

    // Build initial project 3D assembly
    const assembly = buildProjectAssembly(projectRef.current, maxAniso);
    assemblyRef.current = assembly;
    scene.add(assembly.root);
    setStats({parts: assembly.partCount, layers: assembly.layerNames, modelLabel: assembly.modelLabel});

    // Apply initial explode immediately so first frame matches slider (0% = fully assembled product)
    let currentExplode = explodeTargetRef.current;
    assembly.layers.forEach((l, i) => {
      l.group.position.y = l.baseY + l.explodeOffset * currentExplode;
      if (i === 1) l.group.visible = currentExplode > 0.04;
    });

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.minDistance = 4.2;
    controls.maxDistance = 22;
    controls.maxPolarAngle = Math.PI / 2 - 0.03;
    controls.target.set(...CAM_PRESETS.iso.target);
    controls.update();

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    let frameId = 0;
    let renderBusy = false;
    let renderDirty = false;
    let disposed = false;
    const clock = new THREE.Clock();
    const raycaster = new THREE.Raycaster();
    let lastRaycast = 0;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      if (!sync) {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      const poll = () => {
        if (disposed) {
          gl.deleteSync(sync);
          return;
        }
        const state = gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function stepAndRender() {
      const delta = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.elapsedTime;
      let needsMore = false;

      // Smoothly damp exploded view separation
      const targetExplode = explodeTargetRef.current;
      if (Math.abs(currentExplode - targetExplode) > 0.002) {
        currentExplode = THREE.MathUtils.damp(currentExplode, targetExplode, 7, delta);
        needsMore = true;
      } else {
        currentExplode = targetExplode;
      }

      const activeAsm = assemblyRef.current;
      if (activeAsm) {
        for (let i = 0; i < activeAsm.layers.length; i++) {
          const l = activeAsm.layers[i];
          l.group.position.y = l.baseY + l.explodeOffset * currentExplode;
          if (i === 1) l.group.visible = currentExplode > 0.04;
        }

        if (motionRef.current) {
          for (let i = 0; i < activeAsm.spinParts.length; i++) {
            const sp = activeAsm.spinParts[i];
            sp.obj.rotation[sp.axis] += sp.speed * delta;
          }
          for (let i = 0; i < activeAsm.sweepParts.length; i++) {
            const sw = activeAsm.sweepParts[i];
            sw.obj.rotation[sw.axis] = Math.sin(elapsed * sw.speed) * sw.amp;
          }
          for (let i = 0; i < activeAsm.slideParts.length; i++) {
            const sl = activeAsm.slideParts[i];
            sl.obj.position[sl.axis] = sl.base + Math.sin(elapsed * sl.speed) * sl.amp;
          }
          for (let i = 0; i < activeAsm.blinkLeds.length; i++) {
            const bl = activeAsm.blinkLeds[i];
            bl.mat.emissiveIntensity =
              bl.baseIntensity * (0.45 + 0.55 * (0.5 + 0.5 * Math.sin(elapsed * bl.speed + bl.phase)));
          }
          if (
            activeAsm.spinParts.length > 0 ||
            activeAsm.sweepParts.length > 0 ||
            activeAsm.slideParts.length > 0 ||
            activeAsm.blinkLeds.length > 0
          ) {
            needsMore = true;
          }
        }
      }

      // Smoothly damp scripted camera presets
      if (camTransitionRef.current) {
        _camGoal.copy(camTransitionRef.current.pos);
        _targetGoal.copy(camTransitionRef.current.target);
        camera.position.x = THREE.MathUtils.damp(camera.position.x, _camGoal.x, 6.5, delta);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, _camGoal.y, 6.5, delta);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, _camGoal.z, 6.5, delta);
        controls.target.x = THREE.MathUtils.damp(controls.target.x, _targetGoal.x, 6.5, delta);
        controls.target.y = THREE.MathUtils.damp(controls.target.y, _targetGoal.y, 6.5, delta);
        controls.target.z = THREE.MathUtils.damp(controls.target.z, _targetGoal.z, 6.5, delta);
        if (
          camera.position.distanceToSquared(_camGoal) < 0.002 &&
          controls.target.distanceToSquared(_targetGoal) < 0.002
        ) {
          camera.position.copy(_camGoal);
          controls.target.copy(_targetGoal);
          camTransitionRef.current = null;
        } else {
          needsMore = true;
        }
      }

      const dampingChanged = controls.update();
      if (dampingChanged && !isSoftwareGl) needsMore = true;

      renderer.render(scene, camera);
      return needsMore;
    }

    function requestRender() {
      if (disposed) return;
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = requestAnimationFrame(() => {
        if (disposed) return;
        renderDirty = false;
        const needsMore = stepAndRender();
        const done = () => {
          renderBusy = false;
          if (disposed) return;
          if (renderDirty || needsMore) requestRender();
        };
        if (isSoftwareGl) afterDraw(done);
        else done();
      });
    }

    requestRenderRef.current = requestRender;

    controls.addEventListener('start', () => {
      camTransitionRef.current = null;
    });
    controls.addEventListener('change', () => {
      requestRender();
    });

    // Throttled raycast hover inspection
    const onPointerMove = (e: PointerEvent) => {
      const now = performance.now();
      if (now - lastRaycast < 70) return;
      lastRaycast = now;
      const activeAsm = assemblyRef.current;
      if (!activeAsm) return;
      const rect = renderer.domElement.getBoundingClientRect();
      _mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      _mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(_mouse, camera);
      const hits = raycaster.intersectObjects(activeAsm.pickables, false);
      if (hits.length > 0) {
        const ud = hits[0].object.userData;
        if (ud.partName) {
          setHoveredPart({name: String(ud.partName), role: String(ud.partRole ?? '')});
          renderer.domElement.style.cursor = 'pointer';
          return;
        }
      }
      setHoveredPart(null);
      renderer.domElement.style.cursor = 'grab';
    };
    const onPointerLeave = () => {
      setHoveredPart(null);
    };
    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerleave', onPointerLeave);

    // Export PNG snapshot synchronously after render()
    snapshotRef.current = () => {
      renderer.render(scene, camera);
      const url = renderer.domElement.toDataURL('image/png');
      const a = document.createElement('a');
      a.href = url;
      a.download = `${projectRef.current.id.toLowerCase()}-3d-model.png`;
      a.click();
      onNotify?.(`Saved 3D snapshot for ${projectRef.current.id}`, 'emerald');
    };

    // Responsive sizing
    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = Math.max(Math.round(entry.contentRect.width), 240);
        const h = Math.max(Math.round(entry.contentRect.height), 240);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h, false);
        requestRender();
      }
    });
    ro.observe(container);

    requestRender();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      ro.disconnect();
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerleave', onPointerLeave);
      controls.dispose();
      assemblyRef.current?.dispose();
      assemblyRef.current = null;
      floorGeo.dispose();
      floorMat.dispose();
      floorTex.dispose();
      contactGeo.dispose();
      contactMat.dispose();
      contactTex.dispose();
      envTex.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
    // Intentionally mounted once per viewer lifecycle; project swaps are handled via dedicated effect below
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const applyPreset = (preset: CamPreset) => {
    setActiveCam(preset);
    const p = CAM_PRESETS[preset];
    camTransitionRef.current = {
      pos: new THREE.Vector3(...p.pos),
      target: new THREE.Vector3(...p.target),
    };
    requestRenderRef.current();
  };

  if (webglError) {
    return (
      <div className="flex h-[440px] items-center justify-center rounded-lg border border-rose-500/30 bg-[#070D19] p-6 text-center text-sm text-slate-300">
        {webglError}
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="relative h-[440px] w-full overflow-hidden rounded-lg border border-sky-400/20 bg-[#050A13] sm:h-[490px]">
        {/* Isolated WebGL canvas mount */}
        <div ref={mountRef} className="h-full w-full" />

        {/* Minimal top-left spec / hover readout (solid rgba surface, no backdrop-blur over WebGL) */}
        <div className="pointer-events-none absolute left-3 top-3 max-w-[300px] rounded-md border border-sky-400/20 bg-[#091221]/92 px-3 py-2 text-xs">
          <div className="font-mono text-[10px] font-semibold tracking-wide text-cyan-400">
            {hoveredPart ? hoveredPart.role : `${project.id} · FINISHED 3D PROJECT MODEL`}
          </div>
          <div className="mt-0.5 truncate font-semibold text-white">
            {hoveredPart ? hoveredPart.name : stats.modelLabel}
          </div>
          <div className="mt-0.5 font-mono text-[10px] text-slate-400 tabular-nums">
            {hoveredPart
              ? 'Hover or drag to orbit · Scroll to zoom'
              : `${stats.parts} meshes · Drag to orbit · Slide Cutaway to peek inside`}
          </div>
        </div>

        {/* Collapsible bottom control dock toggle */}
        <div className="absolute bottom-3 left-1/2 z-10 flex w-[min(94%,740px)] -translate-x-1/2 flex-col items-center">
          <button
            type="button"
            onClick={() => setDockOpen((v) => !v)}
            className="mb-1.5 inline-flex h-7 items-center gap-1 rounded-t-md border border-sky-400/20 bg-[#091221]/94 px-3 text-[11px] font-semibold text-slate-200 transition-colors hover:border-cyan-400/50 hover:text-white"
          >
            {dockOpen ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronUp className="h-3.5 w-3.5" />}
            <span>{dockOpen ? 'Hide Controls' : 'Show Controls'}</span>
          </button>

          {dockOpen && (
            <div className="flex w-full flex-wrap items-center justify-between gap-2.5 rounded-lg border border-sky-400/25 bg-[#091221]/94 px-3.5 py-2.5 shadow-xl">
              {/* Cutaway / Lid Lift Slider */}
              <div className="flex min-w-[165px] flex-1 items-center gap-2.5">
                <Layers className="h-3.5 w-3.5 shrink-0 text-cyan-400" />
                <label htmlFor="explode-3d" className="text-[11px] font-medium text-slate-300 whitespace-nowrap">
                  Cutaway
                </label>
                <input
                  id="explode-3d"
                  type="range"
                  min={0}
                  max={100}
                  value={explodePct}
                  onChange={(e) => setExplodePct(Number(e.target.value))}
                  className="cad-slider flex-1"
                />
                <span className="w-8 text-right font-mono text-[11px] tabular-nums text-cyan-300">
                  {explodePct}%
                </span>
              </div>

              {/* Camera Presets */}
              <div className="flex items-center gap-1">
                {(['iso', 'top', 'front', 'side'] as CamPreset[]).map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => applyPreset(p)}
                    className={`h-7 rounded border px-2 text-[11px] font-semibold uppercase whitespace-nowrap shrink-0 transition-colors ${
                      activeCam === p
                        ? 'border-cyan-400 bg-cyan-500 text-slate-950'
                        : 'border-sky-400/20 bg-slate-900 text-slate-300 hover:border-cyan-400/50 hover:text-white'
                    }`}
                  >
                    {p}
                  </button>
                ))}
              </div>

              {/* Action buttons */}
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setMotionOn((v) => !v)}
                  title={motionOn ? 'Pause part motion' : 'Play part motion'}
                  className="inline-flex h-7 items-center gap-1 rounded border border-sky-400/20 bg-slate-900 px-2 text-[11px] font-medium text-slate-200 whitespace-nowrap shrink-0 hover:border-cyan-400/50 hover:text-white"
                >
                  {motionOn ? <Pause className="h-3 w-3 text-emerald-400" /> : <Play className="h-3 w-3 text-slate-400" />}
                  <span>{motionOn ? 'Live' : 'Paused'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setExplodePct(0);
                    applyPreset('iso');
                  }}
                  title="Reset view"
                  className="inline-flex h-7 items-center gap-1 rounded border border-sky-400/20 bg-slate-900 px-2 text-[11px] font-medium text-slate-200 whitespace-nowrap shrink-0 hover:border-cyan-400/50 hover:text-white"
                >
                  <RotateCcw className="h-3 w-3" />
                  <span>Reset</span>
                </button>
                <button
                  type="button"
                  onClick={() => snapshotRef.current()}
                  title="Save PNG snapshot"
                  className="inline-flex h-7 items-center gap-1 rounded bg-emerald-500 px-2.5 text-[11px] font-bold text-slate-950 whitespace-nowrap shrink-0 hover:bg-emerald-400"
                >
                  <Camera className="h-3 w-3" />
                  <span>PNG</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* 3-Layer Assembly Legend Strip beneath viewport */}
      <div className="grid grid-cols-1 gap-2 text-[11px] sm:grid-cols-3">
        {[
          {l: 'Base & Drive', c: 'text-amber-300', d: stats.layers[0] ?? 'Chassis & Frame'},
          {l: 'Internal Core', c: 'text-cyan-300', d: `${project.boardName} (Slide Cutaway > 0%)`},
          {l: 'Finished Shell', c: 'text-emerald-300', d: stats.layers[2] ?? 'Enclosure & Controls'},
        ].map((item) => (
          <div key={item.l} className="rounded border border-sky-400/12 bg-slate-950/60 p-2">
            <div className={`font-mono font-semibold ${item.c}`}>{item.l}</div>
            <div className="truncate text-slate-400">{item.d}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
