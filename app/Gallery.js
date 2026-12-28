import { useEffect, useState } from "react";

export default function Gallery({ results, list, show }) {
  const [width, setWidth] = useState(1200);
  useEffect(() => {
    function resize() {
      setWidth(window.innerWidth);
    }
    resize();
    window.addEventListener("resize", resize);
    return () => window.removeEventListener("resize", resize);
  }, []);
  const count = list ? 1 : width <= 850 ? 2 : 3;
  const rows = [];
  for (let start = 0; start < results.length; start += count) {
    const row = results.slice(start, start + count);
    // Proportional tracks keep mixed orientations aligned without cropping.
    const tracks = list
      ? ["minmax(0, 1fr)"]
      : Array.from({ length: count }, (_, i) => {
          const photo = row[i];
          return `minmax(0, ${photo?.width / photo?.height || 0.75}fr)`;
        });
    rows.push(
      <div
        key={start}
        className="photo-row"
        style={{ gridTemplateColumns: tracks.join(" ") }}
      >
        {row.map((p, index) => (
          <button key={p.id} onClick={() => show(p.id)}>
            <img
              loading="lazy"
              decoding="async"
              width={p.width}
              height={p.height}
              src={(list ? p.thumbnail : p.preview) || p.src}
              alt={p.title}
            />
            <span className="caption">
              <span className="photo-number">
                {String(start + index + 1).padStart(3, "0")}
              </span>
              <span>
                {p.title}
                <span className="photo-place">
                  {[p.place, p.year].filter(Boolean).join(" · ")}
                </span>
              </span>
            </span>
          </button>
        ))}
      </div>,
    );
  }
  return <div className={list ? "photos list" : "photos"}>{rows}</div>;
}
