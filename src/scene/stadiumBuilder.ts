import * as THREE from 'three';
import type { StadiumCustomization, StadiumShape } from '../types/stadium';
import type { StadiumMaterialLibrary } from './materials';
import { createScoreboardTexture } from './textures';

/**
 * Superellipse perimeter generator so the stadium forms a sleek,
 * realistic rounded-rectangle football bowl (matching the concept board)
 * or morphs smoothly into an oval or octagonal arena.
 */
export function stadiumPoint(angle: number, rx: number, rz: number, shape: StadiumShape): { x: number; z: number } {
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  if (shape === 'bowl') {
    return { x: c * rx, z: s * rz };
  }
  const n = shape === 'octagonal' ? 0.42 : 0.62; // lower exponent => flatter sides, rounded corners
  const x = Math.sign(c) * Math.pow(Math.abs(c), n) * rx;
  const z = Math.sign(s) * Math.pow(Math.abs(s), n) * rz;
  return { x, z };
}

export interface StadiumBuildResult {
  group: THREE.Group;
  cranes: THREE.Group[];
  excavatorArm: THREE.Group | null;
  dumpTruck: THREE.Group | null;
  fireworkAnchor: THREE.Group;
  flags: THREE.Mesh[];
  seatPositions: { x: number; y: number; z: number; rotY: number }[];
  scoreboardTextures: THREE.CanvasTexture[];
  dispose: () => void;
}

function createExtrudedRingGeometry(
  rxInner: number,
  rzInner: number,
  rxOuter: number,
  rzOuter: number,
  height: number,
  shape: StadiumShape,
  segments = 64,
): THREE.BufferGeometry {
  const outerShape = new THREE.Shape();
  for (let i = 0; i <= segments; i++) {
    const a = (i / segments) * Math.PI * 2;
    const p = stadiumPoint(a, rxOuter, rzOuter, shape);
    if (i === 0) outerShape.moveTo(p.x, p.z);
    else outerShape.lineTo(p.x, p.z);
  }
  const hole = new THREE.Path();
  for (let i = 0; i <= segments; i++) {
    const a = (i / segments) * Math.PI * 2;
    const p = stadiumPoint(a, rxInner, rzInner, shape);
    if (i === 0) hole.moveTo(p.x, p.z);
    else hole.lineTo(p.x, p.z);
  }
  outerShape.holes.push(hole);

  const geo = new THREE.ExtrudeGeometry(outerShape, {
    depth: height,
    bevelEnabled: false,
    curveSegments: 1,
  });
  geo.rotateX(-Math.PI / 2);
  geo.computeVertexNormals();
  return geo;
}

function buildGoalPost(matWhite: THREE.Material, matNet: THREE.Material): THREE.Group {
  const g = new THREE.Group();
  const postGeo = new THREE.CylinderGeometry(0.11, 0.11, 2.6, 8);
  const crossGeo = new THREE.CylinderGeometry(0.11, 0.11, 7.6, 8);
  crossGeo.rotateZ(Math.PI / 2);

  const pL = new THREE.Mesh(postGeo, matWhite);
  pL.position.set(-3.8, 1.3, 0);
  const pR = new THREE.Mesh(postGeo, matWhite);
  pR.position.set(3.8, 1.3, 0);
  const bar = new THREE.Mesh(crossGeo, matWhite);
  bar.position.set(0, 2.6, 0);

  const netBack = new THREE.Mesh(new THREE.PlaneGeometry(7.6, 2.6), matNet);
  netBack.position.set(0, 1.3, -1.6);
  const netTop = new THREE.Mesh(new THREE.PlaneGeometry(7.6, 1.6), matNet);
  netTop.rotation.x = Math.PI / 2;
  netTop.position.set(0, 2.6, -0.8);
  const netSideL = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 2.6), matNet);
  netSideL.rotation.y = Math.PI / 2;
  netSideL.position.set(-3.8, 1.3, -0.8);
  const netSideR = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 2.6), matNet);
  netSideR.rotation.y = Math.PI / 2;
  netSideR.position.set(3.8, 1.3, -0.8);

  g.add(pL, pR, bar, netBack, netTop, netSideL, netSideR);
  return g;
}

function buildTowerCrane(mats: StadiumMaterialLibrary, height: number): THREE.Group {
  const crane = new THREE.Group();
  const base = new THREE.Mesh(new THREE.BoxGeometry(5.5, 1.4, 5.5), mats.concreteDark);
  base.position.y = 0.7;
  crane.add(base);

  const mast = new THREE.Mesh(new THREE.BoxGeometry(2.0, height, 2.0), mats.craneYellow);
  mast.position.y = height / 2 + 1.0;
  mast.castShadow = true;
  crane.add(mast);

  // Rotating jib assembly
  const jibGroup = new THREE.Group();
  jibGroup.position.y = height + 1.4;
  const cab = new THREE.Mesh(new THREE.BoxGeometry(3.2, 2.8, 3.0), mats.craneYellow);
  jibGroup.add(cab);

  const boom = new THREE.Mesh(new THREE.BoxGeometry(34, 1.4, 1.4), mats.craneYellow);
  boom.position.set(11, 1.1, 0);
  jibGroup.add(boom);

  const counterWeight = new THREE.Mesh(new THREE.BoxGeometry(4.5, 2.2, 2.4), mats.concreteDark);
  counterWeight.position.set(-9.5, 0.8, 0);
  jibGroup.add(counterWeight);

  const spire = new THREE.Mesh(new THREE.ConeGeometry(1.2, 6, 4), mats.craneYellow);
  spire.position.set(0, 4.4, 0);
  jibGroup.add(spire);

  // Hanging cable & steel beam load
  const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 14, 6), mats.steelDark);
  cable.position.set(19, -6.5, 0);
  jibGroup.add(cable);

  const hook = new THREE.Mesh(new THREE.BoxGeometry(6.5, 0.8, 0.8), mats.safetyOrange);
  hook.position.set(19, -13.6, 0);
  jibGroup.add(hook);

  crane.userData.jib = jibGroup;
  crane.add(jibGroup);
  return crane;
}

function buildExcavator(mats: StadiumMaterialLibrary): { group: THREE.Group; arm: THREE.Group } {
  const g = new THREE.Group();
  const trackGeo = new THREE.BoxGeometry(4.6, 0.9, 1.0);
  const tL = new THREE.Mesh(trackGeo, mats.steelDark);
  tL.position.set(0, 0.45, -1.2);
  const tR = new THREE.Mesh(trackGeo, mats.steelDark);
  tR.position.set(0, 0.45, 1.2);
  const chassis = new THREE.Mesh(new THREE.BoxGeometry(4.0, 0.7, 2.6), mats.steelDark);
  chassis.position.set(0, 1.0, 0);
  const body = new THREE.Mesh(new THREE.BoxGeometry(3.8, 1.6, 2.4), mats.craneYellow);
  body.position.set(-0.3, 2.0, 0);
  const cab = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.8, 1.2), mats.facadeGlass);
  cab.position.set(0.8, 2.8, 0.55);

  const arm = new THREE.Group();
  arm.position.set(1.4, 2.0, 0);
  const boom = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.65, 0.65), mats.craneYellow);
  boom.rotation.z = 0.55;
  boom.position.set(1.8, 1.2, 0);
  const stick = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.52, 0.52), mats.craneYellow);
  stick.rotation.z = -0.85;
  stick.position.set(4.1, 1.2, 0);
  const bucket = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.1, 1.3), mats.steelDark);
  bucket.position.set(5.2, -0.3, 0);
  arm.add(boom, stick, bucket);

  g.add(tL, tR, chassis, body, cab, arm);
  return { group: g, arm };
}

function buildDumpTruck(mats: StadiumMaterialLibrary): THREE.Group {
  const g = new THREE.Group();
  const chassis = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.8, 2.6), mats.steelDark);
  chassis.position.y = 0.9;
  const cab = new THREE.Mesh(new THREE.BoxGeometry(2.0, 2.0, 2.5), mats.safetyOrange);
  cab.position.set(2.3, 2.1, 0);
  const bed = new THREE.Mesh(new THREE.BoxGeometry(4.4, 1.7, 2.55), mats.concrete);
  bed.position.set(-1.0, 2.1, 0);
  const wheelGeo = new THREE.CylinderGeometry(0.65, 0.65, 0.55, 12);
  wheelGeo.rotateX(Math.PI / 2);
  [
    [-2.2, 0.65, -1.3],
    [-2.2, 0.65, 1.3],
    [-0.4, 0.65, -1.3],
    [-0.4, 0.65, 1.3],
    [2.1, 0.65, -1.3],
    [2.1, 0.65, 1.3],
  ].forEach(([wx, wy, wz]) => {
    const w = new THREE.Mesh(wheelGeo, mats.steelDark);
    w.position.set(wx, wy, wz);
    g.add(w);
  });
  g.add(chassis, cab, bed);
  return g;
}

export function buildStadium(
  phase: number,
  custom: StadiumCustomization,
  builtFacilities: string[],
  mats: StadiumMaterialLibrary,
  scoreboardData: { club: string; rival: string; home: number; away: number; label: string },
): StadiumBuildResult {
  const group = new THREE.Group();
  const cranes: THREE.Group[] = [];
  let excavatorArm: THREE.Group | null = null;
  let dumpTruck: THREE.Group | null = null;
  const fireworkAnchor = new THREE.Group();
  group.add(fireworkAnchor);
  const flags: THREE.Mesh[] = [];
  const seatPositions: { x: number; y: number; z: number; rotY: number }[] = [];
  const geometries: THREE.BufferGeometry[] = [];
  const localMaterials: THREE.Material[] = [];
  const scoreboardTextures: THREE.CanvasTexture[] = [];

  // Apply dynamic club & material colors
  mats.seatPrimary.color.set(custom.seatPrimaryColor);
  mats.seatSecondary.color.set(custom.seatSecondaryColor);
  mats.facadeCladding.color.set(custom.facadeColor);
  mats.pitch.map =
    custom.pitchPattern === 'cuadros'
      ? mats.pitchTextureCuadros
      : custom.pitchPattern === 'clasico'
        ? mats.pitchTextureClasico
        : mats.pitchTextureRayas;
  mats.pitch.needsUpdate = true;

  const trackGeo = <T extends THREE.BufferGeometry>(geo: T): T => {
    geometries.push(geo);
    return geo;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    localMaterials.push(m);
    return m;
  };

  // Scale stadium slightly by customization capacityMultiplier
  const scaleXZ = 0.92 + (custom.capacityMultiplier - 0.7) * 0.28;
  const innerRx = 42 * scaleXZ;
  const innerRz = 30 * scaleXZ;
  const outerRx = (innerRx + 15 + custom.tierCount * 4.2);
  const outerRz = (innerRz + 14 + custom.tierCount * 3.8);
  const shape = custom.shape;

  // Phase 0: Empty green site — subtle survey corner stakes
  if (phase === 0) {
    const markerGeo = trackGeo(new THREE.CylinderGeometry(0.25, 0.25, 2.2, 8));
    [
      [-38, -28],
      [38, -28],
      [38, 28],
      [-38, 28],
    ].forEach(([mx, mz]) => {
      const m = new THREE.Mesh(markerGeo, mats.safetyOrange);
      m.position.set(mx, 1.1, mz);
      group.add(m);
    });
    const signBoard = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(8, 3.2, 0.3)), mats.woodFence);
    signBoard.position.set(0, 2.4, 34);
    group.add(signBoard);
  }

  // Phase 1+: Construction site fence & base cleared plot
  if (phase >= 1 && phase < 10) {
    const fenceSeg = 36;
    const fenceMat = mats.woodFence;
    const postGeo = trackGeo(new THREE.BoxGeometry(0.35, 2.2, 0.35));
    for (let i = 0; i < fenceSeg; i++) {
      const a = (i / fenceSeg) * Math.PI * 2;
      const p = stadiumPoint(a, outerRx + 6, outerRz + 6, shape);
      const post = new THREE.Mesh(postGeo, fenceMat);
      post.position.set(p.x, 1.1, p.z);
      group.add(post);
    }
    // Site office cabin
    const cabin = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(9, 3.2, 4.2)), mats.concrete);
    cabin.position.set(-outerRx - 10, 1.6, 12);
    cabin.castShadow = true;
    const cabinRoof = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(9.4, 0.3, 4.6)), mats.safetyOrange);
    cabinRoof.position.set(-outerRx - 10, 3.3, 12);
    group.add(cabin, cabinRoof);
  }

  // Phase 2+: Soil preparation & grading platform
  if (phase >= 2) {
    const padGeo = trackGeo(createExtrudedRingGeometry(0.1, 0.1, outerRx + 5, outerRz + 5, 0.18, shape, 48));
    const pad = new THREE.Mesh(padGeo, phase >= 10 ? mats.concreteDark : mats.dirt);
    pad.position.y = 0.02;
    pad.receiveShadow = true;
    group.add(pad);
  }

  // Phase 3..5: Earthworks mounds & excavation
  if (phase >= 3 && phase < 7) {
    const moundGeo = trackGeo(new THREE.ConeGeometry(8, 3.6, 12));
    [
      [-outerRx - 8, -14],
      [outerRx + 9, -8],
      [-26, -outerRz - 8],
    ].forEach(([mx, mz], i) => {
      const m = new THREE.Mesh(moundGeo, mats.dirt);
      m.position.set(mx, 1.5, mz);
      m.scale.set(1.2 + i * 0.1, 0.9, 1.0);
      group.add(m);
    });
  }

  // Animated Excavator (Phases 3..8) & Dump Truck (Phases 2..9)
  if (phase >= 3 && phase <= 8) {
    const exc = buildExcavator(mats);
    exc.group.position.set(innerRx * 0.4, 0.2, 4);
    exc.group.rotation.y = 0.45;
    group.add(exc.group);
    excavatorArm = exc.arm;
  }
  if (phase >= 2 && phase <= 9) {
    dumpTruck = buildDumpTruck(mats);
    dumpTruck.position.set(-14, 0.2, outerRz + 1);
    group.add(dumpTruck);
  }

  // Phase 4: Excavated inner basin border
  if (phase >= 4 && phase < 14) {
    const pitGeo = trackGeo(createExtrudedRingGeometry(innerRx - 4, innerRz - 4, innerRx + 3, innerRz + 3, 1.2, shape, 48));
    const pit = new THREE.Mesh(pitGeo, mats.concreteDark);
    pit.position.y = 0.2;
    group.add(pit);
  }

  // Phase 5: Concrete foundation ring
  if (phase >= 5) {
    const foundGeo = trackGeo(createExtrudedRingGeometry(innerRx - 2, innerRz - 2, outerRx + 1.5, outerRz + 1.5, 1.4, shape, 64));
    const foundation = new THREE.Mesh(foundGeo, mats.concrete);
    foundation.position.y = 0.15;
    foundation.receiveShadow = true;
    foundation.castShadow = true;
    group.add(foundation);
  }

  // Tower cranes during structural construction (Phases 5..12)
  if (phase >= 5 && phase <= 12) {
    const c1 = buildTowerCrane(mats, 34 + custom.tierCount * 5);
    c1.position.set(-outerRx - 4, 0, -14);
    group.add(c1);
    cranes.push(c1);

    const c2 = buildTowerCrane(mats, 38 + custom.tierCount * 5);
    c2.position.set(outerRx + 4, 0, 12);
    c2.rotation.y = Math.PI;
    group.add(c2);
    cranes.push(c2);
  }

  const tierHeight = 4.6;
  const totalBowlHeight = 3.2 + custom.tierCount * tierHeight + (phase >= 8 ? 3.5 : 0);

  // Phase 6: Structural vertical steel columns around the perimeter
  if (phase >= 6) {
    const colCount = 36;
    const colH = phase >= 7 ? totalBowlHeight : 14 + custom.tierCount * 3;
    const colGeo = trackGeo(new THREE.BoxGeometry(1.15, colH, 1.65));
    const colMat = custom.facadeStyle === 'hormigon' ? mats.concrete : mats.steel;
    for (let i = 0; i < colCount; i++) {
      const a = (i / colCount) * Math.PI * 2;
      const p = stadiumPoint(a, outerRx + 0.4, outerRz + 0.4, shape);
      const col = new THREE.Mesh(colGeo, colMat);
      col.position.set(p.x, colH / 2 + 0.2, p.z);
      col.rotation.y = -a + Math.PI / 2;
      col.castShadow = true;
      col.receiveShadow = true;
      group.add(col);
    }

    // Upper structural ring beam
    const beamGeo = trackGeo(createExtrudedRingGeometry(outerRx - 1.2, outerRz - 1.2, outerRx + 1.2, outerRz + 1.2, 1.1, shape, 64));
    const beam = new THREE.Mesh(beamGeo, mats.steelDark);
    beam.position.y = colH - 0.6;
    group.add(beam);
  }

  // Phase 7: Tiered concrete seating bowl (1, 2, or 3 tiers)
  if (phase >= 7) {
    const stepsPerTier = 3;
    for (let t = 0; t < custom.tierCount; t++) {
      const tierBaseY = 1.4 + t * (tierHeight + 0.45);
      const tierBaseRx = innerRx + t * 5.1;
      const tierBaseRz = innerRz + t * 4.5;

      for (let s = 0; s < stepsPerTier; s++) {
        const sRxIn = tierBaseRx + s * 1.45;
        const sRzIn = tierBaseRz + s * 1.3;
        const sRxOut = sRxIn + 1.75;
        const sRzOut = sRzIn + 1.55;
        const sY = tierBaseY + s * 1.35;

        const stepGeo = trackGeo(createExtrudedRingGeometry(sRxIn, sRzIn, sRxOut, sRzOut, 1.35, shape, 56));
        // Phase 13 applies colored club seats directly on top of the stepped concrete bowls
        let stepMat: THREE.Material = mats.concrete;
        if (phase >= 13) {
          stepMat = (t === 1 && s === 1) ? mats.seatSecondary : mats.seatPrimary;
        }
        const stepMesh = new THREE.Mesh(stepGeo, stepMat);
        stepMesh.position.y = sY;
        stepMesh.receiveShadow = true;
        stepMesh.castShadow = true;
        group.add(stepMesh);

        // Save seat sample anchors for instanced crowd rendering
        const ringSamples = 42 + t * 14;
        for (let i = 0; i < ringSamples; i++) {
          const a = (i / ringSamples) * Math.PI * 2;
          const p = stadiumPoint(a, (sRxIn + sRxOut) * 0.5, (sRzIn + sRzOut) * 0.5, shape);
          seatPositions.push({
            x: p.x,
            y: sY + 1.42,
            z: p.z,
            rotY: Math.atan2(-p.x, -p.z),
          });
        }
      }

      // Concise white parapet ribbon between tiers
      if (t > 0) {
        const railGeo = trackGeo(createExtrudedRingGeometry(tierBaseRx - 0.35, tierBaseRz - 0.35, tierBaseRx + 0.15, tierBaseRz + 0.15, 0.9, shape, 56));
        const rail = new THREE.Mesh(railGeo, mats.concrete);
        rail.position.y = tierBaseY;
        group.add(rail);
      }
    }

    // VIP glazed skybox band between tier 1 and tier 2 (or top edge)
    if (custom.vipBoxesCount > 0 && phase >= 10) {
      const vipY = 1.4 + tierHeight + 0.05;
      const vipRx = innerRx + 5.2;
      const vipRz = innerRz + 4.6;
      const vipGeo = trackGeo(createExtrudedRingGeometry(vipRx - 0.2, vipRz - 0.2, vipRx + 1.0, vipRz + 1.0, 2.1, shape, 56));
      const vipMat = trackMat(
        new THREE.MeshPhysicalMaterial({
          color: 0xffe4aa,
          emissive: 0x6b4a18,
          emissiveIntensity: 0.45,
          roughness: 0.15,
          metalness: 0.55,
        }),
      );
      const vipBand = new THREE.Mesh(vipGeo, vipMat);
      vipBand.position.y = vipY;
      group.add(vipBand);
    }
  }

  // Phase 8: Sweeping metallic roof canopy (matching the iconic silver roof in the concept art)
  if (phase >= 8 && custom.roofStyle !== 'abierta') {
    const roofY = totalBowlHeight + 0.1;
    const roofInnerRx = custom.roofStyle === 'parcial' ? innerRx + 9.5 : innerRx + 1.8;
    const roofInnerRz = custom.roofStyle === 'parcial' ? innerRz + 8.5 : innerRz + 1.8;
    const roofOuterRx = outerRx + 2.2;
    const roofOuterRz = outerRz + 2.2;

    // Main brushed metallic canopy ring
    const roofGeo = trackGeo(createExtrudedRingGeometry(roofInnerRx, roofInnerRz, roofOuterRx, roofOuterRz, 1.35, shape, 64));
    const roofMesh = new THREE.Mesh(roofGeo, mats.roofMetal);
    roofMesh.position.y = roofY;
    roofMesh.castShadow = true;
    roofMesh.receiveShadow = true;
    group.add(roofMesh);

    // Translucent polycarbonate inner skylight band
    const glassInnerRx = roofInnerRx - 4.0;
    const glassInnerRz = roofInnerRz - 3.6;
    const skylightGeo = trackGeo(createExtrudedRingGeometry(glassInnerRx, glassInnerRz, roofInnerRx + 0.2, roofInnerRz + 0.2, 0.28, shape, 56));
    const skylight = new THREE.Mesh(skylightGeo, mats.roofGlass);
    skylight.position.y = roofY + 0.4;
    skylight.renderOrder = 2;
    group.add(skylight);

    // Outer sleek rounded fascia trim matching golden-hour highlights
    const fasciaGeo = trackGeo(createExtrudedRingGeometry(roofOuterRx - 0.6, roofOuterRz - 0.6, roofOuterRx + 0.6, roofOuterRz + 0.6, 2.2, shape, 64));
    const fascia = new THREE.Mesh(fasciaGeo, mats.steel);
    fascia.position.y = roofY - 0.5;
    group.add(fascia);

    // Radial cantilevered truss ribs connecting inner skylight to outer fascia cleanly
    const ribCount = 32;
    for (let i = 0; i < ribCount; i++) {
      const a = (i / ribCount) * Math.PI * 2;
      const pIn = stadiumPoint(a, roofInnerRx + 0.4, roofInnerRz + 0.4, shape);
      const pOut = stadiumPoint(a, roofOuterRx - 0.4, roofOuterRz - 0.4, shape);
      const dx = pOut.x - pIn.x;
      const dz = pOut.z - pIn.z;
      const len = Math.hypot(dx, dz);
      const ribGeo = trackGeo(new THREE.BoxGeometry(0.55, 0.45, len));
      const rib = new THREE.Mesh(ribGeo, mats.steel);
      rib.position.set((pIn.x + pOut.x) * 0.5, roofY + 1.56, (pIn.z + pOut.z) * 0.5);
      rib.rotation.y = Math.atan2(dx, dz);
      group.add(rib);
    }

    // Retractable roof cable arches when selected, or twin sculptural crown arches on full roof
    if (custom.roofStyle === 'retractil') {
      const archGeo = trackGeo(new THREE.TorusGeometry(innerRz + 16, 1.05, 10, 48, Math.PI));
      const arch1 = new THREE.Mesh(archGeo, mats.steel);
      arch1.position.set(-16, roofY + 0.9, 0);
      arch1.rotation.y = Math.PI / 2;
      arch1.scale.set(1.0, 0.44, 1.0);
      const arch2 = new THREE.Mesh(archGeo, mats.steel);
      arch2.position.set(16, roofY + 0.9, 0);
      arch2.rotation.y = Math.PI / 2;
      arch2.scale.set(1.0, 0.44, 1.0);
      group.add(arch1, arch2);
    } else if (custom.roofStyle === 'completa') {
      const crownGeo = trackGeo(new THREE.TorusGeometry(roofOuterRx * 0.48, 0.48, 8, 48, Math.PI));
      const cNorth = new THREE.Mesh(crownGeo, mats.steel);
      cNorth.position.set(0, roofY + 1.1, -roofOuterRz * 0.56);
      cNorth.scale.set(1.0, 0.34, 1.0);
      const cSouth = new THREE.Mesh(crownGeo, mats.steel);
      cSouth.position.set(0, roofY + 1.1, roofOuterRz * 0.56);
      cSouth.scale.set(1.0, 0.34, 1.0);
      group.add(cNorth, cSouth);
    }

    // Perimeter waving club flags mounted along the upper roof ring
    if (phase >= 13) {
      const poleGeo = trackGeo(new THREE.CylinderGeometry(0.11, 0.14, 5.4, 6));
      const flagGeo = trackGeo(new THREE.PlaneGeometry(3.4, 1.65, 4, 1));
      const primaryFlagMat = trackMat(new THREE.MeshStandardMaterial({ color: custom.seatPrimaryColor, roughness: 0.72, side: THREE.DoubleSide }));
      const secondaryFlagMat = trackMat(new THREE.MeshStandardMaterial({ color: custom.seatSecondaryColor, roughness: 0.72, side: THREE.DoubleSide }));
      const flagCount = 12;
      for (let i = 0; i < flagCount; i++) {
        const a = (i / flagCount) * Math.PI * 2 + Math.PI / 12;
        const p = stadiumPoint(a, roofOuterRx - 0.5, roofOuterRz - 0.5, shape);
        const pole = new THREE.Mesh(poleGeo, mats.steel);
        pole.position.set(p.x, roofY + 4.1, p.z);
        group.add(pole);

        const cloth = new THREE.Mesh(flagGeo, i % 2 === 0 ? primaryFlagMat : secondaryFlagMat);
        cloth.position.set(p.x + 1.7, roofY + 5.9, p.z);
        cloth.userData.baseX = p.x + 1.7;
        cloth.userData.baseZ = p.z;
        cloth.userData.phase = i * 0.9;
        flags.push(cloth);
        group.add(cloth);
      }
    }

    // Solar panels mounted neatly flush on top of the outer roof edge
    if (custom.sustainabilityLevel > 0 && phase >= 16) {
      const panelCount = 8 * custom.sustainabilityLevel;
      const pGeo = trackGeo(new THREE.BoxGeometry(4.2, 0.14, 2.2));
      for (let i = 0; i < panelCount; i++) {
        const a = (i / panelCount) * Math.PI * 2;
        const pIn = stadiumPoint(a, roofOuterRx - 4.8, roofOuterRz - 4.8, shape);
        const pOut = stadiumPoint(a, roofOuterRx - 1.4, roofOuterRz - 1.4, shape);
        const panel = new THREE.Mesh(pGeo, mats.solarPanel);
        panel.position.set((pIn.x + pOut.x) * 0.5, roofY + 1.82, (pIn.z + pOut.z) * 0.5);
        panel.rotation.y = Math.atan2(pOut.x - pIn.x, pOut.z - pIn.z) + Math.PI / 2;
        group.add(panel);
      }
    }
  }

  // Phase 9: Glass-canopy team dugouts, player tunnel & locker room entrance
  if (phase >= 9) {
    const dugoutGeo = trackGeo(new THREE.BoxGeometry(7.6, 1.9, 2.3));
    const canopyShellGeo = trackGeo(new THREE.BoxGeometry(7.8, 0.25, 2.6));
    const d1 = new THREE.Mesh(dugoutGeo, mats.facadeGlass);
    d1.position.set(-10.5, 1.0, innerRz - 2.6);
    const dc1 = new THREE.Mesh(canopyShellGeo, mats.steel);
    dc1.position.set(-10.5, 2.05, innerRz - 2.6);

    const d2 = new THREE.Mesh(dugoutGeo, mats.facadeGlass);
    d2.position.set(10.5, 1.0, innerRz - 2.6);
    const dc2 = new THREE.Mesh(canopyShellGeo, mats.steel);
    dc2.position.set(10.5, 2.05, innerRz - 2.6);

    const tunnel = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(7.2, 3.2, 4.2)), mats.concreteDark);
    tunnel.position.set(0, 1.6, innerRz - 1.2);
    const tunnelFrame = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(7.6, 0.45, 0.6)), mats.ledRibbon);
    tunnelFrame.position.set(0, 3.2, innerRz - 3.1);
    group.add(d1, dc1, d2, dc2, tunnel, tunnelFrame);
  }

  // Phase 10: Exterior glass-ribbed curtain facade & turnstile canopies
  if (phase >= 10) {
    const facadeH = totalBowlHeight - 1.2;
    const facadeGeo = trackGeo(createExtrudedRingGeometry(outerRx - 0.5, outerRz - 0.5, outerRx + 0.1, outerRz + 0.1, facadeH, shape, 64));
    const facadeMat =
      custom.facadeStyle === 'cristal'
        ? mats.facadeGlass
        : custom.facadeStyle === 'hormigon'
          ? mats.concrete
          : custom.facadeStyle === 'iluminada'
            ? mats.facadeGlass
            : mats.facadeCladding;
    const facadeMesh = new THREE.Mesh(facadeGeo, facadeMat);
    facadeMesh.position.y = 0.8;
    group.add(facadeMesh);

    // Sculptural horizontal architectural louver fins wrapping exterior glass shell
    const finLevels = [0.28, 0.54, 0.78];
    const finGeo = trackGeo(createExtrudedRingGeometry(outerRx + 0.05, outerRz + 0.05, outerRx + 0.72, outerRz + 0.72, 0.34, shape, 64));
    finLevels.forEach((ratio) => {
      const fin = new THREE.Mesh(finGeo, mats.steel);
      fin.position.y = 0.8 + facadeH * ratio;
      group.add(fin);
    });

    // Warm architectural LED band wrapping exterior facade
    if (custom.facadeStyle === 'iluminada' || phase >= 17) {
      const stripGeo = trackGeo(createExtrudedRingGeometry(outerRx + 0.12, outerRz + 0.12, outerRx + 0.52, outerRz + 0.52, 0.58, shape, 64));
      const strip = new THREE.Mesh(stripGeo, mats.ledRibbon);
      strip.position.y = totalBowlHeight - 1.4;
      group.add(strip);
    }

    // Entry gate canopies (South, North, East, West)
    const canopyGeo = trackGeo(new THREE.BoxGeometry(16, 0.65, 5.5));
    [
      [0, outerRz + 3.2, 0],
      [0, -outerRz - 3.2, 0],
      [outerRx + 3.2, 0, Math.PI / 2],
      [-outerRx - 3.2, 0, Math.PI / 2],
    ].forEach(([cx, cz, ry]) => {
      const can = new THREE.Mesh(canopyGeo, mats.roofMetal);
      can.position.set(cx, 5.0, cz);
      can.rotation.y = ry;
      group.add(can);
    });
  }

  // Phase 11: Concourse warm interior commercial ring glow
  if (phase >= 11) {
    const bandGeo = trackGeo(createExtrudedRingGeometry(outerRx + 0.05, outerRz + 0.05, outerRx + 0.3, outerRz + 0.3, 2.2, shape, 64));
    const bandMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: 0xffd07a,
        transparent: true,
        opacity: 0.32,
      }),
    );
    const band = new THREE.Mesh(bandGeo, bandMat);
    band.position.y = 2.6;
    group.add(band);
  }

  // Phase 12: Sports LED floodlight ring (plus outer corner towers when roof is open/partial)
  if (phase >= 12) {
    const lightY = totalBowlHeight + 0.25;
    const lampCount = 24;
    const lampGeo = trackGeo(new THREE.BoxGeometry(3.2, 0.7, 0.8));
    for (let i = 0; i < lampCount; i++) {
      const a = (i / lampCount) * Math.PI * 2;
      const p = stadiumPoint(a, innerRx + 2.4, innerRz + 2.2, shape);
      const lamp = new THREE.Mesh(lampGeo, mats.floodlightGlow);
      lamp.position.set(p.x, lightY, p.z);
      lamp.rotation.y = Math.atan2(-p.x, -p.z);
      group.add(lamp);
    }

    // Exterior corner floodlight pylons sit cleanly OUTSIDE the roof perimeter
    if (custom.roofStyle === 'abierta' || custom.roofStyle === 'parcial') {
      const pylonH = totalBowlHeight + 10 + custom.floodlightPower * 2;
      const pylonGeo = trackGeo(new THREE.CylinderGeometry(0.45, 0.75, pylonH, 8));
      const headGeo = trackGeo(new THREE.BoxGeometry(5.6, 2.6, 1.1));
      [
        [outerRx + 5.5, outerRz + 4.5],
        [-outerRx - 5.5, outerRz + 4.5],
        [outerRx + 5.5, -outerRz - 4.5],
        [-outerRx - 5.5, -outerRz - 4.5],
      ].forEach(([px, pz]) => {
        const pylon = new THREE.Mesh(pylonGeo, mats.steelDark);
        pylon.position.set(px, pylonH / 2, pz);
        const head = new THREE.Mesh(headGeo, mats.floodlightGlow);
        head.position.set(px, pylonH + 0.6, pz);
        head.lookAt(0, 0, 0);
        group.add(pylon, head);
      });
    }
  }

  // Phase 14: Lush striped football pitch, 3D goals, corner flags, advertising boards
  if (phase >= 14) {
    const pitchW = innerRx * 1.82;
    const pitchD = innerRz * 1.72;
    const pitchGeo = trackGeo(new THREE.PlaneGeometry(pitchW, pitchD));
    pitchGeo.rotateX(-Math.PI / 2);
    const pitchMesh = new THREE.Mesh(pitchGeo, mats.pitch);
    pitchMesh.position.y = 0.28;
    pitchMesh.receiveShadow = true;
    group.add(pitchMesh);

    // 3D Goal posts & translucent nets
    const matWhite = trackMat(new THREE.MeshStandardMaterial({ color: 0xf4f6f8, roughness: 0.35, metalness: 0.3 }));
    const matNet = trackMat(
      new THREE.MeshBasicMaterial({ color: 0xeef2f6, wireframe: true, transparent: true, opacity: 0.38, side: THREE.DoubleSide }),
    );
    const goalX = pitchW * 0.43;
    const gL = buildGoalPost(matWhite, matNet);
    gL.rotation.y = Math.PI / 2;
    gL.position.set(-goalX, 0.28, 0);
    const gR = buildGoalPost(matWhite, matNet);
    gR.rotation.y = -Math.PI / 2;
    gR.position.set(goalX, 0.28, 0);
    group.add(gL, gR);

    // Corner flags
    const flagPoleGeo = trackGeo(new THREE.CylinderGeometry(0.06, 0.06, 1.5, 6));
    const flagGeo = trackGeo(new THREE.PlaneGeometry(0.65, 0.42));
    [
      [-goalX, -pitchD * 0.415],
      [-goalX, pitchD * 0.415],
      [goalX, -pitchD * 0.415],
      [goalX, pitchD * 0.415],
    ].forEach(([fx, fz]) => {
      const pole = new THREE.Mesh(flagPoleGeo, matWhite);
      pole.position.set(fx, 1.0, fz);
      const cloth = new THREE.Mesh(flagGeo, mats.ledRibbon);
      cloth.position.set(fx + 0.32, 1.55, fz);
      group.add(pole, cloth);
    });

    // LED Advertising perimeter ribbon around touchlines
    const adGeoH = trackGeo(new THREE.BoxGeometry(pitchW * 0.9, 1.0, 0.4));
    const adGeoV = trackGeo(new THREE.BoxGeometry(0.4, 1.0, pitchD * 0.88));
    const adN = new THREE.Mesh(adGeoH, mats.ledRibbon);
    adN.position.set(0, 0.78, -pitchD * 0.47);
    const adS = new THREE.Mesh(adGeoH, mats.ledRibbon);
    adS.position.set(0, 0.78, pitchD * 0.47);
    const adW = new THREE.Mesh(adGeoV, mats.ledRibbon);
    adW.position.set(-pitchW * 0.47, 0.78, 0);
    const adE = new THREE.Mesh(adGeoV, mats.ledRibbon);
    adE.position.set(pitchW * 0.47, 0.78, 0);
    group.add(adN, adS, adW, adE);
  }

  // Phase 15: Giant suspended scoreboards facing inward
  if (phase >= 15 && custom.hasGiantScreens) {
    const tex = createScoreboardTexture(
      scoreboardData.club,
      scoreboardData.rival,
      scoreboardData.home,
      scoreboardData.away,
      scoreboardData.label,
    );
    scoreboardTextures.push(tex);
    const screenMat = trackMat(new THREE.MeshBasicMaterial({ map: tex }));
    const frameGeo = trackGeo(new THREE.BoxGeometry(15.2, 5.8, 0.8));
    const faceGeo = trackGeo(new THREE.PlaneGeometry(14.4, 5.2));

    [
      { x: -innerRx + 1.5, z: 0, rotY: Math.PI / 2 },
      { x: innerRx - 1.5, z: 0, rotY: -Math.PI / 2 },
    ].forEach((cfg) => {
      const holder = new THREE.Group();
      const frame = new THREE.Mesh(frameGeo, mats.steelDark);
      const face = new THREE.Mesh(faceGeo, screenMat);
      face.position.z = 0.45;
      holder.add(frame, face);
      holder.position.set(cfg.x, totalBowlHeight - 3.6, cfg.z);
      holder.rotation.y = cfg.rotY;
      group.add(holder);
    });
  }

  // Extra visual indicator for built inner stadium facilities (VIP banner)
  if (builtFacilities.includes('palcos_vip') && phase >= 13) {
    const vipSignGeo = trackGeo(createExtrudedRingGeometry(innerRx + 5.3, innerRz + 4.7, innerRx + 5.6, innerRz + 5.0, 0.4, shape, 48));
    const vipTrim = new THREE.Mesh(vipSignGeo, mats.ledRibbon);
    vipTrim.position.y = 1.4 + tierHeight + 2.15;
    group.add(vipTrim);
  }

  return {
    group,
    cranes,
    excavatorArm,
    dumpTruck,
    fireworkAnchor,
    flags,
    seatPositions,
    scoreboardTextures,
    dispose: () => {
      geometries.forEach((g) => g.dispose());
      localMaterials.forEach((m) => m.dispose());
      scoreboardTextures.forEach((t) => t.dispose());
    },
  };
}
