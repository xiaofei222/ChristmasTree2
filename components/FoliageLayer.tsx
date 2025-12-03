import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { TreeState, PALETTE } from '../types';

// Custom Shader Material for the Foliage
const FoliageShaderMaterial = {
  uniforms: {
    uTime: { value: 0 },
    uProgress: { value: 0 },
    // Use a deep, rich Emerald for a luxurious look (was #00ff88)
    uColorBase: { value: new THREE.Color('#027a42') }, 
    uColorGold: { value: new THREE.Color(PALETTE.GOLD_METALLIC) }
  },
  vertexShader: `
    uniform float uTime;
    uniform float uProgress;
    attribute vec3 aPositionScatter;
    attribute vec3 aPositionTree;
    attribute float aRandom;
    
    varying float vRandom;
    varying vec3 vPos;

    float easeInOutCubic(float x) {
      return x < 0.5 ? 4.0 * x * x * x : 1.0 - pow(-2.0 * x + 2.0, 3.0) / 2.0;
    }

    void main() {
      vRandom = aRandom;
      float t = easeInOutCubic(uProgress);
      vec3 pos = mix(aPositionScatter, aPositionTree, t);
      
      // Breathing effect
      float breath = sin(uTime * 2.0 + pos.y * 2.0) * 0.08 * uProgress;
      pos.x += pos.x * breath;
      pos.z += pos.z * breath;

      // Floating effect when scattered
      float floatEffect = sin(uTime + aRandom * 10.0) * 0.5 * (1.0 - uProgress);
      pos.y += floatEffect;

      vPos = pos;
      vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
      
      // Dynamic Size: larger when scattered, smaller but denser when tree
      float size = (5.0 * aRandom + 3.0); 
      gl_PointSize = size * (12.0 / -mvPosition.z);
      gl_Position = projectionMatrix * mvPosition;
    }
  `,
  fragmentShader: `
    uniform vec3 uColorBase;
    uniform vec3 uColorGold;
    uniform float uTime;
    varying float vRandom;
    
    void main() {
      vec2 coord = gl_PointCoord - vec2(0.5);
      float dist = length(coord);
      if (dist > 0.5) discard;

      // Sparkle calculation
      float sparkle = step(0.9, sin(uTime * 4.0 + vRandom * 30.0));
      
      // Core glow - Sharper core
      float glow = 1.0 - (dist * 2.0);
      glow = pow(glow, 0.8); // Lower power = fatter glow

      // Mix Emerald and Gold
      // Reduced gold influence (0.6) to keep the tree looking GREEN and deep
      vec3 color = mix(uColorBase, uColorGold, sparkle * 0.6);
      
      // Brightness Control
      // Base brightness at 2.5 ensures the deep green is visible and glows against black
      float brightness = 2.5 + (sparkle * 3.0); 

      float alpha = smoothstep(0.5, 0.2, dist);

      gl_FragColor = vec4(color * brightness, alpha);
    }
  `
};

interface FoliageLayerProps {
  count?: number;
  state: TreeState;
}

export const FoliageLayer: React.FC<FoliageLayerProps> = ({ count = 20000, state }) => {
  const shaderRef = useRef<THREE.ShaderMaterial>(null);
  const progress = useRef(0);

  const attributes = useMemo(() => {
    const posTree = new Float32Array(count * 3);
    const posScatter = new Float32Array(count * 3);
    const randoms = new Float32Array(count);

    const radius = 3.8;
    const height = 9.5;

    for (let i = 0; i < count; i++) {
      // Scatter Logic
      const r = 18 * Math.cbrt(Math.random());
      const theta = Math.random() * 2 * Math.PI;
      const phi = Math.acos(2 * Math.random() - 1);
      
      posScatter[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      posScatter[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
      posScatter[i * 3 + 2] = r * Math.cos(phi);

      // Tree Logic (Phyllotaxis spiral for better volume)
      const hNorm = Math.pow(Math.random(), 0.9); // Slight bias to bottom
      const y = (1 - hNorm) * height - (height / 2);
      
      // Cone shape
      const currentRadius = hNorm * radius;
      
      // Volume jitter to make it fluffy, not a perfect cone
      const jitter = (Math.random() - 0.5) * 0.5;
      const angle = i * 2.4; // Golden angle approx
      
      posTree[i * 3] = Math.cos(angle) * (currentRadius + jitter);
      posTree[i * 3 + 1] = y + jitter;
      posTree[i * 3 + 2] = Math.sin(angle) * (currentRadius + jitter);

      // Random
      randoms[i] = Math.random();
    }

    return {
      posTree: new THREE.BufferAttribute(posTree, 3),
      posScatter: new THREE.BufferAttribute(posScatter, 3),
      randoms: new THREE.BufferAttribute(randoms, 1),
    };
  }, [count]);

  useFrame((stateThree, delta) => {
    if (!shaderRef.current) return;
    const target = state === TreeState.TREE_SHAPE ? 1 : 0;
    progress.current = THREE.MathUtils.damp(progress.current, target, 2.5, delta);
    
    shaderRef.current.uniforms.uProgress.value = progress.current;
    shaderRef.current.uniforms.uTime.value = stateThree.clock.elapsedTime;
  });

  return (
    <points>
      <bufferGeometry>
        <primitive object={attributes.posTree} attach="attributes-position" />
        <primitive object={attributes.posTree} attach="attributes-aPositionTree" />
        <primitive object={attributes.posScatter} attach="attributes-aPositionScatter" />
        <primitive object={attributes.randoms} attach="attributes-aRandom" />
      </bufferGeometry>
      <shaderMaterial
        ref={shaderRef}
        args={[FoliageShaderMaterial]}
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </points>
  );
};