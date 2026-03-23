import { useCurrentFrame, useVideoConfig, spring, interpolate } from "remotion";

export const RegisterAnimation = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  // Background grid pulse
  const gridOpacity = interpolate(frame, [0, 30], [0, 1], { extrapolateRight: "clamp" });

  // Scan line across the whole bg
  const scanX = interpolate(frame, [0, 90], [-100, 110], { extrapolateRight: "clamp" });

  // Card slides up from below
  const cardY = spring({ frame, fps, from: 80, to: 0, durationInFrames: 35, config: { damping: 12, stiffness: 120 } });
  const cardOpacity = interpolate(frame, [0, 20], [0, 1], { extrapolateRight: "clamp" });

  // Title appears
  const titleScale = spring({ frame: Math.max(0, frame - 20), fps, from: 0.8, to: 1, durationInFrames: 20 });
  const titleOpacity = interpolate(frame, [20, 38], [0, 1], { extrapolateRight: "clamp" });

  // Fields slide in one by one
  const field1Y = spring({ frame: Math.max(0, frame - 30), fps, from: 30, to: 0, durationInFrames: 22, config: { damping: 10 } });
  const field1O = interpolate(frame, [30, 44], [0, 1], { extrapolateRight: "clamp" });

  const field2Y = spring({ frame: Math.max(0, frame - 38), fps, from: 30, to: 0, durationInFrames: 22, config: { damping: 10 } });
  const field2O = interpolate(frame, [38, 52], [0, 1], { extrapolateRight: "clamp" });

  const field3Y = spring({ frame: Math.max(0, frame - 46), fps, from: 30, to: 0, durationInFrames: 22, config: { damping: 10 } });
  const field3O = interpolate(frame, [46, 60], [0, 1], { extrapolateRight: "clamp" });

  // Button pops in
  const btnScale = spring({ frame: Math.max(0, frame - 60), fps, from: 0, to: 1, durationInFrames: 18, config: { damping: 7, stiffness: 200 } });
  const btnOpacity = interpolate(frame, [60, 72], [0, 1], { extrapolateRight: "clamp" });

  // Button glow pulse after it appears
  const glowSize = interpolate(frame, [72, 90], [0, 28], { extrapolateRight: "clamp" });

  // Triangles decorative — top corners
  const triScale = spring({ frame: Math.max(0, frame - 5), fps, from: 0, to: 1, durationInFrames: 25, config: { damping: 8 } });

  return (
    <div style={{
      width: "100%", height: "100%",
      background: "linear-gradient(135deg, #060f1e 0%, #0a1829 100%)",
      position: "relative", overflow: "hidden",
    }}>

      {/* Grid background */}
      <div style={{
        position: "absolute", inset: 0, opacity: gridOpacity,
        backgroundImage: "linear-gradient(rgba(0,200,255,0.06) 1px,transparent 1px),linear-gradient(90deg,rgba(0,200,255,0.06) 1px,transparent 1px)",
        backgroundSize: "36px 36px",
      }} />

      {/* Diagonal scan flash */}
      <div style={{
        position: "absolute", top: 0, bottom: 0,
        left: `${scanX}%`, width: "8%",
        background: "linear-gradient(90deg,transparent,rgba(0,200,255,0.08),transparent)",
        transform: "skewX(-15deg)",
      }} />

      {/* Top-right triangles */}
      <div style={{
        position: "absolute", top: 0, right: 0,
        display: "flex", gap: 6, padding: "0 16px",
        transform: `scaleY(${triScale})`, transformOrigin: "top center",
      }}>
        {[0,1,2,3,4,5,6].map(i => (
          <div key={i} style={{
            width: 40, height: 160,
            clipPath: "polygon(50% 100%,0% 0%,100% 0%)",
            background: i % 2 === 0
              ? "linear-gradient(to bottom,rgba(0,200,255,0.45),transparent)"
              : "linear-gradient(to bottom,rgba(30,80,180,0.55),transparent)",
          }} />
        ))}
      </div>

      {/* Bottom-left triangles */}
      <div style={{
        position: "absolute", bottom: 0, left: 0,
        display: "flex", gap: 6, padding: "0 16px",
        transform: `scaleY(${triScale})`, transformOrigin: "bottom center",
      }}>
        {[0,1,2,3,4,5,6].map(i => (
          <div key={i} style={{
            width: 40, height: 160,
            clipPath: "polygon(50% 0%,0% 100%,100% 100%)",
            background: i % 2 === 0
              ? "linear-gradient(to top,rgba(0,200,255,0.45),transparent)"
              : "linear-gradient(to top,rgba(30,80,180,0.55),transparent)",
          }} />
        ))}
      </div>

      {/* Center glow */}
      <div style={{
        position: "absolute", top: "50%", left: "50%",
        transform: "translate(-50%,-50%)",
        width: 600, height: 500, borderRadius: "50%",
        background: "radial-gradient(ellipse,rgba(0,200,255,0.07) 0%,transparent 70%)",
      }} />
    </div>
  );
};
