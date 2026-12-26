import * as THREE from 'three';

export interface PlayerAvatar {
  group: THREE.Group;
  leftLeg: THREE.Mesh;
  rightLeg: THREE.Mesh;
  leftArm: THREE.Mesh;
  rightArm: THREE.Mesh;
  pos: THREE.Vector3;
  rotY: number;
  walkPhase: number;
}

export interface ConcertStage {
  group: THREE.Group;
  beams: THREE.Mesh[];
}

export interface MatchSimulationVisuals {
  group: THREE.Group;
  homePlayers: THREE.Group[];
  awayPlayers: THREE.Group[];
  ball: THREE.Mesh;
}

export interface FireworksSystem {
  group: THREE.Group;
  trigger: (originX: number, originY: number, originZ: number, colorHex: number) => void;
  update: (dt: number) => void;
}

function buildHumanFigure(jerseyColor: number, shortsColor: number, scale = 1): {
  group: THREE.Group;
  leftLeg: THREE.Mesh;
  rightLeg: THREE.Mesh;
  leftArm: THREE.Mesh;
  rightArm: THREE.Mesh;
} {
  const g = new THREE.Group();
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xe3b994, roughness: 0.75 });
  const shirtMat = new THREE.MeshStandardMaterial({ color: jerseyColor, roughness: 0.65 });
  const shortMat = new THREE.MeshStandardMaterial({ color: shortsColor, roughness: 0.72 });

  const leftLeg = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.85, 0.28), shortMat);
  leftLeg.position.set(-0.18, 0.425, 0);
  const rightLeg = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.85, 0.28), shortMat);
  rightLeg.position.set(0.18, 0.425, 0);

  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.82, 0.36), shirtMat);
  torso.position.set(0, 1.24, 0);

  const leftArm = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.72, 0.22), shirtMat);
  leftArm.position.set(-0.46, 1.22, 0);
  const rightArm = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.72, 0.22), shirtMat);
  rightArm.position.set(0.46, 1.22, 0);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 10), skinMat);
  head.position.set(0, 1.88, 0);

  g.add(leftLeg, rightLeg, torso, leftArm, rightArm, head);
  g.scale.setScalar(scale);
  return { group: g, leftLeg, rightLeg, leftArm, rightArm };
}

export function createPlayerAvatar(clubColor: string): PlayerAvatar {
  const col = new THREE.Color(clubColor).getHex();
  const fig = buildHumanFigure(col, 0x1a222c, 1.25);
  return {
    ...fig,
    pos: new THREE.Vector3(0, 0.28, 12),
    rotY: Math.PI,
    walkPhase: 0,
  };
}

export function createCrowdInstancedMesh(
  seatPositions: { x: number; y: number; z: number; rotY: number }[],
  clubPrimary: string,
  clubSecondary: string,
  occupancyRatio: number,
): THREE.InstancedMesh | null {
  if (seatPositions.length === 0 || occupancyRatio <= 0.02) return null;
  const geo = new THREE.BoxGeometry(0.55, 1.15, 0.42);
  const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.75 });
  const visibleCount = Math.max(1, Math.min(seatPositions.length, Math.floor(seatPositions.length * occupancyRatio)));
  const mesh = new THREE.InstancedMesh(geo, mat, visibleCount);
  const dummy = new THREE.Object3D();
  const c1 = new THREE.Color(clubPrimary);
  const c2 = new THREE.Color(clubSecondary);
  const c3 = new THREE.Color(0xd9a441);
  const c4 = new THREE.Color(0xb83838);

  for (let i = 0; i < visibleCount; i++) {
    const pick = Math.floor((i / visibleCount) * seatPositions.length);
    const sp = seatPositions[pick];
    dummy.position.set(sp.x, sp.y + 0.55, sp.z);
    dummy.rotation.set(0, sp.rotY, 0);
    const hScale = 0.85 + ((i * 13) % 5) * 0.08;
    dummy.scale.set(1, hScale, 1);
    dummy.updateMatrix();
    mesh.setMatrixAt(i, dummy.matrix);
    const colorMod = i % 7;
    mesh.setColorAt(i, colorMod < 3 ? c1 : colorMod < 5 ? c2 : colorMod === 5 ? c3 : c4);
  }
  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  mesh.computeBoundingSphere();
  return mesh;
}

export function createConcourseWalkers(count: number, clubColor: string): {
  group: THREE.Group;
  walkers: { mesh: THREE.Group; angle: number; speed: number; radiusX: number; radiusZ: number }[];
} {
  const group = new THREE.Group();
  const walkers: { mesh: THREE.Group; angle: number; speed: number; radiusX: number; radiusZ: number }[] = [];
  const c = new THREE.Color(clubColor).getHex();
  const colors = [c, 0xe8edf2, 0xd9a441, 0x3b82f6, 0xef4444];
  for (let i = 0; i < count; i++) {
    const fig = buildHumanFigure(colors[i % colors.length], 0x222933, 0.95);
    const a = (i / count) * Math.PI * 2;
    const rx = 68 + (i % 3) * 5.5;
    const rz = 56 + ((i * 2) % 3) * 5.0;
    fig.group.position.set(Math.cos(a) * rx, 0.14, Math.sin(a) * rz);
    group.add(fig.group);
    walkers.push({
      mesh: fig.group,
      angle: a,
      speed: (i % 2 === 0 ? 1 : -1) * (0.045 + (i % 4) * 0.012),
      radiusX: rx,
      radiusZ: rz,
    });
  }
  return { group, walkers };
}

export function createMatchVisuals(clubColor: string): MatchSimulationVisuals {
  const group = new THREE.Group();
  const homePlayers: THREE.Group[] = [];
  const awayPlayers: THREE.Group[] = [];
  const homeHex = new THREE.Color(clubColor).getHex();

  for (let i = 0; i < 6; i++) {
    const h = buildHumanFigure(homeHex, 0xf2f4f7, 1.05);
    const a = buildHumanFigure(0xd93838, 0x1e242c, 1.05);
    group.add(h.group, a.group);
    homePlayers.push(h.group);
    awayPlayers.push(a.group);
  }
  const ball = new THREE.Mesh(
    new THREE.SphereGeometry(0.36, 12, 12),
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4 }),
  );
  ball.position.set(0, 0.65, 0);
  group.add(ball);
  group.visible = false;
  return { group, homePlayers, awayPlayers, ball };
}

export function createConcertStage(): ConcertStage {
  const group = new THREE.Group();
  const stageDeck = new THREE.Mesh(
    new THREE.BoxGeometry(26, 2.2, 14),
    new THREE.MeshStandardMaterial({ color: 0x181f28, roughness: 0.6, metalness: 0.5 }),
  );
  stageDeck.position.set(0, 1.4, -14);

  const backdrop = new THREE.Mesh(
    new THREE.BoxGeometry(24, 12, 1.2),
    new THREE.MeshBasicMaterial({ color: 0x4b2478 }),
  );
  backdrop.position.set(0, 8.2, -20.5);

  const arch = new THREE.Mesh(
    new THREE.BoxGeometry(26.5, 1.6, 14.5),
    new THREE.MeshStandardMaterial({ color: 0x333c48, roughness: 0.3, metalness: 0.85 }),
  );
  arch.position.set(0, 14.5, -14);

  const beams: THREE.Mesh[] = [];
  const beamColors = [0xff4b91, 0x38bdf8, 0xfacc15, 0xa855f7];
  for (let i = 0; i < 4; i++) {
    const beam = new THREE.Mesh(
      new THREE.ConeGeometry(4.2, 34, 10, 1, true),
      new THREE.MeshBasicMaterial({
        color: beamColors[i],
        transparent: true,
        opacity: 0.24,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    beam.position.set(-9 + i * 6, 12, -13);
    group.add(beam);
    beams.push(beam);
  }

  group.add(stageDeck, backdrop, arch);
  group.visible = false;
  return { group, beams };
}

export function createFireworksSystem(): FireworksSystem {
  const group = new THREE.Group();
  const MAX_PARTICLES = 180;
  const positions = new Float32Array(MAX_PARTICLES * 3);
  const colors = new Float32Array(MAX_PARTICLES * 3);
  const velocities: THREE.Vector3[] = [];
  const life: number[] = [];

  for (let i = 0; i < MAX_PARTICLES; i++) {
    positions[i * 3 + 1] = -999;
    velocities.push(new THREE.Vector3());
    life.push(0);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  const mat = new THREE.PointsMaterial({
    size: 2.2,
    vertexColors: true,
    transparent: true,
    opacity: 0.95,
    depthWrite: false,
  });
  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  group.add(points);

  let cursor = 0;
  const _col = new THREE.Color();

  const trigger = (originX: number, originY: number, originZ: number, colorHex: number) => {
    _col.setHex(colorHex);
    for (let k = 0; k < 30; k++) {
      const i = cursor;
      cursor = (cursor + 1) % MAX_PARTICLES;
      positions[i * 3] = originX;
      positions[i * 3 + 1] = originY;
      positions[i * 3 + 2] = originZ;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      const speed = 10 + Math.random() * 14;
      velocities[i].set(
        Math.sin(phi) * Math.cos(theta) * speed,
        Math.cos(phi) * speed + 4,
        Math.sin(phi) * Math.sin(theta) * speed,
      );
      colors[i * 3] = _col.r;
      colors[i * 3 + 1] = _col.g;
      colors[i * 3 + 2] = _col.b;
      life[i] = 1.6 + Math.random() * 0.8;
    }
    geo.attributes.position.needsUpdate = true;
    geo.attributes.color.needsUpdate = true;
  };

  const update = (dt: number) => {
    let anyActive = false;
    for (let i = 0; i < MAX_PARTICLES; i++) {
      if (life[i] <= 0) continue;
      anyActive = true;
      life[i] -= dt;
      if (life[i] <= 0) {
        positions[i * 3 + 1] = -999;
        continue;
      }
      velocities[i].y -= 11.5 * dt;
      positions[i * 3] += velocities[i].x * dt;
      positions[i * 3 + 1] += velocities[i].y * dt;
      positions[i * 3 + 2] += velocities[i].z * dt;
    }
    if (anyActive) {
      geo.attributes.position.needsUpdate = true;
    }
  };

  return { group, trigger, update };
}
