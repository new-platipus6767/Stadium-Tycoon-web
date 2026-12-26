import * as THREE from 'three';
import type { FacilityZone, StadiumBiome } from '../types/stadium';
import type { StadiumMaterialLibrary } from './materials';

export interface MovingCar {
  mesh: THREE.Group;
  t: number; // 0..1 around perimeter road loop
  speed: number;
  laneOffset: number;
}

export interface WorldBuildResult {
  group: THREE.Group;
  movingCars: MovingCar[];
  dynamicBuildings: Map<string, THREE.Object3D>;
  groundMesh: THREE.Mesh;
  oceanMesh: THREE.Mesh | null;
  dispose: () => void;
}

function buildCompositeTree(trunkMat: THREE.Material, leafMat: THREE.Material, scale = 1): THREE.Group {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.26 * scale, 0.44 * scale, 3.4 * scale, 7), trunkMat);
  trunk.position.y = 1.7 * scale;
  const c1 = new THREE.Mesh(new THREE.DodecahedronGeometry(2.35 * scale, 0), leafMat);
  c1.position.y = 4.6 * scale;
  const c2 = new THREE.Mesh(new THREE.DodecahedronGeometry(1.7 * scale, 0), leafMat);
  c2.position.set(1.15 * scale, 3.85 * scale, 0.55 * scale);
  const c3 = new THREE.Mesh(new THREE.DodecahedronGeometry(1.5 * scale, 0), leafMat);
  c3.position.set(-1.05 * scale, 4.05 * scale, -0.45 * scale);
  g.add(trunk, c1, c2, c3);
  return g;
}

function buildVehicle(color: number, matGlass: THREE.Material, matDark: THREE.Material, isBus = false): THREE.Group {
  const g = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color, roughness: 0.3, metalness: 0.55 });
  if (isBus) {
    const body = new THREE.Mesh(new THREE.BoxGeometry(10.5, 2.8, 2.55), bodyMat);
    body.position.y = 1.75;
    const win = new THREE.Mesh(new THREE.BoxGeometry(9.6, 1.05, 2.6), matGlass);
    win.position.y = 2.3;
    const wheelGeo = new THREE.CylinderGeometry(0.55, 0.55, 0.38, 10);
    wheelGeo.rotateX(Math.PI / 2);
    [
      [-3.4, 0.55, -1.2],
      [-3.4, 0.55, 1.2],
      [3.1, 0.55, -1.2],
      [3.1, 0.55, 1.2],
    ].forEach(([wx, wy, wz]) => {
      const w = new THREE.Mesh(wheelGeo, matDark);
      w.position.set(wx, wy, wz);
      g.add(w);
    });
    g.add(body, win);
  } else {
    const base = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.85, 1.75), bodyMat);
    base.position.y = 0.65;
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.68, 1.55), matGlass);
    cabin.position.set(-0.2, 1.32, 0);
    const hlMat = new THREE.MeshBasicMaterial({ color: 0xfff3c4 });
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.22, 1.3), hlMat);
    hl.position.set(1.9, 0.72, 0);
    g.add(base, cabin, hl);
  }
  return g;
}

export function buildCampusWorld(
  mats: StadiumMaterialLibrary,
  builtFacilities: string[],
  unlockedParcels: FacilityZone[],
  biome: StadiumBiome = 'ciudad',
): WorldBuildResult {
  const group = new THREE.Group();
  const movingCars: MovingCar[] = [];
  const dynamicBuildings = new Map<string, THREE.Object3D>();
  const localGeos: THREE.BufferGeometry[] = [];
  const localMats: THREE.Material[] = [];
  let oceanMesh: THREE.Mesh | null = null;

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    localGeos.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    localMats.push(m);
    return m;
  };

  // Massive natural ground plane extending into horizon fog
  const groundGeo = trackGeo(new THREE.PlaneGeometry(980, 980));
  groundGeo.rotateX(-Math.PI / 2);
  const groundMesh = new THREE.Mesh(groundGeo, mats.ground);
  groundMesh.position.y = 0;
  groundMesh.receiveShadow = true;
  group.add(groundMesh);

  // Central stadium concrete plaza apron (slightly elevated to avoid Z-fighting)
  const plazaGeo = trackGeo(new THREE.BoxGeometry(176, 0.14, 140));
  const plaza = new THREE.Mesh(plazaGeo, mats.concreteDark);
  plaza.position.set(0, 0.01, 0);
  plaza.receiveShadow = true;
  group.add(plaza);

  // Perimeter asphalt ring road loop
  const roadW = 14;
  const roadNS = trackGeo(new THREE.PlaneGeometry(246, roadW));
  roadNS.rotateX(-Math.PI / 2);
  const roadNorth = new THREE.Mesh(roadNS, mats.road);
  roadNorth.position.set(0, 0.06, -98);
  const roadSouth = new THREE.Mesh(roadNS, mats.road);
  roadSouth.position.set(0, 0.06, 118);

  const roadEW = trackGeo(new THREE.PlaneGeometry(230, roadW));
  roadEW.rotateX(-Math.PI / 2);
  roadEW.rotateY(Math.PI / 2);
  const roadEast = new THREE.Mesh(roadEW, mats.road);
  roadEast.position.set(116, 0.06, 10);
  const roadWest = new THREE.Mesh(roadEW, mats.road);
  roadWest.position.set(-116, 0.06, 10);
  group.add(roadNorth, roadSouth, roadEast, roadWest);

  // SOUTH: Packed parking lots matching the concept art + buses
  const parkingLotGeo = trackGeo(new THREE.PlaneGeometry(156, 36));
  parkingLotGeo.rotateX(-Math.PI / 2);
  const parkingLot = new THREE.Mesh(parkingLotGeo, mats.asphalt);
  parkingLot.position.set(0, 0.05, 88);
  parkingLot.receiveShadow = true;
  group.add(parkingLot);

  // Instanced parked cars (body + tinted cabin for crisp automotive silhouette)
  const carBodyGeo = trackGeo(new THREE.BoxGeometry(3.7, 0.78, 1.72));
  const carCabinGeo = trackGeo(new THREE.BoxGeometry(2.05, 0.56, 1.48));
  const carMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3, metalness: 0.55 }));
  const carGlassMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x1b2634, roughness: 0.14, metalness: 0.8 }));
  const carCount = 112;
  const parkedCars = new THREE.InstancedMesh(carBodyGeo, carMat, carCount);
  const parkedCabins = new THREE.InstancedMesh(carCabinGeo, carGlassMat, carCount);
  const dummy = new THREE.Object3D();
  const palette = [0xd8dde3, 0x222a35, 0x7f2626, 0x1e4873, 0x4b5563, 0xa88a42, 0xe8edf2];
  let idx = 0;
  for (let row = 0; row < 4; row++) {
    const rz = 74.5 + row * 9;
    for (let col = 0; col < 28; col++) {
      if (idx >= carCount) break;
      const cx = -70 + col * 5.2;
      if ((col === 13 || col === 14) && row < 2) continue;
      if ((row * 17 + col * 7) % 11 === 0) continue;
      const sx = 0.94 + ((idx % 3) * 0.05);
      dummy.position.set(cx, 0.48, rz);
      dummy.rotation.y = Math.PI / 2;
      dummy.scale.set(sx, 1, 1);
      dummy.updateMatrix();
      parkedCars.setMatrixAt(idx, dummy.matrix);
      parkedCars.setColorAt(idx, new THREE.Color(palette[idx % palette.length]));
      dummy.position.set(cx, 1.08, rz + 0.18);
      dummy.scale.set(sx * 0.98, 1, 1);
      dummy.updateMatrix();
      parkedCabins.setMatrixAt(idx, dummy.matrix);
      idx++;
    }
  }
  parkedCars.count = idx;
  parkedCabins.count = idx;
  parkedCars.instanceMatrix.needsUpdate = true;
  parkedCabins.instanceMatrix.needsUpdate = true;
  if (parkedCars.instanceColor) parkedCars.instanceColor.needsUpdate = true;
  parkedCars.computeBoundingSphere();
  parkedCabins.computeBoundingSphere();
  group.add(parkedCars, parkedCabins);

  // Team & shuttle buses parked near south entrance
  [
    [-64, 108, 0x1e4e8c],
    [-49, 108, 0xd9a441],
    [52, 108, 0x8f2929],
  ].forEach(([bx, bz, col]) => {
    const bus = buildVehicle(col, mats.facadeGlass, mats.steelDark, true);
    bus.position.set(bx, 0.06, bz);
    group.add(bus);
  });

  // Animated traffic cars on perimeter ring road
  [0xdfe5ec, 0x9c2c2c, 0x1f4e7d, 0x2c343e, 0xc79938, 0x456b4c].forEach((col, i) => {
    const car = buildVehicle(col, mats.facadeGlass, mats.steelDark, false);
    group.add(car);
    movingCars.push({
      mesh: car,
      t: (i / 6),
      speed: 0.022 + (i % 3) * 0.006,
      laneOffset: i % 2 === 0 ? -3.0 : 3.0,
    });
  });

  // NORTH: Ciudad deportiva (training pitches & gym)
  const northGroup = new THREE.Group();
  const northPad = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(108, 0.12, 42)), mats.concrete);
  northPad.position.set(0, 0.04, -134);
  northGroup.add(northPad);

  const trainPitchGeo = trackGeo(new THREE.PlaneGeometry(38, 26));
  trainPitchGeo.rotateX(-Math.PI / 2);
  [-26, 26].forEach((tx) => {
    const tp = new THREE.Mesh(trainPitchGeo, mats.pitch);
    tp.position.set(tx, 0.15, -134);
    tp.receiveShadow = true;
    northGroup.add(tp);
  });
  const gymBldg = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(18, 7.5, 16)), mats.facadeCladding);
  gymBldg.position.set(0, 3.85, -136);
  gymBldg.castShadow = true;
  const gymGlass = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(18.2, 4.2, 16.2)), mats.facadeGlass);
  gymGlass.position.set(0, 4.2, -136);
  northGroup.add(gymBldg, gymGlass);
  northGroup.visible = unlockedParcels.includes('norte') || builtFacilities.includes('campos_entrenamiento');
  group.add(northGroup);
  dynamicBuildings.set('norte', northGroup);

  // EAST: Hotel del estadio, restaurants & commercial plaza
  const eastGroup = new THREE.Group();
  const hotelBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(28, 3.5, 22)), mats.concreteDark);
  hotelBase.position.set(158, 1.75, -18);
  const hotelTower = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(22, 32, 15)), mats.hotelGlass);
  hotelTower.position.set(158, 19.5, -18);
  hotelTower.castShadow = true;
  const hotelCrown = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(23.5, 1.8, 16.5)), mats.roofMetal);
  hotelCrown.position.set(158, 36.4, -18);
  const restPavilion = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(24, 6.5, 26)), mats.facadeGlass);
  restPavilion.position.set(158, 3.3, 24);
  const restRoof = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(27, 0.8, 29)), mats.roofMetal);
  restRoof.position.set(158, 6.9, 24);
  eastGroup.add(hotelBase, hotelTower, hotelCrown, restPavilion, restRoof);
  eastGroup.visible = unlockedParcels.includes('este') || builtFacilities.includes('hotel_campus');
  group.add(eastGroup);
  dynamicBuildings.set('este', eastGroup);

  // WEST: Museo del club, tienda oficial & offices
  const westGroup = new THREE.Group();
  const museumBody = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(14, 15.5, 9, 12)), mats.facadeGlass);
  museumBody.position.set(-156, 4.5, -16);
  museumBody.castShadow = true;
  const museumDome = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(10, 14.8, 2.2, 12)), mats.roofMetal);
  museumDome.position.set(-156, 10.1, -16);
  const officeTower = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(18, 22, 18)), mats.cityBuilding);
  officeTower.position.set(-156, 11, 22);
  officeTower.castShadow = true;
  const storeBox = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(16, 6.0, 22)), mats.concreteDark);
  storeBox.position.set(-156, 3.0, 52);
  const storeTrim = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(16.4, 0.8, 22.4)), mats.ledRibbon);
  storeTrim.position.set(-156, 5.8, 52);
  westGroup.add(museumBody, museumDome, officeTower, storeBox, storeTrim);
  westGroup.visible = unlockedParcels.includes('oeste') || builtFacilities.includes('museo');
  group.add(westGroup);
  dynamicBuildings.set('oeste', westGroup);

  // Trees around the campus perimeter (composite trunk + canopies)
  const trunkMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x4b3a2c, roughness: 0.92 }));
  const leafColors = [0x3d6134, 0x4a733b, 0x2f522a, 0x5c7d3f];
  const leafMats = leafColors.map((c) => trackMat(new THREE.MeshStandardMaterial({ color: c, roughness: 0.86 })));
  const treeCoords: [number, number, number][] = [];
  for (let i = 0; i < 64; i++) {
    const a = (i / 64) * Math.PI * 2;
    const radX = 128 + (i % 4) * 14;
    const radZ = 128 + ((i * 3) % 4) * 12;
    const tx = Math.cos(a) * radX;
    const tz = Math.sin(a) * radZ;
    // Avoid blocking hotel, museum, or parking rows
    if (tz > 60 && Math.abs(tx) < 88) continue;
    if (Math.abs(tx) > 132 && Math.abs(tx) < 185 && Math.abs(tz) < 70) continue;
    treeCoords.push([tx, tz, 0.85 + ((i * 17) % 10) * 0.06]);
  }
  // Inner boulevard avenue trees
  for (let x = -72; x <= 72; x += 24) {
    treeCoords.push([x, 66, 0.85]);
    treeCoords.push([x, -76, 0.95]);
  }
  treeCoords.forEach(([tx, tz, sc], i) => {
    const tree = buildCompositeTree(trunkMat, leafMats[i % leafMats.length], sc);
    tree.position.set(tx, 0, tz);
    group.add(tree);
  });

  // Distant refined city skyline with setback crowns fading into horizon haze
  const bldgGeo = trackGeo(new THREE.BoxGeometry(1, 1, 1));
  const bldgCount = biome === 'ciudad' ? 84 : biome === 'costa' ? 42 : biome === 'montana' ? 20 : 0;
  if (bldgCount > 0) {
    const skyline = new THREE.InstancedMesh(bldgGeo, mats.cityBuilding, bldgCount);
    const crownCap = new THREE.InstancedMesh(bldgGeo, mats.steelDark, bldgCount);
    for (let i = 0; i < bldgCount; i++) {
      const a = (i / bldgCount) * Math.PI * 2;
      // Leave open coastal bay toward +X / -Z when in costa biome
      if (biome === 'costa' && Math.cos(a) > 0.25 && Math.sin(a) < 0.35) {
        dummy.position.set(0, -100, 0);
        dummy.scale.set(0.01, 0.01, 0.01);
        dummy.updateMatrix();
        skyline.setMatrixAt(i, dummy.matrix);
        crownCap.setMatrixAt(i, dummy.matrix);
        continue;
      }
      const dist = 325 + (i % 5) * 34;
      const bx = Math.cos(a) * dist;
      const bz = Math.sin(a) * dist;
      const w = 15 + (i % 4) * 7.5;
      const d = 14 + ((i * 3) % 4) * 6.5;
      const h = biome === 'ciudad' ? 14 + ((i * 23) % 52) : 8 + ((i * 13) % 18);
      dummy.position.set(bx, h / 2, bz);
      dummy.rotation.y = a;
      dummy.scale.set(w, h, d);
      dummy.updateMatrix();
      skyline.setMatrixAt(i, dummy.matrix);

      dummy.position.set(bx, h + 1.8, bz);
      dummy.scale.set(w * 0.62, 3.6, d * 0.62);
      dummy.updateMatrix();
      crownCap.setMatrixAt(i, dummy.matrix);
    }
    skyline.instanceMatrix.needsUpdate = true;
    crownCap.instanceMatrix.needsUpdate = true;
    skyline.computeBoundingSphere();
    crownCap.computeBoundingSphere();
    group.add(skyline, crownCap);
  }

  // Biome-specific ground tint override for wild worlds
  if (biome === 'desierto') {
    groundMesh.material = trackMat(new THREE.MeshStandardMaterial({ color: 0xc9a36a, roughness: 0.96, metalness: 0 }));
  } else if (biome === 'artico') {
    groundMesh.material = trackMat(new THREE.MeshStandardMaterial({ color: 0xcfdce6, roughness: 0.88, metalness: 0.04 }));
  } else if (biome === 'isla') {
    groundMesh.material = trackMat(new THREE.MeshStandardMaterial({ color: 0x3b7a48, roughness: 0.92, metalness: 0 }));
  }

  // Biome-specific hero backdrops
  if (biome === 'costa') {
    const sandMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xcab38b, roughness: 0.94 }));
    const beachGeo = trackGeo(new THREE.PlaneGeometry(140, 960));
    beachGeo.rotateX(-Math.PI / 2);
    const beach = new THREE.Mesh(beachGeo, sandMat);
    beach.position.set(270, 0.14, -120);
    beach.rotation.y = -0.2;
    group.add(beach);

    const deckGeo = trackGeo(new THREE.BoxGeometry(14, 0.65, 420));
    const deck = new THREE.Mesh(deckGeo, mats.concrete);
    deck.position.set(208, 0.36, -80);
    deck.rotation.y = -0.2;
    group.add(deck);

    const waterGeo = trackGeo(new THREE.PlaneGeometry(540, 1180, 16, 16));
    waterGeo.rotateX(-Math.PI / 2);
    const waterMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0x0b6fa3,
        roughness: 0.12,
        metalness: 0.3,
        reflectivity: 0.95,
        transparent: true,
        opacity: 0.94,
      }),
    );
    oceanMesh = new THREE.Mesh(waterGeo, waterMat);
    oceanMesh.position.set(595, 0.28, -190);
    oceanMesh.rotation.y = -0.2;
    group.add(oceanMesh);
  } else if (biome === 'montana') {
    const rockMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x454e58, roughness: 0.92 }));
    const snowMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xe6edf2, roughness: 0.72 }));
    const peakData: [number, number, number, number][] = [
      [-320, -290, 95, 165],
      [-120, -370, 115, 205],
      [95, -360, 105, 185],
      [295, -280, 98, 170],
      [-370, 40, 88, 130],
      [365, 65, 92, 138],
      [-230, -340, 75, 145],
      [215, -330, 82, 152],
    ];
    peakData.forEach(([px, pz, rad, height]) => {
      const mGeo = trackGeo(new THREE.ConeGeometry(rad, height, 7));
      const peak = new THREE.Mesh(mGeo, rockMat);
      peak.position.set(px, height * 0.45 - 8, pz);
      peak.rotation.y = px * 0.01;
      group.add(peak);

      const capGeo = trackGeo(new THREE.ConeGeometry(rad * 0.36, height * 0.34, 7));
      const cap = new THREE.Mesh(capGeo, snowMat);
      cap.position.set(px, height * 0.78 - 8, pz);
      cap.rotation.y = px * 0.01;
      group.add(cap);
    });
  } else if (biome === 'desierto') {
    const duneMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xd4a45e, roughness: 0.96 }));
    const mesaMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x9b5a34, roughness: 0.92 }));
    const pyramidMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xc29252, roughness: 0.88 }));

    // Sweeping golden sand dunes around the horizon
    const duneGeo = trackGeo(new THREE.SphereGeometry(110, 18, 10));
    [
      [-260, -250, 1.9, 0.34, 1.2],
      [180, -300, 2.2, 0.38, 1.3],
      [320, -40, 1.8, 0.28, 1.5],
      [-340, 60, 1.7, 0.26, 1.4],
    ].forEach(([dx, dz, sx, sy, sz]) => {
      const d = new THREE.Mesh(duneGeo, duneMat);
      d.position.set(dx, -10, dz);
      d.scale.set(sx, sy, sz);
      group.add(d);
    });

    // Monumental desert pyramids & flat-top red mesas
    [
      [-155, -345, 70, 68],
      [-22, -370, 48, 52],
    ].forEach(([px, pz, r, h]) => {
      const pyr = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(r, h, 4)), pyramidMat);
      pyr.position.set(px, h * 0.44, pz);
      pyr.rotation.y = Math.PI / 4;
      group.add(pyr);
    });

    const mesa = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(48, 72, 42, 8)), mesaMat);
    mesa.position.set(220, 18, -280);
    group.add(mesa);

    // Turquoise oasis lagoon outside the northeast corner
    const oasisGeo = trackGeo(new THREE.CircleGeometry(46, 24));
    oasisGeo.rotateX(-Math.PI / 2);
    const oasisMat = trackMat(new THREE.MeshPhysicalMaterial({ color: 0x0b7ea8, roughness: 0.14, metalness: 0.25 }));
    const oasis = new THREE.Mesh(oasisGeo, oasisMat);
    oasis.position.set(-195, 0.18, -170);
    group.add(oasis);
  } else if (biome === 'isla') {
    // Volcanic caldera peak + turquoise surrounding lagoon ring
    const rockMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x363b42, roughness: 0.94 }));
    const sandRingMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xdcc38d, roughness: 0.95 }));
    const lavaGlowMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xff6b2c }));

    const sandRingGeo = trackGeo(new THREE.RingGeometry(205, 258, 40));
    sandRingGeo.rotateX(-Math.PI / 2);
    const sandRing = new THREE.Mesh(sandRingGeo, sandRingMat);
    sandRing.position.y = 0.12;
    group.add(sandRing);

    const lagoonGeo = trackGeo(new THREE.RingGeometry(250, 660, 44));
    lagoonGeo.rotateX(-Math.PI / 2);
    const lagoonMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x06869b,
        roughness: 0.2,
        metalness: 0.22,
      }),
    );
    oceanMesh = new THREE.Mesh(lagoonGeo, lagoonMat);
    oceanMesh.position.y = 0.2;
    group.add(oceanMesh);

    const volcano = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(28, 118, 76, 11)), rockMat);
    volcano.position.set(-175, 34, -395);
    group.add(volcano);

    const rim = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(28, 5.5, 8, 14)), rockMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.set(-175, 72.2, -395);
    group.add(rim);

    const crater = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(25, 14)), lavaGlowMat);
    crater.rotation.x = -Math.PI / 2;
    crater.position.set(-175, 72.5, -395);
    group.add(crater);

    const sidePeak = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(72, 54, 8)), rockMat);
    sidePeak.position.set(-45, 22, -410);
    group.add(sidePeak);
  } else if (biome === 'artico') {
    const iceMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x8cc7ec,
        roughness: 0.22,
        metalness: 0.16,
        flatShading: true,
      }),
    );
    const glacierGeo = trackGeo(new THREE.ConeGeometry(44, 68, 6));
    [
      [-295, -280, 1.25, 0.95],
      [-115, -365, 1.55, 1.15],
      [95, -370, 1.45, 1.05],
      [300, -270, 1.25, 0.9],
      [-370, 45, 1.15, 0.85],
      [365, 70, 1.2, 0.85],
    ].forEach(([ix, iz, sx, sy]) => {
      const berg = new THREE.Mesh(glacierGeo, iceMat);
      berg.position.set(ix, 26 * sy, iz);
      berg.scale.set(sx, sy, sx * 0.88);
      berg.rotation.y = ix * 0.02;
      group.add(berg);
    });

    const polarSeaGeo = trackGeo(new THREE.RingGeometry(240, 660, 40));
    polarSeaGeo.rotateX(-Math.PI / 2);
    const polarSeaMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x103652, roughness: 0.22, metalness: 0.3 }));
    oceanMesh = new THREE.Mesh(polarSeaGeo, polarSeaMat);
    oceanMesh.position.y = 0.24;
    group.add(oceanMesh);
  } else {
    // Soft horizon rolling hills around the metropolis
    const hillMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x3b4938, roughness: 0.95 }));
    const hillGeo = trackGeo(new THREE.SphereGeometry(95, 16, 10));
    [
      [-320, -280, 1.5, 0.25, 1.2],
      [160, -340, 2.0, 0.28, 1.3],
      [350, -180, 1.6, 0.22, 1.2],
      [-360, 190, 1.7, 0.24, 1.3],
    ].forEach(([hx, hz, sx, sy, sz]) => {
      const h = new THREE.Mesh(hillGeo, hillMat);
      h.position.set(hx, -4, hz);
      h.scale.set(sx, sy, sz);
      group.add(h);
    });
  }

  return {
    group,
    movingCars,
    dynamicBuildings,
    groundMesh,
    oceanMesh,
    dispose: () => {
      localGeos.forEach((g) => g.dispose());
      localMats.forEach((m) => m.dispose());
    },
  };
}
