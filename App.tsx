import React, { useState, Suspense } from 'react';
import { Canvas } from '@react-three/fiber';
import { EffectComposer, Bloom, Vignette, Noise } from '@react-three/postprocessing';
import { TreeState } from './types';
import { FoliageLayer } from './components/FoliageLayer';
import { OrnamentSystem } from './components/OrnamentSystem';
import { StarTopper } from './components/StarTopper';
import { SceneConfig } from './components/SceneConfig';

const Loader = () => (
  <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-50">
     <div className="text-[#D4AF37] font-serif text-lg tracking-widest animate-pulse">
       LOADING LUXURY...
     </div>
  </div>
);

const App: React.FC = () => {
  const [treeState, setTreeState] = useState<TreeState>(TreeState.TREE_SHAPE);

  const toggleState = () => {
    setTreeState((prev) => 
      prev === TreeState.TREE_SHAPE ? TreeState.SCATTERED : TreeState.TREE_SHAPE
    );
  };

  return (
    <div className="relative w-full h-screen bg-black">
      <Suspense fallback={<Loader />}>
        {/* 3D Scene */}
        <Canvas shadows dpr={[1, 2]} gl={{ antialias: false }}>
          <SceneConfig />
          
          <group position={[0, -2, 0]}>
            <FoliageLayer state={treeState} />
            <OrnamentSystem state={treeState} />
            <StarTopper state={treeState} />
          </group>

          {/* Post Processing */}
          <EffectComposer disableNormalPass>
            <Bloom 
                luminanceThreshold={1} 
                mipmapBlur 
                intensity={1.0} 
                radius={0.6}
            />
            <Noise opacity={0.02} />
            <Vignette eskil={false} offset={0.1} darkness={1.1} />
          </EffectComposer>
        </Canvas>
      </Suspense>

      {/* Overlay UI */}
      <div className="absolute top-0 left-0 w-full h-full pointer-events-none flex flex-col justify-between p-8 md:p-12 z-10">
        
        {/* Header */}
        <header className="flex flex-col items-center md:items-start text-center md:text-left">
          <h1 className="text-4xl md:text-6xl font-serif text-transparent bg-clip-text bg-gradient-to-b from-[#FFF5C2] to-[#D4AF37] drop-shadow-lg tracking-wider">
            ARIX SIGNATURE
          </h1>
          <p className="text-emerald-200/80 text-sm md:text-base mt-2 tracking-[0.3em] uppercase font-light">
            Interactive Holiday Experience
          </p>
        </header>

        {/* Controls */}
        <div className="flex flex-col items-center pb-8 pointer-events-auto">
          <button
            onClick={toggleState}
            className={`
              group relative px-8 py-3 rounded-full 
              border border-[#D4AF37]/50 
              bg-[#001a10]/80 backdrop-blur-md
              text-[#D4AF37] font-serif text-lg tracking-widest
              transition-all duration-500 ease-out
              hover:bg-[#D4AF37] hover:text-[#001a10] hover:scale-105 hover:shadow-[0_0_30px_rgba(212,175,55,0.4)]
            `}
          >
            <span className="relative z-10">
              {treeState === TreeState.TREE_SHAPE ? 'SCATTER ELEMENTS' : 'ASSEMBLE TREE'}
            </span>
          </button>
          
          <div className="mt-4 text-[#D4AF37]/40 text-xs tracking-widest uppercase">
            Designed for 3D Web
          </div>
        </div>
      </div>
      
      {/* Decorative Border */}
      <div className="absolute inset-0 border-[1px] border-[#D4AF37]/20 pointer-events-none m-4 md:m-6" />
    </div>
  );
};

export default App;