import React, { useEffect, useImperativeHandle, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  buildFeatureInstanceMatrices,
  buildSingleFeatureGeometry,
  CadFeature,
  OverhangReport,
  SliceLayer,
} from '../../utils/cad3dEngine';

export type CameraPreset = 'iso' | 'top' | 'front' | 'right' | 'back';

export interface CadViewportHandle {
  setCameraPreset: (preset: CameraPreset) => void;
}

interface CadViewport3DProps {
  features: CadFeature[];
  selectedId: string | null;
  onSelectFeature: (id: string) => void;
  bedX: number;
  bedY: number;
  bedZ: number;
  showSlicePreview: boolean;
  sliceLayers: SliceLayer[];
  maxVisibleLayer: number;
  showOverhangs: boolean;
  overhangReport: OverhangReport;
  showSupports: boolean;
}

const _camTargetPos = new THREE.Vector3();
const _camTargetLook = new THREE.Vector3();

function detectSoftwareGl(): boolean {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

function disposeObjectTree(root: THREE.Object3D) {
  root.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (mesh.geometry) {
      mesh.geometry.dispose();
    }
    if (mesh.material) {
      if (Array.isArray(mesh.material)) {
        mesh.material.forEach((m) => m.dispose());
      } else {
        mesh.material.dispose();
      }
    }
  });
  root.clear();
}

export const CadViewport3D = React.forwardRef<CadViewportHandle, CadViewport3DProps>(
  (
    {
      features,
      selectedId,
      onSelectFeature,
      bedX,
      bedY,
      bedZ,
      showSlicePreview,
      sliceLayers,
      maxVisibleLayer,
      showOverhangs,
      overhangReport,
      showSupports,
    },
    ref
  ) => {
    const mountRef = useRef<HTMLDivElement>(null);
    const [contextLost, setContextLost] = useState(false);

    const onSelectRef = useRef(onSelectFeature);
    onSelectRef.current = onSelectFeature;

    const engineRef = useRef<{
      scene: THREE.Scene;
      camera: THREE.PerspectiveCamera;
      controls: OrbitControls;
      modelGroup: THREE.Group;
      bedGroup: THREE.Group;
      overlayGroup: THREE.Group;
      requestRender: () => void;
      startCameraTransition: (preset: CameraPreset) => void;
      bedMax: number;
    } | null>(null);

    useImperativeHandle(ref, () => ({
      setCameraPreset: (preset: CameraPreset) => {
        engineRef.current?.startCameraTransition(preset);
      },
    }));

    // Initialize Three.js once in an isolated mount container
    useEffect(() => {
      const mount = mountRef.current;
      if (!mount) return;

      const isSoftwareGl = detectSoftwareGl();
      const width = Math.max(100, mount.clientWidth);
      const height = Math.max(100, mount.clientHeight);

      const renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.08;
      renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
      renderer.shadowMap.enabled = !isSoftwareGl;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      renderer.setSize(width, height);
      mount.innerHTML = '';
      mount.appendChild(renderer.domElement);

      const scene = new THREE.Scene();
      scene.background = new THREE.Color('#EEF2F6');
      scene.fog = new THREE.Fog('#EEF2F6', 180, 460);

      const pmrem = new THREE.PMREMGenerator(renderer);
      const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
      scene.environment = envTex;
      pmrem.dispose();

      const camera = new THREE.PerspectiveCamera(42, width / height, 0.2, 1200);
      camera.position.set(44, 34, 48);

      const controls = new OrbitControls(camera, renderer.domElement);
      controls.target.set(0, 5, 0);
      controls.enableDamping = !isSoftwareGl;
      controls.dampingFactor = 0.08;
      controls.maxPolarAngle = Math.PI * 0.495;
      controls.minDistance = 8;
      controls.maxDistance = 420;
      controls.update();

      // Studio 3-point lighting rig (warm key + cool hemisphere + crisp rim)
      const hemiLight = new THREE.HemisphereLight('#E0F2FE', '#CBD5E1', 0.9);
      scene.add(hemiLight);

      const keyLight = new THREE.DirectionalLight('#FFF7ED', 1.4);
      keyLight.position.set(45, 72, 42);
      keyLight.castShadow = !isSoftwareGl;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.near = 10;
      keyLight.shadow.camera.far = 220;
      const d = 65;
      keyLight.shadow.camera.left = -d;
      keyLight.shadow.camera.right = d;
      keyLight.shadow.camera.top = d;
      keyLight.shadow.camera.bottom = -d;
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.02;
      scene.add(keyLight);

      const rimLight = new THREE.DirectionalLight('#BAE6FD', 0.65);
      rimLight.position.set(-48, 35, -40);
      scene.add(rimLight);

      const bedGroup = new THREE.Group();
      const modelGroup = new THREE.Group();
      const overlayGroup = new THREE.Group();
      scene.add(bedGroup, modelGroup, overlayGroup);

      // Gentle grounding plane receiving shadows
      const ground = new THREE.Mesh(
        new THREE.PlaneGeometry(500, 500),
        new THREE.MeshStandardMaterial({
          color: '#E6ECF2',
          roughness: 0.95,
          metalness: 0.0,
        })
      );
      ground.rotation.x = -Math.PI / 2;
      ground.position.y = -0.15;
      ground.receiveShadow = true;
      scene.add(ground);

      let frameId = 0;
      let disposed = false;
      let renderBusy = false;
      let renderDirty = false;
      let transitionActive = false;
      let lastTime = performance.now();

      function afterDraw(cb: () => void) {
        if (disposed) return;
        const gl = renderer.getContext() as WebGL2RenderingContext;
        if (!gl || typeof gl.fenceSync !== 'function') {
          frameId = window.setTimeout(cb, 80);
          return;
        }
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          if (disposed) {
            if (sync) gl.deleteSync(sync);
            return;
          }
          const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
          if (state === gl.UNSIGNALED) {
            frameId = window.setTimeout(poll, 5);
          } else {
            if (sync) gl.deleteSync(sync);
            frameId = window.setTimeout(cb, 80);
          }
        };
        frameId = window.setTimeout(poll, 5);
      }

      function requestRender() {
        if (disposed) return;
        if (renderBusy) {
          renderDirty = true;
          return;
        }
        renderBusy = true;
        frameId = requestAnimationFrame(() => {
          if (disposed) return;
          renderDirty = false;
          const now = performance.now();
          const dt = Math.min(0.08, Math.max(0.001, (now - lastTime) / 1000));
          lastTime = now;

          if (transitionActive) {
            const k = isSoftwareGl ? 1 : 9;
            camera.position.x = THREE.MathUtils.damp(camera.position.x, _camTargetPos.x, k, dt);
            camera.position.y = THREE.MathUtils.damp(camera.position.y, _camTargetPos.y, k, dt);
            camera.position.z = THREE.MathUtils.damp(camera.position.z, _camTargetPos.z, k, dt);
            controls.target.x = THREE.MathUtils.damp(controls.target.x, _camTargetLook.x, k, dt);
            controls.target.y = THREE.MathUtils.damp(controls.target.y, _camTargetLook.y, k, dt);
            controls.target.z = THREE.MathUtils.damp(controls.target.z, _camTargetLook.z, k, dt);
            if (
              camera.position.distanceTo(_camTargetPos) < 0.15 &&
              controls.target.distanceTo(_camTargetLook) < 0.1
            ) {
              camera.position.copy(_camTargetPos);
              controls.target.copy(_camTargetLook);
              transitionActive = false;
            } else {
              renderDirty = true;
            }
          }

          controls.update();
          renderer.render(scene, camera);

          const done = () => {
            renderBusy = false;
            if (renderDirty) requestRender();
          };
          if (isSoftwareGl) afterDraw(done);
          else done();
        });
      }

      function startCameraTransition(preset: CameraPreset) {
        const span = Math.max(engineRef.current?.bedMax ?? 40, 34);
        const dist = span * 1.45;
        _camTargetLook.set(0, Math.min(12, span * 0.16), 0);
        if (preset === 'top') {
          _camTargetPos.set(0, dist * 1.25, 0.01);
        } else if (preset === 'front') {
          _camTargetPos.set(0, span * 0.28, dist);
        } else if (preset === 'right') {
          _camTargetPos.set(dist, span * 0.28, 0);
        } else if (preset === 'back') {
          _camTargetPos.set(0, span * 0.28, -dist);
        } else {
          _camTargetPos.set(dist * 0.78, dist * 0.62, dist * 0.85);
        }
        transitionActive = true;
        requestRender();
      }

      controls.addEventListener('change', requestRender);
      controls.addEventListener('start', () => {
        transitionActive = false;
      });

      // Click raycast selection
      const raycaster = new THREE.Raycaster();
      const pointer = new THREE.Vector2();
      let downPos = { x: 0, y: 0 };

      const onPointerDown = (e: PointerEvent) => {
        downPos = { x: e.clientX, y: e.clientY };
      };
      const onPointerUp = (e: PointerEvent) => {
        if (Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y) > 6) return;
        const rect = renderer.domElement.getBoundingClientRect();
        pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
        raycaster.setFromCamera(pointer, camera);
        const hits = raycaster.intersectObjects(modelGroup.children, true);
        const match = hits.find((h) => typeof h.object.userData?.featureId === 'string');
        if (match) {
          onSelectRef.current(String(match.object.userData.featureId));
        }
      };

      const onContextLost = (e: Event) => {
        e.preventDefault();
        setContextLost(true);
      };
      const onContextRestored = () => {
        setContextLost(false);
        requestRender();
      };

      renderer.domElement.addEventListener('pointerdown', onPointerDown);
      renderer.domElement.addEventListener('pointerup', onPointerUp);
      renderer.domElement.addEventListener('webglcontextlost', onContextLost);
      renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

      const resizeObserver = new ResizeObserver((entries) => {
        for (const entry of entries) {
          const w = Math.max(100, entry.contentRect.width);
          const h = Math.max(100, entry.contentRect.height);
          camera.aspect = w / h;
          camera.updateProjectionMatrix();
          renderer.setSize(w, h);
          requestRender();
        }
      });
      resizeObserver.observe(mount);

      if (!isSoftwareGl) {
        renderer.compile(scene, camera);
      }

      engineRef.current = {
        scene,
        camera,
        controls,
        modelGroup,
        bedGroup,
        overlayGroup,
        requestRender,
        startCameraTransition,
        bedMax: Math.max(bedX, bedY),
      };

      requestRender();

      return () => {
        disposed = true;
        cancelAnimationFrame(frameId);
        clearTimeout(frameId);
        resizeObserver.disconnect();
        renderer.domElement.removeEventListener('pointerdown', onPointerDown);
        renderer.domElement.removeEventListener('pointerup', onPointerUp);
        renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
        renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
        disposeObjectTree(bedGroup);
        disposeObjectTree(modelGroup);
        disposeObjectTree(overlayGroup);
        ground.geometry.dispose();
        (ground.material as THREE.Material).dispose();
        envTex.dispose();
        controls.dispose();
        renderer.dispose();
        engineRef.current = null;
      };
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    // Update build plate bed & subtle axes
    useEffect(() => {
      const eng = engineRef.current;
      if (!eng) return;
      disposeObjectTree(eng.bedGroup);
      eng.bedMax = Math.max(bedX, bedY);

      const plate = new THREE.Mesh(
        new THREE.PlaneGeometry(bedX, bedY),
        new THREE.MeshStandardMaterial({
          color: '#FFFFFF',
          roughness: 0.9,
          metalness: 0.0,
          polygonOffset: true,
          polygonOffsetFactor: 1,
          polygonOffsetUnits: 1,
        })
      );
      plate.rotation.x = -Math.PI / 2;
      plate.position.y = -0.02;
      plate.receiveShadow = true;
      eng.bedGroup.add(plate);

      const maxSpan = Math.max(bedX, bedY);
      const grid = new THREE.GridHelper(maxSpan, Math.max(4, Math.min(20, Math.round(maxSpan / 5))), '#94A3B8', '#CBD5E1');
      grid.position.y = 0.01;
      eng.bedGroup.add(grid);

      // Exact CNC bed boundary box wireframe (X x Y x Z)
      const bedWire = new THREE.LineSegments(
        new THREE.EdgesGeometry(new THREE.BoxGeometry(bedX, bedZ, bedY)),
        new THREE.LineBasicMaterial({ color: '#075985', transparent: true, opacity: 0.35 })
      );
      bedWire.position.y = bedZ / 2;
      eng.bedGroup.add(bedWire);

      // Clean X/Y/Z origin triad
      const originAxes = new THREE.AxesHelper(Math.min(18, maxSpan * 0.35));
      originAxes.position.set(-bedX / 2, 0.08, bedY / 2);
      eng.bedGroup.add(originAxes);

      eng.requestRender();
    }, [bedX, bedY, bedZ]);

    // Update 3D CAD feature meshes
    useEffect(() => {
      const eng = engineRef.current;
      if (!eng) return;
      disposeObjectTree(eng.modelGroup);

      for (const feat of features) {
        if (!feat.visible) continue;
        const isCut = feat.mode === 'cut';
        const isSelected = feat.id === selectedId;
        const baseGeo = buildSingleFeatureGeometry(feat);
        const edgeGeo = new THREE.EdgesGeometry(baseGeo, 22);
        const matrices = buildFeatureInstanceMatrices(feat);

        const bodyMat = isCut
          ? new THREE.MeshStandardMaterial({
              color: '#DC2626',
              roughness: 0.5,
              metalness: 0.05,
              transparent: true,
              opacity: isSelected ? 0.42 : 0.24,
              depthWrite: false,
            })
          : new THREE.MeshStandardMaterial({
              color: isSelected ? '#0369A1' : feat.color,
              roughness: isSelected ? 0.32 : 0.48,
              metalness: 0.14,
              transparent: showSlicePreview,
              opacity: showSlicePreview ? 0.3 : 1,
            });

        const edgeMat = new THREE.LineBasicMaterial({
          color: isSelected ? '#0F172A' : isCut ? '#991B1B' : '#1E293B',
          transparent: true,
          opacity: isSelected ? 0.9 : 0.45,
        });

        for (const mat of matrices) {
          const mesh = new THREE.Mesh(baseGeo.clone(), bodyMat.clone());
          mesh.applyMatrix4(mat);
          mesh.castShadow = !isCut && !showSlicePreview;
          mesh.receiveShadow = !isCut;
          mesh.userData = { featureId: feat.id };
          eng.modelGroup.add(mesh);

          const lines = new THREE.LineSegments(edgeGeo.clone(), edgeMat.clone());
          lines.applyMatrix4(mat);
          eng.modelGroup.add(lines);
        }

        bodyMat.dispose();
        edgeMat.dispose();
        baseGeo.dispose();
        edgeGeo.dispose();
      }

      eng.requestRender();
    }, [features, selectedId, showSlicePreview]);

    // Update slice preview, overhang highlights & simple pillar support geometry
    useEffect(() => {
      const eng = engineRef.current;
      if (!eng) return;
      disposeObjectTree(eng.overlayGroup);

      if (showSupports && overhangReport.supportPillars.length > 0) {
        const supMat = new THREE.MeshStandardMaterial({
          color: '#F59E0B',
          roughness: 0.65,
          metalness: 0.05,
          transparent: true,
          opacity: 0.72,
        });
        for (const p of overhangReport.supportPillars) {
          const h = Math.max(0.5, p.topY - 0.3);
          const geo = new THREE.CylinderGeometry(p.radius, p.radius, h, 8);
          const mesh = new THREE.Mesh(geo, supMat.clone());
          mesh.position.set(p.x, h / 2, p.z);
          eng.overlayGroup.add(mesh);
        }
        supMat.dispose();
      }

      if (showOverhangs && overhangReport.hasOverhang && overhangReport.supportPillars.length > 0) {
        const warnMat = new THREE.MeshBasicMaterial({
          color: '#EF4444',
          transparent: true,
          opacity: 0.55,
          side: THREE.DoubleSide,
        });
        for (const p of overhangReport.supportPillars) {
          const disc = new THREE.Mesh(new THREE.CircleGeometry(p.radius + 0.8, 12), warnMat.clone());
          disc.rotation.x = Math.PI / 2;
          disc.position.set(p.x, Math.max(0.6, p.topY - 0.1), p.z);
          eng.overlayGroup.add(disc);
        }
        warnMat.dispose();
      }

      if (showSlicePreview && sliceLayers.length > 0) {
        const limit = Math.max(1, Math.min(sliceLayers.length, maxVisibleLayer));
        for (let i = 0; i < limit; i++) {
          const layer = sliceLayers[i];
          const isTop = i === limit - 1;
          const color = isTop ? '#075985' : '#0EA5E9';
          const lineMat = new THREE.LineBasicMaterial({
            color,
            transparent: true,
            opacity: isTop ? 1 : 0.45,
          });
          for (const poly of layer.polylines) {
            if (poly.length < 2) continue;
            const pts = poly.map(
              (pt) => new THREE.Vector3(pt.x - bedX / 2, layer.zMm, -(pt.y - bedY / 2))
            );
            const geo = new THREE.BufferGeometry().setFromPoints(pts);
            eng.overlayGroup.add(new THREE.Line(geo, lineMat.clone()));
          }
          if (layer.supportPolylines.length > 0) {
            const supLineMat = new THREE.LineBasicMaterial({ color: '#D97706', transparent: true, opacity: isTop ? 0.95 : 0.5 });
            for (const poly of layer.supportPolylines) {
              const pts = poly.map(
                (pt) => new THREE.Vector3(pt.x - bedX / 2, layer.zMm, -(pt.y - bedY / 2))
              );
              eng.overlayGroup.add(
                new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), supLineMat.clone())
              );
            }
            supLineMat.dispose();
          }
          lineMat.dispose();
        }
      }

      eng.requestRender();
    }, [showSlicePreview, sliceLayers, maxVisibleLayer, showOverhangs, overhangReport, showSupports, bedX, bedY]);

    return (
      <div className="relative w-full h-full bg-[#EEF2F6]">
        <div ref={mountRef} className="w-full h-full touch-none" />
        {contextLost && (
          <div className="absolute inset-0 flex items-center justify-center bg-[#EEF2F6] text-slate-700 text-sm font-medium p-6 text-center">
            3D graphics paused by browser. Reload or switch back to this tab to restore the preview.
          </div>
        )}
      </div>
    );
  }
);

CadViewport3D.displayName = 'CadViewport3D';
