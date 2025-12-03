import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { TreeState, PALETTE } from '../types';

// Custom Shader for soft circular glow (No square edges)
const GlowShaderMaterial = {
  uniforms: {
    uColor: { value: new THREE.Color(PALETTE.GOLD_HIGHLIGHT) },
    uTime: { value: 0 }
  },
  vertexShader: `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: `
    uniform vec3 uColor;
    uniform float uTime;
    varying vec2 vUv;
    void main() {
      // Calculate distance from center (0.5, 0.5)
      vec2 center = vec2(0.5);
      float dist = distance(vUv, center);
      
      // Create a soft circle: 1.0 at center, 0.0 at edge (radius 0.5)
      float strength = 1.0 - smoothstep(0.0, 0.5, dist);
      
      // Exponential falloff for "halo" look
      strength = pow(strength, 3.0);
      
      // Discard outside circle to prevent square artifacts
      if(dist > 0.5) discard;

      // Pulse alpha
      float pulse = 0.8 + 0.2 * sin(uTime * 3.0);
      
      gl_FragColor = vec4(uColor, strength * 0.6 * pulse);
    }
  `,
  transparent: true,
  depthWrite: false,
  blending: THREE.AdditiveBlending
};

export const StarTopper: React.FC<{ state: TreeState }> = ({ state }) => {
  const meshRef = useRef<THREE.Mesh>(null);
  const glowRef = useRef<THREE.Mesh>(null);
  const glowMaterialRef = useRef<THREE.ShaderMaterial>(null);
  
  const targetPos = new THREE.Vector3(0, 5.2, 0);
  const scatterPos = new THREE.Vector3(0, 20, 0); 

  // Create 5-point Star Shape
  const starGeometry = useMemo(() => {
    const shape = new THREE.Shape();
    const points = 5;
    const outerRadius = 0.8;
    const innerRadius = 0.35;
    
    for (let i = 0; i < points * 2; i++) {
      const angle = (i * Math.PI) / points;
      const radius = i % 2 === 0 ? outerRadius : innerRadius;
      const x = Math.cos(angle) * radius;
      const y = Math.sin(angle) * radius;
      if (i === 0) shape.moveTo(x, y);
      else shape.lineTo(x, y);
    }
    shape.closePath();

    const extrudeSettings = {
      steps: 1,
      depth: 0.15, // Thin but visible
      bevelEnabled: true,
      bevelThickness: 0.05,
      bevelSize: 0.05,
      bevelSegments: 4 // Smooth bevel for light catching
    };

    const geom = new THREE.ExtrudeGeometry(shape, extrudeSettings);
    geom.center(); // Center the pivot
    return geom;
  }, []);

  useFrame((stateThree, delta) => {
    if (!meshRef.current || !glowRef.current) return;
    
    const time = stateThree.clock.elapsedTime;
    const isTree = state === TreeState.TREE_SHAPE;
    const target = isTree ? targetPos : scatterPos;
    
    // Smooth Movement
    meshRef.current.position.lerp(target, delta * 2.5);
    glowRef.current.position.copy(meshRef.current.position);

    // Rotation - Majestic Slow Spin
    meshRef.current.rotation.y = time * 0.5;
    // Slight tilt to catch light
    meshRef.current.rotation.z = Math.sin(time) * 0.1; 
    
    // Scale Pulse
    const scale = isTree ? 1 : 0.1;
    const pulse = 1 + Math.sin(time * 3) * 0.05;
    meshRef.current.scale.lerp(new THREE.Vector3(scale * pulse, scale * pulse, scale * pulse), delta * 4);
    glowRef.current.scale.copy(meshRef.current.scale);

    // Update Shader Uniforms
    if (glowMaterialRef.current) {
        glowMaterialRef.current.uniforms.uTime.value = time;
    }
  });

  return (
    <>
      <mesh ref={meshRef} geometry={starGeometry} castShadow>
        <meshStandardMaterial 
            color={PALETTE.GOLD_METALLIC}
            metalness={1.0}
            roughness={0.1}
            emissive={PALETTE.GOLD_HIGHLIGHT}
            emissiveIntensity={0.8}
            envMapIntensity={3}
        />
      </mesh>

      {/* Glow Halo - Using Shader on Plane (Billboarded manually or just facing Z if camera static) 
          Since camera orbits, we might want to billboard it, but a flat plane lying against the star is okay too.
          Actually, let's make it a sprite or just a plane that rotates with the star or faces camera.
          For simplicity in this setup, we'll put it slightly behind the star and let it rotate with it 
          or just make it a Billboard using Drei if needed. 
          Here, I'll just place it at the star position and scale it up.
      */}
      <mesh ref={glowRef} position={[0,0,0]}>
        <planeGeometry args={[6, 6]} />
        <shaderMaterial 
            ref={glowMaterialRef}
            args={[GlowShaderMaterial]}
        />
      </mesh>
    </>
  );
};