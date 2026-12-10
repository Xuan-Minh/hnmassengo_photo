'use client';
import { m } from 'framer-motion';
import { useState, useEffect, useMemo } from 'react';
import { EVENTS, addEventHandler } from '../../lib/events';

const blinkAnimation = (delay = 0) => ({
  animate: {
    opacity: [0.1, 1, 0.1],
    scale: [0.8, 1.2, 0.8],
  },
  transition: {
    duration: 1.5,
    repeat: Infinity,
    ease: 'easeInOut',
    delay: delay,
  },
});

export default function WarningMobile({ onClose }) {
  const [isIntroDone, setIsIntroDone] = useState(false);

  useEffect(() => {
    const unsubscribe = addEventHandler(EVENTS.INTRO_DISMISSED, () => {
      setIsIntroDone(true);
    });
    return () => unsubscribe();
  }, []);

  // Génération des positions avec 5 zones bien définies autour de la div
  const randomExclamations = useMemo(() => {
    const getRandom = (min, max) => Math.random() * (max - min) + min;

    // On définit 5 zones stratégiques (en pourcentages)
    const zones = [
      { top: [8, 20], left: [10, 30] }, // 1. Haut Gauche
      { top: [8, 20], left: [70, 90] }, // 2. Haut Droite
      { top: [75, 90], left: [10, 30] }, // 3. Bas Gauche
      { top: [75, 90], left: [70, 90] }, // 4. Bas Droite
      { top: [45, 60], left: [5, 15] }, // 5. Milieu Gauche (à côté de la div)
    ];

    // On génère un point d'exclamation par zone
    return zones.map((zone, index) => ({
      id: index,
      top: `${getRandom(zone.top[0], zone.top[1])}%`,
      left: `${getRandom(zone.left[0], zone.left[1])}%`,
      size: `${Math.random() * 16 + 24}px`, // Taille entre 24px et 40px
      delay: index * 0.3, // Délai décalé pour un effet "vague" (0s, 0.3s, 0.6s...)
      rotate: Math.random() * 30 - 15, // Légère rotation
    }));
  }, []);

  if (!isIntroDone) return null;

  return (
    <m.div
      className="fixed inset-0 z-[99999] flex flex-col items-center justify-center bg-blackCustom/30 backdrop-blur-md px-8 text-center md:hidden"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.3 }}
    >
      {/* --- CONTENEUR DES "!" --- */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        {randomExclamations.map(ex => (
          <m.span
            key={ex.id}
            className="absolute text-whiteCustom font-bold font-liberation drop-shadow-md"
            style={{
              top: ex.top,
              left: ex.left,
              fontSize: ex.size,
              rotate: `${ex.rotate}deg`,
            }}
            {...blinkAnimation(ex.delay)}
          >
            !
          </m.span>
        ))}
      </div>
      {/* ------------------------------------------ */}

      {/* La div centrale */}
      <div className="relative max-w-md flex flex-col items-center justify-center p-8">
        <div className="w-24 h-24 md:w-32 md:h-32 flex items-center justify-center mb-6 relative z-10">
          <span className="text-whiteCustom text-xs">GIF ici</span>
        </div>

        <h2 className="text-2xl font-bold font-playfair text-whiteCustom relative z-10">
          Expérience optimisée sur ordinateur
        </h2>

        {onClose && (
          <button
            onClick={onClose}
            className="mt-6 text-whiteCustom hover:underline hover:text-whiteCustom/80 transition-colors font-liberation text-sm cursor-pointer active:cursor-pointing relative z-10"
          >
            yep!!
          </button>
        )}
      </div>
    </m.div>
  );
}
