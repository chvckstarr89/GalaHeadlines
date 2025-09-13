import React from "react";
import { motion } from "framer-motion";

/**
 * ✅ Works with your stack (Vite + React 18 + TS + Tailwind + Framer Motion)
 *
 * What was likely wrong before:
 * 1) `"use client"` is a Next.js directive — not needed in Vite/React.
 * 2) Import was `motion/react` but your stack lists **Framer Motion**, so it should be `framer-motion`.
 * 3) Missing/undefined `AuroraBackground` component.
 *
 * This single file gives you a drop-in Aurora background + a demo section.
 * - No custom Tailwind config required
 * - Uses performant, animating gradient blobs with blur + blend modes
 * - Provides a reusable <AuroraBackground> wrapper that accepts children
 */

/** Utility: a reusable animated blob */
const Blob: React.FC<{
  size?: number; // px
  hue?: string; // any CSS color
  initial?: { x: number; y: number };
  animate?: { x: number[]; y: number[]; scale?: number[] };
  duration?: number; // seconds
  opacity?: number; // 0..1
}> = ({
  size = 600,
  hue = "#22d3ee", // cyan-400ish
  initial = { x: 0, y: 0 },
  animate = { x: [0, 100, -50, 0], y: [0, -80, 60, 0], scale: [1, 1.1, 0.95, 1] },
  duration = 16,
  opacity = 0.55,
}) => {
  return (
    <motion.div
      initial={{ x: initial.x, y: initial.y, scale: 1 }}
      animate={{ x: animate.x, y: animate.y, scale: animate.scale }}
      transition={{ duration, ease: "easeInOut", repeat: Infinity }}
      aria-hidden
      className="pointer-events-none absolute rounded-full mix-blend-screen blur-3xl md:blur-[80px] will-change-transform"
      style={{
        width: size,
        height: size,
        opacity,
        background: `radial-gradient(35% 35% at 50% 50%, ${hue}, transparent 70%)`,
      }}
    />
  );
};

/**
 * AuroraBackground: a full-viewport animated backdrop.
 * Place as a wrapper at your layout/page root and render content via children.
 */
export const AuroraBackground: React.FC<{
  className?: string;
  children?: React.ReactNode;
}> = ({ className = "", children }) => {
  return (
    <div
      className={`relative min-h-screen w-full overflow-hidden bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950 text-white ${className}`}
    >
      {/* Subtle noise layer for texture (optional) */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-[0.07]"
        style={{
          backgroundImage:
            "radial-gradient(rgba(255,255,255,0.25) 1px, transparent 1px)",
          backgroundSize: "20px 20px",
          maskImage:
            "linear-gradient(to bottom, transparent 0%, black 15%, black 85%, transparent 100%)",
        }}
      />

      {/* Animated color blobs (aurora) */}
      <div className="absolute inset-0 -z-10">
        {/* Top-left teal */}
        <Blob
          hue="#22d3ee"
          size={700}
          initial={{ x: -200, y: -200 }}
          animate={{ x: [-200, -120, -260, -200], y: [-200, -260, -160, -200], scale: [1, 1.1, 0.95, 1] }}
          duration={22}
          opacity={0.55}
        />
        {/* Top-right green */}
        <Blob
          hue="#34d399"
          size={620}
          initial={{ x: 300, y: -220 }}
          animate={{ x: [300, 260, 340, 300], y: [-220, -260, -180, -220], scale: [1, 0.9, 1.05, 1] }}
          duration={18}
          opacity={0.5}
        />
        {/* Bottom-left indigo */}
        <Blob
          hue="#6366f1"
          size={760}
          initial={{ x: -260, y: 320 }}
          animate={{ x: [-260, -200, -300, -260], y: [320, 360, 280, 320], scale: [1, 1.08, 0.92, 1] }}
          duration={26}
          opacity={0.45}
        />
        {/* Bottom-right pink */}
        <Blob
          hue="#f472b6"
          size={700}
          initial={{ x: 240, y: 360 }}
          animate={{ x: [240, 300, 200, 240], y: [360, 300, 420, 360], scale: [1, 1.06, 0.94, 1] }}
          duration={24}
          opacity={0.5}
        />
      </div>

      {/* A soft vignette to keep edges dark for contrast */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(100% 100% at 50% 0%, transparent 0%, rgba(0,0,0,0.25) 100%)",
        }}
      />

      {/* Foreground content container */}
      <div className="relative z-10">{children}</div>
    </div>
  );
};

/**
 * Demo usage: replace with your Headlines UI. This just shows the wrapper in action.
 * If you're using Wouter, mount <AuroraBackgroundDemo/> on a route.
 */
const AuroraBackgroundDemo: React.FC = () => {
  return (
    <AuroraBackground>
      <motion.div
        initial={{ opacity: 0, y: 40 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.4 }}
        transition={{ delay: 0.2, duration: 0.8, ease: "easeOut" }}
        className="mx-auto flex min-h-screen max-w-4xl flex-col items-center justify-center gap-6 px-6 text-center"
      >
        <h1 className="text-4xl font-bold tracking-tight md:text-6xl">
          Bellagala Weekly Headlines
        </h1>
        <p className="text-balance text-lg/7 text-white/80 md:text-xl/8">
          A smooth Aurora backdrop that actually works with Vite + React + Tailwind + Framer Motion. ✨
        </p>
        <div className="rounded-2xl border border-white/10 bg-white/5 p-4 backdrop-blur-md md:p-8">
          <p className="max-w-prose text-left text-white/90">
            Drop your masonry grid here and route it with <code>Wouter</code>. This card uses a light
            glassmorphism style so text stays readable over the moving lights.
          </p>
        </div>
      </motion.div>
    </AuroraBackground>
  );
};

export default AuroraBackgroundDemo;
