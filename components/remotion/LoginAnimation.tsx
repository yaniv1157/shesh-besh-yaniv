import { useCurrentFrame, useVideoConfig, spring, interpolate } from "remotion";

export const LoginAnimation = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const gridOpacity = interpolate(frame, [0, 30], [0, 1], { extrapolateRight: "clamp" });
  const scanX = interpolate(frame, [0, 90], [-100, 110], { extrapolateRight: "clamp" });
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

      {/* Top-left triangles */}
      <div style={{
        position: "absolute", top: 0, left: 0,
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

      {/* Bottom-right triangles */}
      <div style={{
        position: "absolute", bottom: 0, right: 0,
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
