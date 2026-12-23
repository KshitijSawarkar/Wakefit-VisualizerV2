'use client';

import React, {
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
  forwardRef
} from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import {
  CameraViewMode,
  PlacedFurniture3D,
  Room3DConfig,
  WallId
} from '@/lib/room3d/types';
import {
  createFloorTextures,
  createPlasterWallTexture
} from '@/lib/room3d/textures';
import {
  createFurnitureMesh,
  createOpeningMesh,
  exportObjectToGlb
} from '@/lib/room3d/furnitureModels';

export interface Room3DCanvasHandle {
  zoomIn: () => void;
  zoomOut: () => void;
  resetView: () => void;
  captureSnapshot: () => string;
  exportRoomGlb: () => Promise<void>;
  exportSelectedGlb: () => Promise<void>;
  importGlbFile: (file: File) => Promise<void>;
}

interface Room3DCanvasProps {
  config: Room3DConfig;
  viewMode: CameraViewMode;
  placedItems: PlacedFurniture3D[];
  selectedInstanceId: string | null;
  selectedOpeningId?: string | null;
  showDimensions: boolean;
  onSelectInstance: (id: string | null) => void;
  onMoveInstance: (id: string, xFt: number, zFt: number) => void;
  onSelectOpening?: (id: string | null) => void;
  onMoveOpening?: (id: string, offsetFt: number, sillHeightFt?: number) => void;
  onImportNotice?: (msg: string) => void;
}

interface DimLabel {
  id: string;
  text: string;
  x: number;
  y: number;
  visible: boolean;
  accent?: boolean;
}

const WALL_THICKNESS = 0.35;

export const Room3DCanvas = forwardRef<Room3DCanvasHandle, Room3DCanvasProps>(
  function Room3DCanvas(
    {
      config,
      viewMode,
      placedItems,
      selectedInstanceId,
      selectedOpeningId = null,
      showDimensions,
      onSelectInstance,
      onMoveInstance,
      onSelectOpening,
      onMoveOpening,
      onImportNotice
    },
    ref
  ) {
    const containerRef = useRef<HTMLDivElement>(null);
    const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
    const sceneRef = useRef<THREE.Scene | null>(null);
    const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
    const controlsRef = useRef<OrbitControls | null>(null);
    const roomGroupRef = useRef<THREE.Group | null>(null);
    const furnitureGroupRef = useRef<THREE.Group | null>(null);
    const ceilingRef = useRef<THREE.Group | null>(null);
    const wallGroupsRef = useRef<Record<WallId, THREE.Group | null>>({
      north: null,
      east: null,
      south: null,
      west: null
    });
    const highlightHelperRef = useRef<THREE.BoxHelper | null>(null);
    const openingHelperRef = useRef<THREE.BoxHelper | null>(null);
    const openingMeshesRef = useRef<Map<string, THREE.Group>>(new Map());
    const floorPlaneRef = useRef<THREE.Plane>(new THREE.Plane(new THREE.Vector3(0, 1, 0), 0));
    const importedModelsRef = useRef<Map<string, THREE.Object3D>>(new Map());
    const viewModeRef = useRef<CameraViewMode>(viewMode);
    const configRef = useRef<Room3DConfig>(config);
    const showDimensionsRef = useRef<boolean>(showDimensions);
    const selectedIdRef = useRef<string | null>(selectedInstanceId);
    const selectedOpeningIdRef = useRef<string | null>(selectedOpeningId);
    const placedItemsRef = useRef<PlacedFurniture3D[]>(placedItems);
    const onSelectOpeningRef = useRef(onSelectOpening);
    const onMoveOpeningRef = useRef(onMoveOpening);

    const [dimLabels, setDimLabels] = useState<DimLabel[]>([]);

    viewModeRef.current = viewMode;
    configRef.current = config;
    showDimensionsRef.current = showDimensions;
    selectedIdRef.current = selectedInstanceId;
    selectedOpeningIdRef.current = selectedOpeningId;
    placedItemsRef.current = placedItems;
    onSelectOpeningRef.current = onSelectOpening;
    onMoveOpeningRef.current = onMoveOpening;

    // Helper: position camera smoothly for each IKEA view preset
    const applyCameraPreset = (mode: CameraViewMode, cfg: Room3DConfig) => {
      const cam = cameraRef.current;
      const ctrl = controlsRef.current;
      if (!cam || !ctrl) return;

      const maxDim = Math.max(cfg.widthFt, cfg.depthFt);
      const h = cfg.heightFt;

      if (mode === 'dollhouse') {
        cam.position.set(maxDim * 1.18, maxDim * 1.02, maxDim * 1.24);
        ctrl.target.set(0, h * 0.28, 0);
      } else if (mode === 'top') {
        cam.position.set(0, maxDim * 1.75, 0.01);
        ctrl.target.set(0, 0, 0);
      } else if (mode === 'inside') {
        cam.position.set(0, Math.min(h * 0.46, 4.6), cfg.depthFt * 0.44);
        ctrl.target.set(0, h * 0.44, -cfg.depthFt * 0.45);
      } else if (mode === 'wall_north') {
        const aspect = cam.aspect || 1.6;
        const vFovRad = THREE.MathUtils.degToRad(cam.fov || 42);
        const hFovRad = 2 * Math.atan(Math.tan(vFovRad / 2) * aspect);
        const frontDistW = (cfg.widthFt / 2 + 0.1) / Math.tan(hFovRad / 2);
        const frontDistH = (h / 2 + 0.1) / Math.tan(vFovRad / 2);
        const margin = Math.max(frontDistW, frontDistH) * 1.04;
        cam.position.set(0, h * 0.44, cfg.depthFt / 2 + margin);
        ctrl.target.set(0, h * 0.5, 0);
      } else if (mode === 'wall_south') {
        cam.position.set(0, h * 0.46, -cfg.depthFt * 1.35);
        ctrl.target.set(0, h * 0.48, 0);
      } else if (mode === 'wall_east') {
        cam.position.set(-cfg.widthFt * 1.35, h * 0.46, 0);
        ctrl.target.set(0, h * 0.48, 0);
      } else if (mode === 'wall_west') {
        cam.position.set(cfg.widthFt * 1.35, h * 0.46, 0);
        ctrl.target.set(0, h * 0.48, 0);
      }
      ctrl.update();
    };

    // Expose imperative methods
    useImperativeHandle(ref, () => ({
      zoomIn: () => {
        const cam = cameraRef.current;
        const ctrl = controlsRef.current;
        if (!cam || !ctrl) return;
        const dir = new THREE.Vector3().subVectors(cam.position, ctrl.target);
        dir.multiplyScalar(0.82);
        if (dir.length() > 3.5) {
          cam.position.copy(ctrl.target).add(dir);
          ctrl.update();
        }
      },
      zoomOut: () => {
        const cam = cameraRef.current;
        const ctrl = controlsRef.current;
        if (!cam || !ctrl) return;
        const dir = new THREE.Vector3().subVectors(cam.position, ctrl.target);
        dir.multiplyScalar(1.22);
        if (dir.length() < 60) {
          cam.position.copy(ctrl.target).add(dir);
          ctrl.update();
        }
      },
      resetView: () => applyCameraPreset(viewModeRef.current, configRef.current),
      captureSnapshot: () => {
        const renderer = rendererRef.current;
        const scene = sceneRef.current;
        const cam = cameraRef.current;
        const ctrl = controlsRef.current;
        const walls = wallGroupsRef.current;
        const ceil = ceilingRef.current;
        const helper = highlightHelperRef.current;
        if (!renderer || !scene || !cam || !ctrl) return '';

        const cfg = configRef.current;
        const { widthFt: w, depthFt: d, heightFt: h } = cfg;

        // Save current interactive viewport state
        const prevPos = cam.position.clone();
        const prevTarget = ctrl.target.clone();
        const prevFov = cam.fov;
        const prevAspect = cam.aspect;
        const prevSize = new THREE.Vector2();
        renderer.getSize(prevSize);
        const prevPixelRatio = renderer.getPixelRatio();
        const prevBg = scene.background;
        const prevHelperVis = helper ? helper.visible : false;
        const prevNorth = walls.north?.visible ?? true;
        const prevSouth = walls.south?.visible ?? true;
        const prevEast = walls.east?.visible ?? true;
        const prevWest = walls.west?.visible ?? true;
        const prevCeil = ceil?.visible ?? true;

        // Exact edge-to-edge 3-side room capture (LEFT/west + CENTER/north + RIGHT/east + floor + ceiling)
        // matching the 16:10 preview container with zero wasted outer margin and every object inside visible.
        const outW = 1280;
        const outH = 800;
        const aspect = outW / outH;
        const vFovDeg = 50;
        const vFovRad = THREE.MathUtils.degToRad(vFovDeg);
        const hFovRad = 2 * Math.atan(Math.tan(vFovRad / 2) * aspect);

        // Position straight in front of the open room so the front-most left/right corners and floor/ceiling
        // align cleanly to the frame edges (covering 100% of all 3 walls and everything inside).
        const frontDistW = (w / 2 + 0.1) / Math.tan(hFovRad / 2);
        const frontDistH = (h / 2 + 0.1) / Math.tan(vFovRad / 2);
        const frontMargin = Math.max(frontDistW, frontDistH) * 1.02;

        const camZ = d / 2 + frontMargin;
        const camY = h * 0.48;

        // Show all 3 room sides (Left = west, Center = north, Right = east) + floor + ceiling
        if (walls.north) walls.north.visible = true;
        if (walls.west) walls.west.visible = true;
        if (walls.east) walls.east.visible = true;
        if (walls.south) walls.south.visible = false;
        if (ceil) ceil.visible = true;
        if (helper) helper.visible = false;
        scene.background = new THREE.Color('#F4F4F2');

        renderer.setPixelRatio(1);
        renderer.setSize(outW, outH, false);
        cam.aspect = aspect;
        cam.fov = vFovDeg;
        cam.position.set(0, camY, camZ);
        cam.lookAt(0, h * 0.47, 0);
        cam.updateProjectionMatrix();

        renderer.render(scene, cam);
        const url = renderer.domElement.toDataURL('image/jpeg', 0.92);

        // Restore user's exact interactive camera, background & cutaway state
        renderer.setPixelRatio(prevPixelRatio);
        renderer.setSize(prevSize.x, prevSize.y, false);
        scene.background = prevBg;
        cam.fov = prevFov;
        cam.aspect = prevAspect;
        cam.position.copy(prevPos);
        ctrl.target.copy(prevTarget);
        cam.updateProjectionMatrix();
        ctrl.update();

        if (walls.north) walls.north.visible = prevNorth;
        if (walls.south) walls.south.visible = prevSouth;
        if (walls.east) walls.east.visible = prevEast;
        if (walls.west) walls.west.visible = prevWest;
        if (ceil) ceil.visible = prevCeil;
        if (helper) helper.visible = prevHelperVis;

        renderer.render(scene, cam);
        return url;
      },
      exportRoomGlb: async () => {
        const exportGroup = new THREE.Group();
        exportGroup.name = configRef.current.name;
        if (roomGroupRef.current) exportGroup.add(roomGroupRef.current.clone(true));
        if (furnitureGroupRef.current) exportGroup.add(furnitureGroupRef.current.clone(true));
        await exportObjectToGlb(
          exportGroup,
          `${configRef.current.name.toLowerCase().replace(/\s+/g, '-')}-3d-room.glb`
        );
      },
      exportSelectedGlb: async () => {
        const selId = selectedIdRef.current;
        const fGroup = furnitureGroupRef.current;
        if (!selId || !fGroup) return;
        const target = fGroup.children.find((c) => c.userData?.instanceId === selId);
        if (!target) return;
        await exportObjectToGlb(
          target.clone(true),
          `${(target.name || 'wakefit-ar-model').toLowerCase().replace(/\s+/g, '-')}.glb`
        );
      },
      importGlbFile: async (file: File) => {
        const fGroup = furnitureGroupRef.current;
        if (!fGroup) return;
        const buffer = await file.arrayBuffer();
        const loader = new GLTFLoader();
        return new Promise<void>((resolve, reject) => {
          loader.parse(
            buffer,
            '',
            (gltf) => {
              const root = gltf.scene;
              const box = new THREE.Box3().setFromObject(root);
              const size = new THREE.Vector3();
              box.getSize(size);
              const maxAxis = Math.max(size.x, size.y, size.z) || 1;
              const scale = 4.5 / maxAxis;
              root.scale.setScalar(scale);

              const scaledBox = new THREE.Box3().setFromObject(root);
              const center = new THREE.Vector3();
              scaledBox.getCenter(center);
              root.position.set(-center.x, -scaledBox.min.y, -center.z);

              const wrapper = new THREE.Group();
              wrapper.name = file.name.replace(/\.(glb|gltf)$/i, '');
              const id = `ar-glb-${Date.now()}`;
              wrapper.userData = { instanceId: id, isImportedAr: true };
              wrapper.add(root);
              wrapper.traverse((node) => {
                if (node instanceof THREE.Mesh) {
                  node.castShadow = true;
                  node.receiveShadow = true;
                }
              });
              importedModelsRef.current.set(id, wrapper);
              fGroup.add(wrapper);
              onImportNotice?.(`Loaded AR model "${wrapper.name}" into your 3D room.`);
              resolve();
            },
            (err) => reject(err)
          );
        });
      }
    }));

    // Initialize WebGL Scene once
    useEffect(() => {
      const container = containerRef.current;
      if (!container) return;

      const scene = new THREE.Scene();
      scene.background = new THREE.Color('#D8D8D8');
      sceneRef.current = scene;

      const width = container.clientWidth || 800;
      const height = container.clientHeight || 540;

      const camera = new THREE.PerspectiveCamera(42, width / height, 0.2, 160);
      cameraRef.current = camera;

      const renderer = new THREE.WebGLRenderer({
        antialias: true,
        preserveDrawingBuffer: true,
        powerPreference: 'high-performance'
      });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(width, height);
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 0.96;
      container.appendChild(renderer.domElement);
      rendererRef.current = renderer;

      const controls = new OrbitControls(camera, renderer.domElement);
      controls.enableDamping = true;
      controls.dampingFactor = 0.08;
      controls.maxPolarAngle = Math.PI * 0.495;
      controls.minDistance = 3.5;
      controls.maxDistance = 55;
      controlsRef.current = controls;

      // Balanced architectural studio lighting for faithful true-to-swatch wall colors
      const hemi = new THREE.HemisphereLight('#FFFFFF', '#E5E0D8', 0.85);
      scene.add(hemi);

      const keyLight = new THREE.DirectionalLight('#FFFDF8', 0.92);
      keyLight.position.set(16, 26, 18);
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(2048, 2048);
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

      const roomGroup = new THREE.Group();
      scene.add(roomGroup);
      roomGroupRef.current = roomGroup;

      const furnitureGroup = new THREE.Group();
      scene.add(furnitureGroup);
      furnitureGroupRef.current = furnitureGroup;

      // Pointer drag raycasting for BOTH furniture AND windows/doors directly on walls
      const raycaster = new THREE.Raycaster();
      const pointer = new THREE.Vector2();
      let draggingObj: THREE.Object3D | null = null;
      let draggingOpening: THREE.Group | null = null;
      let draggingOpeningWallPlane: THREE.Plane | null = null;
      const dragOffset = new THREE.Vector3();
      let openingDragOffsetX = 0;
      let openingDragOffsetY = 0;
      let downPos = { x: 0, y: 0 };

      const getPointerNdc = (e: PointerEvent) => {
        const rect = renderer.domElement.getBoundingClientRect();
        pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      };

      const findFurnitureRoot = (obj: THREE.Object3D | null): THREE.Object3D | null => {
        let cur = obj;
        while (cur && cur.parent !== furnitureGroup) {
          cur = cur.parent;
        }
        return cur && cur.parent === furnitureGroup ? cur : null;
      };

      const findOpeningRoot = (obj: THREE.Object3D | null): THREE.Group | null => {
        let cur = obj;
        while (cur) {
          if (cur.userData?.openingId && cur instanceof THREE.Group) return cur;
          cur = cur.parent;
        }
        return null;
      };

      const onPointerDown = (e: PointerEvent) => {
        downPos = { x: e.clientX, y: e.clientY };
        getPointerNdc(e);
        raycaster.setFromCamera(pointer, camera);

        // 1. Check furniture first
        const furnHits = raycaster.intersectObjects(furnitureGroup.children, true);
        if (furnHits.length > 0) {
          const root = findFurnitureRoot(furnHits[0].object);
          if (root) {
            const instId = root.userData?.instanceId;
            onSelectOpeningRef.current?.(null);
            onSelectInstance(instId || null);
            draggingObj = root;
            const planeHit = new THREE.Vector3();
            raycaster.ray.intersectPlane(floorPlaneRef.current, planeHit);
            dragOffset.copy(root.position).sub(planeHit);
            controls.enabled = false;
            renderer.domElement.style.cursor = 'grabbing';
            return;
          }
        }

        // 2. Check windows & doors mounted on visible walls
        const visibleOpeningMeshes = Array.from(openingMeshesRef.current.values()).filter(
          (m) => m.parent?.visible !== false
        );
        const opHits = raycaster.intersectObjects(visibleOpeningMeshes, true);
        if (opHits.length > 0) {
          const opRoot = findOpeningRoot(opHits[0].object);
          if (opRoot && opRoot.parent) {
            const wg = opRoot.parent;
            const opId = opRoot.userData.openingId as string;
            onSelectInstance(null);
            onSelectOpeningRef.current?.(opId);
            draggingOpening = opRoot;

            // Construct world-space plane coinciding with wall's inner surface
            const normal = new THREE.Vector3(0, 0, 1).applyQuaternion(
              wg.getWorldQuaternion(new THREE.Quaternion())
            );
            const wallWorldPos = wg.getWorldPosition(new THREE.Vector3());
            draggingOpeningWallPlane = new THREE.Plane().setFromNormalAndCoplanarPoint(
              normal,
              wallWorldPos
            );

            const hitPt = new THREE.Vector3();
            if (raycaster.ray.intersectPlane(draggingOpeningWallPlane, hitPt)) {
              const localHit = wg.worldToLocal(hitPt.clone());
              openingDragOffsetX = opRoot.position.x - localHit.x;
              openingDragOffsetY = opRoot.position.y - localHit.y;
            }
            controls.enabled = false;
            renderer.domElement.style.cursor = 'grabbing';
          }
        }
      };

      const onPointerMove = (e: PointerEvent) => {
        if (draggingOpening && draggingOpeningWallPlane && draggingOpening.parent) {
          getPointerNdc(e);
          raycaster.setFromCamera(pointer, camera);
          const hitPt = new THREE.Vector3();
          if (raycaster.ray.intersectPlane(draggingOpeningWallPlane, hitPt)) {
            const wg = draggingOpening.parent;
            const localHit = wg.worldToLocal(hitPt.clone());
            const meta = draggingOpening.userData;
            const wallLen = meta.wallLength as number;
            const opW = meta.widthFt as number;
            const opH = meta.heightFt as number;
            const roomH = configRef.current.heightFt;

            const snappedX = Math.round((localHit.x + openingDragOffsetX) * 4) / 4;
            const clampedX = Math.max(
              -wallLen / 2 + opW / 2 + 0.3,
              Math.min(wallLen / 2 - opW / 2 - 0.3, snappedX)
            );
            draggingOpening.position.x = clampedX;

            if (meta.type === 'window') {
              const snappedY = Math.round((localHit.y + openingDragOffsetY) * 4) / 4;
              const clampedY = Math.max(0.8, Math.min(roomH - opH - 0.3, snappedY));
              draggingOpening.position.y = clampedY;
            }
            if (openingHelperRef.current) openingHelperRef.current.update();
          }
          return;
        }

        if (!draggingObj) {
          getPointerNdc(e);
          raycaster.setFromCamera(pointer, camera);
          const furnHits = raycaster.intersectObjects(furnitureGroup.children, true);
          if (furnHits.length > 0) {
            renderer.domElement.style.cursor = 'grab';
            return;
          }
          const visibleOpenings = Array.from(openingMeshesRef.current.values()).filter(
            (m) => m.parent?.visible !== false
          );
          const opHits = raycaster.intersectObjects(visibleOpenings, true);
          renderer.domElement.style.cursor = opHits.length > 0 ? 'grab' : 'default';
          return;
        }
        getPointerNdc(e);
        raycaster.setFromCamera(pointer, camera);
        const planeHit = new THREE.Vector3();
        if (raycaster.ray.intersectPlane(floorPlaneRef.current, planeHit)) {
          const cfg = configRef.current;
          const nextX = planeHit.x + dragOffset.x;
          const nextZ = planeHit.z + dragOffset.z;
          // Soft 0.25 ft snap grid inside walls
          const snappedX = Math.round(nextX * 4) / 4;
          const snappedZ = Math.round(nextZ * 4) / 4;
          const boundX = Math.max(0.8, cfg.widthFt / 2 - 1.0);
          const boundZ = Math.max(0.8, cfg.depthFt / 2 - 1.0);
          const clampedX = Math.max(-boundX, Math.min(boundX, snappedX));
          const clampedZ = Math.max(-boundZ, Math.min(boundZ, snappedZ));
          draggingObj.position.x = clampedX;
          draggingObj.position.z = clampedZ;
          if (highlightHelperRef.current) highlightHelperRef.current.update();
        }
      };

      const onPointerUp = (e: PointerEvent) => {
        const dist = Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y);
        if (draggingOpening) {
          const opId = draggingOpening.userData?.openingId as string;
          const isWin = draggingOpening.userData?.type === 'window';
          onMoveOpeningRef.current?.(
            opId,
            draggingOpening.position.x,
            isWin ? draggingOpening.position.y : 0
          );
          draggingOpening = null;
          draggingOpeningWallPlane = null;
          controls.enabled = true;
          renderer.domElement.style.cursor = 'grab';
        } else if (draggingObj) {
          const instId = draggingObj.userData?.instanceId;
          if (instId && !draggingObj.userData?.isImportedAr) {
            onMoveInstance(instId, draggingObj.position.x, draggingObj.position.z);
          }
          draggingObj = null;
          controls.enabled = true;
          renderer.domElement.style.cursor = 'grab';
        } else if (dist < 5) {
          getPointerNdc(e);
          raycaster.setFromCamera(pointer, camera);
          const hits = raycaster.intersectObjects(furnitureGroup.children, true);
          const visibleOpenings = Array.from(openingMeshesRef.current.values()).filter(
            (m) => m.parent?.visible !== false
          );
          const opHits = raycaster.intersectObjects(visibleOpenings, true);
          if (hits.length === 0 && opHits.length === 0) {
            onSelectInstance(null);
            onSelectOpeningRef.current?.(null);
          }
        }
      };

      renderer.domElement.addEventListener('pointerdown', onPointerDown);
      window.addEventListener('pointermove', onPointerMove);
      window.addEventListener('pointerup', onPointerUp);

      const handleResize = () => {
        if (!container) return;
        const w = container.clientWidth || 800;
        const h = container.clientHeight || 540;
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      };
      const ro = new ResizeObserver(handleResize);
      ro.observe(container);

      // Animation loop with IKEA Kreativ smart dollhouse cutaway & projected 3D dimensions
      let rafId = 0;
      let lastLabelTick = 0;

      const project = (pos: THREE.Vector3, w: number, h: number) => {
        const v = pos.clone().project(camera);
        return {
          x: (v.x * 0.5 + 0.5) * w,
          y: (-v.y * 0.5 + 0.5) * h,
          visible: v.z > -1 && v.z < 1
        };
      };

      const animate = (now: number) => {
        rafId = requestAnimationFrame(animate);
        controls.update();

        // Smart wall auto-cutaway based on camera position
        const mode = viewModeRef.current;
        const walls = wallGroupsRef.current;
        const ceil = ceilingRef.current;

        if (mode === 'inside') {
          if (walls.north) walls.north.visible = true;
          if (walls.south) walls.south.visible = true;
          if (walls.east) walls.east.visible = true;
          if (walls.west) walls.west.visible = true;
          if (ceil) ceil.visible = true;
        } else if (mode === 'top') {
          if (walls.north) walls.north.visible = true;
          if (walls.south) walls.south.visible = true;
          if (walls.east) walls.east.visible = true;
          if (walls.west) walls.west.visible = true;
          if (ceil) ceil.visible = false;
        } else {
          // Smart 3-wall visibility when facing any side head-on (shows Left + Center + Right!),
          // and 2-wall cutaway only when orbiting from a diagonal corner.
          const cfgNow = configRef.current;
          const nearFront = Math.abs(camera.position.x) < cfgNow.widthFt * 0.48 && camera.position.z > cfgNow.depthFt * 0.2;
          const nearBack = Math.abs(camera.position.x) < cfgNow.widthFt * 0.48 && camera.position.z < -cfgNow.depthFt * 0.2;
          const nearLeft = Math.abs(camera.position.z) < cfgNow.depthFt * 0.48 && camera.position.x < -cfgNow.widthFt * 0.2;
          const nearRight = Math.abs(camera.position.z) < cfgNow.depthFt * 0.48 && camera.position.x > cfgNow.widthFt * 0.2;

          if (mode === 'wall_north' || nearFront) {
            if (walls.north) walls.north.visible = true;
            if (walls.west) walls.west.visible = true;
            if (walls.east) walls.east.visible = true;
            if (walls.south) walls.south.visible = false;
            if (ceil) ceil.visible = true;
          } else if (mode === 'wall_south' || nearBack) {
            if (walls.south) walls.south.visible = true;
            if (walls.west) walls.west.visible = true;
            if (walls.east) walls.east.visible = true;
            if (walls.north) walls.north.visible = false;
            if (ceil) ceil.visible = true;
          } else if (mode === 'wall_east' || nearLeft) {
            if (walls.east) walls.east.visible = true;
            if (walls.north) walls.north.visible = true;
            if (walls.south) walls.south.visible = true;
            if (walls.west) walls.west.visible = false;
            if (ceil) ceil.visible = true;
          } else if (mode === 'wall_west' || nearRight) {
            if (walls.west) walls.west.visible = true;
            if (walls.north) walls.north.visible = true;
            if (walls.south) walls.south.visible = true;
            if (walls.east) walls.east.visible = false;
            if (ceil) ceil.visible = true;
          } else {
            // Diagonal dollhouse corner orbit: classic unobstructed 2-wall cutaway
            if (ceil) ceil.visible = false;
            if (walls.south) walls.south.visible = camera.position.z < 0;
            if (walls.north) walls.north.visible = camera.position.z >= 0;
            if (walls.east) walls.east.visible = camera.position.x < 0;
            if (walls.west) walls.west.visible = camera.position.x >= 0;
          }
        }

        if (highlightHelperRef.current) highlightHelperRef.current.update();
        if (openingHelperRef.current) openingHelperRef.current.update();

        renderer.render(scene, camera);

        // Throttled 2D projection of 3D wall/furniture dimension labels
        if (showDimensionsRef.current && now - lastLabelTick > 80) {
          lastLabelTick = now;
          const cfg = configRef.current;
          const w = container.clientWidth || 800;
          const h = container.clientHeight || 540;
          const nextLabels: DimLabel[] = [];

          const pNorth = project(new THREE.Vector3(0, 0.3, -cfg.depthFt / 2 - 0.5), w, h);
          nextLabels.push({
            id: 'dim-w',
            text: `${cfg.widthFt.toFixed(cfg.widthFt % 1 ? 1 : 0)} ft`,
            ...pNorth
          });

          const pWest = project(new THREE.Vector3(-cfg.widthFt / 2 - 0.6, 0.3, 0), w, h);
          nextLabels.push({
            id: 'dim-d',
            text: `${cfg.depthFt.toFixed(cfg.depthFt % 1 ? 1 : 0)} ft`,
            ...pWest
          });

          const pHeight = project(
            new THREE.Vector3(-cfg.widthFt / 2 - 0.5, cfg.heightFt / 2, -cfg.depthFt / 2),
            w,
            h
          );
          nextLabels.push({
            id: 'dim-h',
            text: `H ${cfg.heightFt.toFixed(1)} ft`,
            ...pHeight
          });

          const sel = placedItemsRef.current.find((i) => i.instanceId === selectedIdRef.current);
          if (sel) {
            const pSel = project(
              new THREE.Vector3(sel.xFt, (sel.mountHeightFt || 0) + sel.heightFt + 0.65, sel.zFt),
              w,
              h
            );
            nextLabels.push({
              id: 'dim-sel',
              text: `${sel.name} · ${sel.widthFt.toFixed(1)}×${sel.depthFt.toFixed(1)} ft`,
              accent: true,
              ...pSel
            });
          }

          setDimLabels(nextLabels);
        }
      };

      rafId = requestAnimationFrame(animate);

      return () => {
        cancelAnimationFrame(rafId);
        ro.disconnect();
        renderer.domElement.removeEventListener('pointerdown', onPointerDown);
        window.removeEventListener('pointermove', onPointerMove);
        window.removeEventListener('pointerup', onPointerUp);
        controls.dispose();
        renderer.dispose();
        if (renderer.domElement.parentNode === container) {
          container.removeChild(renderer.domElement);
        }
      };
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    // Rebuild 3D Room shell (walls, floor, baseboards, ceiling, windows & doors) when config changes
    useEffect(() => {
      const roomGroup = roomGroupRef.current;
      if (!roomGroup) return;

      while (roomGroup.children.length > 0) {
        roomGroup.remove(roomGroup.children[0]);
      }
      openingMeshesRef.current.clear();

      const { widthFt: w, depthFt: d, heightFt: h, wallColors, floorMaterial, floorTint, openings } = config;

      // Floor with crisp procedural PBR texture
      const { map: floorMap, bumpMap: floorBump } = createFloorTextures(
        floorMaterial,
        floorTint,
        Math.max(2, Math.round(w / 4.2)),
        Math.max(2, Math.round(d / 4.2))
      );
      const floorGeo = new THREE.PlaneGeometry(w, d);
      const floorMat = new THREE.MeshStandardMaterial({
        map: floorMap,
        bumpMap: floorBump,
        bumpScale: floorMaterial === 'marble' ? 0.01 : 0.04,
        roughness: floorMaterial === 'marble' ? 0.28 : 0.72,
        metalness: floorMaterial === 'marble' ? 0.08 : 0.03
      });
      const floorMesh = new THREE.Mesh(floorGeo, floorMat);
      floorMesh.rotation.x = -Math.PI / 2;
      floorMesh.receiveShadow = true;
      roomGroup.add(floorMesh);

      // Subtle white architectural base slab under floor (dollhouse rim!)
      const slabGeo = new THREE.BoxGeometry(w + WALL_THICKNESS * 2, 0.24, d + WALL_THICKNESS * 2);
      const slabMat = new THREE.MeshStandardMaterial({ color: '#FFFFFF', roughness: 0.55 });
      const slab = new THREE.Mesh(slabGeo, slabMat);
      slab.position.set(0, -0.13, 0);
      slab.receiveShadow = true;
      roomGroup.add(slab);

      const trimMat = new THREE.MeshStandardMaterial({ color: '#FFFFFF', roughness: 0.5 });
      const baseboardMat = new THREE.MeshStandardMaterial({
        color: config.baseboardColor || '#FFFFFF',
        roughness: 0.45
      });

      const buildWall = (wallId: WallId, length: number, pos: [number, number, number], rotY: number) => {
        const wg = new THREE.Group();
        wg.position.set(pos[0], pos[1], pos[2]);
        wg.rotation.y = rotY;

        const plasterTex = createPlasterWallTexture(wallColors[wallId] || '#F4F4F2');
        const wallMat = new THREE.MeshStandardMaterial({
          map: plasterTex,
          roughness: 0.88,
          metalness: 0.01
        });

        // Main inner wall body
        const body = new THREE.Mesh(
          new THREE.BoxGeometry(length + WALL_THICKNESS * 2, h, WALL_THICKNESS),
          [trimMat, trimMat, trimMat, trimMat, wallMat, trimMat]
        );
        body.position.set(0, h / 2, -WALL_THICKNESS / 2);
        body.receiveShadow = true;
        body.castShadow = false;
        wg.add(body);

        // Crisp white skirting baseboard along inner floor seam
        const bb = new THREE.Mesh(new THREE.BoxGeometry(length, 0.34, 0.07), baseboardMat);
        bb.position.set(0, 0.17, 0.035);
        bb.receiveShadow = true;
        wg.add(bb);

        // Mount all Windows & Doors belonging to this wall
        openings
          .filter((op) => op.wall === wallId)
          .forEach((op) => {
            const clampedOffset = Math.max(
              -length / 2 + op.widthFt / 2 + 0.3,
              Math.min(length / 2 - op.widthFt / 2 - 0.3, op.offsetFt)
            );
            const opMesh = createOpeningMesh(op);
            opMesh.userData = {
              openingId: op.id,
              wallId,
              wallLength: length,
              type: op.type,
              widthFt: op.widthFt,
              heightFt: op.heightFt
            };
            opMesh.position.set(clampedOffset, op.sillHeightFt, 0.01);
            openingMeshesRef.current.set(op.id, opMesh);
            wg.add(opMesh);
          });

        wallGroupsRef.current[wallId] = wg;
        roomGroup.add(wg);
      };

      buildWall('north', w, [0, 0, -d / 2], 0);
      buildWall('south', w, [0, 0, d / 2], Math.PI);
      buildWall('west', d, [-w / 2, 0, 0], Math.PI / 2);
      buildWall('east', d, [w / 2, 0, 0], -Math.PI / 2);

      // Flat white ceiling + recessed downlights (shown in Inside eye-level mode)
      const ceilGroup = new THREE.Group();
      const ceilMat = new THREE.MeshStandardMaterial({
        color: config.ceilingColor || '#F7F5F0',
        roughness: 0.92,
        side: THREE.DoubleSide
      });
      const ceilMesh = new THREE.Mesh(new THREE.PlaneGeometry(w, d), ceilMat);
      ceilMesh.rotation.x = Math.PI / 2;
      ceilMesh.position.set(0, h, 0);
      ceilGroup.add(ceilMesh);

      const ledMat = new THREE.MeshStandardMaterial({
        color: '#FFFFFF',
        emissive: '#FFFDF5',
        emissiveIntensity: 1.4,
        roughness: 0.2
      });
      const ledPositions = [
        [-w * 0.25, -d * 0.22],
        [w * 0.25, -d * 0.22],
        [-w * 0.25, d * 0.22],
        [w * 0.25, d * 0.22]
      ];
      ledPositions.forEach(([lx, lz]) => {
        const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.05, 24), ledMat);
        disc.position.set(lx, h - 0.03, lz);
        ceilGroup.add(disc);
      });
      ceilingRef.current = ceilGroup;
      roomGroup.add(ceilGroup);
    }, [config]);

    // Sync camera preset when viewMode or room id changes
    useEffect(() => {
      applyCameraPreset(viewMode, config);
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [viewMode, config.id]);

    // Sync placed 3D furniture meshes
    useEffect(() => {
      const fGroup = furnitureGroupRef.current;
      const scene = sceneRef.current;
      if (!fGroup || !scene) return;

      // Keep imported AR GLB objects untouched
      const imported = Array.from(importedModelsRef.current.values());
      while (fGroup.children.length > 0) {
        fGroup.remove(fGroup.children[0]);
      }
      imported.forEach((m) => fGroup.add(m));

      let selectedObj: THREE.Object3D | null = null;
      placedItems.forEach((item) => {
        const mesh = createFurnitureMesh(item);
        mesh.position.set(item.xFt, item.mountHeightFt || 0, item.zFt);
        mesh.rotation.y = THREE.MathUtils.degToRad(item.rotationDeg);
        fGroup.add(mesh);
        if (item.instanceId === selectedInstanceId) {
          selectedObj = mesh;
        }
      });

      // IKEA-style yellow selection outline box
      if (highlightHelperRef.current) {
        scene.remove(highlightHelperRef.current);
        highlightHelperRef.current = null;
      }
      if (selectedObj) {
        const helper = new THREE.BoxHelper(selectedObj, 0xeab308);
        highlightHelperRef.current = helper;
        scene.add(helper);
      }
    }, [placedItems, selectedInstanceId]);

    // Highlight selected window/door with crisp blue selection box
    useEffect(() => {
      const scene = sceneRef.current;
      if (!scene) return;
      if (openingHelperRef.current) {
        scene.remove(openingHelperRef.current);
        openingHelperRef.current = null;
      }
      if (selectedOpeningId) {
        const opObj = openingMeshesRef.current.get(selectedOpeningId);
        if (opObj) {
          const helper = new THREE.BoxHelper(opObj, 0x0070f3);
          openingHelperRef.current = helper;
          scene.add(helper);
        }
      }
    }, [selectedOpeningId, config]);

    return (
      <div ref={containerRef} className="relative w-full h-full overflow-hidden select-none bg-[#d8d8d8]">
        {/* Projected 3D Dimension Labels */}
        {showDimensions &&
          dimLabels.map(
            (l) =>
              l.visible && (
                <div
                  key={l.id}
                  style={{ left: l.x, top: l.y }}
                  className={`pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 px-2 py-0.5 rounded-[4px] font-mono text-[10px] font-medium whitespace-nowrap shadow-xs border ${
                    l.accent
                      ? 'bg-[#171717] text-white border-[#171717]'
                      : 'bg-white/95 text-[#171717] border-[#ebebeb]'
                  }`}
                >
                  {l.text}
                </div>
              )
          )}
      </div>
    );
  }
);
