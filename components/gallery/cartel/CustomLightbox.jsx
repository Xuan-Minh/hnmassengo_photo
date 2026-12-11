/* eslint-disable react-doctor/no-event-handler */
'use client';

import {
  useEffect,
  useMemo,
  useRef,
  useCallback,
  useReducer,
  useState,
} from 'react';
import { createPortal } from 'react-dom';
import Image from 'next/image';
import { m, AnimatePresence } from 'framer-motion';
import { buildSanityImageUrl } from '../../../lib/imageUtils';
import { getOptimizedImageParams, useEffectEvent } from '../../../lib/hooks';

// ==========================================
// 1. ÉTAT & RÉDUCTEUR
// ==========================================

const initialState = {
  currentIndex: 0,
  isCurrentLoaded: false,
  hasCurrentError: false,
  touchStart: null,
};

function reducer(state, action) {
  switch (action.type) {
    case 'UPDATE_STATE':
      return { ...state, ...action.payload };
    case 'SET_INDEX':
      return {
        ...state,
        currentIndex: action.payload,
        isCurrentLoaded: false,
        hasCurrentError: false,
      };
    default:
      return state;
  }
}

// ==========================================
// 2. SOUS-COMPOSANTS UI
// ==========================================

function DesktopLightbox({
  onClose,
  goToIndex,
  currentIndex,
  images,
  project,
  currentDisplaySrc,
  getDisplaySrcForIndex,
  isCurrentLoaded,
  hasCurrentError,
  dispatch,
}) {
  return (
    <>
      <div className="flex flex-col flex-1 min-h-0 w-full relative">
        <button
          type="button"
          onClick={onClose}
          className="absolute top-6 left-6 lg:top-16 lg:left-16 z-[100] font-liberation text-lg hover:text-white transition-colors"
        >
          back
        </button>

        <div className="absolute bottom-6 left-1/2 -translate-x-1/2 z-[100] font-liberation text-sm tracking-widest text-white/70 lg:hidden pointer-events-none">
          {currentIndex + 1} / {images?.length}
        </div>

        <div className="flex-1 relative flex items-center justify-center overflow-hidden w-full h-full">
          <div className="hidden lg:block absolute left-16 top-1/2 -translate-y-1/2 h-[50%] w-[15%] opacity-40 blur-[2px] pointer-events-none">
            <Image
              src={getDisplaySrcForIndex(
                (currentIndex - 1 + images.length) % images.length
              )}
              alt="précédente"
              width={300}
              height={200}
              className="w-full h-full object-contain"
              sizes="(max-width: 768px) 100vw, 300px"
              priority={false}
              unoptimized
            />
          </div>

          <div className="relative z-10 w-full h-full lg:w-auto lg:h-auto flex items-center justify-center p-6 pb-8 lg:p-0">
            <m.div
              key={currentIndex}
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.3 }}
              drag="x"
              dragConstraints={{ left: 0, right: 0 }}
              dragElastic={0.2}
              onDragEnd={(e, { offset }) => {
                if (offset.x < -50)
                  goToIndex(currentIndex + 1); // Swipe gauche
                else if (offset.x > 50) goToIndex(currentIndex - 1); // Swipe droite
              }}
              className="relative flex items-center justify-center w-full h-full lg:w-auto lg:h-auto cursor-grab active:cursor-grabbing"
            >
              {!isCurrentLoaded && !hasCurrentError && (
                <div className="absolute inset-0 bg-white/5 animate-pulse rounded-lg" />
              )}
              {hasCurrentError && (
                <div className="absolute inset-0 flex items-center justify-center text-white/70">
                  image unavailable
                </div>
              )}

              {/* 
                L'image principale : 
                - Mobile : w-full h-full (Anti-crop absolu)
                - Desktop (lg:) : On annule le w-full/h-full avec "auto" et on restaure tes classes d'origine (max-h-[75vh] max-w-[60vw]) ! 
              */}
              <Image
                src={currentDisplaySrc}
                alt={`${project.name} - Image ${currentIndex + 1} sur ${images.length}`}
                width={1100}
                height={800}
                className={`w-full h-full lg:w-auto lg:h-auto lg:max-h-[75vh] lg:max-w-[60vw] object-contain transition-opacity duration-300 ${
                  isCurrentLoaded && !hasCurrentError
                    ? 'opacity-100'
                    : 'opacity-0'
                }`}
                sizes="(max-width: 1024px) 100vw, 60vw"
                unoptimized
                fetchPriority="high"
                decoding="async"
                onError={() =>
                  dispatch({
                    type: 'UPDATE_STATE',
                    payload: { hasCurrentError: true },
                  })
                }
                onLoad={() =>
                  dispatch({
                    type: 'UPDATE_STATE',
                    payload: { isCurrentLoaded: true },
                  })
                }
                priority
              />
            </m.div>
          </div>

          {/* Image suivante (floutée) : cachée sur mobile avec hidden lg:block */}
          <div className="hidden lg:block absolute right-16 top-1/2 -translate-y-1/2 h-[50%] w-[15%] opacity-40 blur-[2px] pointer-events-none">
            <Image
              src={getDisplaySrcForIndex((currentIndex + 1) % images.length)}
              alt="suivante"
              width={300}
              height={200}
              className="w-full h-full object-contain"
              sizes="(max-width: 768px) 100vw, 300px"
              priority={false}
              unoptimized
            />
          </div>

          {/* BOUTON PREVIOUS */}
          <button
            className="absolute left-2 md:left-16 top-1/2 -translate-y-1/2 z-30 flex items-center justify-center md:justify-start w-10 h-10 md:w-[15%] md:h-full md:top-0 md:translate-y-0 group cursor-pointer"
            onClick={() => goToIndex(currentIndex - 1)}
            tabIndex={0}
            type="button"
            aria-label="Image précédente"
          >
            {/* Version Mobile : Flèche ronde */}
            <div className="md:hidden flex items-center justify-center w-full h-full rounded-full bg-black/50 backdrop-blur-sm text-white hover:bg-black/80 transition-colors">
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <polyline points="15 18 9 12 15 6"></polyline>
              </svg>
            </div>
            {/* Version Desktop : Texte au survol */}
            <span className="hidden md:block text-xl italic text-white opacity-0 group-hover:opacity-100 transition-opacity duration-300 pl-8">
              previous
            </span>
          </button>

          {/* BOUTON NEXT */}
          <button
            type="button"
            className="absolute right-2 md:right-16 top-1/2 -translate-y-1/2 z-30 flex items-center justify-center md:justify-end w-10 h-10 md:w-[15%] md:h-full md:top-0 md:translate-y-0 group cursor-pointer"
            onClick={() => goToIndex(currentIndex + 1)}
            tabIndex={0}
            aria-label="Image suivante"
          >
            {/* Version Mobile : Flèche ronde */}
            <div className="md:hidden flex items-center justify-center w-full h-full rounded-full bg-black/50 backdrop-blur-sm text-white hover:bg-black/80 transition-colors">
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <polyline points="9 18 15 12 9 6"></polyline>
              </svg>
            </div>
            {/* Version Desktop : Texte au survol */}
            <span className="hidden md:block text-xl italic text-white opacity-0 group-hover:opacity-100 transition-opacity duration-300 pr-8">
              next
            </span>
          </button>
        </div>
      </div>

      <footer className="hidden lg:grid grid-cols-3 w-full flex-shrink-0 border-t border-whiteCustom/20 px-8 md:px-16 py-6 items-center mt-auto">
        {/* Colonne de gauche : Vide (pour équilibrer) */}
        <div className="text-xl italic"></div>

        {/* Colonne du milieu : Centrée */}
        <div className="text-xl italic text-center">
          {currentIndex + 1} / {images?.length}
        </div>

        {/* Colonne de droite : Alignée à droite */}
        <div className="text-xl text-right truncate">{project.name}</div>
      </footer>
    </>
  );
}

// ==========================================
// 3. CUSTOM HOOKS (LOGIQUE MÉTIER)
// ==========================================

function useLightboxLogic(open, onClose, images, initialIndex) {
  const [state, dispatch] = useReducer(reducer, initialState);
  const { currentIndex, isCurrentLoaded, hasCurrentError, touchStart } = state;

  const decodedSrcsRef = useRef(null);
  if (decodedSrcsRef.current === null) {
    decodedSrcsRef.current = new Set();
  }

  const getDisplaySrcForIndex = useCallback(
    idx => {
      const raw = images?.[idx];
      return buildSanityImageUrl(raw, {
        ...getOptimizedImageParams('gallery'),
        auto: 'format',
      });
    },
    [images]
  );

  const currentDisplaySrc = useMemo(() => {
    return getDisplaySrcForIndex(currentIndex);
  }, [currentIndex, getDisplaySrcForIndex]);

  const goToIndex = useCallback(
    nextIndex => {
      if (!images?.length) return;
      const safeIndex =
        ((nextIndex % images.length) + images.length) % images.length;
      const nextSrc = getDisplaySrcForIndex(safeIndex);

      dispatch({ type: 'SET_INDEX', payload: safeIndex });

      if (decodedSrcsRef.current.has(nextSrc)) {
        dispatch({ type: 'UPDATE_STATE', payload: { isCurrentLoaded: true } });
      }
    },
    [images, getDisplaySrcForIndex]
  );

  useEffect(() => {
    if (open) goToIndex(initialIndex);
  }, [open, goToIndex, initialIndex]);

  useEffect(() => {
    if (!open) return;
    dispatch({
      type: 'UPDATE_STATE',
      payload: {
        hasCurrentError: false,
        isCurrentLoaded: decodedSrcsRef.current.has(currentDisplaySrc),
      },
    });
  }, [open, currentIndex, currentDisplaySrc]);

  useEffect(() => {
    if (!open || typeof window === 'undefined' || !images?.length) return;

    let cancelled = false;

    const preload = src => {
      if (!src) return;
      const img = new window.Image();
      img.src = src;

      const markReady = () => {
        decodedSrcsRef.current.add(src);
        if (!cancelled && src === currentDisplaySrc) {
          dispatch({
            type: 'UPDATE_STATE',
            payload: { isCurrentLoaded: true },
          });
        }
      };

      if (typeof img.decode === 'function') {
        img
          .decode()
          .then(markReady)
          .catch(() => {});
      } else {
        img.onload = markReady;
      }
    };

    preload(currentDisplaySrc);
    if (images.length > 1) {
      for (let i = 1; i <= 3; i++) {
        preload(getDisplaySrcForIndex((currentIndex + i) % images.length));
      }
      preload(
        getDisplaySrcForIndex(
          (currentIndex - 1 + images.length) % images.length
        )
      );
    }

    return () => {
      cancelled = true;
    };
  }, [open, images, currentIndex, currentDisplaySrc, getDisplaySrcForIndex]);

  const onKeyDown = useEffectEvent(e => {
    if (!open) return;
    if (e.key === 'Escape') onClose();
    if (e.key === 'ArrowRight') goToIndex(currentIndex + 1);
    if (e.key === 'ArrowLeft') goToIndex(currentIndex - 1);
  });

  useEffect(() => {
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const onTouchStart = useEffectEvent(e => {
    dispatch({
      type: 'UPDATE_STATE',
      payload: { touchStart: e.touches[0].clientX },
    });
  });

  const onTouchEnd = useEffectEvent(e => {
    if (touchStart === null) return;
    const touchEnd = e.changedTouches[0].clientX;
    const diff = touchStart - touchEnd;

    if (Math.abs(diff) > 50) {
      if (diff > 0) goToIndex(currentIndex + 1);
      else goToIndex(currentIndex - 1);
    }
    dispatch({ type: 'UPDATE_STATE', payload: { touchStart: null } });
  });

  useEffect(() => {
    if (!open || typeof window === 'undefined') return;

    window.addEventListener('touchstart', onTouchStart, false);
    window.addEventListener('touchend', onTouchEnd, false);

    return () => {
      window.removeEventListener('touchstart', onTouchStart, false);
      window.removeEventListener('touchend', onTouchEnd, false);
    };
  }, [open]);

  return {
    currentIndex,
    isCurrentLoaded,
    hasCurrentError,
    dispatch,
    goToIndex,
    currentDisplaySrc,
    getDisplaySrcForIndex,
  };
}

// ==========================================
// 4. COMPOSANT PRINCIPAL
// ==========================================

export default function CustomLightbox({
  open,
  onClose,
  images,
  project,
  initialIndex,
}) {
  const {
    currentIndex,
    isCurrentLoaded,
    hasCurrentError,
    dispatch,
    goToIndex,
    currentDisplaySrc,
    getDisplaySrcForIndex,
  } = useLightboxLogic(open, onClose, images, initialIndex);

  // État pour s'assurer que le composant est monté côté client (navigateur)
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Si pas ouvert OU pas encore monté sur le client, on ne retourne rien
  if (!mounted) return null;

  // On téléporte la div directement dans le document.body
  return createPortal(
    <AnimatePresence>
      {open && (
        <m.div
          key="lightbox"
          className="fixed top-0 left-0 w-screen h-[100dvh] z-[9999] bg-blackCustom text-[#e5e5e5] font-liberation flex flex-col overflow-hidden"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.3 }}
        >
          <DesktopLightbox
            onClose={onClose}
            goToIndex={goToIndex}
            currentIndex={currentIndex}
            images={images}
            project={project}
            currentDisplaySrc={currentDisplaySrc}
            getDisplaySrcForIndex={getDisplaySrcForIndex}
            isCurrentLoaded={isCurrentLoaded}
            hasCurrentError={hasCurrentError}
            dispatch={dispatch}
          />
        </m.div>
      )}
    </AnimatePresence>,
    document.body
  );
}
