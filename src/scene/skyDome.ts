import * as THREE from 'three';
import type { WeatherType } from '../types/stadium';

export interface SkyDome {
  mesh: THREE.Mesh;
  update: (
    time: number,
    hourOfDay: number,
    weather: WeatherType,
    sunDirection: THREE.Vector3,
    horizonColorOut: THREE.Color,
  ) => void;
  dispose: () => void;
}

const VERTEX_SHADER = /* glsl */ `
  varying vec3 vWorldDir;
  void main() {
    vec4 worldPos = modelMatrix * vec4(position, 1.0);
    vWorldDir = normalize(position);
    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`;

const FRAGMENT_SHADER = /* glsl */ `
  precision mediump float;
  varying vec3 vWorldDir;

  uniform vec3 uZenithColor;
  uniform vec3 uMidColor;
  uniform vec3 uHorizonColor;
  uniform vec3 uSunDir;
  uniform vec3 uSunColor;
  uniform float uTime;
  uniform float uCloudAmount;
  uniform float uStarAmount;
  uniform float uSunStrength;

  float hash21(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    float a = hash21(i);
    float b = hash21(i + vec2(1.0, 0.0));
    float c = hash21(i + vec2(0.0, 1.0));
    float d = hash21(i + vec2(1.0, 1.0));
    return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    for (int i = 0; i < 3; i++) {
      v += a * noise(p);
      p = p * 2.06 + vec2(1.7, 9.2);
      a *= 0.5;
    }
    return v;
  }

  void main() {
    vec3 dir = normalize(vWorldDir);
    float h = clamp(dir.y, 0.0, 1.0);

    // Smooth atmospheric zenith -> mid -> horizon gradient
    vec3 sky = mix(uHorizonColor, uMidColor, smoothstep(0.0, 0.24, h));
    sky = mix(sky, uZenithColor, smoothstep(0.18, 0.82, h));

    // Mie sun halo & crisp solar/lunar disc
    float sunDot = max(dot(dir, normalize(uSunDir)), 0.0);
    float wideHalo = pow(sunDot, 6.0) * 0.34 * uSunStrength;
    float tightGlow = pow(sunDot, 48.0) * 0.55 * uSunStrength;
    float sunDisc = smoothstep(0.9965, 0.9988, sunDot) * 1.45 * uSunStrength;
    sky += uSunColor * (wideHalo + tightGlow + sunDisc);

    // Subtle drifting cirrus/cumulus cloud deck above horizon
    if (dir.y > 0.02 && uCloudAmount > 0.01) {
      vec2 uv = dir.xz / (dir.y + 0.22);
      uv += vec2(uTime * 0.008, uTime * 0.003);
      float c = fbm(uv * 1.65);
      float mask = smoothstep(0.46, 0.78, c) * smoothstep(0.02, 0.22, dir.y) * uCloudAmount;
      vec3 cloudBase = mix(uHorizonColor * 1.08, vec3(0.98, 0.96, 0.93), 0.35 + 0.45 * uSunStrength);
      vec3 cloudTint = mix(cloudBase, uSunColor, pow(sunDot, 4.0) * 0.55 * uSunStrength);
      sky = mix(sky, cloudTint, clamp(mask * 0.72, 0.0, 0.82));
    }

    // Subtle night stars when dark
    if (uStarAmount > 0.02 && dir.y > 0.08) {
      vec2 suv = floor(dir.xz / (dir.y + 0.15) * 95.0);
      float st = hash21(suv);
      float starBright = smoothstep(0.994, 0.9995, st) * smoothstep(0.08, 0.38, dir.y);
      sky += vec3(0.86, 0.92, 1.0) * starBright * uStarAmount;
    }

    // Soft blend below horizon so edges never seam harshly
    if (dir.y < 0.0) {
      sky = mix(uHorizonColor, uHorizonColor * 0.65, clamp(-dir.y * 4.0, 0.0, 1.0));
    }

    gl_FragColor = vec4(sky, 1.0);
  }
`;

export function createSkyDome(): SkyDome {
  const geo = new THREE.SphereGeometry(520, 32, 20);
  const uniforms = {
    uZenithColor: { value: new THREE.Color(0x355880) },
    uMidColor: { value: new THREE.Color(0x9a8f96) },
    uHorizonColor: { value: new THREE.Color(0xeacfa8) },
    uSunDir: { value: new THREE.Vector3(0.6, 0.25, 0.7).normalize() },
    uSunColor: { value: new THREE.Color(0xffe0aa) },
    uTime: { value: 0 },
    uCloudAmount: { value: 0.42 },
    uStarAmount: { value: 0 },
    uSunStrength: { value: 1 },
  };

  const mat = new THREE.ShaderMaterial({
    vertexShader: VERTEX_SHADER,
    fragmentShader: FRAGMENT_SHADER,
    uniforms,
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.renderOrder = -10;
  mesh.frustumCulled = false;

  // Pre-allocated target palette colors (zero GC)
  const _dayZ = new THREE.Color(0x2867a8);
  const _dayM = new THREE.Color(0x6da1d4);
  const _dayH = new THREE.Color(0xd2e4f2);
  const _sunDay = new THREE.Color(0xfff5dc);

  const _goldZ = new THREE.Color(0x355880);
  const _goldM = new THREE.Color(0x9f8f91);
  const _goldH = new THREE.Color(0xeccda4);
  const _sunGold = new THREE.Color(0xffdfa6);

  const _nightZ = new THREE.Color(0x050912);
  const _nightM = new THREE.Color(0x0d1728);
  const _nightH = new THREE.Color(0x1a2840);
  const _sunNight = new THREE.Color(0xa6c4ee);

  const _ovZ = new THREE.Color(0x3a4859);
  const _ovM = new THREE.Color(0x5a6878);
  const _ovH = new THREE.Color(0x8895a3);

  const _tZ = new THREE.Color();
  const _tM = new THREE.Color();
  const _tH = new THREE.Color();
  const _tS = new THREE.Color();
  const _dir = new THREE.Vector3();

  const update = (
    time: number,
    hourOfDay: number,
    weather: WeatherType,
    sunDirection: THREE.Vector3,
    horizonColorOut: THREE.Color,
  ) => {
    const isDay = hourOfDay >= 6 && hourOfDay <= 19.8;
    const isGolden = (hourOfDay >= 16.4 && hourOfDay <= 19.8) || (hourOfDay >= 5.5 && hourOfDay <= 7.8);

    if (!isDay) {
      _tZ.copy(_nightZ);
      _tM.copy(_nightM);
      _tH.copy(_nightH);
      _tS.copy(_sunNight);
    } else if (isGolden) {
      _tZ.copy(_goldZ);
      _tM.copy(_goldM);
      _tH.copy(_goldH);
      _tS.copy(_sunGold);
    } else {
      _tZ.copy(_dayZ);
      _tM.copy(_dayM);
      _tH.copy(_dayH);
      _tS.copy(_sunDay);
    }

    if (weather === 'nublado' || weather === 'lluvia') {
      _tZ.lerp(_ovZ, 0.55);
      _tM.lerp(_ovM, 0.55);
      _tH.lerp(_ovH, 0.45);
    } else if (weather === 'tormenta') {
      _tZ.lerp(_nightZ, 0.65);
      _tM.lerp(_ovZ, 0.65);
      _tH.lerp(new THREE.Color(0x3a4654), 0.7);
    } else if (weather === 'nieve') {
      _tZ.lerp(new THREE.Color(0x819bb3), 0.45);
      _tM.lerp(new THREE.Color(0xa6b9ca), 0.5);
      _tH.lerp(new THREE.Color(0xd2dde6), 0.6);
    } else if (weather === 'niebla') {
      _tZ.lerp(new THREE.Color(0x7c8b99), 0.55);
      _tM.lerp(new THREE.Color(0x95a1ac), 0.65);
      _tH.lerp(new THREE.Color(0xb1bac2), 0.75);
    }

    uniforms.uZenithColor.value.lerp(_tZ, 0.08);
    uniforms.uMidColor.value.lerp(_tM, 0.08);
    uniforms.uHorizonColor.value.lerp(_tH, 0.08);
    uniforms.uSunColor.value.lerp(_tS, 0.08);
    uniforms.uTime.value = time;

    _dir.copy(sunDirection).normalize();
    if (!isDay) {
      // Soft moonlight direction opposite sunset
      _dir.set(-0.55, 0.42, -0.72).normalize();
    }
    uniforms.uSunDir.value.copy(_dir);

    const cloudTarget =
      weather === 'soleado' ? 0.36 : weather === 'niebla' ? 0.88 : weather === 'tormenta' ? 0.96 : 0.75;
    uniforms.uCloudAmount.value = THREE.MathUtils.lerp(uniforms.uCloudAmount.value, cloudTarget, 0.06);

    const starTarget = !isDay && weather !== 'tormenta' && weather !== 'niebla' ? 0.92 : 0;
    uniforms.uStarAmount.value = THREE.MathUtils.lerp(uniforms.uStarAmount.value, starTarget, 0.06);

    const sunStr =
      !isDay ? 0.32 : weather === 'tormenta' || weather === 'niebla' ? 0.12 : weather === 'nublado' || weather === 'lluvia' ? 0.42 : 1.0;
    uniforms.uSunStrength.value = THREE.MathUtils.lerp(uniforms.uSunStrength.value, sunStr, 0.08);

    horizonColorOut.copy(uniforms.uHorizonColor.value);
  };

  return {
    mesh,
    update,
    dispose: () => {
      geo.dispose();
      mat.dispose();
    },
  };
}
