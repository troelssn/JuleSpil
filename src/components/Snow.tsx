// Snowflake positions are picked once per page load, outside render.
const FLAKES = Array.from({ length: 36 }, (_, i) => ({
  left: Math.random() * 100,
  size: 4 + Math.random() * 8,
  duration: 8 + Math.random() * 12,
  delay: -Math.random() * 20,
  drift: (Math.random() - 0.5) * 60,
  key: i,
}));

/** Falling snow in the background. Pure CSS animation, hidden for reduced motion. */
export function Snow() {
  return (
    <div className="snow" aria-hidden="true">
      {FLAKES.map((f) => (
        <span
          key={f.key}
          style={
            {
              left: `${f.left}%`,
              width: f.size,
              height: f.size,
              animationDuration: `${f.duration}s`,
              animationDelay: `${f.delay}s`,
              "--drift": `${f.drift}px`,
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  );
}
