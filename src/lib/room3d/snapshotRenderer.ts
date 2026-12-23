import * as THREE from 'three';
import { FurnitureCatalog3DItem, PlacedFurniture3D, Room3DConfig, WallId } from './types';
import { createFloorTextures, createPlasterWallTexture } from './textures';
import { createFurnitureMesh, createOpeningMesh } from './furnitureModels';

const WALL_THICKNESS = 0.35;

/**
 * Renders a crisp, true-color 1280×800 3-side interior snapshot of a Room3DConfig
 * + placed furniture offscreen using Three.js so wall color changes from Step 1
 * match the exact selected hex swatch WITHOUT tinting the floor, ceiling, or furniture.
 */
export function render3DRoomToDataUrl(
  config: Room3DConfig,
  placedItems: PlacedFurniture3D[]
): string {
  if (typeof document === 'undefined') return '';

  const outW = 1280;
  const outH = 800;
  const aspect = outW / outH;
  const vFovDeg = 50;

  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    preserveDrawingBuffer: true
  });
  renderer.setPixelRatio(1);
  renderer.setSize(outW, outH, false);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.96;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#F4F4F2');

  const cam = new THREE.PerspectiveCamera(vFovDeg, aspect, 0.2, 160);
  const { widthFt: w, depthFt: d, heightFt: h, wallColors, floorMaterial, floorTint, openings } =
    config;

  const vFovRad = THREE.MathUtils.degToRad(vFovDeg);
  const hFovRad = 2 * Math.atan(Math.tan(vFovRad / 2) * aspect);
  const frontDistW = (w / 2 + 0.1) / Math.tan(hFovRad / 2);
  const frontDistH = (h / 2 + 0.1) / Math.tan(vFovRad / 2);
  const frontMargin = Math.max(frontDistW, frontDistH) * 1.02;

  cam.position.set(0, h * 0.48, d / 2 + frontMargin);
  cam.lookAt(0, h * 0.47, 0);
  cam.updateProjectionMatrix();

  // True-color balanced architectural lighting so dark swatches (e.g. Deep Navy #273646)
  // render faithfully without washing out into grey.
  const hemi = new THREE.HemisphereLight('#FFFFFF', '#E5E0D8', 0.82);
  scene.add(hemi);

  const keyLight = new THREE.DirectionalLight('#FFFDF8', 0.9);
  keyLight.position.set(16, 26, 18);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(1024, 1024);
  keyLight.shadow.camera.near = 2;
  keyLight.shadow.camera.far = 70;
  keyLight.shadow.camera.left = -20;
  keyLight.shadow.camera.right = 20;
  keyLight.shadow.camera.top = 20;
  keyLight.shadow.camera.bottom = -20;
  keyLight.shadow.bias = -0.0005;
  scene.add(keyLight);

  const fillLight = new THREE.DirectionalLight('#F2F6FC', 0.35);
  fillLight.position.set(-16, 14, -14);
  scene.add(fillLight);

  // Floor
  const { map: floorMap, bumpMap: floorBump } = createFloorTextures(
    floorMaterial,
    floorTint,
    Math.max(2, Math.round(w / 4.2)),
    Math.max(2, Math.round(d / 4.2))
  );
  const floorMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(w, d),
    new THREE.MeshStandardMaterial({
      map: floorMap,
      bumpMap: floorBump,
      bumpScale: floorMaterial === 'marble' ? 0.01 : 0.04,
      roughness: floorMaterial === 'marble' ? 0.28 : 0.72,
      metalness: floorMaterial === 'marble' ? 0.08 : 0.03
    })
  );
  floorMesh.rotation.x = -Math.PI / 2;
  floorMesh.receiveShadow = true;
  scene.add(floorMesh);

  const slab = new THREE.Mesh(
    new THREE.BoxGeometry(w + WALL_THICKNESS * 2, 0.24, d + WALL_THICKNESS * 2),
    new THREE.MeshStandardMaterial({ color: '#FFFFFF', roughness: 0.55 })
  );
  slab.position.set(0, -0.13, 0);
  scene.add(slab);

  const trimMat = new THREE.MeshStandardMaterial({ color: '#FFFFFF', roughness: 0.5 });
  const baseboardMat = new THREE.MeshStandardMaterial({
    color: config.baseboardColor || '#FFFFFF',
    roughness: 0.45
  });

  const buildWall = (
    wallId: WallId,
    length: number,
    pos: [number, number, number],
    rotY: number
  ) => {
    const wg = new THREE.Group();
    wg.position.set(pos[0], pos[1], pos[2]);
    wg.rotation.y = rotY;

    const plasterTex = createPlasterWallTexture(wallColors[wallId] || '#F4F4F2');
    const wallMat = new THREE.MeshStandardMaterial({
      map: plasterTex,
      roughness: 0.9,
      metalness: 0.0
    });

    const body = new THREE.Mesh(
      new THREE.BoxGeometry(length + WALL_THICKNESS * 2, h, WALL_THICKNESS),
      [trimMat, trimMat, trimMat, trimMat, wallMat, trimMat]
    );
    body.position.set(0, h / 2, -WALL_THICKNESS / 2);
    body.receiveShadow = true;
    body.castShadow = false;
    wg.add(body);

    const bb = new THREE.Mesh(new THREE.BoxGeometry(length, 0.34, 0.07), baseboardMat);
    bb.position.set(0, 0.17, 0.035);
    bb.receiveShadow = true;
    wg.add(bb);

    openings
      .filter((op) => op.wall === wallId)
      .forEach((op) => {
        const clampedOffset = Math.max(
          -length / 2 + op.widthFt / 2 + 0.3,
          Math.min(length / 2 - op.widthFt / 2 - 0.3, op.offsetFt)
        );
        const opMesh = createOpeningMesh(op);
        opMesh.position.set(clampedOffset, op.sillHeightFt, 0.01);
        wg.add(opMesh);
      });

    scene.add(wg);
  };

  // Show all 3 room sides (Left = west, Center = north, Right = east)
  buildWall('north', w, [0, 0, -d / 2], 0);
  buildWall('west', d, [-w / 2, 0, 0], Math.PI / 2);
  buildWall('east', d, [w / 2, 0, 0], -Math.PI / 2);

  // Ceiling + recessed LED downlights
  const ceilMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(w, d),
    new THREE.MeshStandardMaterial({
      color: config.ceilingColor || '#F7F5F0',
      roughness: 0.92,
      side: THREE.DoubleSide
    })
  );
  ceilMesh.rotation.x = Math.PI / 2;
  ceilMesh.position.set(0, h, 0);
  scene.add(ceilMesh);

  const ledMat = new THREE.MeshStandardMaterial({
    color: '#FFFFFF',
    emissive: '#FFFDF5',
    emissiveIntensity: 1.4,
    roughness: 0.2
  });
  [
    [-w * 0.25, -d * 0.22],
    [w * 0.25, -d * 0.22],
    [-w * 0.25, d * 0.22],
    [w * 0.25, d * 0.22]
  ].forEach(([lx, lz]) => {
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.05, 24), ledMat);
    disc.position.set(lx, h - 0.03, lz);
    scene.add(disc);
  });

  // Placed furniture
  placedItems.forEach((item) => {
    const mesh = createFurnitureMesh(item);
    mesh.position.set(item.xFt, item.mountHeightFt || 0, item.zFt);
    mesh.rotation.y = THREE.MathUtils.degToRad(item.rotationDeg);
    scene.add(mesh);
  });

  renderer.render(scene, cam);
  const dataUrl = renderer.domElement.toDataURL('image/jpeg', 0.92);

  // Clean up GPU resources promptly
  scene.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      obj.geometry.dispose();
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      mats.forEach((m) => {
        if ('map' in m && m.map instanceof THREE.Texture) m.map.dispose();
        if ('bumpMap' in m && m.bumpMap instanceof THREE.Texture) m.bumpMap.dispose();
        m.dispose();
      });
    }
  });
  renderer.dispose();

  return dataUrl;
}

const dollhouseThumbCache = new Map<string, string>();

/**
 * Generates crisp, real Three.js isometric 3D Dollhouse thumbnails for every Room3DConfig
 * using ONE temporary WebGLRenderer so users immediately see actual floor textures,
 * wall colors, windows, and doors — with zero WebGL context overhead.
 */
export function render3DRoomDollhouseThumbnails(
  configs: Room3DConfig[],
  width = 560,
  height = 350
): Record<string, string> {
  if (typeof document === 'undefined') return {};

  const out: Record<string, string> = {};
  const missing = configs.filter((c) => !dollhouseThumbCache.has(c.id));

  configs.forEach((c) => {
    const cached = dollhouseThumbCache.get(c.id);
    if (cached) out[c.id] = cached;
  });

  if (missing.length === 0) return out;

  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    preserveDrawingBuffer: true
  });
  renderer.setPixelRatio(1);
  renderer.setSize(width, height, false);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.98;

  const trimMat = new THREE.MeshStandardMaterial({ color: '#FFFFFF', roughness: 0.45 });

  for (const config of missing) {
    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#E3E3E1');

    const { widthFt: w, depthFt: d, heightFt: h, wallColors, floorMaterial, floorTint, openings } =
      config;

    // Pick camera corner showing the walls with the most openings (windows/doors)
    const eastCount = openings.filter((o) => o.wall === 'east').length;
    const westCount = openings.filter((o) => o.wall === 'west').length;
    const showEast = eastCount > westCount;

    const maxDim = Math.max(w, d, h * 1.35);
    const cam = new THREE.PerspectiveCamera(38, width / height, 0.2, 160);
    cam.position.set(
      (showEast ? -1 : 1) * maxDim * 1.18,
      maxDim * 0.98,
      maxDim * 1.24
    );
    cam.lookAt(0, h * 0.28, 0);
    cam.updateProjectionMatrix();

    scene.add(new THREE.HemisphereLight('#FFFFFF', '#E5E0D8', 0.9));
    const key = new THREE.DirectionalLight('#FFFDF8', 0.95);
    key.position.set(showEast ? -14 : 14, 24, 18);
    key.castShadow = true;
    key.shadow.mapSize.set(512, 512);
    scene.add(key);

    // Floor + white architectural base rim
    const { map: floorMap, bumpMap: floorBump } = createFloorTextures(
      floorMaterial,
      floorTint,
      Math.max(2, Math.round(w / 4.2)),
      Math.max(2, Math.round(d / 4.2))
    );
    const floorMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(w, d),
      new THREE.MeshStandardMaterial({
        map: floorMap,
        bumpMap: floorBump,
        bumpScale: floorMaterial === 'marble' ? 0.01 : 0.04,
        roughness: floorMaterial === 'marble' ? 0.3 : 0.72
      })
    );
    floorMesh.rotation.x = -Math.PI / 2;
    floorMesh.receiveShadow = true;
    scene.add(floorMesh);

    const slab = new THREE.Mesh(
      new THREE.BoxGeometry(w + WALL_THICKNESS * 2, 0.26, d + WALL_THICKNESS * 2),
      trimMat
    );
    slab.position.set(0, -0.14, 0);
    scene.add(slab);

    const baseboardMat = new THREE.MeshStandardMaterial({
      color: config.baseboardColor || '#FFFFFF',
      roughness: 0.45
    });

    const addWall = (wallId: WallId, len: number, pos: [number, number, number], rotY: number) => {
      const wg = new THREE.Group();
      wg.position.set(pos[0], pos[1], pos[2]);
      wg.rotation.y = rotY;

      const plasterTex = createPlasterWallTexture(wallColors[wallId] || '#F4F4F2');
      const wallMat = new THREE.MeshStandardMaterial({ map: plasterTex, roughness: 0.9 });
      const body = new THREE.Mesh(
        new THREE.BoxGeometry(len + WALL_THICKNESS * 2, h, WALL_THICKNESS),
        [trimMat, trimMat, trimMat, trimMat, wallMat, trimMat]
      );
      body.position.set(0, h / 2, -WALL_THICKNESS / 2);
      body.receiveShadow = true;
      wg.add(body);

      const bb = new THREE.Mesh(new THREE.BoxGeometry(len, 0.34, 0.07), baseboardMat);
      bb.position.set(0, 0.17, 0.035);
      wg.add(bb);

      openings
        .filter((op) => op.wall === wallId)
        .forEach((op) => {
          const clampedOffset = Math.max(
            -len / 2 + op.widthFt / 2 + 0.3,
            Math.min(len / 2 - op.widthFt / 2 - 0.3, op.offsetFt)
          );
          const opMesh = createOpeningMesh(op);
          opMesh.position.set(clampedOffset, op.sillHeightFt, 0.01);
          wg.add(opMesh);
        });
      scene.add(wg);
    };

    // North wall + whichever side wall shows the most windows/doors
    addWall('north', w, [0, 0, -d / 2], 0);
    if (showEast) {
      addWall('east', d, [w / 2, 0, 0], -Math.PI / 2);
    } else {
      addWall('west', d, [-w / 2, 0, 0], Math.PI / 2);
    }

    renderer.render(scene, cam);
    const dataUrl = renderer.domElement.toDataURL('image/jpeg', 0.88);
    dollhouseThumbCache.set(config.id, dataUrl);
    out[config.id] = dataUrl;

    scene.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.geometry.dispose();
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        mats.forEach((m) => {
          if (m !== trimMat) {
            if ('map' in m && m.map instanceof THREE.Texture) m.map.dispose();
            if ('bumpMap' in m && m.bumpMap instanceof THREE.Texture) m.bumpMap.dispose();
            m.dispose();
          }
        });
      }
    });
  }

  trimMat.dispose();
  renderer.dispose();
  return out;
}

const furnitureThumbCache = new Map<string, string>();
const FURNITURE_THUMB_VERSION = 'v2';

/**
 * Generates crisp, real Three.js 3/4 isometric studio thumbnails for every
 * furniture & appliance catalog item so users can immediately distinguish
 * 3-seater sofas vs L-shape sectionals vs loveseats vs armchairs vs TVs vs fridges vs ACs.
 */
export function renderFurniture3DThumbnails(
  items: FurnitureCatalog3DItem[],
  width = 320,
  height = 220
): Record<string, string> {
  if (typeof document === 'undefined') return {};

  const out: Record<string, string> = {};
  const missing = items.filter((it) => !furnitureThumbCache.has(`${FURNITURE_THUMB_VERSION}:${it.id}`));

  items.forEach((it) => {
    const cached = furnitureThumbCache.get(`${FURNITURE_THUMB_VERSION}:${it.id}`);
    if (cached) out[it.id] = cached;
  });

  if (missing.length === 0) return out;

  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    preserveDrawingBuffer: true
  });
  renderer.setPixelRatio(1);
  renderer.setSize(width, height, false);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.02;

  for (const item of missing) {
    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#F6F6F4');

    scene.add(new THREE.HemisphereLight('#FFFFFF', '#E6E1D9', 1.1));
    const key = new THREE.DirectionalLight('#FFFDF8', 1.05);
    key.position.set(10, 14, 12);
    scene.add(key);
    const fill = new THREE.DirectionalLight('#EEF3FA', 0.45);
    fill.position.set(-10, 8, -8);
    scene.add(fill);

    const mesh = createFurnitureMesh({
      instanceId: `thumb-${item.id}`,
      catalogId: item.id,
      name: item.name,
      category: item.category,
      kind: item.kind,
      widthFt: item.widthFt,
      depthFt: item.depthFt,
      heightFt: item.heightFt,
      xFt: 0,
      zFt: 0,
      rotationDeg: 0,
      colorHex: item.defaultColor,
      priceInr: item.priceInr
    });
    scene.add(mesh);

    const box = new THREE.Box3().setFromObject(mesh);
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);

    const maxDim = Math.max(size.x, size.y, size.z, 1.2);
    const cam = new THREE.PerspectiveCamera(34, width / height, 0.1, 100);
    const isRug = item.kind === 'rug';
    const isFrontFacing = item.kind === 'tv_unit' || item.kind === 'ac_unit' || item.kind === 'fridge';
    const dist = maxDim * (isRug ? 1.85 : isFrontFacing ? 2.05 : 2.1);

    cam.position.set(
      center.x + (isFrontFacing ? dist * 0.42 : dist * 0.62),
      center.y + (isRug ? dist * 0.85 : dist * 0.48),
      center.z + dist * (isRug ? 0.58 : 0.82)
    );
    cam.lookAt(center);
    cam.updateProjectionMatrix();

    renderer.render(scene, cam);
    const dataUrl = renderer.domElement.toDataURL('image/jpeg', 0.88);
    furnitureThumbCache.set(`${FURNITURE_THUMB_VERSION}:${item.id}`, dataUrl);
    out[item.id] = dataUrl;

    scene.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.geometry.dispose();
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        mats.forEach((m) => {
          if ('map' in m && m.map instanceof THREE.Texture) m.map.dispose();
          if ('bumpMap' in m && m.bumpMap instanceof THREE.Texture) m.bumpMap.dispose();
          m.dispose();
        });
      }
    });
  }

  renderer.dispose();
  return out;
}

function parseHexRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '').trim();
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean;
  const n = parseInt(full, 16);
  if (Number.isNaN(n) || full.length !== 6) return [243, 239, 230];
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

/**
 * Selectively recolors wall pixels in an empty showroom photograph to match
 * the exact target swatch hex while preserving shadows, sunbeams, flooring, and glass.
 */
export function recolorRoomPhotoWalls(sourceUrl: string, targetHex: string): Promise<string> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const w = img.naturalWidth || 1200;
      const h = img.naturalHeight || 800;
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (!ctx) return resolve(sourceUrl);

      ctx.drawImage(img, 0, 0, w, h);
      const imageData = ctx.getImageData(0, 0, w, h);
      const d = imageData.data;

      // Measure average luminance of the back wall center band to preserve lighting ratios faithfully
      let sumLum = 0;
      let countLum = 0;
      for (let y = Math.floor(h * 0.25); y < Math.floor(h * 0.55); y += 6) {
        for (let x = Math.floor(w * 0.35); x < Math.floor(w * 0.65); x += 6) {
          const i = (y * w + x) * 4;
          const lum = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
          if (lum > 90 && lum < 245) {
            sumLum += lum;
            countLum++;
          }
        }
      }
      const refLum = countLum > 0 ? sumLum / countLum : 210;
      const [tr, tg, tb] = parseHexRgb(targetHex);

      // Recolor wall region only (above floor line ~64%, skipping very bright window sky & dark frames)
      for (let y = 0; y < h; y++) {
        const yNorm = y / h;
        // Skip lower floor area cleanly (fade gently near skirting line)
        if (yNorm > 0.72) continue;
        // Keep central ceiling lighter
        if (yNorm < 0.14) continue;

        for (let x = 0; x < w; x++) {
          const xNorm = x / w;
          const i = (y * w + x) * 4;
          const r = d[i];
          const g = d[i + 1];
          const b = d[i + 2];
          const maxC = Math.max(r, g, b);
          const minC = Math.min(r, g, b);
          const sat = maxC > 0 ? (maxC - minC) / maxC : 0;
          const lum = 0.299 * r + 0.587 * g + 0.114 * b;

          // Exclude dark window frames, very bright sky glass, and heavily saturated wood floors
          if (sat > 0.28 || lum < 75 || lum > 250) continue;
          // Exclude outer side glass window bands that are very bright bluish-white
          if ((xNorm < 0.18 || xNorm > 0.82) && b - r > 12 && lum > 195) continue;

          // Soft vertical blend right around ceiling edge (14%–19%) and baseboard (64%–72%)
          let mask = 1;
          if (yNorm < 0.19) mask = Math.min(mask, (yNorm - 0.14) / 0.05);
          if (yNorm > 0.64) mask = Math.min(mask, (0.72 - yNorm) / 0.08);

          // Shading ratio preserves authentic sunlight patches & corner ambient occlusion
          const shade = Math.max(0.58, Math.min(1.18, lum / refLum));
          const nr = Math.min(255, Math.max(0, tr * shade));
          const ng = Math.min(255, Math.max(0, tg * shade));
          const nb = Math.min(255, Math.max(0, tb * shade));

          d[i] = Math.round(r * (1 - mask) + nr * mask);
          d[i + 1] = Math.round(g * (1 - mask) + ng * mask);
          d[i + 2] = Math.round(b * (1 - mask) + nb * mask);
        }
      }

      ctx.putImageData(imageData, 0, 0);
      resolve(canvas.toDataURL('image/jpeg', 0.92));
    };
    img.onerror = () => resolve(sourceUrl);
    img.src = sourceUrl;
  });
}
