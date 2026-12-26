import * as THREE from 'three';
import type { WeatherType } from '../types/stadium';
import type { StadiumMaterialLibrary } from './materials';
import { createSkyDome } from './skyDome';

export interface WeatherSystem {
  group: THREE.Group;
  update: (
    dt: number,
    simTime: number,
    hourOfDay: number,
    weather: WeatherType,
    mats: StadiumMaterialLibrary,
    sunLight: THREE.DirectionalLight,
    hemiLight: THREE.HemisphereLight,
    floodLights: THREE.PointLight[],
    scene: THREE.Scene,
  ) => void;
  dispose: () => void;
}

export function createWeatherSystem(): WeatherSystem {
  const group = new THREE.Group();

  // Procedural atmospheric sky dome with Rayleigh/golden-hour scattering, clouds & stars
  const skyDome = createSkyDome();
  group.add(skyDome.mesh);

  // Rain & snow precipitation points
  const DROP_COUNT = 900;
  const positions = new Float32Array(DROP_COUNT * 3);
  for (let i = 0; i < DROP_COUNT; i++) {
    positions[i * 3] = (Math.random() - 0.5) * 260;
    positions[i * 3 + 1] = Math.random() * 110;
    positions[i * 3 + 2] = (Math.random() - 0.5) * 260;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const mat = new THREE.PointsMaterial({
    color: 0xd8e8f8,
    size: 0.9,
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
  });
  const precipPoints = new THREE.Points(geo, mat);
  precipPoints.visible = false;
  precipPoints.frustumCulled = false;
  group.add(precipPoints);

  let stormFlash = 0;
  const _skyFog = new THREE.Color(0xeaa163);
  const _sunDir = new THREE.Vector3();

  const update = (
    dt: number,
    simTime: number,
    hourOfDay: number,
    weather: WeatherType,
    mats: StadiumMaterialLibrary,
    sunLight: THREE.DirectionalLight,
    hemiLight: THREE.HemisphereLight,
    floodLights: THREE.PointLight[],
    scene: THREE.Scene,
  ) => {
    // Compute sun arc from hourOfDay (0..24)
    const angle = ((hourOfDay - 6) / 12) * Math.PI;
    const isDay = hourOfDay >= 6 && hourOfDay <= 19.8;
    const isSunset = (hourOfDay >= 16.4 && hourOfDay <= 19.8) || (hourOfDay >= 5.5 && hourOfDay <= 7.8);
    const elevation = Math.sin(angle);

    sunLight.position.set(
      Math.cos(angle) * 185,
      Math.max(18, elevation * 195),
      115,
    );
    _sunDir.copy(sunLight.position).normalize();

    // Update sky dome shader and sync exponential fog to horizon color
    skyDome.update(simTime, hourOfDay, weather, _sunDir, _skyFog);
    scene.background = _skyFog;
    if (scene.fog instanceof THREE.FogExp2) {
      scene.fog.color.copy(_skyFog);
      scene.fog.density =
        weather === 'niebla'
          ? 0.0042
          : weather === 'tormenta'
            ? 0.0029
            : weather === 'lluvia' || weather === 'nieve'
              ? 0.0023
              : isSunset
                ? 0.00145
                : 0.00125;
    }

    // Light intensity & color temperature contrast
    if (weather === 'tormenta') {
      stormFlash = Math.max(0, stormFlash - dt * 3.5);
      if (Math.random() < dt * 0.25) stormFlash = 1.0;
    } else {
      stormFlash = 0;
    }

    const sunBase = isDay
      ? isSunset
        ? 2.35
        : weather === 'soleado'
          ? 2.75
          : weather === 'nublado'
            ? 1.55
            : 1.05
      : 0.36;

    sunLight.intensity = sunBase + stormFlash * 2.8;
    sunLight.color.setHex(
      stormFlash > 0.3
        ? 0xe8f4ff
        : isSunset
          ? 0xffbe7b
          : isDay
            ? 0xfff5e4
            : 0x82a7d1,
    );

    hemiLight.intensity = isDay ? (weather === 'soleado' ? 0.98 : 0.74) : 0.42;
    hemiLight.color.setHex(isDay ? (isSunset ? 0xf6b98b : 0xb7d5f6) : 0x2a3b52);
    hemiLight.groundColor.setHex(weather === 'nieve' ? 0xaab6c2 : 0x3f4739);

    // Floodlights turn on brightly at dusk, night, or storms
    const floodOn = !isDay || isSunset || weather === 'tormenta' || weather === 'niebla';
    const floodTarget = floodOn ? (isDay ? 70 : 210) : 0;
    floodLights.forEach((l) => {
      l.intensity = THREE.MathUtils.lerp(l.intensity, floodTarget, Math.min(1, dt * 4));
    });
    mats.floodlightGlow.color.setHex(floodOn ? 0xfffbe6 : 0xbcc7d4);

    // Ground snow vs grass swap & wet roughness sheen
    const isSnow = weather === 'nieve';
    if (mats.ground.map !== (isSnow ? mats.snowTexture : mats.grassTexture)) {
      mats.ground.map = isSnow ? mats.snowTexture : mats.grassTexture;
      mats.ground.needsUpdate = true;
    }
    const isWet = weather === 'lluvia' || weather === 'tormenta';
    mats.asphalt.roughness = isWet ? 0.25 : 0.84;
    mats.concreteDark.roughness = isWet ? 0.3 : 0.78;
    mats.pitch.roughness = isWet ? 0.34 : 0.82;

    // Rain / snow particles
    const showPrecip = weather === 'lluvia' || weather === 'tormenta' || weather === 'nieve';
    precipPoints.visible = showPrecip;
    if (showPrecip) {
      const fallSpeed = isSnow ? 11 : weather === 'tormenta' ? 68 : 48;
      mat.size = isSnow ? 1.55 : 0.95;
      mat.color.setHex(isSnow ? 0xffffff : 0xb9d6f2);
      const posAttr = geo.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < DROP_COUNT; i++) {
        let y = posAttr.getY(i) - fallSpeed * dt;
        let x = posAttr.getX(i) + (isSnow ? Math.sin(y * 0.1 + i) * 3 * dt : weather === 'tormenta' ? 12 * dt : 0);
        if (y < 0) {
          y = 105;
          x = (Math.random() - 0.5) * 260;
        }
        posAttr.setXY(i, x, y);
      }
      posAttr.needsUpdate = true;
    }
  };

  return {
    group,
    update,
    dispose: () => {
      geo.dispose();
      mat.dispose();
      skyDome.dispose();
    },
  };
}
