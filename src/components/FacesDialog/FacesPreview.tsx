import * as THREE from "three";
import React, { useEffect, useRef } from "react";

import { Chunk } from "custom_modules/GameFormat";

export type FacesPreviewProps = {
  faces?: Chunk.Faces;
  layer: number;
  side: number;
  /** Bump this to force a rebuild after an in-place face mutation. */
  version?: number;
  colors: Record<number, string>;
  className?: string;
};

const SIZE = 8;
/** Center the 0..8 voxel volume on the origin. */
const OFFSET = -SIZE / 2;

type SideDef = {
  /** Unit offset to the neighbouring voxel in this direction. */
  neighbor: [number, number, number];
  /** The opposite side index (used for internal-face culling). */
  opposite: number;
  /** The four corners of the face, in voxel-local 0/1 coordinates. */
  corners: [number, number, number][];
};

// Sides are ordered to match the Fancade face indices:
// 0:X+ 1:X- 2:Y+ 3:Y- 4:Z+ 5:Z-
const SIDES: SideDef[] = [
  {
    neighbor: [1, 0, 0],
    opposite: 1,
    corners: [
      [1, 0, 0],
      [1, 1, 0],
      [1, 1, 1],
      [1, 0, 1],
    ],
  },
  {
    neighbor: [-1, 0, 0],
    opposite: 0,
    corners: [
      [0, 0, 0],
      [0, 0, 1],
      [0, 1, 1],
      [0, 1, 0],
    ],
  },
  {
    neighbor: [0, 1, 0],
    opposite: 3,
    corners: [
      [0, 1, 0],
      [0, 1, 1],
      [1, 1, 1],
      [1, 1, 0],
    ],
  },
  {
    neighbor: [0, -1, 0],
    opposite: 2,
    corners: [
      [0, 0, 0],
      [1, 0, 0],
      [1, 0, 1],
      [0, 0, 1],
    ],
  },
  {
    neighbor: [0, 0, 1],
    opposite: 5,
    corners: [
      [0, 0, 1],
      [1, 0, 1],
      [1, 1, 1],
      [0, 1, 1],
    ],
  },
  {
    neighbor: [0, 0, -1],
    opposite: 4,
    corners: [
      [0, 0, 0],
      [0, 1, 0],
      [1, 1, 0],
      [1, 0, 0],
    ],
  },
];

// The Fancade data's X and Z axes are swapped relative to the render axes,
// so the X+ / X- face colours must be read from the Z+ / Z- data sides and
// vice-versa. Y is unchanged.
const COLOR_SIDE = [4, 5, 2, 3, 0, 1];

function buildVoxelGeometry(
  faces: Chunk.Faces,
  colors: Record<number, string>,
): THREE.BufferGeometry {
  const positions: number[] = [];
  const vertexColors: number[] = [];
  const color = new THREE.Color();

  const solid = (side: number, x: number, y: number, z: number): boolean => {
    if (x < 0 || y < 0 || z < 0 || x >= SIZE || y >= SIZE || z >= SIZE)
      return false;
    return (faces[side][x][y][z] & 0x7f) !== 0;
  };

  for (let x = 0; x < SIZE; x++) {
    for (let y = 0; y < SIZE; y++) {
      for (let z = 0; z < SIZE; z++) {
        for (let side = 0; side < 6; side++) {
          const dataSide = COLOR_SIDE[side];
          const id = faces[dataSide][x][y][z];
          const base = id & 0x7f;
          if (base === 0) continue;

          const def = SIDES[side];
          const nx = x + def.neighbor[0];
          const ny = y + def.neighbor[1];
          const nz = z + def.neighbor[2];
          // Skip faces that sit inside the volume (neighbour is solid too).
          if (solid(COLOR_SIDE[def.opposite], nx, ny, nz)) continue;

          color.set(colors[base] ?? "#ff00ff");
          const corners = def.corners;
          // Two triangles: 0,1,2 and 0,2,3.
          for (const index of [0, 1, 2, 0, 2, 3]) {
            const corner = corners[index];
            positions.push(
              corner[0] + x + OFFSET,
              corner[1] + y + OFFSET,
              corner[2] + z + OFFSET,
            );
            vertexColors.push(color.r, color.g, color.b);
          }
        }
      }
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute(
    "position",
    new THREE.Float32BufferAttribute(positions, 3),
  );
  geometry.setAttribute("color", new THREE.Float32BufferAttribute(vertexColors, 3));
  return geometry;
}

function makeLabel(text: string, color: string): THREE.Sprite {
  const canvas = document.createElement("canvas");
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.fillStyle = color;
    ctx.font = "bold 44px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, 32, 34);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const material = new THREE.SpriteMaterial({
    map: texture,
    transparent: true,
    depthTest: false,
  });
  const sprite = new THREE.Sprite(material);
  sprite.scale.set(1.4, 1.4, 1.4);
  return sprite;
}

function FacesPreview({
  faces,
  version,
  colors,
  className,
}: FacesPreviewProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const meshRef = useRef<THREE.Mesh | null>(null);
  const frameRef = useRef<number>(0);
  const rotationRef = useRef({ x: 0.6, y: 0.6 });
  const draggingRef = useRef<{ active: boolean; x: number; y: number }>({
    active: false,
    x: 0,
    y: 0,
  });

  // Keep the latest props available to the (mount-once) render loop.
  const latest = useRef({ faces, colors, version });
  latest.current = { faces, colors, version };

  // Mount the three.js scene once.
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 100);
    camera.position.set(0, 0, 15);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.domElement.style.touchAction = "none";
    renderer.domElement.style.display = "block";
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    container.appendChild(renderer.domElement);

    const material = new THREE.MeshBasicMaterial({
      vertexColors: true,
      side: THREE.FrontSide,
    });
    const mesh = new THREE.Mesh(new THREE.BufferGeometry(), material);
    scene.add(mesh);

    // XYZ orientation gizmo, anchored at the volume's (0,0,0) corner.
    const axesGroup = new THREE.Group();
    axesGroup.position.set(OFFSET, OFFSET, OFFSET);
    mesh.add(axesGroup);
    const axes = new THREE.AxesHelper(5.5);
    (axes.material as THREE.LineBasicMaterial).depthTest = false;
    axes.renderOrder = 10;
    axesGroup.add(axes);
    const labelX = makeLabel("X", "#ff6b6b");
    labelX.position.set(6, 0, 0);
    const labelY = makeLabel("Y", "#6bff8f");
    labelY.position.set(0, 6, 0);
    const labelZ = makeLabel("Z", "#6b9bff");
    labelZ.position.set(0, 0, 6);
    labelX.renderOrder = 11;
    labelY.renderOrder = 11;
    labelZ.renderOrder = 11;
    axesGroup.add(labelX, labelY, labelZ);

    sceneRef.current = scene;
    cameraRef.current = camera;
    rendererRef.current = renderer;
    meshRef.current = mesh;

    const resize = () => {
      const width = container.clientWidth || 1;
      const height = container.clientHeight || 1;
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
    };
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(container);

    const onPointerDown = (event: PointerEvent) => {
      draggingRef.current = {
        active: true,
        x: event.clientX,
        y: event.clientY,
      };
      renderer.domElement.setPointerCapture(event.pointerId);
    };
    const onPointerMove = (event: PointerEvent) => {
      const drag = draggingRef.current;
      if (!drag.active) return;
      rotationRef.current.y += (event.clientX - drag.x) * 0.01;
      rotationRef.current.x += (event.clientY - drag.y) * 0.01;
      drag.x = event.clientX;
      drag.y = event.clientY;
    };
    const onPointerUp = (event: PointerEvent) => {
      draggingRef.current.active = false;
      if (renderer.domElement.hasPointerCapture(event.pointerId)) {
        renderer.domElement.releasePointerCapture(event.pointerId);
      }
    };
    renderer.domElement.addEventListener("pointerdown", onPointerDown);
    renderer.domElement.addEventListener("pointermove", onPointerMove);
    renderer.domElement.addEventListener("pointerup", onPointerUp);
    renderer.domElement.addEventListener("pointercancel", onPointerUp);

    const animate = () => {
      frameRef.current = requestAnimationFrame(animate);
      if (!draggingRef.current.active) {
        rotationRef.current.y += 0.006;
      }
      mesh.rotation.x = rotationRef.current.x;
      mesh.rotation.y = rotationRef.current.y;
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(frameRef.current);
      observer.disconnect();
      renderer.domElement.removeEventListener("pointerdown", onPointerDown);
      renderer.domElement.removeEventListener("pointermove", onPointerMove);
      renderer.domElement.removeEventListener("pointerup", onPointerUp);
      renderer.domElement.removeEventListener("pointercancel", onPointerUp);
      mesh.geometry.dispose();
      material.dispose();
      axes.geometry.dispose();
      (axes.material as THREE.Material).dispose();
      [labelX, labelY, labelZ].forEach((sprite) => {
        sprite.material.map?.dispose();
        sprite.material.dispose();
      });
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
      rendererRef.current = null;
      meshRef.current = null;
    };
  }, []);

  // Rebuild the voxel geometry whenever the faces/version change.
  useEffect(() => {
    const mesh = meshRef.current;
    if (!mesh) return;
    const current = latest.current;
    mesh.geometry.dispose();
    mesh.geometry = current.faces
      ? buildVoxelGeometry(current.faces, current.colors)
      : new THREE.BufferGeometry();
  }, [faces, version, colors]);

  return <div ref={containerRef} className={className} />;
}

export default FacesPreview;