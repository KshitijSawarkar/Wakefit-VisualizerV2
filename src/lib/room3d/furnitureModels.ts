import * as THREE from 'three';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
import { PlacedFurniture3D, RoomOpening } from './types';
import { createFabricTexture } from './textures';

function makeBox(
  w: number,
  h: number,
  d: number,
  material: THREE.Material,
  x = 0,
  y = 0,
  z = 0,
  castShadow = true,
  receiveShadow = true
): THREE.Mesh {
  const geo = new THREE.BoxGeometry(w, h, d);
  const mesh = new THREE.Mesh(geo, material);
  mesh.position.set(x, y, z);
  mesh.castShadow = castShadow;
  mesh.receiveShadow = receiveShadow;
  return mesh;
}

/**
 * Builds true-to-scale 3D procedural Wakefit furniture models (in feet).
 * Each group sits cleanly at y = 0 (floor level), centered at (0, 0, 0).
 */
export function createFurnitureMesh(item: PlacedFurniture3D): THREE.Group {
  const group = new THREE.Group();
  group.name = item.name;
  group.userData = { instanceId: item.instanceId };

  const { widthFt: w, depthFt: d, heightFt: h, colorHex, kind } = item;

  const fabricTex = createFabricTexture(colorHex);
  const mainMat = new THREE.MeshStandardMaterial({
    color:
      kind === 'coffee_table' ||
      kind === 'dining_table' ||
      kind === 'wardrobe_3d' ||
      kind === 'chest_drawers' ||
      kind === 'nightstand' ||
      kind === 'tv_unit' ||
      kind === 'fridge' ||
      kind === 'ac_unit'
        ? colorHex
        : '#ffffff',
    map:
      kind === 'coffee_table' ||
      kind === 'dining_table' ||
      kind === 'wardrobe_3d' ||
      kind === 'chest_drawers' ||
      kind === 'nightstand' ||
      kind === 'tv_unit' ||
      kind === 'fridge' ||
      kind === 'ac_unit'
        ? undefined
        : fabricTex,
    roughness:
      kind === 'rug'
        ? 0.96
        : kind === 'fridge'
          ? 0.28
          : kind === 'ac_unit'
            ? 0.34
            : kind === 'wardrobe_3d' || kind === 'chest_drawers' || kind === 'dining_table'
              ? 0.45
              : 0.82,
    metalness: kind === 'fridge' ? 0.55 : kind === 'ac_unit' ? 0.12 : 0.04
  });

  const legMat = new THREE.MeshStandardMaterial({
    color: '#3B2F26',
    roughness: 0.6,
    metalness: 0.1
  });

  const metalMat = new THREE.MeshStandardMaterial({
    color: '#9A9EA4',
    roughness: 0.32,
    metalness: 0.82
  });

  const mattressMat = new THREE.MeshStandardMaterial({
    color: '#F6F5F1',
    roughness: 0.88,
    metalness: 0.02
  });

  const blanketColor = new THREE.Color(colorHex).lerp(new THREE.Color('#E8E4DC'), 0.42);
  const blanketMat = new THREE.MeshStandardMaterial({
    color: blanketColor,
    roughness: 0.9
  });

  const pillowMat = new THREE.MeshStandardMaterial({
    color: '#FAF9F6',
    roughness: 0.88
  });

  const addLegs = (lx: number, lz: number, legH = 0.4, legSize = 0.14) => {
    [
      [-lx, -lz],
      [lx, -lz],
      [-lx, lz],
      [lx, lz]
    ].forEach(([px, pz]) => {
      const leg = makeBox(legSize, legH, legSize, legMat, px, legH / 2, pz);
      group.add(leg);
    });
  };

  switch (kind) {
    case 'sofa_3s':
    case 'sofa_2s':
    case 'armchair': {
      const seats = kind === 'sofa_3s' ? 3 : kind === 'sofa_2s' ? 2 : 1;
      const legH = 0.38;
      const baseH = 0.52;
      const armW = kind === 'armchair' ? 0.34 : 0.42;
      const backD = 0.52;
      const seatD = d - backD;

      addLegs(w / 2 - 0.25, d / 2 - 0.25, legH, 0.13);
      // Base frame
      group.add(makeBox(w, baseH, d, mainMat, 0, legH + baseH / 2, 0));
      // Backrest
      const backH = h - legH - baseH;
      group.add(makeBox(w, backH, backD, mainMat, 0, legH + baseH + backH / 2, -d / 2 + backD / 2));
      // Arms
      const armH = backH * 0.72;
      group.add(makeBox(armW, armH, d - 0.05, mainMat, -w / 2 + armW / 2, legH + baseH + armH / 2, 0.02));
      group.add(makeBox(armW, armH, d - 0.05, mainMat, w / 2 - armW / 2, legH + baseH + armH / 2, 0.02));

      // Individual seat cushions + back cushions
      const innerW = w - armW * 2 - 0.06;
      const cushW = innerW / seats - 0.05;
      const cushionMat = mainMat.clone();
      cushionMat.color = new THREE.Color('#ffffff');

      for (let i = 0; i < seats; i++) {
        const cx = -innerW / 2 + (i + 0.5) * (innerW / seats);
        group.add(
          makeBox(cushW, 0.36, seatD - 0.04, cushionMat, cx, legH + baseH + 0.18, backD / 2 - 0.02)
        );
        group.add(
          makeBox(
            cushW - 0.02,
            backH * 0.86,
            0.38,
            cushionMat,
            cx,
            legH + baseH + 0.32 + backH * 0.42,
            -d / 2 + backD + 0.16
          )
        );
      }

      // Subtle throw pillows on sofa edges
      if (seats >= 2) {
        const accentColor = new THREE.Color(colorHex).offsetHSL(0.06, 0.05, 0.18);
        const throwMat = new THREE.MeshStandardMaterial({ color: accentColor, roughness: 0.9 });
        const p1 = makeBox(0.95, 0.95, 0.24, throwMat, -innerW / 2 + 0.5, legH + baseH + 0.72, -d / 2 + backD + 0.45);
        p1.rotation.y = 0.28;
        p1.rotation.z = 0.12;
        group.add(p1);

        const p2 = makeBox(0.95, 0.95, 0.24, throwMat, innerW / 2 - 0.5, legH + baseH + 0.72, -d / 2 + backD + 0.45);
        p2.rotation.y = -0.28;
        p2.rotation.z = -0.12;
        group.add(p2);
      }
      break;
    }

    case 'sectional_l': {
      const legH = 0.36;
      const baseH = 0.52;
      const mainD = 2.9;
      const armW = 0.42;
      const backD = 0.52;
      const backH = h - legH - baseH;
      const chaiseW = 3.0;

      // Main 3-seat back span
      group.add(makeBox(w, baseH, mainD, mainMat, 0, legH + baseH / 2, -d / 2 + mainD / 2));
      group.add(makeBox(w, backH, backD, mainMat, 0, legH + baseH + backH / 2, -d / 2 + backD / 2));
      // Left & right arms
      group.add(makeBox(armW, backH * 0.72, mainD, mainMat, -w / 2 + armW / 2, legH + baseH + backH * 0.36, -d / 2 + mainD / 2));
      group.add(makeBox(armW, backH * 0.72, mainD, mainMat, w / 2 - armW / 2, legH + baseH + backH * 0.36, -d / 2 + mainD / 2));

      // Chaise extension on right side
      const chaiseX = w / 2 - chaiseW / 2;
      const chaiseZ = -d / 2 + mainD + (d - mainD) / 2;
      const extD = d - mainD;
      group.add(makeBox(chaiseW, baseH, extD, mainMat, chaiseX, legH + baseH / 2, chaiseZ));
      group.add(makeBox(chaiseW - 0.12, 0.34, d - backD - 0.1, mainMat, chaiseX, legH + baseH + 0.17, backD / 2));

      // Seat cushions on left section
      const leftSpan = w - chaiseW - armW;
      for (let i = 0; i < 2; i++) {
        const cx = -w / 2 + armW + (i + 0.5) * (leftSpan / 2);
        group.add(makeBox(leftSpan / 2 - 0.08, 0.34, mainD - backD - 0.06, mainMat, cx, legH + baseH + 0.17, -d / 2 + backD + (mainD - backD) / 2));
      }
      // Back cushions
      for (let i = 0; i < 3; i++) {
        const cx = -w / 2 + armW + (i + 0.5) * ((w - armW * 2) / 3);
        group.add(makeBox((w - armW * 2) / 3 - 0.1, backH * 0.85, 0.38, mainMat, cx, legH + baseH + 0.3 + backH * 0.4, -d / 2 + backD + 0.16));
      }

      // Legs
      [
        [-w / 2 + 0.25, -d / 2 + 0.25],
        [w / 2 - 0.25, -d / 2 + 0.25],
        [-w / 2 + 0.25, -d / 2 + mainD - 0.25],
        [w / 2 - chaiseW + 0.25, d / 2 - 0.25],
        [w / 2 - 0.25, d / 2 - 0.25]
      ].forEach(([px, pz]) => {
        group.add(makeBox(0.14, legH, 0.14, legMat, px, legH / 2, pz));
      });
      break;
    }

    case 'bed_king':
    case 'bed_queen':
    case 'bed_single': {
      const frameH = 1.05;
      const mattH = 0.65;
      const hbD = 0.28;
      // Bed frame / storage box
      group.add(makeBox(w, frameH, d - 0.08, mainMat, 0, frameH / 2, 0.04));
      // Recessed subtle drawer seams on sides
      const seamMat = new THREE.MeshStandardMaterial({ color: '#2b2420', roughness: 0.9 });
      group.add(makeBox(w + 0.02, 0.03, d * 0.55, seamMat, 0, frameH * 0.52, 0.4));
      // Headboard
      group.add(makeBox(w + 0.1, h, hbD, mainMat, 0, h / 2, -d / 2 + hbD / 2));
      // Mattress
      group.add(makeBox(w - 0.25, mattH, d - hbD - 0.22, mattressMat, 0, frameH + mattH / 2, hbD / 2));
      // Folded duvet / runner
      group.add(makeBox(w - 0.18, mattH + 0.08, (d - hbD) * 0.56, blanketMat, 0, frameH + mattH / 2 + 0.04, d * 0.17));
      // Pillows
      const pCount = kind === 'bed_single' ? 1 : 2;
      const pW = (w - 0.85) / pCount - 0.15;
      for (let i = 0; i < pCount; i++) {
        const px = pCount === 1 ? 0 : -w / 4 + i * (w / 2) + (i === 0 ? 0.1 : -0.1);
        const pillow = makeBox(pW, 0.36, 1.25, pillowMat, px, frameH + mattH + 0.18, -d / 2 + hbD + 0.82);
        pillow.rotation.x = 0.14;
        group.add(pillow);
      }
      break;
    }

    case 'wardrobe_3d': {
      // Main carcass
      group.add(makeBox(w, h, d, mainMat, 0, h / 2, 0));
      // 3 distinct doors with subtle hairline gaps and handles
      const gapMat = new THREE.MeshStandardMaterial({ color: '#c4c0b8', roughness: 0.7 });
      const doorW = (w - 0.16) / 3;
      for (let i = 0; i < 3; i++) {
        const dx = -w / 2 + 0.08 + doorW / 2 + i * doorW;
        group.add(makeBox(doorW - 0.04, h - 0.22, 0.06, mainMat, dx, h / 2 + 0.04, d / 2 + 0.02));
        // Subtle vertical seam
        if (i < 2) {
          group.add(makeBox(0.025, h - 0.22, 0.065, gapMat, dx + doorW / 2, h / 2 + 0.04, d / 2 + 0.02));
        }
        // Minimal metal handle
        const hx = i === 0 ? dx + doorW * 0.34 : i === 1 ? dx - doorW * 0.34 : dx - doorW * 0.34;
        group.add(makeBox(0.045, 0.55, 0.08, metalMat, hx, h * 0.52, d / 2 + 0.07, false, false));
      }
      // Toe kick
      group.add(makeBox(w - 0.06, 0.2, d - 0.14, gapMat, 0, 0.1, -0.02));
      break;
    }

    case 'chest_drawers': {
      group.add(makeBox(w, h, d, mainMat, 0, h / 2, 0));
      const rows = 3;
      const drH = (h - 0.28) / rows;
      for (let r = 0; r < rows; r++) {
        const ry = 0.22 + drH * (r + 0.5);
        group.add(makeBox(w - 0.12, drH - 0.05, 0.05, mainMat, 0, ry, d / 2 + 0.025));
        group.add(makeBox(0.45, 0.05, 0.07, metalMat, 0, ry + 0.04, d / 2 + 0.06, false, false));
      }
      break;
    }

    case 'coffee_table': {
      // Designer oval dual-tier tea table with brushed-brass rim, tapered splayed legs & subtle decor
      const topH = 0.13;
      const topY = h - topH / 2;
      const brassMat = new THREE.MeshStandardMaterial({
        color: '#C5A059',
        roughness: 0.3,
        metalness: 0.78
      });
      const darkWoodLegMat = new THREE.MeshStandardMaterial({
        color: '#3A2C22',
        roughness: 0.55
      });

      // Oval main tabletop
      const topGeo = new THREE.CylinderGeometry(1, 1, topH, 40);
      const topMesh = new THREE.Mesh(topGeo, mainMat);
      topMesh.scale.set(w / 2, 1, d / 2);
      topMesh.position.set(0, topY, 0);
      topMesh.castShadow = true;
      topMesh.receiveShadow = true;
      group.add(topMesh);

      // Sleek brushed-brass perimeter trim band
      const rimGeo = new THREE.CylinderGeometry(1.008, 1.008, 0.045, 40, 1, true);
      const rimMesh = new THREE.Mesh(rimGeo, brassMat);
      rimMesh.scale.set(w / 2, 1, d / 2);
      rimMesh.position.set(0, topY - topH * 0.18, 0);
      group.add(rimMesh);

      // Lower floating oval shelf
      const shelfGeo = new THREE.CylinderGeometry(1, 1, 0.07, 36);
      const shelfMesh = new THREE.Mesh(shelfGeo, mainMat);
      shelfMesh.scale.set(w * 0.36, 1, d * 0.34);
      shelfMesh.position.set(0, h * 0.32, 0);
      shelfMesh.castShadow = true;
      shelfMesh.receiveShadow = true;
      group.add(shelfMesh);

      // 4 tapered splayed mid-century legs with brass foot caps
      const legLen = h - topH + 0.04;
      [
        [-1, -1],
        [1, -1],
        [-1, 1],
        [1, 1]
      ].forEach(([sx, sz]) => {
        const legGeo = new THREE.CylinderGeometry(0.055, 0.036, legLen, 14);
        const leg = new THREE.Mesh(legGeo, darkWoodLegMat);
        leg.position.set(sx * (w * 0.31), legLen / 2, sz * (d * 0.27));
        leg.rotation.z = sx * -0.1;
        leg.rotation.x = sz * 0.1;
        leg.castShadow = true;
        group.add(leg);

        const capGeo = new THREE.CylinderGeometry(0.042, 0.036, 0.16, 14);
        const cap = new THREE.Mesh(capGeo, brassMat);
        cap.position.set(sx * (w * 0.34), 0.08, sz * (d * 0.3));
        cap.rotation.z = sx * -0.1;
        cap.rotation.x = sz * 0.1;
        group.add(cap);
      });

      // Subtle designer tabletop styling: ceramic tea cup + saucer + 2 stacked art books
      const book1Mat = new THREE.MeshStandardMaterial({ color: '#EAE5DC', roughness: 0.75 });
      const book2Mat = new THREE.MeshStandardMaterial({ color: '#4E5B52', roughness: 0.75 });
      group.add(makeBox(0.72, 0.06, 0.52, book1Mat, -w * 0.18, h + 0.03, 0.06));
      group.add(makeBox(0.6, 0.05, 0.44, book2Mat, -w * 0.16, h + 0.085, 0.04));

      const ceramicMat = new THREE.MeshStandardMaterial({ color: '#F7F5F0', roughness: 0.25 });
      const tray = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.03, 24), brassMat);
      tray.position.set(w * 0.18, h + 0.015, -0.05);
      group.add(tray);

      const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.075, 0.14, 18), ceramicMat);
      cup.position.set(w * 0.18, h + 0.095, -0.05);
      cup.castShadow = true;
      group.add(cup);
      break;
    }

    case 'nightstand': {
      const legH = 0.42;
      const bodyH = h - legH;
      addLegs(w / 2 - 0.16, d / 2 - 0.16, legH, 0.09);
      group.add(makeBox(w, bodyH, d, mainMat, 0, legH + bodyH / 2, 0));
      group.add(makeBox(w - 0.12, bodyH * 0.42, 0.05, mainMat, 0, legH + bodyH * 0.68, d / 2 + 0.025));
      group.add(makeBox(0.28, 0.04, 0.06, metalMat, 0, legH + bodyH * 0.68, d / 2 + 0.06, false, false));
      break;
    }

    case 'dining_table': {
      const topH = 0.18;
      const legH = h - topH;
      group.add(makeBox(w, topH, d, mainMat, 0, h - topH / 2, 0));
      // Subtle apron frame underneath tabletop
      const apronMat = new THREE.MeshStandardMaterial({
        color: new THREE.Color(colorHex).multiplyScalar(0.84),
        roughness: 0.55
      });
      group.add(makeBox(w - 0.5, 0.2, d - 0.5, apronMat, 0, h - topH - 0.1, 0));
      addLegs(w / 2 - 0.28, d / 2 - 0.28, legH, 0.17);
      break;
    }

    case 'tv_unit': {
      // Sleek flush Wall-Mounted 55" Smart TV (elevated via mountHeightFt)
      const bezelMat = new THREE.MeshStandardMaterial({
        color: colorHex,
        roughness: 0.3,
        metalness: 0.38
      });
      const bracketMat = new THREE.MeshStandardMaterial({
        color: '#23262B',
        roughness: 0.55,
        metalness: 0.7
      });
      // Slim rear wall-mount bracket flush against back wall
      group.add(makeBox(w * 0.45, h * 0.36, 0.12, bracketMat, 0, h / 2, -d / 2 + 0.06, false, false));
      // Ultra-slim TV frame/body
      group.add(makeBox(w, h, 0.1, bezelMat, 0, h / 2, 0.02));
      // Glossy dark glass display panel
      const screenMat = new THREE.MeshStandardMaterial({
        color: '#0B111B',
        emissive: '#17253B',
        emissiveIntensity: 0.5,
        roughness: 0.06,
        metalness: 0.72
      });
      group.add(makeBox(w - 0.12, h - 0.12, 0.02, screenMat, 0, h / 2, 0.08, false, false));
      // Subtle floating power LED dot
      const ledMat = new THREE.MeshStandardMaterial({
        color: '#94A3B8',
        emissive: '#38BDF8',
        emissiveIntensity: 1.0
      });
      group.add(makeBox(0.08, 0.03, 0.02, ledMat, w * 0.38, 0.08, 0.085, false, false));
      // Compact floating wall-mounted soundbar right underneath
      group.add(makeBox(w * 0.58, 0.16, 0.16, bezelMat, 0, -0.26, 0.04));
      break;
    }

    case 'fridge': {
      // Main tall insulated body
      group.add(makeBox(w, h, d - 0.12, mainMat, 0, h / 2, -0.06));
      const splitY = h * 0.64;
      const gapMat = new THREE.MeshStandardMaterial({ color: '#24272B', roughness: 0.7 });
      // Upper freezer door & lower fridge door
      group.add(makeBox(w - 0.04, h - splitY - 0.08, 0.14, mainMat, 0, splitY + (h - splitY) / 2, d / 2 - 0.07));
      group.add(makeBox(w - 0.04, splitY - 0.1, 0.14, mainMat, 0, splitY / 2 + 0.02, d / 2 - 0.07));
      // Horizontal split gap seam
      group.add(makeBox(w, 0.06, 0.16, gapMat, 0, splitY, d / 2 - 0.07, false, false));
      // Recessed vertical handles on right edge
      group.add(makeBox(0.08, (h - splitY) * 0.55, 0.1, metalMat, -w * 0.36, splitY + (h - splitY) * 0.42, d / 2 + 0.04, false, false));
      group.add(makeBox(0.08, splitY * 0.38, 0.1, metalMat, -w * 0.36, splitY * 0.72, d / 2 + 0.04, false, false));
      // Digital LED temperature strip on upper door
      const ledMat = new THREE.MeshStandardMaterial({
        color: '#0D131D',
        emissive: '#38BDF8',
        emissiveIntensity: 0.85,
        roughness: 0.2
      });
      group.add(makeBox(0.32, 0.18, 0.03, ledMat, 0.18, splitY + (h - splitY) * 0.48, d / 2 + 0.01, false, false));
      break;
    }

    case 'ac_unit': {
      // Sleek Split Air Conditioner indoor unit (elevated near ceiling via mountHeightFt)
      const bodyMat = new THREE.MeshStandardMaterial({
        color: colorHex,
        roughness: 0.28,
        metalness: 0.08
      });
      const darkVentMat = new THREE.MeshStandardMaterial({ color: '#1F2328', roughness: 0.65 });
      const glowMat = new THREE.MeshStandardMaterial({
        color: '#10B981',
        emissive: '#34D399',
        emissiveIntensity: 1.2
      });
      // Main curved-front housing
      group.add(makeBox(w, h, d, bodyMat, 0, h / 2, 0));
      // Front crisp bevel trim line
      group.add(makeBox(w - 0.08, 0.035, 0.03, metalMat, 0, h * 0.58, d / 2 + 0.015, false, false));
      // Bottom air louver vent slot + angled flap
      group.add(makeBox(w - 0.18, 0.18, 0.12, darkVentMat, 0, 0.14, d / 2 - 0.02, false, false));
      const flap = makeBox(w - 0.2, 0.04, 0.18, bodyMat, 0, 0.1, d / 2 + 0.06, false, false);
      flap.rotation.x = 0.45;
      group.add(flap);
      // Small glowing temp indicator
      group.add(makeBox(0.24, 0.09, 0.02, darkVentMat, w * 0.34, h * 0.56, d / 2 + 0.016, false, false));
      group.add(makeBox(0.06, 0.06, 0.02, glowMat, w * 0.38, h * 0.56, d / 2 + 0.024, false, false));
      break;
    }

    case 'rug': {
      const rug = makeBox(w, h, d, mainMat, 0, h / 2, 0, false, true);
      group.add(rug);
      // Subtle border frame weave
      const borderMat = new THREE.MeshStandardMaterial({
        color: new THREE.Color(colorHex).multiplyScalar(0.84),
        roughness: 0.98
      });
      group.add(makeBox(w, h + 0.005, 0.2, borderMat, 0, h / 2, -d / 2 + 0.1, false, true));
      group.add(makeBox(w, h + 0.005, 0.2, borderMat, 0, h / 2, d / 2 - 0.1, false, true));
      break;
    }
  }

  return group;
}

/**
 * Builds crisp 3D Windows & Doors mounted flush on the inner face of a wall.
 * Origin sits at wall-inner-surface center-bottom of opening.
 */
export function createOpeningMesh(opening: RoomOpening): THREE.Group {
  const group = new THREE.Group();
  const { widthFt: w, heightFt: h, type, style, frameColor } = opening;

  const frameMat = new THREE.MeshStandardMaterial({
    color: frameColor || '#EAEAEA',
    roughness: 0.45,
    metalness: 0.15
  });
  const glassMat = new THREE.MeshStandardMaterial({
    color: '#D5E5F5',
    emissive: '#BDD6F0',
    emissiveIntensity: 0.28,
    roughness: 0.08,
    metalness: 0.25,
    transparent: true,
    opacity: 0.88
  });
  const handleMat = new THREE.MeshStandardMaterial({
    color: '#4B4E54',
    roughness: 0.3,
    metalness: 0.85
  });

  const frameT = 0.16;
  const frameD = 0.22;

  // Outer perimeter frame
  group.add(makeBox(w, frameT, frameD, frameMat, 0, h - frameT / 2, 0.04, false, true)); // top
  if (type === 'window') {
    group.add(makeBox(w, frameT, frameD + 0.06, frameMat, 0, frameT / 2, 0.06, false, true)); // sill
  }
  group.add(makeBox(frameT, h, frameD, frameMat, -w / 2 + frameT / 2, h / 2, 0.04, false, true)); // left
  group.add(makeBox(frameT, h, frameD, frameMat, w / 2 - frameT / 2, h / 2, 0.04, false, true)); // right

  if (type === 'window') {
    const innerW = w - frameT * 2;
    const innerH = h - frameT * 2;
    // Sky-lit glass pane
    const glass = makeBox(innerW, innerH, 0.05, glassMat, 0, h / 2, 0.01, false, false);
    group.add(glass);

    // Center mullion
    if (style === 'sliding' || style === 'casement') {
      group.add(makeBox(0.11, innerH, 0.14, frameMat, 0, h / 2, 0.05, false, false));
      // Small lock handle
      group.add(makeBox(0.05, 0.28, 0.08, handleMat, w / 2 - frameT - 0.16, h / 2, 0.11, false, false));
    } else if (style === 'panoramic') {
      // Grid mullions
      group.add(makeBox(0.08, innerH, 0.12, frameMat, -innerW / 6, h / 2, 0.05, false, false));
      group.add(makeBox(0.08, innerH, 0.12, frameMat, innerW / 6, h / 2, 0.05, false, false));
      group.add(makeBox(innerW, 0.08, 0.12, frameMat, 0, h * 0.62, 0.05, false, false));
    }
  } else {
    // Doors
    const innerW = w - frameT * 2;
    const innerH = h - frameT;

    if (style === 'balcony_glass') {
      group.add(makeBox(innerW, innerH, 0.06, glassMat, 0, innerH / 2, 0.02, false, false));
      group.add(makeBox(0.12, innerH, 0.16, frameMat, 0, innerH / 2, 0.05, false, false));
      group.add(makeBox(0.06, 0.72, 0.12, handleMat, 0.22, 3.3, 0.11, false, false));
    } else if (style === 'double') {
      const leafW = innerW / 2 - 0.02;
      group.add(makeBox(leafW, innerH, 0.12, frameMat, -leafW / 2 - 0.01, innerH / 2, 0.03, false, true));
      group.add(makeBox(leafW, innerH, 0.12, frameMat, leafW / 2 + 0.01, innerH / 2, 0.03, false, true));
      // Handles
      group.add(makeBox(0.24, 0.06, 0.14, handleMat, -0.22, 3.2, 0.12, false, false));
      group.add(makeBox(0.24, 0.06, 0.14, handleMat, 0.22, 3.2, 0.12, false, false));
    } else {
      // Flush / Panel door
      const leafMat = new THREE.MeshStandardMaterial({
        color: '#F3F2EE',
        roughness: 0.42
      });
      group.add(makeBox(innerW, innerH, 0.12, leafMat, 0, innerH / 2, 0.03, false, true));

      if (style === 'panel') {
        const trimMat = new THREE.MeshStandardMaterial({ color: '#DCDAD3', roughness: 0.55 });
        group.add(makeBox(innerW * 0.68, innerH * 0.34, 0.04, trimMat, 0, innerH * 0.7, 0.1, false, false));
        group.add(makeBox(innerW * 0.68, innerH * 0.32, 0.04, trimMat, 0, innerH * 0.28, 0.1, false, false));
      }

      // Lever handle + hinges
      group.add(makeBox(0.32, 0.06, 0.15, handleMat, innerW / 2 - 0.34, 3.25, 0.12, false, false));
      group.add(makeBox(0.05, 0.24, 0.08, handleMat, -innerW / 2 + 0.02, 1.5, 0.09, false, false));
      group.add(makeBox(0.05, 0.24, 0.08, handleMat, -innerW / 2 + 0.02, 5.5, 0.09, false, false));
    }
  }

  return group;
}

/**
 * Exports a Three.js object (single furniture AR model OR entire room scene)
 * to a standard binary `.glb` file for WebAR / Quick Look / Scene Viewer / Blender.
 */
export function exportObjectToGlb(object: THREE.Object3D, filename: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const exporter = new GLTFExporter();
    exporter.parse(
      object,
      (result) => {
        if (result instanceof ArrayBuffer) {
          const blob = new Blob([result], { type: 'model/gltf-binary' });
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = filename.endsWith('.glb') ? filename : `${filename}.glb`;
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
          setTimeout(() => URL.revokeObjectURL(url), 1000);
          resolve();
        } else {
          reject(new Error('Expected binary GLB output'));
        }
      },
      (err) => reject(err),
      { binary: true }
    );
  });
}
