import React, { useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { TreeState, PALETTE } from '../types';

interface OrnamentSystemProps {
  state: TreeState;
}

// --- Geometries & Materials ---

// 1. Gold & Silver Sphere
const sphereGeo = new THREE.SphereGeometry(0.2, 32, 32);
const goldMaterial = new THREE.MeshStandardMaterial({
  color: PALETTE.GOLD_METALLIC,
  metalness: 1.0,
  roughness: 0.1,
  envMapIntensity: 2.5,
  emissive: PALETTE.GOLD_HIGHLIGHT,
  emissiveIntensity: 0.1
});
const silverMaterial = new THREE.MeshStandardMaterial({
  color: PALETTE.SILVER_METALLIC,
  metalness: 1.0,
  roughness: 0.1,
  envMapIntensity: 3.0,
});

// 2. Glowing Ruby Box
const boxGeo = new THREE.BoxGeometry(1, 1, 1);
const redMaterial = new THREE.MeshStandardMaterial({
  color: PALETTE.RED_VELVET,
  metalness: 0.6,
  roughness: 0.2,
  emissive: PALETTE.RED_BRIGHT,
  emissiveIntensity: 0.4
});

// 3. Candy Cane (Extruded "J" Shape)
const candyCaneGeo = (() => {
  const shape = new THREE.Shape();
  // Draw J
  shape.moveTo(0, 0);
  shape.lineTo(0, 1.5); // Stem
  shape.absarc(0.4, 1.5, 0.4, Math.PI, 0, true); // Hook
  shape.lineTo(0.8, 1.2);
  // Close shape roughly for extrusion (simple width)
  const path = new THREE.Shape();
  path.moveTo(0,0);
  path.lineTo(0.15, 0);
  path.lineTo(0.15, 1.5);
  path.absarc(0.55, 1.5, 0.4, Math.PI, 0, true);
  path.lineTo(0.95, 1.2);
  path.lineTo(0.8, 1.2);
  path.absarc(0.55, 1.5, 0.25, 0, Math.PI, false);
  path.lineTo(0.3, 1.5);
  path.lineTo(0.3, 0);
  path.closePath();

  const geom = new THREE.ExtrudeGeometry(path, { depth: 0.1, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02 });
  geom.center();
  return geom;
})();

// Helper to create Red/White Striped Texture
const stripeTexture = (() => {
  const canvas = document.createElement('canvas');
  const size = 256;
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  
  if (ctx) {
    // White background
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, size, size);
    
    // Red stripes
    ctx.strokeStyle = '#D90429';
    ctx.lineWidth = 40;
    ctx.lineCap = 'butt';
    
    // Draw diagonals
    // We draw lines from top-left area to bottom-right
    // Loop range extends beyond canvas to cover corners
    for (let i = -size; i < size * 2; i += 80) {
      ctx.beginPath();
      ctx.moveTo(i, -50);
      ctx.lineTo(i + size + 50, size + 50);
      ctx.stroke();
    }
  }
  
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  // Repeat texture so stripes are appropriate scale for the small object
  tex.repeat.set(1, 1);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
})();

const caneMaterial = new THREE.MeshStandardMaterial({
    map: stripeTexture,
    color: 0xffffff, // White base to let texture show true colors
    metalness: 0.1,  // Glossy plastic/sugar feel, not metal
    roughness: 0.2,  // Smooth finish
    emissive: '#440000', // Very subtle inner warmth
    emissiveIntensity: 0.1,
    envMapIntensity: 1.5
});

// 4. Reindeer / Stag Head (Stylized Cutout)
const reindeerGeo = (() => {
    const s = new THREE.Shape();
    // Simple abstract stag head
    s.moveTo(0, -0.5); // Chin
    s.lineTo(0.3, 0); // Ear R
    s.lineTo(0.2, 0.1); 
    s.lineTo(0.6, 0.6); // Antler R Tip 1
    s.lineTo(0.4, 0.7);
    s.lineTo(0.2, 0.3); // Antler Base
    s.lineTo(0, 0.2); // Forehead
    s.lineTo(-0.2, 0.3);
    s.lineTo(-0.4, 0.7);
    s.lineTo(-0.6, 0.6); // Antler L Tip 1
    s.lineTo(-0.2, 0.1);
    s.lineTo(-0.3, 0); // Ear L
    s.closePath();

    const geom = new THREE.ExtrudeGeometry(s, { depth: 0.05, bevelEnabled: true, bevelThickness: 0.02 });
    geom.center();
    return geom;
})();


// --- Logic ---

const tempObject = new THREE.Object3D();

export const OrnamentSystem: React.FC<OrnamentSystemProps> = ({ state }) => {
  const goldBaublesRef = useRef<THREE.InstancedMesh>(null);
  const silverBaublesRef = useRef<THREE.InstancedMesh>(null);
  const boxesRef = useRef<THREE.InstancedMesh>(null);
  const canesRef = useRef<THREE.InstancedMesh>(null);
  const reindeerRef = useRef<THREE.InstancedMesh>(null);

  const progress = useRef(0);
  
  // Counts
  const counts = useMemo(() => ({
    gold: 300,
    silver: 200,
    box: 200,
    cane: 80,
    reindeer: 50
  }), []);

  // Shared Data Generator
  const generateData = (count: number, scaleBase: number, scaleVar: number) => {
    const tree: number[] = [];
    const scatter: number[] = [];
    const rot: number[] = [];
    const scale: number[] = [];
    
    const height = 9;
    const radiusBase = 3.6;

    for (let i = 0; i < count; i++) {
        // Tree Position
        const hNorm = Math.pow(Math.random(), 0.85); 
        const y = (1 - hNorm) * height - (height / 2);
        
        // Push elements slightly "into" the tree or "on the tips"
        const rOffset = (Math.random() - 0.5) * 0.5;
        const r = hNorm * radiusBase + rOffset;
        const theta = Math.random() * Math.PI * 2;

        tree.push(r * Math.cos(theta), y, r * Math.sin(theta));

        // Scatter Position
        const sr = 10 + Math.random() * 15;
        const sphi = Math.acos(2 * Math.random() - 1);
        const stheta = Math.random() * Math.PI * 2;
        
        scatter.push(
            sr * Math.sin(sphi) * Math.cos(stheta),
            sr * Math.sin(sphi) * Math.sin(stheta),
            sr * Math.cos(sphi)
        );

        // Rotation
        rot.push(Math.random() * Math.PI, Math.random() * Math.PI, Math.random() * Math.PI);
        
        // Scale
        scale.push(scaleBase + Math.random() * scaleVar);
    }
    return { tree, scatter, rot, scale };
  };

  const data = useMemo(() => ({
    gold: generateData(counts.gold, 0.9, 0.4),
    silver: generateData(counts.silver, 0.8, 0.3),
    box: generateData(counts.box, 0.25, 0.35),
    cane: generateData(counts.cane, 0.5, 0.2),
    reindeer: generateData(counts.reindeer, 0.6, 0.2),
  }), [counts]);

  // Generic Update Function
  const updateMesh = (
      mesh: THREE.InstancedMesh | null, 
      dataset: ReturnType<typeof generateData>, 
      count: number, 
      t: number, 
      time: number,
      type: 'sphere' | 'box' | 'flat'
    ) => {
      if (!mesh) return;

      for (let i = 0; i < count; i++) {
        const idx = i * 3;
        
        // Position Lerp
        const px = THREE.MathUtils.lerp(dataset.scatter[idx], dataset.tree[idx], t);
        const py = THREE.MathUtils.lerp(dataset.scatter[idx+1], dataset.tree[idx+1], t);
        const pz = THREE.MathUtils.lerp(dataset.scatter[idx+2], dataset.tree[idx+2], t);
        tempObject.position.set(px, py, pz);

        // Rotation
        // When assembled (t=1), we want them mostly upright or aligned naturally
        // When scattered (t=0), they tumble
        const tumble = (1 - t) * 4;
        
        if (type === 'sphere') {
             tempObject.rotation.set(
                dataset.rot[idx] + time * 0.2, 
                dataset.rot[idx+1] + time * 0.2, 
                dataset.rot[idx+2]
             );
        } else if (type === 'flat') {
            // Reindeer/Canes should generally face outward or hang
            // Simplified: Continuous spin makes them look like floating magic items
             tempObject.rotation.set(0, time + dataset.rot[idx+1], 0);
             // Add some tumble when scattered
             tempObject.rotation.x += tumble;
             tempObject.rotation.z += tumble;
        } else {
            // Boxes
            tempObject.rotation.set(
                dataset.rot[idx] + tumble + time * 0.1, 
                dataset.rot[idx+1] + tumble + time * 0.1, 
                dataset.rot[idx+2] + tumble
             );
        }

        // Scale
        const scaleVal = dataset.scale[i] * (1 + Math.sin(time * 2 + i) * 0.05); // Subtle breathe
        tempObject.scale.setScalar(scaleVal);

        tempObject.updateMatrix();
        mesh.setMatrixAt(i, tempObject.matrix);
      }
      mesh.instanceMatrix.needsUpdate = true;
  };

  useLayoutEffect(() => {
    const t = state === TreeState.TREE_SHAPE ? 1 : 0;
    progress.current = t;
  }, []);

  useFrame((stateThree, delta) => {
    const target = state === TreeState.TREE_SHAPE ? 1 : 0;
    progress.current = THREE.MathUtils.damp(progress.current, target, 2.5, delta);
    const t = progress.current;
    const time = stateThree.clock.elapsedTime;

    updateMesh(goldBaublesRef.current, data.gold, counts.gold, t, time, 'sphere');
    updateMesh(silverBaublesRef.current, data.silver, counts.silver, t, time, 'sphere');
    updateMesh(boxesRef.current, data.box, counts.box, t, time, 'box');
    updateMesh(canesRef.current, data.cane, counts.cane, t, time, 'flat');
    updateMesh(reindeerRef.current, data.reindeer, counts.reindeer, t, time, 'flat');
  });

  return (
    <group>
      <instancedMesh ref={goldBaublesRef} args={[sphereGeo, goldMaterial, counts.gold]} castShadow receiveShadow />
      <instancedMesh ref={silverBaublesRef} args={[sphereGeo, silverMaterial, counts.silver]} castShadow receiveShadow />
      <instancedMesh ref={boxesRef} args={[boxGeo, redMaterial, counts.box]} castShadow receiveShadow />
      <instancedMesh ref={canesRef} args={[candyCaneGeo, caneMaterial, counts.cane]} castShadow receiveShadow />
      <instancedMesh ref={reindeerRef} args={[reindeerGeo, goldMaterial, counts.reindeer]} castShadow receiveShadow />
    </group>
  );
};