import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import type { CameraMode, GameScreenState, GameState } from '../types/stadium';
import { createMaterialLibrary } from './materials';
import { buildStadium, type StadiumBuildResult } from './stadiumBuilder';
import { buildCampusWorld } from './worldBuilder';
import {
  createConcertStage,
  createConcourseWalkers,
  createCrowdInstancedMesh,
  createFireworksSystem,
  createMatchVisuals,
  createPlayerAvatar,
} from './actors';
import { createWeatherSystem } from './weatherSystem';

interface StadiumCanvasProps {
  gameState: GameState;
  cameraMode: CameraMode;
  screenState: GameScreenState;
  fireworkTriggerCount: number;
  onWebglError?: () => void;
}

export function StadiumCanvas({
  gameState,
  cameraMode,
  screenState,
  fireworkTriggerCount,
}: StadiumCanvasProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const stateRef = useRef(gameState);
  const cameraModeRef = useRef(cameraMode);
  const screenStateRef = useRef(screenState);
  const fireworkTriggerRef = useRef(fireworkTriggerCount);
  const rebuildFlagRef = useRef<string>('');

  stateRef.current = gameState;
  cameraModeRef.current = cameraMode;
  screenStateRef.current = screenState;
  fireworkTriggerRef.current = fireworkTriggerCount;

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    // Software WebGL guard (SwiftShader/llvmpipe) used only for render cost
    const isSoftwareGl = (() => {
      const gl = document.createElement('canvas').getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xdc9a6a);
    scene.fog = new THREE.FogExp2(0xdc9a6a, 0.0015);

    // Zero-dependency procedural studio environment reflections for metals & glass
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(46, width / height, 0.4, 950);
    camera.position.set(118, 66, 134);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.maxPolarAngle = Math.PI * 0.485;
    controls.minDistance = 24;
    controls.maxDistance = 300;
    controls.target.set(0, 6, 0);
    controls.update();

    // Lighting rig: warm golden-hour key light + cool hemisphere fill + floodlights
    const hemiLight = new THREE.HemisphereLight(0xf6b98b, 0x3f4739, 0.9);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight(0xffbe7b, 2.3);
    sunLight.position.set(140, 82, 110);
    sunLight.castShadow = !isSoftwareGl;
    sunLight.shadow.mapSize.width = 1024;
    sunLight.shadow.mapSize.height = 1024;
    sunLight.shadow.camera.near = 20;
    sunLight.shadow.camera.far = 420;
    sunLight.shadow.camera.left = -125;
    sunLight.shadow.camera.right = 125;
    sunLight.shadow.camera.top = 125;
    sunLight.shadow.camera.bottom = -125;
    sunLight.shadow.bias = -0.0005;
    scene.add(sunLight);

    const rimLight = new THREE.DirectionalLight(0x88b4e6, 0.55);
    rimLight.position.set(-120, 60, -100);
    scene.add(rimLight);

    const floodLights: THREE.PointLight[] = [
      new THREE.PointLight(0xfff5dc, 0, 140, 1.4),
      new THREE.PointLight(0xfff5dc, 0, 140, 1.4),
      new THREE.PointLight(0xfff5dc, 0, 140, 1.4),
      new THREE.PointLight(0xfff5dc, 0, 140, 1.4),
    ];
    floodLights[0].position.set(36, 36, 26);
    floodLights[1].position.set(-36, 36, 26);
    floodLights[2].position.set(36, 36, -26);
    floodLights[3].position.set(-36, 36, -26);
    floodLights.forEach((l) => scene.add(l));

    const mats = createMaterialLibrary(renderer);
    const weatherSys = createWeatherSystem();
    scene.add(weatherSys.group);

    // Campus world (rebuilt when active stadium biome changes)
    let currentBiome = stateRef.current.customization.biome;
    let world = buildCampusWorld(
      mats,
      stateRef.current.builtFacilities,
      stateRef.current.unlockedParcels,
      currentBiome,
    );
    scene.add(world.group);

    // Dynamic stadium & crowd container
    let currentStadium: StadiumBuildResult | null = null;
    let currentCrowd: THREE.InstancedMesh | null = null;
    const matchVisuals = createMatchVisuals(stateRef.current.customization.seatPrimaryColor);
    scene.add(matchVisuals.group);

    const concertStage = createConcertStage();
    scene.add(concertStage.group);

    const concourse = createConcourseWalkers(18, stateRef.current.customization.seatPrimaryColor);
    scene.add(concourse.group);

    const avatar = createPlayerAvatar(stateRef.current.customization.seatPrimaryColor);
    avatar.group.visible = false;
    scene.add(avatar.group);

    const fireworks = createFireworksSystem();
    scene.add(fireworks.group);

    const rebuildStadiumIfNeeded = (force = false) => {
      const s = stateRef.current;
      // On the title screen showcase the hero stadium fully built matching the concept art!
      const renderPhase = screenStateRef.current === 'title' ? 17 : s.constructionPhase;
      const ev = s.activeEvent;
      const key = JSON.stringify({
        sid: s.activeStadiumId,
        p: renderPhase,
        c: s.customization,
        f: s.builtFacilities.length,
        u: s.unlockedParcels.length,
        ev: ev ? `${ev.definitionId}-${ev.homeScore}-${ev.awayScore}` : 'none',
        scr: screenStateRef.current,
      });
      if (!force && rebuildFlagRef.current === key) return;
      rebuildFlagRef.current = key;

      if (currentBiome !== s.customization.biome) {
        scene.remove(world.group);
        world.dispose();
        currentBiome = s.customization.biome;
        world = buildCampusWorld(mats, s.builtFacilities, s.unlockedParcels, currentBiome);
        scene.add(world.group);
      }

      if (currentStadium) {
        scene.remove(currentStadium.group);
        currentStadium.dispose();
        currentStadium = null;
      }
      if (currentCrowd) {
        scene.remove(currentCrowd);
        currentCrowd.geometry.dispose();
        (currentCrowd.material as THREE.Material).dispose();
        currentCrowd = null;
      }

      const scoreboard = ev
        ? {
            club: s.customization.clubName,
            rival: ev.category === 'deportivo' ? ev.awayTeam : 'EN DIRECTO',
            home: ev.homeScore,
            away: ev.awayScore,
            label: ev.name,
          }
        : {
            club: s.customization.clubName,
            rival: 'ARENA',
            home: s.eventsHosted,
            away: 0,
            label: s.customization.name,
          };

      currentStadium = buildStadium(
        renderPhase,
        s.customization,
        s.builtFacilities,
        mats,
        scoreboard,
      );
      scene.add(currentStadium.group);

      // Update campus zone buildings visibility
      const showNorth = screenStateRef.current === 'title' || s.unlockedParcels.includes('norte') || s.builtFacilities.includes('campos_entrenamiento');
      const showEast = screenStateRef.current === 'title' || s.unlockedParcels.includes('este') || s.builtFacilities.includes('hotel_campus');
      const showWest = screenStateRef.current === 'title' || s.unlockedParcels.includes('oeste') || s.builtFacilities.includes('museo');
      world.dynamicBuildings.get('norte')!.visible = showNorth;
      world.dynamicBuildings.get('este')!.visible = showEast;
      world.dynamicBuildings.get('oeste')!.visible = showWest;

      // Populate crowd inside stands
      const crowdRatio = ev
        ? 0.92
        : screenStateRef.current === 'title'
          ? 0.45
          : renderPhase >= 17
            ? 0.35
            : 0;
      if (crowdRatio > 0) {
        currentCrowd = createCrowdInstancedMesh(
          currentStadium.seatPositions,
          s.customization.seatPrimaryColor,
          s.customization.seatSecondaryColor,
          crowdRatio,
        );
        if (currentCrowd) scene.add(currentCrowd);
      }

      concourse.group.visible = renderPhase >= 11 || screenStateRef.current === 'title';
    };

    rebuildStadiumIfNeeded(true);
    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Input tracking for first-person / third-person camera walking
    const keys = new Set<string>();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement || e.target instanceof HTMLTextAreaElement) return;
      keys.add(e.key.toLowerCase());
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keys.delete(e.key.toLowerCase());
    };
    const onBlur = () => keys.clear();
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);

    // ResizeObserver for crisp viewport sizing
    const ro = new ResizeObserver(() => {
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      if (w > 0 && h > 0) {
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      }
    });
    ro.observe(container);

    // Pre-allocated math helpers (zero GC in loop)
    const _targetCamPos = new THREE.Vector3();
    const _targetLookAt = new THREE.Vector3();
    const _forward = new THREE.Vector3();
    const _right = new THREE.Vector3();
    const _worldUp = new THREE.Vector3(0, 1, 0);
    let prevFireworkTrigger = fireworkTriggerRef.current;
    let simTime = 0;
    let fireworkCooldown = 0;
    let lastCameraMode: CameraMode = cameraModeRef.current;
    let frameId = 0;
    let disposed = false;
    let lastTime = performance.now();

    function afterDraw(cb: () => void) {
      if (disposed) return;
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const status = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.ALREADY_SIGNALED;
        if (status === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function updateRoadCar(t: number, laneOffset: number, outPos: THREE.Vector3): number {
      // Rectangular rounded perimeter around the campus
      const seg = ((t % 1) + 1) % 1;
      const northZ = -98 + laneOffset;
      const southZ = 118 + laneOffset;
      const eastX = 116 + laneOffset;
      const westX = -116 + laneOffset;
      if (seg < 0.25) {
        const u = seg / 0.25;
        outPos.set(THREE.MathUtils.lerp(westX, eastX, u), 0.08, southZ);
        return 0;
      } else if (seg < 0.5) {
        const u = (seg - 0.25) / 0.25;
        outPos.set(eastX, 0.08, THREE.MathUtils.lerp(southZ, northZ, u));
        return -Math.PI / 2;
      } else if (seg < 0.75) {
        const u = (seg - 0.5) / 0.25;
        outPos.set(THREE.MathUtils.lerp(eastX, westX, u), 0.08, northZ);
        return Math.PI;
      } else {
        const u = (seg - 0.75) / 0.25;
        outPos.set(westX, 0.08, THREE.MathUtils.lerp(northZ, southZ, u));
        return Math.PI / 2;
      }
    }

    const _carPos = new THREE.Vector3();

    function tick() {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min(0.05, Math.max(0.004, (now - lastTime) / 1000));
      lastTime = now;
      simTime += dt;

      const s = stateRef.current;
      const mode = cameraModeRef.current;
      const scr = screenStateRef.current;

      // Sync structural stadium changes
      rebuildStadiumIfNeeded(false);

      // Update weather & lighting
      weatherSys.update(dt, simTime, s.hourOfDay, s.weather, mats, sunLight, hemiLight, floodLights, scene);

      // Animate construction cranes, excavator, dump truck & waving roof flags
      if (currentStadium) {
        currentStadium.cranes.forEach((crane, i) => {
          const jib = crane.userData.jib as THREE.Object3D | undefined;
          if (jib) {
            jib.rotation.y = Math.sin(simTime * 0.22 + i * 2.1) * 0.85;
          }
        });
        if (currentStadium.excavatorArm) {
          currentStadium.excavatorArm.rotation.z = Math.sin(simTime * 1.1) * 0.22;
        }
        if (currentStadium.dumpTruck) {
          currentStadium.dumpTruck.position.x = -14 + Math.sin(simTime * 0.35) * 18;
        }
        if (currentStadium.flags.length > 0) {
          currentStadium.flags.forEach((flag) => {
            const ph = (flag.userData.phase as number) || 0;
            flag.rotation.y = Math.sin(simTime * 2.8 + ph) * 0.24;
            flag.rotation.z = Math.cos(simTime * 2.1 + ph) * 0.05;
          });
        }
      }

      // Gentle coastal ocean shimmer
      if (world.oceanMesh) {
        world.oceanMesh.position.y = 0.28 + Math.sin(simTime * 1.1) * 0.14;
      }

      // Move traffic cars around perimeter ring road
      world.movingCars.forEach((car) => {
        car.t = (car.t + car.speed * dt) % 1;
        const rot = updateRoadCar(car.t, car.laneOffset, _carPos);
        car.mesh.position.copy(_carPos);
        car.mesh.rotation.y = rot;
      });

      // Animate concourse walkers
      if (concourse.group.visible) {
        concourse.walkers.forEach((w) => {
          w.angle += w.speed * dt;
          w.mesh.position.x = Math.cos(w.angle) * w.radiusX;
          w.mesh.position.z = Math.sin(w.angle) * w.radiusZ;
          w.mesh.rotation.y = Math.atan2(-Math.sin(w.angle) * w.radiusX, Math.cos(w.angle) * w.radiusZ) * Math.sign(w.speed);
        });
      }

      // Active event visuals: football match players OR concert stage beams
      const ev = s.activeEvent;
      matchVisuals.group.visible = !!ev && ev.category === 'deportivo' && s.constructionPhase >= 14;
      concertStage.group.visible = !!ev && ev.category === 'musical' && s.constructionPhase >= 14;

      if (matchVisuals.group.visible) {
        const bx = Math.sin(simTime * 0.85) * 26;
        const bz = Math.cos(simTime * 1.15) * 15;
        matchVisuals.ball.position.set(bx, 0.65 + Math.abs(Math.sin(simTime * 5)) * 0.35, bz);
        matchVisuals.homePlayers.forEach((p, idx) => {
          const offset = (idx - 2.5) * 6;
          p.position.set(bx * 0.65 - 10 + Math.sin(simTime + idx) * 4, 0.28, offset + bz * 0.35);
          p.lookAt(bx, 0.28, bz);
        });
        matchVisuals.awayPlayers.forEach((p, idx) => {
          const offset = (idx - 2.5) * 6;
          p.position.set(bx * 0.65 + 10 + Math.cos(simTime + idx) * 4, 0.28, offset - bz * 0.35);
          p.lookAt(bx, 0.28, bz);
        });
      }

      if (concertStage.group.visible) {
        concertStage.beams.forEach((b, i) => {
          b.rotation.z = Math.sin(simTime * 2.2 + i * 1.3) * 0.55;
          b.rotation.x = Math.cos(simTime * 1.6 + i) * 0.35;
        });
      }

      // Fireworks trigger (inauguration, goal, concert, final)
      if (fireworkTriggerRef.current !== prevFireworkTrigger) {
        prevFireworkTrigger = fireworkTriggerRef.current;
        const fwCols = [0xf2c361, 0xff5a5a, 0x38bdf8, 0x4ade80, 0xf472b6];
        for (let k = 0; k < 4; k++) {
          fireworks.trigger(
            (Math.random() - 0.5) * 58,
            34 + Math.random() * 14,
            (Math.random() - 0.5) * 34,
            fwCols[k % fwCols.length],
          );
        }
      }
      if (ev?.fireworksActive) {
        fireworkCooldown -= dt;
        if (fireworkCooldown <= 0) {
          fireworkCooldown = 1.6;
          fireworks.trigger(
            (Math.random() - 0.5) * 52,
            36 + Math.random() * 12,
            (Math.random() - 0.5) * 28,
            Math.random() > 0.5 ? 0xf2c361 : 0x38bdf8,
          );
        }
      }
      fireworks.update(dt);

      // Camera perspectives (seamless transition with zero scene reloads)
      const isTitle = scr === 'title';
      if (lastCameraMode !== mode) {
        lastCameraMode = mode;
        if (mode === 'aerial') {
          controls.enabled = true;
          camera.position.set(118, 66, 134);
          controls.target.set(0, 6, 0);
        }
      }

      if (isTitle) {
        controls.enabled = false;
        avatar.group.visible = false;
        const orbitA = 0.72 + simTime * 0.06;
        camera.position.set(Math.cos(orbitA) * 148, 62 + Math.sin(simTime * 0.25) * 4, Math.sin(orbitA) * 142);
        camera.lookAt(0, 8, 0);
      } else if (mode === 'cinematic') {
        controls.enabled = false;
        avatar.group.visible = false;
        const cAngle = simTime * 0.14;
        _targetCamPos.set(Math.cos(cAngle) * 108, 38 + Math.sin(cAngle * 1.5) * 14, Math.sin(cAngle) * 98);
        _targetLookAt.set(0, 8, 0);
        camera.position.lerp(_targetCamPos, Math.min(1, dt * 3));
        camera.lookAt(_targetLookAt);
      } else if (mode === 'first_person' || mode === 'third_person') {
        controls.enabled = false;
        avatar.group.visible = mode === 'third_person';

        const speed = 18 * dt;
        const turnSpeed = 1.9 * dt;
        if (keys.has('arrowleft') || keys.has('q')) avatar.rotY += turnSpeed;
        if (keys.has('arrowright') || keys.has('e')) avatar.rotY -= turnSpeed;

        let moveF = 0;
        let moveR = 0;
        if (keys.has('w') || keys.has('arrowup')) moveF += 1;
        if (keys.has('s') || keys.has('arrowdown')) moveF -= 1;
        if (keys.has('d')) moveR += 1;
        if (keys.has('a')) moveR -= 1;

        if (moveF !== 0 || moveR !== 0) {
          const sinY = Math.sin(avatar.rotY);
          const cosY = Math.cos(avatar.rotY);
          avatar.pos.x += (sinY * moveF + cosY * moveR) * speed;
          avatar.pos.z += (cosY * moveF - sinY * moveR) * speed;
          avatar.pos.x = THREE.MathUtils.clamp(avatar.pos.x, -95, 95);
          avatar.pos.z = THREE.MathUtils.clamp(avatar.pos.z, -95, 95);
          avatar.walkPhase += dt * 10;
        }

        const swing = moveF !== 0 || moveR !== 0 ? Math.sin(avatar.walkPhase) * 0.5 : 0;
        avatar.leftLeg.rotation.x = swing;
        avatar.rightLeg.rotation.x = -swing;
        avatar.leftArm.rotation.x = -swing * 0.7;
        avatar.rightArm.rotation.x = swing * 0.7;

        avatar.group.position.set(avatar.pos.x, 0.28, avatar.pos.z);
        avatar.group.rotation.y = avatar.rotY;

        if (mode === 'first_person') {
          _targetCamPos.set(avatar.pos.x, 3.2, avatar.pos.z);
          _targetLookAt.set(
            avatar.pos.x + Math.sin(avatar.rotY) * 18,
            2.9,
            avatar.pos.z + Math.cos(avatar.rotY) * 18,
          );
          camera.position.lerp(_targetCamPos, Math.min(1, dt * 8));
          camera.lookAt(_targetLookAt);
        } else {
          // Third-person chase camera looking toward pitch & stadium
          _targetCamPos.set(
            avatar.pos.x - Math.sin(avatar.rotY) * 11,
            5.6,
            avatar.pos.z - Math.cos(avatar.rotY) * 11,
          );
          _targetLookAt.set(
            avatar.pos.x + Math.sin(avatar.rotY) * 8,
            2.4,
            avatar.pos.z + Math.cos(avatar.rotY) * 8,
          );
          camera.position.lerp(_targetCamPos, Math.min(1, dt * 6));
          camera.lookAt(_targetLookAt);
        }
      } else {
        // Aerial / Construction Orbit mode
        controls.enabled = true;
        avatar.group.visible = false;
        const panSpeed = 48 * dt;
        camera.getWorldDirection(_forward);
        _forward.y = 0;
        _forward.normalize();
        _right.crossVectors(_forward, _worldUp);
        if (keys.has('w') || keys.has('arrowup')) {
          camera.position.addScaledVector(_forward, panSpeed);
          controls.target.addScaledVector(_forward, panSpeed);
        }
        if (keys.has('s') || keys.has('arrowdown')) {
          camera.position.addScaledVector(_forward, -panSpeed);
          controls.target.addScaledVector(_forward, -panSpeed);
        }
        if (keys.has('d') || keys.has('arrowright')) {
          camera.position.addScaledVector(_right, panSpeed);
          controls.target.addScaledVector(_right, panSpeed);
        }
        if (keys.has('a') || keys.has('arrowleft')) {
          camera.position.addScaledVector(_right, -panSpeed);
          controls.target.addScaledVector(_right, -panSpeed);
        }
        controls.update();
      }

      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    }

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      ro.disconnect();
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
      controls.dispose();
      currentStadium?.dispose();
      world.dispose();
      weatherSys.dispose();
      mats.dispose();
      renderer.dispose();
    };
  }, []);

  return (
    <div
      ref={mountRef}
      data-testid="stadium-canvas"
      className="fixed inset-0 w-full h-full z-0"
    />
  );
}
