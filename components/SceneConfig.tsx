import React from 'react';
import { Environment, PerspectiveCamera, OrbitControls } from '@react-three/drei';
import { PALETTE } from '../types';

export const SceneConfig: React.FC = () => {
  return (
    <>
      <PerspectiveCamera makeDefault position={[0, 2, 14]} fov={45} />
      <OrbitControls 
        enablePan={false} 
        minPolarAngle={Math.PI / 3} 
        maxPolarAngle={Math.PI / 2 + 0.1}
        minDistance={8}
        maxDistance={22}
        autoRotate
        autoRotateSpeed={0.8}
      />
      
      {/* Cinematic Lighting - Adjusted Intensity for better contrast */}
      <ambientLight intensity={0.5} color={PALETTE.EMERALD_DEEP} />
      
      {/* Key Light (Warm Gold) - Reduced from 800 to 500 to reduce blowout */}
      <spotLight 
        position={[8, 15, 8]} 
        angle={0.4} 
        penumbra={1} 
        intensity={500} 
        color={PALETTE.GOLD_HIGHLIGHT} 
        castShadow 
        shadow-bias={-0.0001}
      />
      
      {/* Fill Light (Cool Teal/Emerald) */}
      <pointLight position={[-10, 5, -10]} intensity={150} color={PALETTE.EMERALD_LIGHT} />
      
      {/* Rim Light (Sharp White/Gold for edges) - Reduced from 500 to 300 */}
      <spotLight position={[0, 10, -10]} intensity={300} color="#fffaed" />

      {/* Internal Glow - Reduced significantly from 100 to 40 */}
      <pointLight position={[0, 2, 0]} intensity={40} color={PALETTE.GOLD_METALLIC} distance={10} decay={2} />

      {/* Bottom Uplight - Keeps bottom visible but not over-lit */}
      <pointLight position={[0, -6, 2]} intensity={250} color={PALETTE.GOLD_METALLIC} distance={15} decay={2} />

      {/* Background Environment - Studio style, high reflection for metals */}
      <Environment preset="city" environmentIntensity={1.0} />
      
      {/* Deep dark background to contrast the glow */}
      <color attach="background" args={[PALETTE.AMBIENT]} />
      
      {/* Fog for depth */}
      <fog attach="fog" args={[PALETTE.AMBIENT, 10, 45]} />
    </>
  );
};