import React, { useState, useEffect, useRef, memo } from 'react';
import { motion } from 'framer-motion';
import styles from './CinematicLoader.module.css';

const brandLogo = '/logo.png';
const pizzaDishImg = 'https://images.unsplash.com/photo-1513104890138-7c749659a591?auto=format&fit=crop&q=80&w=500';
const pastaDishImg = 'https://images.unsplash.com/photo-1551183053-bf91a1d81141?auto=format&fit=crop&q=80&w=500';

function BasilLeafSvg({ idSuffix }) {
  return (
    <svg viewBox="0 0 64 64" width="100%" height="100%" style={{ filter: 'drop-shadow(0 6px 10px rgba(34, 84, 61, 0.22))' }}>
      <defs>
        <linearGradient id={`basilGrad-${idSuffix}`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#84cc16" />
          <stop offset="55%" stopColor="#4d7c0f" />
          <stop offset="100%" stopColor="#166534" />
        </linearGradient>
      </defs>
      <path
        d="M12 52 C14 30, 26 14, 54 10 C50 36, 36 50, 12 52 Z"
        fill={`url(#basilGrad-${idSuffix})`}
      />
      <path
        d="M10 54 C22 42, 36 28, 52 12"
        stroke="#d9f99d"
        strokeWidth="1.6"
        strokeLinecap="round"
        fill="none"
        opacity="0.7"
      />
      <path
        d="M24 40 L20 29 M33 31 L29 21 M29 35 L40 37 M37 26 L46 28"
        stroke="#d9f99d"
        strokeWidth="1.1"
        strokeLinecap="round"
        fill="none"
        opacity="0.45"
      />
    </svg>
  );
}

/**
 * Premium DINEVIQ Cinematic Intro-to-Dashboard Transition
 * - True high-resolution culinary photography (Pasta bowl & Artisan Pizza)
 * - Realistic floating basil leaves with ambient depth of field
 * - Pure white culinary steam / smoke bloom transition that reveals the dashboard
 */
function CinematicLoaderComponent({
  isReady = false,
  onComplete,
  duration = 0,
  statusText = 'Loading workspace...'
}) {
  const [phase, setPhase] = useState('entering'); // 'entering' | 'active' | 'exiting' | 'complete'
  const exitStartedRef = useRef(false);
  const entranceDoneRef = useRef(false);

  // Phase 1 -> Phase 2 entrance timeline
  useEffect(() => {
    const timer = setTimeout(() => {
      entranceDoneRef.current = true;
      setPhase((prev) => (prev === 'entering' ? 'active' : prev));
      if (isReady && !exitStartedRef.current) {
        exitStartedRef.current = true;
        setPhase('exiting');
      }
    }, 600);

    return () => clearTimeout(timer);
  }, [isReady]);

  // Fixed duration fallback (e.g. standalone PageLoader use)
  useEffect(() => {
    if (duration > 0 && !isReady && !exitStartedRef.current) {
      const timer = setTimeout(() => {
        if (!exitStartedRef.current) {
          exitStartedRef.current = true;
          setPhase('exiting');
        }
      }, Math.max(duration, 700));
      return () => clearTimeout(timer);
    }
  }, [duration, isReady]);

  // When actual dashboard data is ready
  useEffect(() => {
    if (isReady && entranceDoneRef.current && !exitStartedRef.current) {
      exitStartedRef.current = true;
      setPhase('exiting');
    }
  }, [isReady]);

  // Handle final completion after culinary smoke dissolve finishes (750ms)
  useEffect(() => {
    if (phase === 'exiting') {
      const exitTimer = setTimeout(() => {
        setPhase('complete');
        if (onComplete) onComplete();
      }, 750);
      return () => clearTimeout(exitTimer);
    }
  }, [phase, onComplete]);

  if (phase === 'complete') return null;

  const isExiting = phase === 'exiting';

  return (
    <div
      className={`${styles.overlay} ${isExiting ? styles.overlayExiting : ''}`}
      aria-hidden={isExiting}
    >
      {/* Central Amber Halo Glow */}
      <div className={styles.haloGlow} />

      {/* ============================================================ */}
      {/* 1. TOP-LEFT ORGANIC SAGE WAVES                               */}
      {/* ============================================================ */}
      <motion.div
        initial={{ x: -140, y: -140, opacity: 0 }}
        animate={{
          x: isExiting ? -180 : 0,
          y: isExiting ? -180 : 0,
          opacity: isExiting ? 0 : 1,
          scale: isExiting ? 1.05 : 1
        }}
        transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          width: '320px',
          height: '320px',
          pointerEvents: 'none',
          zIndex: 1
        }}
      >
        <svg viewBox="0 0 360 320" width="100%" height="100%" fill="none" style={{ overflow: 'visible' }}>
          <path
            d="M-40 245 C 65 240, 165 165, 225 85 C 265 30, 275 -20, 275 -50 L -40 -50 Z"
            fill="#f7e4cd"
            opacity="0.88"
          />
          <path
            d="M-30 185 C 45 180, 120 130, 165 70 C 200 25, 210 -20, 215 -40 L -30 -40 Z"
            fill="#9db69a"
            opacity="0.72"
          />
          <path
            d="M-30 125 C 25 120, 75 90, 110 48 C 135 18, 148 -15, 152 -40 L -30 -40 Z"
            fill="#739070"
            opacity="0.85"
          />
        </svg>
      </motion.div>

      {/* ============================================================ */}
      {/* 2. BOTTOM-RIGHT ORGANIC SAGE WAVES                           */}
      {/* ============================================================ */}
      <motion.div
        initial={{ x: 140, y: 140, opacity: 0 }}
        animate={{
          x: isExiting ? 180 : 0,
          y: isExiting ? 180 : 0,
          opacity: isExiting ? 0 : 1,
          scale: isExiting ? 1.05 : 1
        }}
        transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
        style={{
          position: 'absolute',
          bottom: 0,
          right: 0,
          width: '340px',
          height: '340px',
          pointerEvents: 'none',
          zIndex: 1
        }}
      >
        <svg viewBox="0 0 360 340" width="100%" height="100%" fill="none" style={{ overflow: 'visible' }}>
          <path
            d="M390 60 C 275 75, 155 155, 85 245 C 45 295, 30 360, 25 395 L 390 395 Z"
            fill="#f7e4cd"
            opacity="0.88"
          />
          <path
            d="M380 130 C 280 140, 195 205, 140 275 C 105 320, 95 365, 90 395 L 380 395 Z"
            fill="#9db69a"
            opacity="0.72"
          />
          <path
            d="M380 195 C 305 200, 235 245, 195 305 C 170 340, 160 370, 155 395 L 380 395 Z"
            fill="#739070"
            opacity="0.85"
          />
        </svg>
      </motion.div>

      {/* ============================================================ */}
      {/* 3. REALISTIC GOURMET CULINARY DISHES (Corner Peeks)          */}
      {/* ============================================================ */}
      {/* Top-Right Artisan Pizza */}
      <motion.div
        initial={{ x: 90, y: -90, opacity: 0 }}
        animate={{
          x: isExiting ? 120 : 0,
          y: isExiting ? -120 : 0,
          opacity: isExiting ? 0 : 1
        }}
        transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
        style={{
          position: 'absolute',
          top: '-64px',
          right: '-54px',
          width: '210px',
          height: '210px',
          borderRadius: '50%',
          background: '#ffffff',
          padding: '8px',
          boxShadow: '0 20px 45px rgba(24, 59, 39, 0.16)',
          pointerEvents: 'none',
          zIndex: 2,
          overflow: 'hidden'
        }}
      >
        <img
          src={pizzaDishImg}
          alt=""
          onError={(e) => { e.currentTarget.parentElement.style.display = 'none'; }}
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            borderRadius: '50%',
            display: 'block'
          }}
        />
      </motion.div>

      {/* Bottom-Left Gourmet Pasta Bowl */}
      <motion.div
        initial={{ x: -90, y: 90, opacity: 0 }}
        animate={{
          x: isExiting ? -120 : 0,
          y: isExiting ? 120 : 0,
          opacity: isExiting ? 0 : 1
        }}
        transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
        style={{
          position: 'absolute',
          bottom: '-65px',
          left: '-55px',
          width: '250px',
          height: '250px',
          borderRadius: '50%',
          background: '#ffffff',
          padding: '10px',
          boxShadow: '0 22px 50px rgba(24, 59, 39, 0.18)',
          pointerEvents: 'none',
          zIndex: 2,
          overflow: 'hidden'
        }}
      >
        <img
          src={pastaDishImg}
          alt=""
          onError={(e) => { e.currentTarget.parentElement.style.display = 'none'; }}
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            borderRadius: '50%',
            display: 'block'
          }}
        />
      </motion.div>

      {/* ============================================================ */}
      {/* 4. FLOATING BASIL LEAVES (Ambient Depth of Field)            */}
      {/* ============================================================ */}
      {/* Top-Left Blurred Leaf */}
      <div
        className={styles.floatSlow}
        style={{
          position: 'absolute',
          top: '27%',
          left: '3.5%',
          width: '30px',
          height: '30px',
          transform: 'rotate(-20deg)',
          filter: 'blur(2.5px)',
          opacity: isExiting ? 0 : 0.72,
          pointerEvents: 'none',
          zIndex: 2,
          transition: 'opacity 0.35s ease'
        }}
      >
        <BasilLeafSvg idSuffix="tl" />
      </div>

      {/* Mid-Left Crisp Basil Leaf */}
      <div
        className={styles.floatMed}
        style={{
          position: 'absolute',
          top: '56%',
          left: '17%',
          width: '48px',
          height: '48px',
          transform: 'rotate(-105deg)',
          opacity: isExiting ? 0 : 0.92,
          pointerEvents: 'none',
          zIndex: 3,
          transition: 'opacity 0.35s ease'
        }}
      >
        <BasilLeafSvg idSuffix="ml" />
      </div>

      {/* Top-Right Crisp Basil Leaf */}
      <div
        className={styles.floatFast}
        style={{
          position: 'absolute',
          top: '22%',
          right: '15%',
          width: '44px',
          height: '44px',
          transform: 'rotate(-8deg)',
          opacity: isExiting ? 0 : 0.92,
          pointerEvents: 'none',
          zIndex: 3,
          transition: 'opacity 0.35s ease'
        }}
      >
        <BasilLeafSvg idSuffix="tr" />
      </div>

      {/* Mid-Right Crisp Basil Leaf */}
      <div
        className={styles.floatSlow}
        style={{
          position: 'absolute',
          top: '55%',
          right: '8.5%',
          width: '54px',
          height: '54px',
          transform: 'rotate(-12deg)',
          opacity: isExiting ? 0 : 0.95,
          pointerEvents: 'none',
          zIndex: 3,
          transition: 'opacity 0.35s ease'
        }}
      >
        <BasilLeafSvg idSuffix="mr" />
      </div>

      {/* Bottom-Left Blurred Small Leaf */}
      <div
        className={styles.floatMed}
        style={{
          position: 'absolute',
          bottom: '5%',
          left: '19%',
          width: '30px',
          height: '30px',
          transform: 'rotate(-140deg)',
          filter: 'blur(2.5px)',
          opacity: isExiting ? 0 : 0.65,
          pointerEvents: 'none',
          zIndex: 2,
          transition: 'opacity 0.35s ease'
        }}
      >
        <BasilLeafSvg idSuffix="bl" />
      </div>

      {/* ============================================================ */}
      {/* 3. REALISTIC GOURMET CULINARY DISHES (Photo-Real Quality)    */}
      {/* ============================================================ */}
      {/* 5. CULINARY LINE DOODLES & SPARKLES                          */}
      {/* ============================================================ */}
      {/* Top-Right Chef Hat Doodle */}
      <div
        className={styles.floatSlow}
        style={{
          position: 'absolute',
          top: '11%',
          right: '27%',
          width: '56px',
          height: '56px',
          pointerEvents: 'none',
          zIndex: 2,
          opacity: isExiting ? 0 : 0.75,
          transition: 'opacity 0.35s ease'
        }}
      >
        <svg viewBox="0 0 64 64" width="100%" height="100%" fill="none" stroke="#d5c4af" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M18 46 L46 46 L44 52 L20 52 Z" fill="#f8f4ed" fillOpacity="0.4" />
          <path d="M18 46 C12 44 8 36 14 30 C10 22 20 16 28 20 C32 12 44 12 48 20 C56 18 60 26 56 34 C60 40 56 46 46 46" />
          <line x1="24" y1="46" x2="24" y2="52" />
          <line x1="40" y1="46" x2="40" y2="52" />
        </svg>
      </div>

      {/* Mid-Left Cloche Food Cover Doodle */}
      <div
        className={styles.floatMed}
        style={{
          position: 'absolute',
          top: '36%',
          left: '9%',
          width: '64px',
          height: '64px',
          pointerEvents: 'none',
          zIndex: 2,
          opacity: isExiting ? 0 : 0.75,
          transition: 'opacity 0.35s ease'
        }}
      >
        <svg viewBox="0 0 64 64" width="100%" height="100%" fill="none" stroke="#d5c4af" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="32" cy="18" r="3" fill="#d5c4af" />
          <path d="M12 42 C12 26 22 20 32 20 C42 20 52 26 52 42 Z" fill="#f8f4ed" fillOpacity="0.4" />
          <line x1="8" y1="44" x2="56" y2="44" strokeWidth="2.8" />
        </svg>
      </div>

      {/* Floating Sparkles ✦ */}
      <span
        className={styles.shimmerSparkle}
        style={{
          position: 'absolute',
          top: '31%',
          left: '21%',
          color: '#f59e0b',
          fontSize: '20px',
          fontWeight: 800,
          pointerEvents: 'none',
          zIndex: 2,
          opacity: isExiting ? 0 : 0.75,
          transition: 'opacity 0.3s ease'
        }}
      >
        ✦
      </span>
      <span
        className={styles.shimmerSparkle}
        style={{
          position: 'absolute',
          top: '33%',
          right: '8%',
          color: '#f59e0b',
          fontSize: '18px',
          fontWeight: 800,
          pointerEvents: 'none',
          zIndex: 2,
          animationDelay: '0.5s',
          opacity: isExiting ? 0 : 0.75,
          transition: 'opacity 0.3s ease'
        }}
      >
        ✦
      </span>
      <span
        className={styles.shimmerSparkle}
        style={{
          position: 'absolute',
          top: '46%',
          right: '21.5%',
          color: '#84a98c',
          fontSize: '18px',
          fontWeight: 800,
          pointerEvents: 'none',
          zIndex: 2,
          animationDelay: '0.9s',
          opacity: isExiting ? 0 : 0.75,
          transition: 'opacity 0.3s ease'
        }}
      >
        ✦
      </span>

      {/* ============================================================ */}
      {/* 6. CENTER BRANDING, SEAL & LOGO                              */}
      {/* ============================================================ */}
      <motion.div
        initial={{ opacity: 0, scale: 0.82 }}
        animate={{
          opacity: isExiting ? 0 : 1,
          scale: isExiting ? 0.88 : 1,
          y: isExiting ? -12 : 0
        }}
        transition={{
          duration: isExiting ? 0.35 : 0.55,
          ease: [0.16, 1, 0.3, 1]
        }}
        style={{
          position: 'relative',
          zIndex: 10,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          textAlign: 'center'
        }}
      >
        {/* Logo Badge Seal with Concentric Rings & Ambient Golden Glow */}
        <div style={{ position: 'relative', marginBottom: '1.25rem' }}>
          <div
            style={{
              position: 'absolute',
              inset: -26,
              borderRadius: '50%',
              border: '1px solid rgba(213, 196, 175, 0.32)',
              pointerEvents: 'none'
            }}
          />
          <div
            style={{
              position: 'absolute',
              inset: -14,
              borderRadius: '50%',
              border: '1px solid rgba(213, 196, 175, 0.48)',
              background: 'radial-gradient(circle, rgba(202, 168, 77, 0.38) 0%, rgba(74, 93, 76, 0.14) 60%, transparent 75%)',
              filter: 'blur(0.5px)',
              pointerEvents: 'none'
            }}
          />

          <div
            style={{
              width: '116px',
              height: '116px',
              borderRadius: '50%',
              backgroundColor: '#ffffff',
              boxShadow: '0 20px 45px -10px rgba(24, 59, 39, 0.22), 0 0 0 1px rgba(24, 59, 39, 0.08)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              overflow: 'hidden',
              padding: '7px',
              position: 'relative',
              zIndex: 2
            }}
          >
            <img
              src={brandLogo}
              alt="DineviQ Logo"
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'contain',
                display: 'block'
              }}
            />
          </div>
        </div>

        {/* DINEVIQ AI ✦ Title */}
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', marginBottom: '0.45rem' }}>
          <h1
            style={{
              fontFamily: "'Plus Jakarta Sans', 'Inter', -apple-system, sans-serif",
              fontSize: '1.9rem',
              fontWeight: 900,
              letterSpacing: '-0.025em',
              color: '#1a3320',
              margin: 0,
              lineHeight: 1
            }}
          >
            DINEVIQ
          </h1>
          <span
            style={{
              fontSize: '10.5px',
              fontWeight: 800,
              letterSpacing: '0.04em',
              padding: '3px 8px',
              borderRadius: '100px',
              background: '#fef3c7',
              color: '#b45309',
              border: '1px solid #fde68a',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '3px',
              lineHeight: 1
            }}
          >
            AI <span style={{ color: '#d97706', fontSize: '9px' }}>✦</span>
          </span>
        </div>

        {/* Tagline */}
        <p
          style={{
            fontFamily: "'Inter', sans-serif",
            fontSize: '0.8rem',
            color: '#7a6e65',
            fontWeight: 700,
            letterSpacing: '1.3px',
            textTransform: 'uppercase',
            margin: '0 0 1.6rem 0',
            lineHeight: 1.4,
            display: 'flex',
            alignItems: 'center',
            gap: '6px'
          }}
        >
          <span>THE ART OF GOOD TASTE</span>
          <span style={{ color: '#d97706', fontSize: '11px' }}>•</span>
          <span>RESTAURANT OS</span>
        </p>

        {/* ============================================================ */}
        {/* 7. ROTATING GRADIENT RING WITH STATIONARY UTENSILS           */}
        {/* ============================================================ */}
        <div style={{ position: 'relative', width: '60px', height: '60px', marginBottom: '1.1rem' }}>
          {/* Pulsing ambient halo behind loader */}
          <div
            style={{
              position: 'absolute',
              inset: -8,
              borderRadius: '50%',
              background: 'radial-gradient(circle, rgba(245, 158, 11, 0.35) 0%, rgba(34, 84, 61, 0.18) 60%, transparent 80%)',
              filter: 'blur(9px)',
              pointerEvents: 'none'
            }}
          />

          {/* Rotating Ring */}
          <div className={styles.spinnerRing}>
            <svg viewBox="0 0 58 58" width="100%" height="100%">
              <defs>
                <linearGradient id="ringGradientUnified" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#22543d" />
                  <stop offset="50%" stopColor="#d97706" />
                  <stop offset="100%" stopColor="#f59e0b" />
                </linearGradient>
              </defs>
              <circle
                cx="29"
                cy="29"
                r="25"
                fill="none"
                stroke="url(#ringGradientUnified)"
                strokeWidth="3.4"
                strokeLinecap="round"
                strokeDasharray="92 58"
              />
            </svg>
          </div>

          {/* Stationary Utensil Icon in Center */}
          <div
            style={{
              position: 'absolute',
              inset: 0,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              pointerEvents: 'none'
            }}
          >
            <svg viewBox="0 0 24 24" width="22" height="22" fill="#1a3320">
              <path d="M7 3 C7 5.5 8 7 9 7.5 L9 13 C9 13.5 9.5 14 10 14 C10.5 14 11 13.5 11 13 L11 7.5 C12 7 13 5.5 13 3 L12 3 L12 6 L10.5 6 L10.5 3 L9.5 3 L9.5 6 L8 6 L8 3 Z" />
              <path d="M15 3 C13.5 3 13 4.8 13 6.5 C13 8 14 9.2 15 9.6 L15 13 C15 13.5 15.5 14 16 14 C16.5 14 17 13.5 17 13 L17 9.6 C18 9.2 19 8 19 6.5 C19 4.8 18.5 3 17 3 Z" />
              <rect x="9.5" y="13" width="1" height="8" rx="0.5" />
              <rect x="15.5" y="13" width="1" height="8" rx="0.5" />
            </svg>
          </div>
        </div>

        {/* Loading status text */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '0.9rem' }}>
          <span
            style={{
              fontFamily: "'Inter', sans-serif",
              fontSize: '0.95rem',
              color: '#64748b',
              fontWeight: 500,
              letterSpacing: '0.15px'
            }}
          >
            {statusText === 'Loading workspace...' ? (
              <>
                Loading <strong style={{ color: '#1a3320', fontWeight: 700 }}>workspace...</strong>
              </>
            ) : (
              statusText
            )}
          </span>
        </div>

        {/* Green & Amber Animated Accent Bar */}
        <div
          style={{
            position: 'relative',
            width: '260px',
            height: '3px',
            borderRadius: '999px',
            background: 'linear-gradient(90deg, transparent 0%, rgba(115, 144, 112, 0.45) 28%, rgba(115, 144, 112, 0.45) 72%, transparent 100%)',
            overflow: 'hidden'
          }}
        >
          <div className={styles.accentBarPill} />
        </div>
      </motion.div>

      {/* ============================================================ */}
      {/* 8. WHITE CULINARY SMOKE / STEAM REVEAL TRANSITION            */}
      {/* ============================================================ */}
      {isExiting && (
        <div className={styles.smokeLayer}>
          <div className={styles.smokeBackdropBlur} />
          <div className={styles.smokePuffCenter} />
          <div className={styles.smokePuffBottomLeft} />
          <div className={styles.smokePuffTopRight} />
        </div>
      )}
    </div>
  );
}

export default memo(CinematicLoaderComponent);
