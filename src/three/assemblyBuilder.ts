import * as THREE from 'three';
import {Project} from '../types';
import {
  createPcbTexture,
  createProductScreenTexture,
  createScreenTexture,
  createSolarPanelTexture,
} from './proceduralTextures';

export interface AssemblyHandle {
  root: THREE.Group;
  layers: Array<{group: THREE.Group; baseY: number; explodeOffset: number}>;
  spinParts: Array<{obj: THREE.Object3D; axis: 'x' | 'y' | 'z'; speed: number}>;
  sweepParts: Array<{obj: THREE.Object3D; axis: 'x' | 'y' | 'z'; amp: number; speed: number}>;
  slideParts: Array<{obj: THREE.Object3D; axis: 'x' | 'y' | 'z'; base: number; amp: number; speed: number}>;
  blinkLeds: Array<{mat: THREE.MeshStandardMaterial; baseIntensity: number; speed: number; phase: number}>;
  pickables: THREE.Object3D[];
  layerNames: string[];
  modelLabel: string;
  partCount: number;
  dispose: () => void;
}

interface ResourceBag {
  geometries: THREE.BufferGeometry[];
  materials: THREE.Material[];
  textures: THREE.Texture[];
}

interface MatLib {
  metal: THREE.MeshStandardMaterial;
  brushedAlum: THREE.MeshStandardMaterial;
  gold: THREE.MeshStandardMaterial;
  darkBody: THREE.MeshStandardMaterial;
  matteBlack: THREE.MeshStandardMaterial;
  rubber: THREE.MeshStandardMaterial;
  whiteShell: THREE.MeshStandardMaterial;
  slateShell: THREE.MeshStandardMaterial;
  walnut: THREE.MeshStandardMaterial;
  glass: THREE.MeshPhysicalMaterial;
  accentCyan: THREE.MeshStandardMaterial;
  accentEmerald: THREE.MeshStandardMaterial;
  accentAmber: THREE.MeshStandardMaterial;
  accentRose: THREE.MeshStandardMaterial;
  accentBlue: THREE.MeshStandardMaterial;
  emissiveCyan: THREE.MeshStandardMaterial;
  emissiveEmerald: THREE.MeshStandardMaterial;
  emissiveAmber: THREE.MeshStandardMaterial;
  emissiveRose: THREE.MeshStandardMaterial;
}

function track<T extends THREE.BufferGeometry>(bag: ResourceBag, g: T): T {
  bag.geometries.push(g);
  return g;
}
function trackMat<T extends THREE.Material>(bag: ResourceBag, m: T): T {
  bag.materials.push(m);
  return m;
}
function trackTex<T extends THREE.Texture>(bag: ResourceBag, t: T): T {
  bag.textures.push(t);
  return t;
}

function tag(
  obj: THREE.Object3D,
  partName: string,
  partRole: string,
  pickables: THREE.Object3D[]
) {
  obj.traverse((child) => {
    if ((child as THREE.Mesh).isMesh) {
      child.userData.partName = partName;
      child.userData.partRole = partRole;
      child.castShadow = true;
      child.receiveShadow = true;
      pickables.push(child);
    }
  });
}

function roundedRectShape(w: number, h: number, r: number): THREE.Shape {
  const s = new THREE.Shape();
  const hw = w / 2;
  const hh = h / 2;
  const cr = Math.min(r, hw * 0.45, hh * 0.45);
  s.moveTo(-hw + cr, -hh);
  s.lineTo(hw - cr, -hh);
  s.quadraticCurveTo(hw, -hh, hw, -hh + cr);
  s.lineTo(hw, hh - cr);
  s.quadraticCurveTo(hw, hh, hw - cr, hh);
  s.lineTo(-hw + cr, hh);
  s.quadraticCurveTo(-hw, hh, -hw, hh - cr);
  s.lineTo(-hw, -hh + cr);
  s.quadraticCurveTo(-hw, -hh, -hw + cr, -hh);
  return s;
}

function makeRoundedBox(
  bag: ResourceBag,
  w: number,
  h: number,
  d: number,
  r: number,
  mat: THREE.Material
): THREE.Mesh {
  const geo = track(
    bag,
    new THREE.ExtrudeGeometry(roundedRectShape(w, d, r), {
      depth: h,
      bevelEnabled: true,
      bevelThickness: Math.min(0.08, h * 0.16),
      bevelSize: Math.min(0.08, r * 0.3),
      bevelSegments: 3,
    })
  );
  geo.rotateX(-Math.PI / 2);
  geo.center();
  return new THREE.Mesh(geo, mat);
}

function addScreenPlane(
  bag: ResourceBag,
  tex: THREE.Texture,
  w: number,
  h: number,
  emissiveIntensity = 0.88
): THREE.Mesh {
  const mat = trackMat(
    bag,
    new THREE.MeshStandardMaterial({
      map: tex,
      emissiveMap: tex,
      emissive: '#FFFFFF',
      emissiveIntensity,
      roughness: 0.14,
      metalness: 0.12,
    })
  );
  return new THREE.Mesh(track(bag, new THREE.PlaneGeometry(w, h)), mat);
}

function addWheel(
  bag: ResourceBag,
  mats: MatLib,
  radius: number,
  width: number,
  rimColor?: THREE.Material
): THREE.Group {
  const wg = new THREE.Group();
  const tire = new THREE.Mesh(track(bag, new THREE.CylinderGeometry(radius, radius, width, 28)), mats.rubber);
  tire.rotation.x = Math.PI / 2;
  const rim = new THREE.Mesh(
    track(bag, new THREE.CylinderGeometry(radius * 0.62, radius * 0.62, width + 0.03, 12)),
    rimColor ?? mats.gold
  );
  rim.rotation.x = Math.PI / 2;
  const hub = new THREE.Mesh(
    track(bag, new THREE.CylinderGeometry(radius * 0.24, radius * 0.24, width + 0.07, 14)),
    mats.matteBlack
  );
  hub.rotation.x = Math.PI / 2;
  wg.add(tire, rim, hub);
  return wg;
}

function buildInternalCore(
  project: Project,
  bag: ResourceBag,
  mats: MatLib,
  maxAniso: number
): THREE.Group {
  const core = new THREE.Group();
  const pcbTex = trackTex(
    bag,
    createPcbTexture(project.boardName, project.id, '#0B4F5C', 'rgba(103,232,249,0.28)', maxAniso)
  );
  const top = trackMat(bag, new THREE.MeshStandardMaterial({map: pcbTex, roughness: 0.45, metalness: 0.15}));
  const side = trackMat(bag, new THREE.MeshStandardMaterial({color: '#1E293B', roughness: 0.7}));
  const board = new THREE.Mesh(track(bag, new THREE.BoxGeometry(1.75, 0.09, 1.15)), [side, side, top, side, side, side]);
  board.position.y = 0.045;
  core.add(board);
  const bat = new THREE.Mesh(track(bag, new THREE.BoxGeometry(1.25, 0.18, 0.62)), mats.metal);
  bat.position.set(0, 0.18, 0);
  const tape = new THREE.Mesh(track(bag, new THREE.BoxGeometry(0.18, 0.19, 0.64)), mats.accentAmber);
  tape.position.set(0.45, 0.18, 0);
  core.add(bat, tape);
  return core;
}

function getArchetype(id: string): string {
  switch (id) {
    case 'R01': case 'R02': case 'R05': case 'R13': case 'R14': case 'R16': return 'rover';
    case 'R03': return 'robot_arm';
    case 'R04': return 'balancer';
    case 'R06': case 'R18': return 'solar_tracker';
    case 'R07': return 'turret';
    case 'R08': case 'R15': return 'camera_slider';
    case 'R09': case 'R17': return 'hexapod';
    case 'R10': case 'D02': case 'D18': case 'P01': case 'P14': return 'motor_rig';
    case 'R11': return 'pet_feeder';
    case 'R12': return 'bristle_bot';
    case 'S01': case 'S05': case 'S06': case 'S13': case 'H08': return 'smart_safe';
    case 'S02': case 'S08': case 'S14': case 'S18': case 'W12': case 'H06': case 'A11': case 'P06': return 'lamp_light';
    case 'S03': return 'laser_tripwire';
    case 'S04': case 'S09': case 'S11': case 'S12': case 'S16': case 'S17': case 'I13': case 'M02': case 'M05': case 'M12': case 'M18': return 'sensor_pod';
    case 'I08': case 'S07': return 'curtain_garage';
    case 'W05': case 'W06': case 'W11': case 'W13': case 'W15': case 'W16': case 'W18': case 'M07': return 'weather_mast';
    case 'I05': case 'W08': case 'S15': case 'M13': return 'smart_plant';
    case 'I06': case 'P12': case 'L09': case 'L15': case 'L18': case 'P16': return 'power_strip';
    case 'D01': case 'D15': return 'rc_transmitter';
    case 'I07': case 'D07': case 'D11': case 'D17': case 'M06': case 'M08': case 'M11': case 'M14': case 'M17': return 'handheld_radio';
    case 'I09': case 'I14': case 'P10': return 'macro_pad';
    case 'I11': return 'barcode_scanner';
    case 'I12': case 'M03': case 'M04': case 'M09': case 'M10': case 'M15': return 'usb_gadget';
    case 'P04': case 'P07': case 'P08': case 'P13': case 'P15': case 'M16': return 'industrial_box';
    case 'H01': case 'H13': return 'oximeter';
    case 'H03': case 'H09': case 'H10': case 'H11': case 'H14': case 'H15': case 'H16': case 'H17': return 'smartwatch';
    case 'H05': return 'smart_bottle';
    case 'H02': case 'H07': case 'H18': return 'health_desk';
    case 'A01': case 'A02': case 'A03': case 'A10': case 'A12': case 'A15': case 'A16': return 'arcade';
    case 'A04': case 'A14': case 'A17': case 'P02': return 'synth_keyboard';
    case 'A05': case 'P05': return 'vu_tower';
    case 'A08': case 'A13': case 'A18': return 'drum_sequencer';
    case 'A09': case 'I16': return 'alarm_clock';
    case 'D10': return 'rocket';
    case 'D12': return 'fpv_gate';
    case 'D08': case 'D09': case 'D13': case 'D16': return 'drone_gimbal';
    case 'D03': case 'D04': case 'D05': case 'D06': case 'D14': return 'telemetry_pod';
    case 'L10': case 'P17': return 'soldering_station';
    case 'L12': return 'thermal_camera';
    case 'L01': case 'L02': case 'L03': case 'L04': case 'L05': case 'L06': case 'L07': case 'L08': case 'L11': case 'L13': case 'L14': case 'L16': case 'L17': case 'A07': case 'P18':
      return 'oscilloscope';
    case 'I15': case 'I17': case 'I18': case 'W14': case 'W17':
    default: return 'smart_cube';
  }
}

export function buildProjectAssembly(project: Project, maxAniso: number): AssemblyHandle {
  const bag: ResourceBag = {geometries: [], materials: [], textures: []};
  const root = new THREE.Group();
  const baseGrp = new THREE.Group();
  const shellGrp = new THREE.Group();
  const coreGrp = new THREE.Group();

  const pickables: THREE.Object3D[] = [];
  const spinParts: AssemblyHandle['spinParts'] = [];
  const sweepParts: AssemblyHandle['sweepParts'] = [];
  const slideParts: AssemblyHandle['slideParts'] = [];
  const blinkLeds: AssemblyHandle['blinkLeds'] = [];

  const mats: MatLib = {
    metal: trackMat(bag, new THREE.MeshStandardMaterial({color: '#CBD5E1', roughness: 0.2, metalness: 0.92})),
    brushedAlum: trackMat(bag, new THREE.MeshStandardMaterial({color: '#94A3B8', roughness: 0.34, metalness: 0.85})),
    gold: trackMat(bag, new THREE.MeshStandardMaterial({color: '#EAB308', roughness: 0.24, metalness: 0.9})),
    darkBody: trackMat(bag, new THREE.MeshStandardMaterial({color: '#1E293B', roughness: 0.42, metalness: 0.28})),
    matteBlack: trackMat(bag, new THREE.MeshStandardMaterial({color: '#0F172A', roughness: 0.68, metalness: 0.14})),
    rubber: trackMat(bag, new THREE.MeshStandardMaterial({color: '#111827', roughness: 0.94, metalness: 0.02})),
    whiteShell: trackMat(bag, new THREE.MeshStandardMaterial({color: '#E2E8F0', roughness: 0.35, metalness: 0.06})),
    slateShell: trackMat(bag, new THREE.MeshStandardMaterial({color: '#334155', roughness: 0.45, metalness: 0.24})),
    walnut: trackMat(bag, new THREE.MeshStandardMaterial({color: '#5C3A21', roughness: 0.62, metalness: 0.04})),
    glass: trackMat(bag, new THREE.MeshPhysicalMaterial({color: '#93C5FD', roughness: 0.06, metalness: 0.1, transparent: true, opacity: 0.32, clearcoat: 1})),
    accentCyan: trackMat(bag, new THREE.MeshStandardMaterial({color: '#0891B2', roughness: 0.32, metalness: 0.18})),
    accentEmerald: trackMat(bag, new THREE.MeshStandardMaterial({color: '#059669', roughness: 0.34, metalness: 0.16})),
    accentAmber: trackMat(bag, new THREE.MeshStandardMaterial({color: '#D97706', roughness: 0.34, metalness: 0.18})),
    accentRose: trackMat(bag, new THREE.MeshStandardMaterial({color: '#E11D48', roughness: 0.34, metalness: 0.16})),
    accentBlue: trackMat(bag, new THREE.MeshStandardMaterial({color: '#2563EB', roughness: 0.32, metalness: 0.2})),
    emissiveCyan: trackMat(bag, new THREE.MeshStandardMaterial({color: '#22D3EE', emissive: '#22D3EE', emissiveIntensity: 1.5, roughness: 0.2})),
    emissiveEmerald: trackMat(bag, new THREE.MeshStandardMaterial({color: '#34D399', emissive: '#34D399', emissiveIntensity: 1.5, roughness: 0.2})),
    emissiveAmber: trackMat(bag, new THREE.MeshStandardMaterial({color: '#FBBF24', emissive: '#FBBF24', emissiveIntensity: 1.5, roughness: 0.2})),
    emissiveRose: trackMat(bag, new THREE.MeshStandardMaterial({color: '#FB7185', emissive: '#FB7185', emissiveIntensity: 1.5, roughness: 0.2})),
  };

  const archetype = getArchetype(project.id);
  let modelLabel = project.title;

  // Embedded internal controller core (revealed cleanly when user lifts Cutaway!)
  const internalCore = buildInternalCore(project, bag, mats, maxAniso);
  internalCore.position.y = 0.25;
  coreGrp.add(internalCore);
  tag(coreGrp, `${project.boardName} (Internal Core)`, 'Inside Enclosure · Slide Cutaway to Reveal', pickables);

  // Build the finished, iconic real-world product!
  if (archetype === 'rover') {
    modelLabel = 'Complete Autonomous Robot Car';
    const chassis = makeRoundedBox(bag, 4.4, 0.42, 2.8, 0.38, mats.darkBody);
    chassis.position.y = 0.92;
    baseGrp.add(chassis);

    // 4 wheels
    const rimMat = project.id === 'R05' ? mats.accentCyan : mats.gold;
    [[-1.35, -1.62], [1.35, -1.62], [-1.35, 1.62], [1.35, 1.62]].forEach(([wx, wz]) => {
      const w = addWheel(bag, mats, 0.78, 0.56, rimMat);
      w.position.set(wx, 0.78, wz);
      baseGrp.add(w);
      spinParts.push({obj: w, axis: 'z', speed: -2.4});
    });

    // Painted aerodynamic shell canopy
    const bodyCol = project.id === 'R02' ? mats.accentAmber : project.id === 'R05' ? mats.accentCyan : mats.accentEmerald;
    const canopy = makeRoundedBox(bag, 3.85, 0.65, 2.45, 0.45, bodyCol);
    canopy.position.y = 1.46;
    const roof = makeRoundedBox(bag, 2.1, 0.42, 1.85, 0.36, mats.matteBlack);
    roof.position.set(-0.25, 1.98, 0);
    // Headlights
    for (const lz of [-0.72, 0.72]) {
      const hl = new THREE.Mesh(track(bag, new THREE.CylinderGeometry(0.18, 0.18, 0.12, 14)), mats.emissiveCyan);
      hl.rotation.z = Math.PI / 2;
      hl.position.set(1.94, 1.48, lz);
      shellGrp.add(hl);
    }
    // Ultrasonic sensor "eyes" turret on front
    const head = new THREE.Group();
    head.position.set(1.2, 2.35, 0);
    const neck = new THREE.Mesh(track(bag, new THREE.CylinderGeometry(0.22, 0.28, 0.45, 14)), mats.matteBlack);
    const usPlate = new THREE.Mesh(track(bag, new THREE.BoxGeometry(0.24, 0.58, 1.35)), mats.accentBlue);
    usPlate.position.y = 0.28;
    for (const ez of [-0.36, 0.36]) {
      const eye = new THREE.Mesh(track(bag, new THREE.CylinderGeometry(0.22, 0.22, 0.34, 18)), mats.metal);
      eye.rotation.z = Math.PI / 2;
      eye.position.set(0.18, 0.28, ez);
      head.add(eye);
    }
    head.add(neck, usPlate);
    sweepParts.push({obj: head, axis: 'y', amp: 0.45, speed: 1.5});
    // Spoiler
    const wing = new THREE.Mesh(track(bag, new THREE.BoxGeometry(0.55, 0.09, 2.3)), mats.matteBlack);
    wing.position.set(-1.95, 2.25, 0);
    const strutL = new THREE.Mesh(track(bag, new THREE.BoxGeometry(0.14, 0.55, 0.12)), mats.metal);
    strutL.position.set(-1.82, 1.96, -0.75);
    const strutR = strutL.clone(); strutR.position.z = 0.75;
    shellGrp.add(canopy, roof, head, wing, strutL, strutR);
    internalCore.position.y = 1.08;
    tag(baseGrp, '4WD Chassis & Geared Wheels', 'Finished Robot Car', pickables);
    tag(shellGrp, 'Body Shell & Ultrasonic Head', 'Lift Cutaway to Inspect Internal Board', pickables);
  } else if (archetype === 'robot_arm') {
    modelLabel = 'Articulated 4-DOF Robotic Arm';
    const base = new THREE.Mesh(track(bag, new THREE.CylinderGeometry(1.65, 1.85, 0.48, 28)), mats.darkBody);
    base.position.y = 0.24;
    baseGrp.add(base);
    const waist = new THREE.Group();
    waist.position.y = 0.52;
    const turret = new THREE.Mesh(track(bag, new THREE.CylinderGeometry(1.15, 1.25, 0.65, 24)), mats.accentAmber);
    turret.position.y = 0.32;
    waist.add(turret);
    const shoulder = new THREE.Group();
    shoulder.position.set(0, 0.75, 0);
    const lowerArm = makeRoundedBox(bag, 0.48, 2.2, 0.46, 0.14, mats.whiteShell);
    lowerArm.position.set(0, 1.1, 0);
    const joint1 = new THREE.Mesh(track(bag, new THREE.CylinderGeometry(0.32, 0.32, 0.66, 18)), mats.matteBlack);
    joint1.rotation.x = Math.PI / 2;
    shoulder.add(joint1, lowerArm);
    const elbow = new THREE.Group();
    elbow.position.set(0, 2.2, 0);
    elbow.rotation.z = -0.75;
    const upperArm = makeRoundedBox(bag, 0.4, 1.9, 0.38, 0.12, mats.accentCyan);
    upperArm.position.set(0, 0.95, 0);
    const joint2 = new THREE.Mesh(track(bag, new THREE.CylinderGeometry(0.26, 0.26, 0.56, 18)), mats.matteBlack);
    joint2.rotation.x = Math.PI / 2;
    // Two-finger gripper claw
    const wrist = new THREE.Mesh(track(bag, new THREE.CylinderGeometry(0.22, 0.22, 0.36, 14)), mats.metal);
    wrist.position.set(0, 1.95, 0);
    const jawL = new THREE.Mesh(track(bag, new THREE.BoxGeometry(0.12, 0.68, 0.26)), mats.matteBlack);
    jawL.position.set(-0.26, 2.38, 0);
    jawL.rotation.z = 0.22;
    const jawR = jawL.clone();
    jawR.position.x = 0.26; jawR.rotation.z = -0.22;
    elbow.add(joint2, upperArm, wrist, jawL, jawR);
    shoulder.add(elbow);
    shoulder.rotation.z = 0.35;
    waist.add(shoulder);
    shellGrp.add(waist);
    sweepParts.push({obj: waist, axis: 'y', amp: 0.7, speed: 0.8});
    sweepParts.push({obj: shoulder, axis: 'z', amp: 0.18, speed: 1.15});
    internalCore.position.y = 0.28;
    tag(baseGrp, 'Weighted Turntable Base', 'Desktop Robotic Arm', pickables);
    tag(shellGrp, '4-Axis Articulated Arm & Gripper', 'Servo Boom Assembly', pickables);
  } else if (archetype === 'balancer') {
    modelLabel = 'Self-Balancing Two-Wheel Robot';
    for (const wz of [-1.25, 1.25]) {
      const w = addWheel(bag, mats, 1.05, 0.48, mats.accentCyan);
      w.position.set(0, 1.05, wz);
      baseGrp.add(w);
      spinParts.push({obj: w, axis: 'z', speed: 1.2});
    }
    const tower = new THREE.Group();
    tower.position.y = 1.05;
    const axle = new THREE.Mesh(track(bag, new THREE.CylinderGeometry(0.14, 0.14, 2.7, 16)), mats.metal);
    axle.rotation.x = Math.PI / 2;
    const deck1 = makeRoundedBox(bag, 1.15, 0.2, 2.0, 0.2, mats.darkBody);
    deck1.position.y = 0.65;
    const deck2 = makeRoundedBox(bag, 1.15, 0.2, 2.0, 0.2, mats.darkBody);
    deck2.position.y = 1.65;
    const deck3 = makeRoundedBox(bag, 1.25, 0.45, 2.1, 0.25, mats.accentCyan);
    deck3.position.y = 2.65;
    for (const px of [-0.42, 0.42]) {
      for (const pz of [-0.82, 0.82]) {
        const rod = new THREE.Mesh(track(bag, new THREE.CylinderGeometry(0.07, 0.07, 2.6, 10)), mats.gold);
        rod.position.set(px, 1.35, pz);
        tower.add(rod);
      }
    }
    const eye = new THREE.Mesh(track(bag, new THREE.BoxGeometry(0.1, 0.16, 1.1)), mats.emissiveEmerald);
    eye.position.set(0.64, 2.68, 0);
    tower.add(axle, deck1, deck2, deck3, eye);
    shellGrp.add(tower);
    sweepParts.push({obj: tower, axis: 'z', amp: 0.09, speed: 2.2});
    internalCore.position.y = 1.6;
    tag(baseGrp, 'Coaxial Rubber Drive Wheels', 'Inverted Pendulum Bot', pickables);
    tag(shellGrp, '3-Tier Balancing Frame & IMU', 'PID Stabilized Upright Body', pickables);
  } else if (archetype === 'solar_tracker') {
    modelLabel = 'Dual-Axis Solar Tracker';
    const base = new THREE.Mesh(track(bag, new THREE.CylinderGeometry(1.5, 1.75, 0.35, 24)), mats.darkBody);
    base.position.y = 0.175;
    const pole = new THREE.Mesh(track(bag, new THREE.CylinderGeometry(0.32, 0.4, 2.1, 18)), mats.brushedAlum);
    pole.position.y = 1.25;
    baseGrp.add(base, pole);
    const pivot = new THREE.Group();
    pivot.position.y = 2.4;
    const yoke = new THREE.Mesh(track(bag, new THREE.BoxGeometry(0.9, 0.45, 0.9)), mats.matteBlack);
    pivot.add(yoke);
    const panelGrp = new THREE.Group();
    panelGrp.position.y = 0.55;
    panelGrp.rotation.x = 0.48;
    const sTex = trackTex(bag, createSolarPanelTexture(maxAniso));
    const frame = new THREE.Mesh(track(bag, new THREE.BoxGeometry(3.8, 0.16, 2.65)), mats.metal);
    const cells = new THREE.Mesh(
      track(bag, new THREE.PlaneGeometry(3.56, 2.4)),
      trackMat(bag, new THREE.MeshStandardMaterial({map: sTex, roughness: 0.16, metalness: 0.6}))
    );
    cells.rotation.x = -Math.PI / 2;
    cells.position.y = 0.09;
    // 4 quadrant LDR sun sensors
    for (const [lx, lz] of [[-1.65, -1.05], [1.65, -1.05], [-1.65, 1.05], [1.65, 1.05]]) {
      const pod = new THREE.Mesh(track(bag, new THREE.CylinderGeometry(0.11, 0.11, 0.16, 12)), mats.emissiveAmber);
      pod.position.set(lx, 0.15, lz);
      panelGrp.add(pod);
    }
    panelGrp.add(frame, cells);
    pivot.add(panelGrp);
    shellGrp.add(pivot);
    sweepParts.push({obj: pivot, axis: 'y', amp: 0.45, speed: 0.65});
    internalCore.position.y = 0.35;
    tag(baseGrp, 'Weighted Tracker Pedestal', 'Solar Mount Base', pickables);
    tag(shellGrp, 'Dual-Axis Monocrystalline Solar Array', 'Tracks Peak Sunlight', pickables);
  } else if (archetype === 'turret') {
    modelLabel = '2-Axis Pan-Tilt Optical Turret';
    const base = new THREE.Mesh(track(bag, new THREE.CylinderGeometry(1.5, 1.7, 0.42, 24)), mats.darkBody);
    base.position.y = 0.21;
    baseGrp.add(base);
    const pan = new THREE.Group();
    pan.position.y = 0.45;
    const forkL = makeRoundedBox(bag, 0.32, 1.9, 0.72, 0.12, mats.slateShell);
    forkL.position.set(-1.1, 1.05, 0);
    const forkR = forkL.clone(); forkR.position.x = 1.1;
    const neck = new THREE.Mesh(track(bag, new THREE.CylinderGeometry(0.95, 1.15, 0.36, 20)), mats.accentCyan);
    neck.position.y = 0.18;
    const head = new THREE.Group();
    head.position.set(0, 1.65, 0);
    const pod = makeRoundedBox(bag, 1.8, 1.15, 1.6, 0.28, mats.whiteShell);
    const lensRing = new THREE.Mesh(track(bag, new THREE.CylinderGeometry(0.46, 0.48, 0.48, 22)), mats.matteBlack);
    lensRing.rotation.x = Math.PI / 2; lensRing.position.set(0, 0, 0.9);
    const glassLens = new THREE.Mesh(track(bag, new THREE.CylinderGeometry(0.36, 0.36, 0.12, 20)), mats.glass);
    glassLens.rotation.x = Math.PI / 2; glassLens.position.set(0, 0, 1.14);
    const dot = new THREE.Mesh(track(bag, new THREE.SphereGeometry(0.11, 12, 12)), mats.emissiveRose);
    dot.position.set(0.62, 0.34, 0.8);
    head.add(pod, lensRing, glassLens, dot);
    pan.add(neck, forkL, forkR, head);
    shellGrp.add(pan);
    sweepParts.push({obj: pan, axis: 'y', amp: 0.65, speed: 0.9});
    sweepParts.push({obj: head, axis: 'x', amp: 0.25, speed: 1.4});
    tag(baseGrp, 'Azimuth Servo Pedestal', 'Pan-Tilt Base', pickables);
    tag(shellGrp, 'Motorized Optical Camera Head', 'Dual-Axis Stabilized', pickables);
  } else if (archetype === 'camera_slider') {
    modelLabel = 'Motorized Camera Slider Rail';
    for (const tz of [-0.65, 0.65]) {
      const rail = new THREE.Mesh(track(bag, new THREE.CylinderGeometry(0.12, 0.12, 6.2, 16)), mats.metal);
      rail.rotation.z = Math.PI / 2; rail.position.set(0, 0.65, tz);
      baseGrp.add(rail);
    }
    for (const ex of [-3.15, 3.15]) {
      const endBlk = makeRoundedBox(bag, 0.65, 0.95, 2.0, 0.14, mats.darkBody);
      endBlk.position.set(ex, 0.5, 0);
      baseGrp.add(endBlk);
    }
    const motor = new THREE.Mesh(track(bag, new THREE.BoxGeometry(0.75, 0.75, 0.75)), mats.matteBlack);
    motor.position.set(-3.15, 1.32, 0);
    baseGrp.add(motor);
    // Sliding camera carriage
    const sled = new THREE.Group();
    const plate = makeRoundedBox(bag, 1.45, 0.24, 1.78, 0.16, mats.accentAmber);
    plate.position.y = 0.88;
    const camBody = makeRoundedBox(bag, 1.25, 0.96, 0.82, 0.15, mats.matteBlack);
    camBody.position.set(0, 1.48, 0);
    const prism = new THREE.Mesh(track(bag, new THREE.BoxGeometry(0.55, 0.34, 0.65)), mats.matteBlack);
    prism.position.set(0, 2.08, 0);
    const barrel = new THREE.Mesh(track(bag, new THREE.CylinderGeometry(0.36, 0.4, 0.95, 22)), mats.darkBody);
    barrel.rotation.x = Math.PI / 2; barrel.position.set(0, 1.46, 0.82);
    const optic = new THREE.Mesh(track(bag, new THREE.CylinderGeometry(0.3, 0.3, 0.08, 20)), mats.emissiveCyan);
    optic.rotation.x = Math.PI / 2; optic.position.set(0, 1.46, 1.3);
    sled.add(plate, camBody, prism, barrel, optic);
    shellGrp.add(sled);
    slideParts.push({obj: sled, axis: 'x', base: 0, amp: 1.95, speed: 0.9});
    internalCore.position.y = 0.2;
    tag(baseGrp, 'Dual Aluminum Linear Rails & Stepper', 'Motion Control Track', pickables);
    tag(shellGrp, 'Motorized Camera Dolly & DSLR', 'Smooth Belt-Driven Slide', pickables);
  } else if (archetype === 'hexapod') {
    modelLabel = '6-Legged Hexapod Walker';
    const body = new THREE.Mesh(track(bag, new THREE.CylinderGeometry(1.55, 1.45, 0.52, 6)), mats.darkBody);
    body.position.y = 1.25;
    const shellTop = new THREE.Mesh(track(bag, new THREE.CylinderGeometry(1.25, 1.48, 0.32, 6)), mats.accentEmerald);
    shellTop.position.y = 1.66;
    shellGrp.add(body, shellTop);
    for (let i = 0; i < 6; i++) {
      const ang = (i / 6) * Math.PI * 2 + Math.PI / 6;
      const leg = new THREE.Group();
      leg.position.set(Math.cos(ang) * 1.38, 1.22, Math.sin(ang) * 1.38);
      leg.rotation.y = -ang;
      const femur = makeRoundedBox(bag, 1.15, 0.22, 0.26, 0.08, mats.whiteShell);
      femur.position.set(0.55, 0.2, 0); femur.rotation.z = 0.28;
      const knee = new THREE.Mesh(track(bag, new THREE.SphereGeometry(0.2, 12, 12)), mats.accentEmerald);
      knee.position.set(1.08, 0.32, 0);
      const tibia = new THREE.Mesh(track(bag, new THREE.CylinderGeometry(0.11, 0.06, 1.65, 10)), mats.matteBlack);
      tibia.position.set(1.42, -0.45, 0); tibia.rotation.z = 0.36;
      leg.add(femur, knee, tibia);
      baseGrp.add(leg);
      sweepParts.push({obj: leg, axis: 'z', amp: 0.08, speed: 2.4 + (i % 2) * 0.6});
    }
    for (const ez of [-0.32, 0.32]) {
      const eye = new THREE.Mesh(track(bag, new THREE.CylinderGeometry(0.19, 0.19, 0.24, 16)), mats.emissiveCyan);
      eye.rotation.z = Math.PI / 2; eye.position.set(1.42, 1.32, ez);
      shellGrp.add(eye);
    }
    internalCore.position.y = 1.18;
    tag(baseGrp, '6 Articulated Servo Legs', 'Hexapod Walking Gait', pickables);
    tag(shellGrp, 'Hexagonal Armored Body Shell', 'Lift Cutaway to Inspect Inside', pickables);
  } else if (archetype === 'pet_feeder') {
    modelLabel = 'Automatic Pet Feeder Machine';
    const base = makeRoundedBox(bag, 2.7, 0.42, 3.6, 0.36, mats.whiteShell);
    base.position.set(0, 0.21, 0.35);
    // Stainless steel bowl
    const bowl = new THREE.Mesh(track(bag, new THREE.CylinderGeometry(0.95, 0.78, 0.48, 24)), mats.metal);
    bowl.position.set(0, 0.48, 1.25);
    const kibblePile = new THREE.Mesh(track(bag, new THREE.ConeGeometry(0.76, 0.28, 18)), mats.walnut);
    kibblePile.position.set(0, 0.76, 1.25);
    baseGrp.add(base, bowl, kibblePile);
    const tower = makeRoundedBox(bag, 2.1, 2.1, 1.75, 0.32, mats.whiteShell);
    tower.position.set(0, 1.4, -0.55);
    const chute = new THREE.Mesh(track(bag, new THREE.BoxGeometry(0.86, 0.55, 0.72)), mats.matteBlack);
    chute.position.set(0, 1.22, 0.36); chute.rotation.x = 0.45;
    const hopper = new THREE.Mesh(track(bag, new THREE.CylinderGeometry(1.05, 0.88, 1.9, 24)), mats.glass);
    hopper.position.set(0, 3.35, -0.55);
    const fill = new THREE.Mesh(track(bag, new THREE.CylinderGeometry(0.9, 0.78, 1.05, 18)), mats.walnut);
    fill.position.set(0, 2.95, -0.55);
    const lid = new THREE.Mesh(track(bag, new THREE.CylinderGeometry(1.12, 1.12, 0.18, 24)), mats.accentCyan);
    lid.position.set(0, 4.35, -0.55);
    shellGrp.add(tower, chute, hopper, fill, lid);
    internalCore.position.set(0, 0.7, -0.55);
    tag(baseGrp, 'Base Platform & Steel Food Bowl', 'Dispensing Tray', pickables);
    tag(shellGrp, 'Translucent Kibble Hopper & Body', 'Automatic Auger Feeder', pickables);
  } else if (archetype === 'motor_rig') {
    modelLabel = project.id === 'D02' ? 'Brushless Thrust Test Stand' : 'Benchtop Motor Dynamometer Rig';
    const deck = makeRoundedBox(bag, 4.4, 0.32, 2.4, 0.2, mats.darkBody);
    deck.position.y = 0.16;
    const arm = makeRoundedBox(bag, 0.38, 2.2, 0.46, 0.1, mats.brushedAlum);
    arm.position.set(0.65, 1.35, 0);
    baseGrp.add(deck, arm);
    const motor = new THREE.Mesh(track(bag, new THREE.CylinderGeometry(0.58, 0.62, 0.92, 24)), mats.accentRose);
    motor.rotation.z = Math.PI / 2; motor.position.set(1.15, 2.25, 0);
    const propGrp = new THREE.Group();
    propGrp.position.set(1.75, 2.25, 0);
    const blade = new THREE.Mesh(track(bag, new THREE.BoxGeometry(0.08, 2.65, 0.28)), mats.matteBlack);
    const cap = new THREE.Mesh(track(bag, new THREE.ConeGeometry(0.2, 0.38, 16)), mats.metal);
    cap.rotation.z = -Math.PI / 2; cap.position.x = 0.18;
    propGrp.add(blade, cap);
    spinParts.push({obj: propGrp, axis: 'x', speed: 8});
    const screenTex = trackTex(bag, createScreenTexture('RPM / THRUST', '4,280 RPM', '12.4V · 4.2A', 'oled', maxAniso));
    const consoleBox = makeRoundedBox(bag, 1.55, 1.05, 1.35, 0.18, mats.slateShell);
    consoleBox.position.set(-1.15, 0.85, 0);
    const screen = addScreenPlane(bag, screenTex, 1.2, 0.62);
    screen.position.set(-1.15, 1.0, 0.69);
    shellGrp.add(motor, propGrp, consoleBox, screen);
    internalCore.position.set(-1.15, 0.4, 0);
    tag(baseGrp, 'Aluminum Load-Cell Test Frame', 'Bench Dynamometer Base', pickables);
    tag(shellGrp, 'Motor, Rotor & Readout Console', 'Live Telemetry Stand', pickables);
  } else if (archetype === 'bristle_bot') {
    modelLabel = 'Micro Coin-Cell Bristle Bot';
    const bristleMat = mats.accentCyan;
    const brushBase = makeRoundedBox(bag, 2.6, 0.28, 1.15, 0.35, mats.whiteShell);
    brushBase.position.y = 0.82;
    for (let i = -5; i <= 5; i++) {
      const tuft = new THREE.Mesh(track(bag, new THREE.BoxGeometry(0.14, 0.72, 0.76)), bristleMat);
      tuft.position.set(i * 0.21, 0.36, 0); tuft.rotation.z = -0.18;
      baseGrp.add(tuft);
    }
    baseGrp.add(brushBase);
    const shell = new THREE.Mesh(track(bag, new THREE.CapsuleGeometry(0.55, 1.3, 10, 20)), mats.accentRose);
    shell.rotation.z = Math.PI / 2; shell.position.y = 1.42;
    const antL = new THREE.Mesh(track(bag, new THREE.CylinderGeometry(0.03, 0.03, 1.0, 8)), mats.metal);
    antL.position.set(1.05, 1.95, -0.25); antL.rotation.z = -0.45;
    const antR = antL.clone(); antR.position.z = 0.25;
    const coin = new THREE.Mesh(track(bag, new THREE.CylinderGeometry(0.32, 0.32, 0.14, 18)), mats.metal);
    coin.position.set(-0.35, 1.98, 0);
    shellGrp.add(shell, antL, antR, coin);
    sweepParts.push({obj: shellGrp, axis: 'y', amp: 0.06, speed: 12});
    tag(baseGrp, 'Angled Nylon Bristle Brush', 'Vibration Drive Footing', pickables);
    tag(shellGrp, 'Micro Bot Capsule & Coin Cell', 'Vibrobot Body', pickables);
  } else if (archetype === 'weather_mast') {
    modelLabel = 'Outdoor Weather Station Mast';
    const base = new THREE.Mesh(track(bag, new THREE.CylinderGeometry(1.45, 1.68, 0.28, 20)), mats.darkBody);
    base.position.y = 0.14;
    const mast = new THREE.Mesh(track(bag, new THREE.CylinderGeometry(0.16, 0.2, 4.2, 16)), mats.metal);
    mast.position.y = 2.24;
    baseGrp.add(base, mast);
    // Louvered Stevenson screen box
    for (let i = 0; i < 4; i++) {
      const fin = new THREE.Mesh(track(bag, new THREE.CylinderGeometry(0.65, 0.65, 0.09, 18)), mats.whiteShell);
      fin.position.set(-0.75, 1.85 + i * 0.2, 0);
      shellGrp.add(fin);
    }
    // Solar wing
    const sTex = trackTex(bag, createSolarPanelTexture(maxAniso));
    const sp = new THREE.Mesh(track(bag, new THREE.BoxGeometry(1.5, 0.09, 1.05)), mats.metal);
    sp.position.set(0.95, 2.3, 0.35); sp.rotation.x = 0.55;
    const cells = new THREE.Mesh(track(bag, new THREE.PlaneGeometry(1.36, 0.92)), trackMat(bag, new THREE.MeshStandardMaterial({map: sTex, roughness: 0.2, metalness: 0.55})));
    cells.rotation.x = -Math.PI / 2; cells.position.y = 0.05; sp.add(cells);
    shellGrp.add(sp);
    // Spinning 3-cup anemometer at top
    const rotor = new THREE.Group();
    rotor.position.y = 4.35;
    for (let i = 0; i < 3; i++) {
      const ang = (i / 3) * Math.PI * 2;
      const arm = new THREE.Mesh(track(bag, new THREE.CylinderGeometry(0.035, 0.035, 1.15, 8)), mats.metal);
      arm.rotation.z = Math.PI / 2; arm.rotation.y = ang;
      arm.position.set(Math.cos(ang) * 0.58, 0, -Math.sin(ang) * 0.58);
      const cup = new THREE.Mesh(track(bag, new THREE.SphereGeometry(0.24, 14, 10, 0, Math.PI)), mats.accentCyan);
      cup.position.set(Math.cos(ang) * 1.15, 0, -Math.sin(ang) * 1.15);
      cup.rotation.y = ang;
      rotor.add(arm, cup);
    }
    shellGrp.add(rotor);
    spinParts.push({obj: rotor, axis: 'y', speed: 3.4});
    internalCore.position.y = 1.95;
    tag(baseGrp, 'Weighted Tripod Pole Mast', 'Weather Station Structure', pickables);
    tag(shellGrp, '3-Cup Anemometer, Shield & Solar Wing', 'Full Field Weather Unit', pickables);
  } else if (archetype === 'smart_plant') {
    modelLabel = 'Smart Self-Watering Planter';
    const pot = new THREE.Mesh(track(bag, new THREE.CylinderGeometry(1.45, 1.05, 1.95, 24)), mats.walnut);
    pot.position.y = 0.98;
    const soil = new THREE.Mesh(track(bag, new THREE.CylinderGeometry(1.36, 1.36, 0.14, 24)), mats.matteBlack);
    soil.position.y = 1.9;
    baseGrp.add(pot, soil);
    // Stylized leafy plant
    for (let i = 0; i < 6; i++) {
      const ang = (i / 6) * Math.PI * 2;
      const stem = new THREE.Mesh(track(bag, new THREE.CylinderGeometry(0.05, 0.07, 1.5, 8)), mats.accentEmerald);
      stem.position.set(Math.cos(ang) * 0.25, 2.55, Math.sin(ang) * 0.25);
      stem.rotation.z = Math.cos(ang) * 0.35; stem.rotation.x = Math.sin(ang) * 0.35;
      const leaf = new THREE.Mesh(track(bag, new THREE.SphereGeometry(0.45, 12, 8)), mats.accentEmerald);
      leaf.scale.set(1.2, 0.22, 0.72);
      leaf.position.set(Math.cos(ang) * 0.55, 3.25 + (i % 2) * 0.25, Math.sin(ang) * 0.55);
      shellGrp.add(stem, leaf);
    }
    // Moisture probe stick with OLED cap
    const blade = new THREE.Mesh(track(bag, new THREE.BoxGeometry(0.28, 1.15, 0.06)), mats.gold);
    blade.position.set(0.82, 2.25, 0.45);
    const pod = makeRoundedBox(bag, 0.85, 0.55, 0.35, 0.1, mats.darkBody);
    pod.position.set(0.82, 2.95, 0.45);
    const tex = trackTex(bag, createScreenTexture('SOIL %', '64% MOIST', 'PUMP IDLE', 'oled', maxAniso));
    const scr = addScreenPlane(bag, tex, 0.68, 0.34);
    scr.position.set(0.82, 2.95, 0.64);
    shellGrp.add(blade, pod, scr);
    tag(baseGrp, 'Terracotta Pot & Soil', 'Smart Planter Base', pickables);
    tag(shellGrp, 'Foliage & Soil Moisture Monitor', 'Automated Irrigation Probe', pickables);
  } else if (archetype === 'smart_safe') {
    modelLabel = project.id === 'H08' ? 'Smart Digital Pillbox Dispenser' : 'Biometric Smart Safe / Locker';
    const body = makeRoundedBox(bag, 3.1, 3.2, 2.4, 0.24, mats.slateShell);
    body.position.y = 1.65;
    baseGrp.add(body);
    const door = makeRoundedBox(bag, 2.65, 2.7, 0.24, 0.16, mats.darkBody);
    door.position.set(0, 1.65, 1.24);
    const handle = new THREE.Mesh(track(bag, new THREE.CylinderGeometry(0.11, 0.11, 0.88, 14)), mats.metal);
    handle.position.set(-0.85, 1.65, 1.52);
    const screenTex = trackTex(bag, createScreenTexture('LOCKED', 'ENTER PIN', 'RFID READY', 'oled', maxAniso));
    const scr = addScreenPlane(bag, screenTex, 1.25, 0.64);
    scr.position.set(0.32, 2.42, 1.38);
    // Keypad / Fingerprint / RFID pad
    const keyGeo = track(bag, new THREE.BoxGeometry(0.24, 0.24, 0.09));
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 4; c++) {
        const k = new THREE.Mesh(keyGeo, c === 3 ? mats.accentCyan : mats.whiteShell);
        k.position.set(-0.18 + c * 0.32, 1.68 - r * 0.32, 1.38);
        shellGrp.add(k);
      }
    }
    const statusLed = new THREE.Mesh(track(bag, new THREE.SphereGeometry(0.11, 12, 12)), mats.emissiveEmerald);
    statusLed.position.set(0.95, 2.78, 1.38);
    blinkLeds.push({mat: mats.emissiveEmerald, baseIntensity: 1.5, speed: 2.2, phase: 0});
    shellGrp.add(door, handle, scr, statusLed);
    internalCore.position.y = 0.8;
    tag(baseGrp, 'Reinforced Steel Safe Cabinet', 'Enclosure Chassis', pickables);
    tag(shellGrp, 'Smart Door, Keypad & Biometric Readout', 'Access Control Face', pickables);
  } else if (archetype === 'arcade') {
    modelLabel = 'Retro Tabletop Arcade Console';
    const cab = makeRoundedBox(bag, 2.9, 3.3, 2.1, 0.28, mats.darkBody);
    cab.position.y = 1.68;
    const deck = makeRoundedBox(bag, 2.9, 0.45, 1.4, 0.18, mats.accentRose);
    deck.position.set(0, 0.88, 1.32); deck.rotation.x = 0.22;
    baseGrp.add(cab);
    const screenTex = trackTex(bag, createProductScreenTexture('game', project.title, 'HI 9990', maxAniso));
    const scr = addScreenPlane(bag, screenTex, 2.15, 1.45, 0.92);
    scr.position.set(0, 2.12, 1.07);
    const bezel = new THREE.Mesh(track(bag, new THREE.BoxGeometry(2.45, 0.36, 1.8)), mats.accentCyan);
    bezel.position.set(0, 3.18, 0.15);
    // D-pad / Joystick
    const stick = new THREE.Mesh(track(bag, new THREE.CylinderGeometry(0.08, 0.08, 0.55, 12)), mats.metal);
    stick.position.set(-0.75, 1.36, 1.38);
    const knob = new THREE.Mesh(track(bag, new THREE.SphereGeometry(0.24, 16, 14)), mats.accentRose);
    knob.position.set(-0.75, 1.68, 1.38);
    // Arcade buttons
    [[0.45, 1.32, mats.accentEmerald], [0.95, 1.24, mats.accentAmber]].forEach(([bx, bz, m]) => {
      const btn = new THREE.Mesh(track(bag, new THREE.CylinderGeometry(0.2, 0.22, 0.16, 16)), m as THREE.Material);
      btn.position.set(bx as number, 1.15, bz as number); btn.rotation.x = 0.22;
      shellGrp.add(btn);
    });
    shellGrp.add(deck, scr, bezel, stick, knob);
    internalCore.position.y = 0.85;
    tag(baseGrp, 'Sculpted Arcade Cabinet Shell', 'Console Housing', pickables);
    tag(shellGrp, 'Game Screen, Joystick & Buttons', 'Complete Handheld / Tabletop Console', pickables);
  } else if (archetype === 'synth_keyboard') {
    modelLabel = 'Desktop Synthesizer Keyboard';
    const chassis = makeRoundedBox(bag, 5.2, 0.72, 2.55, 0.18, mats.walnut);
    chassis.position.y = 0.38;
    const panel = makeRoundedBox(bag, 4.9, 0.42, 1.15, 0.12, mats.darkBody);
    panel.position.set(0, 0.88, -0.58);
    baseGrp.add(chassis);
    // Piano keys (white + black)
    for (let i = 0; i < 12; i++) {
      const wk = new THREE.Mesh(track(bag, new THREE.BoxGeometry(0.36, 0.16, 1.05)), mats.whiteShell);
      wk.position.set(-2.1 + i * 0.385, 0.82, 0.65);
      shellGrp.add(wk);
      if ([0, 1, 3, 4, 5, 7, 8, 10].includes(i)) {
        const bk = new THREE.Mesh(track(bag, new THREE.BoxGeometry(0.22, 0.2, 0.65)), mats.matteBlack);
        bk.position.set(-1.91 + i * 0.385, 0.94, 0.44);
        shellGrp.add(bk);
      }
    }
    // Rotary knobs & OLED
    for (let i = 0; i < 5; i++) {
      const kn = new THREE.Mesh(track(bag, new THREE.CylinderGeometry(0.16, 0.18, 0.28, 16)), mats.metal);
      kn.position.set(-1.75 + i * 0.56, 1.2, -0.62);
      shellGrp.add(kn);
    }
    const scrTex = trackTex(bag, createScreenTexture('SYNTH', 'SAW + SUB', 'BPM 124', 'oled', maxAniso));
    const scr = addScreenPlane(bag, scrTex, 1.25, 0.55);
    scr.rotation.x = -0.35; scr.position.set(1.65, 1.22, -0.58);
    shellGrp.add(panel, scr);
    internalCore.position.y = 0.26;
    tag(baseGrp, 'Walnut Synthesizer Chassis', 'Instrument Enclosure', pickables);
    tag(shellGrp, 'Keys, Filter Knobs & OLED Panel', 'Playable Polyphonic Synth', pickables);
  } else if (archetype === 'vu_tower') {
    modelLabel = 'Audio Spectrum Visualizer Tower';
    const base = makeRoundedBox(bag, 2.2, 0.35, 1.6, 0.2, mats.darkBody);
    base.position.y = 0.175;
    baseGrp.add(base);
    const frame = makeRoundedBox(bag, 1.9, 3.8, 0.85, 0.2, mats.matteBlack);
    frame.position.y = 2.15;
    shellGrp.add(frame);
    const colors = [mats.emissiveEmerald, mats.emissiveEmerald, mats.emissiveCyan, mats.emissiveAmber, mats.emissiveRose];
    for (let col = 0; col < 5; col++) {
      for (let r = 0; r < 8; r++) {
        const bar = new THREE.Mesh(track(bag, new THREE.BoxGeometry(0.24, 0.28, 0.12)), colors[Math.min(4, Math.floor(r / 1.8))]);
        bar.position.set(-0.62 + col * 0.31, 0.72 + r * 0.38, 0.44);
        shellGrp.add(bar);
      }
    }
    tag(baseGrp, 'Weighted Acoustic Pedestal', 'Tower Base', pickables);
    tag(shellGrp, 'RGB LED Spectrum Equalizer Columns', 'Live Audio Visualizer', pickables);
  } else if (archetype === 'oscilloscope') {
    modelLabel = 'Benchtop Digital Test Instrument';
    const body = makeRoundedBox(bag, 4.4, 2.55, 2.35, 0.26, mats.slateShell);
    body.position.y = 1.38;
    const face = makeRoundedBox(bag, 4.15, 2.25, 0.18, 0.14, mats.whiteShell);
    face.position.set(0, 1.38, 1.2);
    // Feet
    for (const [fx, fz] of [[-1.7, -0.85], [1.7, -0.85], [-1.7, 0.85], [1.7, 0.85]]) {
      const f = new THREE.Mesh(track(bag, new THREE.CylinderGeometry(0.22, 0.26, 0.16, 14)), mats.rubber);
      f.position.set(fx, 0.08, fz);
      baseGrp.add(f);
    }
    baseGrp.add(body);
    const scrTex = trackTex(bag, createProductScreenTexture('oscilloscope', project.title, project.boardName, maxAniso));
    const scr = addScreenPlane(bag, scrTex, 2.35, 1.48);
    scr.position.set(-0.62, 1.42, 1.31);
    // Rotary knobs & BNC connectors
    for (let r = 0; r < 2; r++) {
      for (let c = 0; c < 2; c++) {
        const kn = new THREE.Mesh(track(bag, new THREE.CylinderGeometry(0.22, 0.25, 0.28, 18)), r === 0 ? mats.accentCyan : mats.darkBody);
        kn.rotation.x = Math.PI / 2;
        kn.position.set(1.12 + c * 0.65, 1.85 - r * 0.68, 1.38);
        shellGrp.add(kn);
      }
    }
    for (const bx of [1.0, 1.55]) {
      const bnc = new THREE.Mesh(track(bag, new THREE.CylinderGeometry(0.14, 0.14, 0.28, 14)), mats.metal);
      bnc.rotation.x = Math.PI / 2; bnc.position.set(bx, 0.62, 1.36);
      shellGrp.add(bnc);
    }
    shellGrp.add(face, scr);
    internalCore.position.y = 0.6;
    tag(baseGrp, 'Benchtop Metal Instrument Enclosure', 'Lab Chassis', pickables);
    tag(shellGrp, 'Graticule Screen, Knobs & BNC Probes', 'Complete Test Gear', pickables);
  } else if (archetype === 'soldering_station') {
    modelLabel = 'Digital Soldering Station';
    const box = makeRoundedBox(bag, 2.8, 1.45, 2.4, 0.22, mats.darkBody);
    box.position.set(-0.85, 0.72, 0);
    const scrTex = trackTex(bag, createProductScreenTexture('thermostat', 'SET 350°C', 'PID LOCK', maxAniso));
    const scr = addScreenPlane(bag, scrTex, 1.35, 0.75);
    scr.position.set(-1.18, 0.92, 1.22);
    const dial = new THREE.Mesh(track(bag, new THREE.CylinderGeometry(0.32, 0.34, 0.32, 20)), mats.accentCyan);
    dial.rotation.x = Math.PI / 2; dial.position.set(0.02, 0.75, 1.28);
    // Iron stand + wand
    const stand = makeRoundedBox(bag, 1.35, 0.28, 1.9, 0.18, mats.slateShell);
    stand.position.set(1.65, 0.14, 0);
    const wand = new THREE.Mesh(track(bag, new THREE.CylinderGeometry(0.14, 0.18, 2.4, 16)), mats.accentAmber);
    wand.position.set(1.65, 1.35, 0); wand.rotation.x = 0.42;
    const tip = new THREE.Mesh(track(bag, new THREE.ConeGeometry(0.08, 0.55, 12)), mats.metal);
    tip.position.set(1.65, 2.48, 0.52); tip.rotation.x = 0.42;
    baseGrp.add(box, stand);
    shellGrp.add(scr, dial, wand, tip);
    tag(baseGrp, 'PID Controller Box & Iron Stand', 'Bench Station', pickables);
    tag(shellGrp, 'Soldering Iron Wand & Temp Dial', '350°C Closed-Loop Control', pickables);
  } else if (archetype === 'thermal_camera') {
    modelLabel = 'Handheld Thermal IR Camera';
    const grip = makeRoundedBox(bag, 0.92, 2.1, 1.15, 0.24, mats.darkBody);
    grip.position.set(0, 1.05, 0); grip.rotation.x = -0.18;
    const head = makeRoundedBox(bag, 1.85, 1.65, 1.55, 0.22, mats.accentAmber);
    head.position.set(0, 2.45, 0.25);
    const lens = new THREE.Mesh(track(bag, new THREE.CylinderGeometry(0.46, 0.48, 0.42, 22)), mats.matteBlack);
    lens.rotation.x = Math.PI / 2; lens.position.set(0, 2.45, 1.12);
    const scrTex = trackTex(bag, createProductScreenTexture('thermal', 'IR SCAN', '42.6°C', maxAniso));
    const scr = addScreenPlane(bag, scrTex, 1.45, 0.96);
    scr.position.set(0, 2.52, -0.54); scr.rotation.y = Math.PI;
    baseGrp.add(grip);
    shellGrp.add(head, lens, scr);
    tag(baseGrp, 'Ergonomic Pistol Grip', 'Handheld Body', pickables);
    tag(shellGrp, 'Germanium IR Lens & Thermal Screen', 'Heat-Map Imager', pickables);
  } else if (archetype === 'drone_gimbal') {
    modelLabel = 'FPV Quadcopter / Stabilized Gimbal';
    const center = makeRoundedBox(bag, 2.1, 0.65, 2.4, 0.32, mats.matteBlack);
    center.position.y = 1.15;
    const canopy = makeRoundedBox(bag, 1.7, 0.55, 1.9, 0.38, mats.accentRose);
    canopy.position.y = 1.62;
    // Landing skids
    for (const sx of [-1.25, 1.25]) {
      const skid = new THREE.Mesh(track(bag, new THREE.CylinderGeometry(0.08, 0.08, 2.75, 12)), mats.metal);
      skid.rotation.x = Math.PI / 2; skid.position.set(sx, 0.14, 0);
      const legF = new THREE.Mesh(track(bag, new THREE.BoxGeometry(0.12, 1.0, 0.12)), mats.darkBody);
      legF.position.set(sx * 0.82, 0.62, 0.6); legF.rotation.z = sx > 0 ? 0.25 : -0.25;
      const legB = legF.clone(); legB.position.z = -0.6;
      baseGrp.add(skid, legF, legB);
    }
    // 4 Arms + Motors + Spinning Props
    for (let i = 0; i < 4; i++) {
      const ang = Math.PI / 4 + (i * Math.PI) / 2;
      const arm = new THREE.Mesh(track(bag, new THREE.BoxGeometry(2.6, 0.18, 0.28)), mats.darkBody);
      arm.position.set(Math.cos(ang) * 1.75, 1.15, Math.sin(ang) * 1.75);
      arm.rotation.y = -ang;
      const motor = new THREE.Mesh(track(bag, new THREE.CylinderGeometry(0.32, 0.36, 0.36, 18)), mats.gold);
      motor.position.set(Math.cos(ang) * 2.85, 1.4, Math.sin(ang) * 2.85);
      const prop = new THREE.Group();
      prop.position.set(Math.cos(ang) * 2.85, 1.65, Math.sin(ang) * 2.85);
      const blade = new THREE.Mesh(track(bag, new THREE.BoxGeometry(2.1, 0.035, 0.2)), i < 2 ? mats.accentCyan : mats.matteBlack);
      prop.add(blade);
      spinParts.push({obj: prop, axis: 'y', speed: i % 2 === 0 ? 9 : -9});
      shellGrp.add(arm, motor, prop);
    }
    const scrTex = trackTex(bag, createProductScreenTexture('horizon', 'HUD', '124m', maxAniso));
    const cam = addScreenPlane(bag, scrTex, 0.9, 0.56);
    cam.position.set(0, 1.25, 1.24);
    shellGrp.add(center, canopy, cam);
    internalCore.position.y = 1.1;
    tag(baseGrp, 'Landing Skids & Carbon Struts', 'Aircraft Undercarriage', pickables);
    tag(shellGrp, 'Quadcopter Airframe, Motors & Canopy', 'Complete Flight Rig', pickables);
  } else if (archetype === 'rocket') {
    modelLabel = 'Model Rocket & Launch Pad';
    const pad = new THREE.Mesh(track(bag, new THREE.CylinderGeometry(1.7, 1.9, 0.24, 24)), mats.darkBody);
    pad.position.y = 0.12;
    baseGrp.add(pad);
    const body = new THREE.Mesh(track(bag, new THREE.CylinderGeometry(0.55, 0.55, 3.2, 24)), mats.whiteShell);
    body.position.y = 1.95;
    const stripe = new THREE.Mesh(track(bag, new THREE.CylinderGeometry(0.565, 0.565, 0.45, 24)), mats.accentRose);
    stripe.position.y = 2.6;
    const cone = new THREE.Mesh(track(bag, new THREE.ConeGeometry(0.56, 1.45, 24)), mats.accentRose);
    cone.position.y = 4.28;
    for (let i = 0; i < 4; i++) {
      const ang = (i / 4) * Math.PI * 2;
      const fin = new THREE.Mesh(track(bag, new THREE.BoxGeometry(0.08, 1.15, 0.95)), mats.matteBlack);
      fin.position.set(Math.cos(ang) * 0.85, 0.82, Math.sin(ang) * 0.85);
      fin.rotation.y = -ang + Math.PI / 2;
      shellGrp.add(fin);
    }
    shellGrp.add(body, stripe, cone);
    internalCore.position.y = 1.85;
    tag(baseGrp, 'Circular Launch Pad Base', 'Rocket Stand', pickables);
    tag(shellGrp, 'Fuselage, Swept Fins & Nose Cone', 'Avionics Flight Vehicle', pickables);
  } else if (archetype === 'rc_transmitter' || archetype === 'handheld_radio') {
    modelLabel = archetype === 'rc_transmitter' ? 'Dual-Stick RC Radio Transmitter' : 'Rugged Handheld LoRa Radio';
    const body = makeRoundedBox(bag, archetype === 'rc_transmitter' ? 3.8 : 2.1, 2.35, 1.15, 0.3, mats.darkBody);
    body.position.y = 1.3;
    const ant = new THREE.Mesh(track(bag, new THREE.CylinderGeometry(0.08, 0.13, 1.85, 14)), mats.rubber);
    ant.position.set(archetype === 'rc_transmitter' ? 0 : 0.65, 3.25, 0);
    const scrTex = trackTex(bag, createScreenTexture('LINK OK', 'RSSI -58dBm', 'TX 2.4GHz / LoRa', 'oled', maxAniso));
    const scr = addScreenPlane(bag, scrTex, archetype === 'rc_transmitter' ? 1.55 : 1.45, 0.82);
    scr.position.set(0, archetype === 'rc_transmitter' ? 1.98 : 1.72, 0.59);
    baseGrp.add(body);
    if (archetype === 'rc_transmitter') {
      for (const gx of [-1.15, 1.15]) {
        const ring = new THREE.Mesh(track(bag, new THREE.CylinderGeometry(0.55, 0.58, 0.16, 20)), mats.metal);
        ring.rotation.x = Math.PI / 2; ring.position.set(gx, 1.05, 0.58);
        const stick = new THREE.Mesh(track(bag, new THREE.CylinderGeometry(0.08, 0.08, 0.65, 10)), mats.accentAmber);
        stick.rotation.x = Math.PI / 2; stick.position.set(gx, 1.05, 0.9);
        shellGrp.add(ring, stick);
      }
    } else {
      for (let r = 0; r < 3; r++) {
        for (let c = 0; c < 4; c++) {
          const k = new THREE.Mesh(track(bag, new THREE.BoxGeometry(0.24, 0.16, 0.09)), mats.whiteShell);
          k.position.set(-0.54 + c * 0.36, 0.96 - r * 0.25, 0.59);
          shellGrp.add(k);
        }
      }
    }
    shellGrp.add(ant, scr);
    tag(baseGrp, 'Ergonomic Handheld Enclosure', 'Radio Housing', pickables);
    tag(shellGrp, 'Antenna, Screen & Controls', 'Field Wireless Unit', pickables);
  } else if (archetype === 'smartwatch' || archetype === 'oximeter') {
    modelLabel = archetype === 'oximeter' ? 'Finger Pulse Oximeter' : 'Wearable OLED Smartwatch';
    if (archetype === 'oximeter') {
      const bot = makeRoundedBox(bag, 1.9, 0.65, 3.1, 0.35, mats.whiteShell);
      bot.position.y = 0.38;
      const top = makeRoundedBox(bag, 1.9, 0.68, 3.1, 0.35, mats.accentBlue);
      top.position.y = 1.18;
      const scrTex = trackTex(bag, createProductScreenTexture('watch', 'SpO2', '72 BPM', maxAniso));
      const scr = addScreenPlane(bag, scrTex, 1.35, 0.92);
      scr.rotation.x = -Math.PI / 2; scr.position.set(0, 1.54, 0.1);
      baseGrp.add(bot);
      shellGrp.add(top, scr);
    } else {
      // Smartwatch standing upright on charging loop
      const strap = new THREE.Mesh(track(bag, new THREE.TorusGeometry(1.32, 0.26, 16, 36)), mats.slateShell);
      strap.scale.set(0.85, 1, 1); strap.position.y = 1.48;
      const caseBody = makeRoundedBox(bag, 1.9, 1.9, 0.58, 0.42, mats.metal);
      caseBody.rotation.x = Math.PI / 2; caseBody.position.set(0, 2.25, 0.22);
      const scrTex = trackTex(bag, createProductScreenTexture('watch', 'WATCH', '72 BPM', maxAniso));
      const scr = addScreenPlane(bag, scrTex, 1.55, 1.55);
      scr.position.set(0, 2.25, 0.53);
      const crown = new THREE.Mesh(track(bag, new THREE.CylinderGeometry(0.18, 0.18, 0.24, 14)), mats.accentRose);
      crown.rotation.z = Math.PI / 2; crown.position.set(1.06, 2.35, 0.22);
      baseGrp.add(strap);
      shellGrp.add(caseBody, scr, crown);
    }
    tag(baseGrp, 'Ergonomic Strap / Lower Clamp', 'Wearable Base', pickables);
    tag(shellGrp, 'Curved OLED Face & Aluminum Case', 'Live Health Readout', pickables);
  } else if (archetype === 'smart_bottle') {
    modelLabel = 'Smart Hydration Bottle & Coaster';
    const coaster = new THREE.Mesh(track(bag, new THREE.CylinderGeometry(1.45, 1.55, 0.28, 28)), mats.darkBody);
    coaster.position.y = 0.14;
    const ring = new THREE.Mesh(track(bag, new THREE.TorusGeometry(1.42, 0.06, 12, 36)), mats.emissiveCyan);
    ring.rotation.x = Math.PI / 2; ring.position.y = 0.29;
    const bottle = new THREE.Mesh(track(bag, new THREE.CylinderGeometry(0.86, 0.88, 3.2, 24)), mats.whiteShell);
    bottle.position.y = 1.88;
    const cap = new THREE.Mesh(track(bag, new THREE.CylinderGeometry(0.65, 0.86, 0.55, 24)), mats.accentCyan);
    cap.position.y = 3.72;
    baseGrp.add(coaster, ring);
    shellGrp.add(bottle, cap);
    tag(baseGrp, 'Illuminated Smart Coaster', 'Weight Sensor Base', pickables);
    tag(shellGrp, 'Insulated Bottle & Cap', 'Hydration Reminder Rig', pickables);
  } else if (archetype === 'lamp_light') {
    modelLabel = project.id === 'A11' ? 'Acrylic LED Word-Clock Frame' : 'Smart Architectural Mood Lamp';
    const base = new THREE.Mesh(track(bag, new THREE.CylinderGeometry(1.25, 1.4, 0.42, 24)), mats.walnut);
    base.position.y = 0.21;
    baseGrp.add(base);
    if (project.id === 'A11' || project.id === 'P06') {
      const frame = makeRoundedBox(bag, 3.2, 3.2, 0.55, 0.22, mats.walnut);
      frame.position.y = 1.95;
      const tex = trackTex(bag, createScreenTexture('IT IS TEN', 'OCLOCK LIVE', 'LED MATRIX', 'matrix', maxAniso));
      const panel = addScreenPlane(bag, tex, 2.75, 2.75, 0.95);
      panel.position.set(0, 1.95, 0.29);
      shellGrp.add(frame, panel);
    } else {
      const globe = new THREE.Mesh(track(bag, new THREE.SphereGeometry(1.25, 24, 20)), mats.emissiveAmber);
      globe.position.y = 1.85;
      const cage = new THREE.Mesh(track(bag, new THREE.TorusGeometry(1.38, 0.06, 12, 36)), mats.matteBlack);
      cage.position.y = 1.85;
      shellGrp.add(globe, cage);
    }
    tag(baseGrp, 'Walnut Pedestal Base', 'Lamp Enclosure', pickables);
    tag(shellGrp, 'Frosted LED Diffuser / Matrix', 'Warm Ambient Output', pickables);
  } else if (archetype === 'laser_tripwire') {
    modelLabel = 'Laser Tripwire Alarm System';
    for (const [tx, mat] of [[-2.4, mats.accentRose], [2.4, mats.accentCyan]] as const) {
      const tower = makeRoundedBox(bag, 1.2, 2.2, 1.2, 0.16, mats.darkBody);
      tower.position.set(tx, 1.1, 0);
      const lens = new THREE.Mesh(track(bag, new THREE.CylinderGeometry(0.24, 0.24, 0.28, 16)), mat);
      lens.rotation.z = Math.PI / 2; lens.position.set(tx > 0 ? tx - 0.65 : tx + 0.65, 1.55, 0);
      baseGrp.add(tower, lens);
    }
    const beam = new THREE.Mesh(track(bag, new THREE.CylinderGeometry(0.035, 0.035, 3.6, 10)), mats.emissiveRose);
    beam.rotation.z = Math.PI / 2; beam.position.y = 1.55;
    shellGrp.add(beam);
    tag(baseGrp, 'Emitter & Receiver Towers', 'Perimeter Pair', pickables);
    tag(shellGrp, 'Active 650nm Optical Beam', 'Tripwire Security Link', pickables);
  } else if (archetype === 'macro_pad') {
    modelLabel = 'Mechanical USB Macro Keypad';
    const base = makeRoundedBox(bag, 3.1, 0.65, 2.4, 0.2, mats.walnut);
    base.position.y = 0.35;
    baseGrp.add(base);
    const keyCols = [mats.accentCyan, mats.accentRose, mats.accentEmerald, mats.accentAmber];
    for (let r = 0; r < 2; r++) {
      for (let c = 0; c < 3; c++) {
        const cap = makeRoundedBox(bag, 0.68, 0.32, 0.68, 0.12, keyCols[(r * 3 + c) % keyCols.length]);
        cap.position.set(-0.92 + c * 0.85, 0.84, -0.45 + r * 0.9);
        shellGrp.add(cap);
      }
    }
    const dial = new THREE.Mesh(track(bag, new THREE.CylinderGeometry(0.42, 0.45, 0.46, 22)), mats.metal);
    dial.position.set(1.05, 0.9, 0);
    shellGrp.add(dial);
    tag(baseGrp, 'Angled Walnut / Aluminum Case', 'Keyboard Chassis', pickables);
    tag(shellGrp, 'Mechanical Keycaps & Rotary Dial', 'Custom HID Deck', pickables);
  } else if (archetype === 'power_strip') {
    modelLabel = 'Smart Power Distribution Unit';
    const strip = makeRoundedBox(bag, 4.8, 0.72, 1.85, 0.22, mats.darkBody);
    strip.position.y = 0.38;
    baseGrp.add(strip);
    for (let i = 0; i < 4; i++) {
      const sock = makeRoundedBox(bag, 0.82, 0.18, 1.05, 0.12, mats.slateShell);
      sock.position.set(-1.55 + i * 1.02, 0.8, 0);
      shellGrp.add(sock);
    }
    const tex = trackTex(bag, createScreenTexture('POWER', '231V · 1.4A', '324 W · kWh', 'oled', maxAniso));
    const scr = addScreenPlane(bag, tex, 1.15, 0.56);
    scr.rotation.x = -Math.PI / 2; scr.position.set(1.65, 0.76, 0);
    shellGrp.add(scr);
    tag(baseGrp, 'Anodized Power Housing', 'AC/DC Strip Enclosure', pickables);
    tag(shellGrp, 'Switched Sockets & Watt-Meter OLED', 'Live Energy Monitor', pickables);
  } else if (archetype === 'curtain_garage') {
    modelLabel = project.id === 'S07' ? 'Smart Motorized Curtain Track' : 'Smart Garage Door Opener';
    const frameL = new THREE.Mesh(track(bag, new THREE.BoxGeometry(0.28, 3.3, 0.35)), mats.metal);
    frameL.position.set(-2.35, 1.65, 0);
    const frameR = frameL.clone(); frameR.position.x = 2.35;
    const topRail = new THREE.Mesh(track(bag, new THREE.BoxGeometry(5.0, 0.34, 0.42)), mats.darkBody);
    topRail.position.y = 3.3;
    baseGrp.add(frameL, frameR, topRail);
    const panel = new THREE.Mesh(track(bag, new THREE.BoxGeometry(4.2, 2.5, 0.12)), project.id === 'S07' ? mats.accentCyan : mats.whiteShell);
    panel.position.set(0, 1.85, 0);
    shellGrp.add(panel);
    slideParts.push({obj: panel, axis: project.id === 'S07' ? 'x' : 'y', base: project.id === 'S07' ? 0 : 1.85, amp: 0.42, speed: 0.9});
    tag(baseGrp, 'Aluminum Overhead Track Rail', 'Architectural Frame', pickables);
    tag(shellGrp, 'Motorized Curtain / Door Panel', 'Automated Travel', pickables);
  } else {
    // Sleek Desktop Smart-Home / Weather / Clock / Audio / HMI Product Enclosure
    // Covers: smart_cube, alarm_clock, drum_sequencer, fpv_gate, telemetry_pod, sensor_pod, barcode_scanner, usb_gadget, industrial_box, health_desk
    modelLabel = project.title;
    const shellColor =
      project.category === 'Smart Home & Security' ? mats.whiteShell :
      project.category === 'Weather & Environment' ? mats.slateShell :
      project.category === 'Health & Wearables' ? mats.whiteShell :
      project.category === 'Audio, Games & Display' ? mats.walnut :
      mats.darkBody;
    const body = makeRoundedBox(bag, 3.2, 2.25, 2.0, 0.34, shellColor);
    body.position.y = 1.25;
    // Rubber feet
    for (const [fx, fz] of [[-1.15, -0.65], [1.15, -0.65], [-1.15, 0.65], [1.15, 0.65]]) {
      const f = new THREE.Mesh(track(bag, new THREE.CylinderGeometry(0.18, 0.2, 0.16, 12)), mats.rubber);
      f.position.set(fx, 0.08, fz);
      baseGrp.add(f);
    }
    baseGrp.add(body);

    const screenKind =
      archetype === 'alarm_clock' ? 'clock' :
      project.id === 'S10' ? 'thermostat' :
      null;
    const tex = screenKind
      ? trackTex(bag, createProductScreenTexture(screenKind, project.title, project.sensorLabel, maxAniso))
      : trackTex(bag, createScreenTexture(project.id, project.sensorLabel, project.actuatorLabel, project.category === 'Weather & Environment' ? 'tft' : 'oled', maxAniso));
    const scr = addScreenPlane(bag, tex, 2.35, 1.32, 0.92);
    scr.position.set(0, 1.32, 1.02);
    const bezel = new THREE.Mesh(track(bag, new THREE.BoxGeometry(2.58, 1.54, 0.08)), mats.matteBlack);
    bezel.position.set(0, 1.32, 0.97);
    // Side/top rotary dial or antenna depending on category
    if (project.category === 'Wireless, LoRa & Mesh' || project.category === 'IoT & Wi-Fi' || project.category === 'Drones, RC & Telemetry') {
      const ant = new THREE.Mesh(track(bag, new THREE.CylinderGeometry(0.06, 0.09, 1.55, 12)), mats.rubber);
      ant.position.set(1.15, 3.05, -0.45);
      shellGrp.add(ant);
    }
    const dial = new THREE.Mesh(track(bag, new THREE.CylinderGeometry(0.32, 0.35, 0.26, 20)), mats.accentCyan);
    dial.position.set(-0.95, 2.48, 0);
    const led = new THREE.Mesh(track(bag, new THREE.SphereGeometry(0.11, 12, 12)), mats.emissiveEmerald);
    led.position.set(1.12, 2.15, 1.0);
    blinkLeds.push({mat: mats.emissiveEmerald, baseIntensity: 1.5, speed: 2.0, phase: 0});
    shellGrp.add(bezel, scr, dial, led);
    internalCore.position.y = 0.72;
    tag(baseGrp, 'Finished Desktop Enclosure', project.category, pickables);
    tag(shellGrp, 'Bezel Display, Dial & Indicators', 'Lift Cutaway to Inspect Internal Board', pickables);
  }

  // Layers: 0 = Base & chassis, 1 = Internal Electronics Core, 2 = Outer Finished Shell/Canopy
  // At explode = 0% (DEFAULT), shell sits flush around core so user sees the COMPLETE FINISHED PRODUCT!
  const layers = [
    {group: baseGrp, baseY: 0, explodeOffset: 0},
    {group: coreGrp, baseY: 0, explodeOffset: 0.95},
    {group: shellGrp, baseY: 0, explodeOffset: 2.65},
  ];
  layers.forEach((l) => root.add(l.group));

  let partCount = 0;
  root.traverse((o) => {
    if ((o as THREE.Mesh).isMesh) partCount++;
  });

  return {
    root,
    layers,
    spinParts,
    sweepParts,
    slideParts,
    blinkLeds,
    pickables,
    layerNames: ['Finished Base & Drive', 'Internal Controller Core', 'Outer Shell & Controls'],
    modelLabel,
    partCount,
    dispose: () => {
      bag.geometries.forEach((g) => g.dispose());
      bag.materials.forEach((m) => m.dispose());
      bag.textures.forEach((t) => t.dispose());
    },
  };
}
