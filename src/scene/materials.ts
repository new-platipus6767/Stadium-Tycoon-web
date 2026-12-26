import * as THREE from 'three';
import {
  createCityWindowTexture,
  createConcreteBumpTexture,
  createContactShadowTexture,
  createFacadeGlassTexture,
  createGrassGroundTexture,
  createParkingAsphaltTexture,
  createPitchTexture,
  createRoadTexture,
  createRoofPanelTexture,
  createSnowTexture,
} from './textures';

export interface StadiumMaterialLibrary {
  ground: THREE.MeshStandardMaterial;
  dirt: THREE.MeshStandardMaterial;
  concrete: THREE.MeshStandardMaterial;
  concreteDark: THREE.MeshStandardMaterial;
  steel: THREE.MeshStandardMaterial;
  steelDark: THREE.MeshStandardMaterial;
  roofMetal: THREE.MeshPhysicalMaterial;
  roofGlass: THREE.MeshPhysicalMaterial;
  facadeGlass: THREE.MeshPhysicalMaterial;
  facadeCladding: THREE.MeshStandardMaterial;
  seatPrimary: THREE.MeshStandardMaterial;
  seatSecondary: THREE.MeshStandardMaterial;
  pitch: THREE.MeshStandardMaterial;
  pitchTextureRayas: THREE.CanvasTexture;
  pitchTextureCuadros: THREE.CanvasTexture;
  pitchTextureClasico: THREE.CanvasTexture;
  grassTexture: THREE.CanvasTexture;
  snowTexture: THREE.CanvasTexture;
  asphalt: THREE.MeshStandardMaterial;
  road: THREE.MeshStandardMaterial;
  cityBuilding: THREE.MeshStandardMaterial;
  hotelGlass: THREE.MeshPhysicalMaterial;
  floodlightGlow: THREE.MeshBasicMaterial;
  ledRibbon: THREE.MeshBasicMaterial;
  craneYellow: THREE.MeshStandardMaterial;
  safetyOrange: THREE.MeshStandardMaterial;
  solarPanel: THREE.MeshStandardMaterial;
  woodFence: THREE.MeshStandardMaterial;
  contactShadow: THREE.MeshBasicMaterial;
  dispose: () => void;
}

export function createMaterialLibrary(renderer: THREE.WebGLRenderer): StadiumMaterialLibrary {
  const maxAniso = renderer.capabilities.getMaxAnisotropy();

  const concreteBump = createConcreteBumpTexture();
  const grassTexture = createGrassGroundTexture(maxAniso);
  const snowTexture = createSnowTexture();
  const roofTex = createRoofPanelTexture(maxAniso);
  const facadeTex = createFacadeGlassTexture(maxAniso);
  const parkingTex = createParkingAsphaltTexture(maxAniso);
  const roadTex = createRoadTexture(maxAniso);
  const cityTex = createCityWindowTexture(maxAniso);
  const shadowTex = createContactShadowTexture();
  const pitchTextureRayas = createPitchTexture('rayas', maxAniso);
  const pitchTextureCuadros = createPitchTexture('cuadros', maxAniso);
  const pitchTextureClasico = createPitchTexture('clasico', maxAniso);

  const ground = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: grassTexture,
    roughness: 0.92,
    metalness: 0.0,
  });

  const dirt = new THREE.MeshStandardMaterial({
    color: 0x7c6147,
    bumpMap: concreteBump,
    bumpScale: 0.14,
    roughness: 0.94,
    metalness: 0.0,
  });

  const concrete = new THREE.MeshStandardMaterial({
    color: 0xb4bcc4,
    bumpMap: concreteBump,
    bumpScale: 0.05,
    roughness: 0.84,
    metalness: 0.05,
  });

  const concreteDark = new THREE.MeshStandardMaterial({
    color: 0x3b434d,
    bumpMap: concreteBump,
    bumpScale: 0.05,
    roughness: 0.78,
    metalness: 0.14,
  });

  const steel = new THREE.MeshStandardMaterial({
    color: 0x8e99a6,
    roughness: 0.34,
    metalness: 0.86,
  });

  const steelDark = new THREE.MeshStandardMaterial({
    color: 0x2c343e,
    roughness: 0.38,
    metalness: 0.82,
  });

  const roofMetal = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    map: roofTex,
    roughness: 0.28,
    metalness: 0.72,
    clearcoat: 0.35,
    clearcoatRoughness: 0.28,
    side: THREE.DoubleSide,
  });

  const roofGlass = new THREE.MeshPhysicalMaterial({
    color: 0xdbeafe,
    roughness: 0.12,
    metalness: 0.1,
    transparent: true,
    opacity: 0.44,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  const facadeGlass = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    map: facadeTex,
    roughness: 0.18,
    metalness: 0.65,
    clearcoat: 0.6,
    clearcoatRoughness: 0.14,
  });

  const facadeCladding = new THREE.MeshStandardMaterial({
    color: 0x98a6b5,
    roughness: 0.36,
    metalness: 0.65,
  });

  const seatPrimary = new THREE.MeshStandardMaterial({
    color: 0x1e4e8c,
    roughness: 0.56,
    metalness: 0.06,
  });

  const seatSecondary = new THREE.MeshStandardMaterial({
    color: 0xeef2f6,
    roughness: 0.54,
    metalness: 0.06,
  });

  const pitch = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: pitchTextureRayas,
    roughness: 0.85,
    metalness: 0.0,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });

  const asphalt = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: parkingTex,
    roughness: 0.86,
    metalness: 0.04,
  });

  const road = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: roadTex,
    roughness: 0.82,
    metalness: 0.05,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });

  const cityBuilding = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: cityTex,
    roughness: 0.45,
    metalness: 0.48,
  });

  const hotelGlass = new THREE.MeshPhysicalMaterial({
    color: 0x5c758e,
    roughness: 0.16,
    metalness: 0.72,
    clearcoat: 0.7,
    clearcoatRoughness: 0.12,
  });

  const floodlightGlow = new THREE.MeshBasicMaterial({
    color: 0xfff8e6,
  });

  const ledRibbon = new THREE.MeshBasicMaterial({
    color: 0xd9a441,
  });

  const craneYellow = new THREE.MeshStandardMaterial({
    color: 0xd99b26,
    roughness: 0.42,
    metalness: 0.55,
  });

  const safetyOrange = new THREE.MeshStandardMaterial({
    color: 0xd95f26,
    roughness: 0.5,
    metalness: 0.1,
  });

  const solarPanel = new THREE.MeshStandardMaterial({
    color: 0x162b4a,
    roughness: 0.18,
    metalness: 0.8,
  });

  const woodFence = new THREE.MeshStandardMaterial({
    color: 0x7b5c3e,
    roughness: 0.9,
    metalness: 0.0,
  });

  const contactShadow = new THREE.MeshBasicMaterial({
    map: shadowTex,
    transparent: true,
    depthWrite: false,
    opacity: 0.48,
  });

  const allMaterials: THREE.Material[] = [
    ground,
    dirt,
    concrete,
    concreteDark,
    steel,
    steelDark,
    roofMetal,
    roofGlass,
    facadeGlass,
    facadeCladding,
    seatPrimary,
    seatSecondary,
    pitch,
    asphalt,
    road,
    cityBuilding,
    hotelGlass,
    floodlightGlow,
    ledRibbon,
    craneYellow,
    safetyOrange,
    solarPanel,
    woodFence,
    contactShadow,
  ];

  const allTextures: THREE.Texture[] = [
    concreteBump,
    grassTexture,
    snowTexture,
    roofTex,
    facadeTex,
    parkingTex,
    roadTex,
    cityTex,
    shadowTex,
    pitchTextureRayas,
    pitchTextureCuadros,
    pitchTextureClasico,
  ];

  return {
    ground,
    dirt,
    concrete,
    concreteDark,
    steel,
    steelDark,
    roofMetal,
    roofGlass,
    facadeGlass,
    facadeCladding,
    seatPrimary,
    seatSecondary,
    pitch,
    pitchTextureRayas,
    pitchTextureCuadros,
    pitchTextureClasico,
    grassTexture,
    snowTexture,
    asphalt,
    road,
    cityBuilding,
    hotelGlass,
    floodlightGlow,
    ledRibbon,
    craneYellow,
    safetyOrange,
    solarPanel,
    woodFence,
    contactShadow,
    dispose: () => {
      allMaterials.forEach((m) => m.dispose());
      allTextures.forEach((t) => t.dispose());
    },
  };
}
