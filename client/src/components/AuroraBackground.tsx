import { motion } from "framer-motion";

/**
 * ✅ Works with Vite + React 18 + TS + Tailwind + Framer Motion
 * 
 * Performant animated Aurora background using gradient blobs with blur + blend modes
 * Provides a reusable <AuroraBackground> wrapper that accepts children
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
 * AuroraBackground: a full-viewport animated backdrop with light/dark mode support.
 * Place as a wrapper at your layout/page root and render content via children.
 */
export const AuroraBackground: React.FC<{
  className?: string;
  children?: React.ReactNode;
  theme?: 'light' | 'dark';
}> = ({ className = "", children, theme = 'light' }) => {
  const isLight = theme === 'light';
  
  return (
    <div
      className={`relative min-h-screen w-full overflow-hidden ${
        isLight 
          ? 'bg-gradient-to-b from-white via-gray-50 to-white text-gray-900' 
          : 'bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950 text-white'
      } ${className}`}
    >
      {/* Subtle noise layer for texture */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-[0.07]"
        style={{
          backgroundImage: isLight
            ? "radial-gradient(rgba(0,0,0,0.15) 1px, transparent 1px)"
            : "radial-gradient(rgba(255,255,255,0.25) 1px, transparent 1px)",
          backgroundSize: "20px 20px",
          maskImage:
            "linear-gradient(to bottom, transparent 0%, black 15%, black 85%, transparent 100%)",
        }}
      />

      {/* Animated color blobs (aurora) */}
      <div className="absolute inset-0 -z-10">
        {isLight ? (
          // Light mode: Bellagala brand colors
          <>
            {/* Top-left: Coral primary */}
            <Blob
              hue="#DD7D78"
              size={700}
              initial={{ x: -200, y: -200 }}
              animate={{ x: [-200, -120, -260, -200], y: [-200, -260, -160, -200], scale: [1, 1.1, 0.95, 1] }}
              duration={22}
              opacity={0.15}
            />
            {/* Top-right: Light pink */}
            <Blob
              hue="#F5C4BF"
              size={620}
              initial={{ x: 300, y: -220 }}
              animate={{ x: [300, 260, 340, 300], y: [-220, -260, -180, -220], scale: [1, 0.9, 1.05, 1] }}
              duration={18}
              opacity={0.18}
            />
            {/* Bottom-left: Peach */}
            <Blob
              hue="#FCCCB8"
              size={760}
              initial={{ x: -260, y: 320 }}
              animate={{ x: [-260, -200, -300, -260], y: [320, 360, 280, 320], scale: [1, 1.08, 0.92, 1] }}
              duration={26}
              opacity={0.12}
            />
            {/* Bottom-right: Orange */}
            <Blob
              hue="#F58E5F"
              size={700}
              initial={{ x: 240, y: 360 }}
              animate={{ x: [240, 300, 200, 240], y: [360, 300, 420, 360], scale: [1, 1.06, 0.94, 1] }}
              duration={24}
              opacity={0.16}
            />
            {/* Additional subtle teal accent */}
            <Blob
              hue="#26464F"
              size={500}
              initial={{ x: 0, y: 150 }}
              animate={{ x: [-50, 50, -30, 0], y: [150, 100, 200, 150], scale: [1, 0.9, 1.1, 1] }}
              duration={20}
              opacity={0.08}
            />
          </>
        ) : (
          // Dark mode: Original colors
          <>
            <Blob
              hue="#22d3ee"
              size={700}
              initial={{ x: -200, y: -200 }}
              animate={{ x: [-200, -120, -260, -200], y: [-200, -260, -160, -200], scale: [1, 1.1, 0.95, 1] }}
              duration={22}
              opacity={0.55}
            />
            <Blob
              hue="#34d399"
              size={620}
              initial={{ x: 300, y: -220 }}
              animate={{ x: [300, 260, 340, 300], y: [-220, -260, -180, -220], scale: [1, 0.9, 1.05, 1] }}
              duration={18}
              opacity={0.5}
            />
            <Blob
              hue="#6366f1"
              size={760}
              initial={{ x: -260, y: 320 }}
              animate={{ x: [-260, -200, -300, -260], y: [320, 360, 280, 320], scale: [1, 1.08, 0.92, 1] }}
              duration={26}
              opacity={0.45}
            />
            <Blob
              hue="#f472b6"
              size={700}
              initial={{ x: 240, y: 360 }}
              animate={{ x: [240, 300, 200, 240], y: [360, 300, 420, 360], scale: [1, 1.06, 0.94, 1] }}
              duration={24}
              opacity={0.5}
            />
          </>
        )}
      </div>

      {/* A soft vignette for contrast */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{
          background: isLight
            ? "radial-gradient(100% 100% at 50% 0%, transparent 0%, rgba(255,255,255,0.3) 100%)"
            : "radial-gradient(100% 100% at 50% 0%, transparent 0%, rgba(0,0,0,0.25) 100%)",
        }}
      />

      {/* Foreground content container */}
      <div className="relative z-10">{children}</div>
    </div>
  );
};

export default AuroraBackground;