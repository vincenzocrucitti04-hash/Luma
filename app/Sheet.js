import { useRef, useLayoutEffect } from "react";
import { motion } from "motion/react";
import { ArrowLeft, ArrowRight, Bookmark, ArrowUpLeft } from "lucide-react";
export default function Sheet({
  current: p,
  results,
  show,
  sets,
  change,
  error,
  source,
}) {
  const ref = useRef(),
    start = useRef();
  const i = results.indexOf(p);
  const at = (n) => results[(i + n + results.length) % results.length];
  function next(n) {
    show(at(n).id);
    ref.current.scrollTop = 0;
  }
  useLayoutEffect(() => {
    const node = ref.current;
    node.showModal();
    return () => node.close();
  }, []);
  const place = p.site || p.locality || p.place;
  return (
    <dialog
      className="sheet"
      ref={ref}
      aria-label="Scheda fotografica"
      onCancel={(e) => {
        e.preventDefault();
        show(null);
      }}
      onKeyDown={(e) => {
        if (e.key === "ArrowRight") next(1);
        if (e.key === "ArrowLeft") next(-1);
      }}
    >
      <div className="sheet-head">
        <button onClick={() => show(null)}>
          <ArrowUpLeft />
          Torna {source}
        </button>
        <small>
          {String(i + 1).padStart(3, "0")} /{" "}
          {String(results.length).padStart(3, "0")}
        </small>
      </div>
      <div className="spread">
        <div
          className="print"
          onTouchStart={(e) => (start.current = e.touches[0])}
          onTouchEnd={(e) => {
            if (!start.current) return;
            const d = start.current.clientX - e.changedTouches[0].clientX;
            if (
              Math.abs(d) > 65 &&
              Math.abs(d) >
                Math.abs(start.current.clientY - e.changedTouches[0].clientY)
            )
              next(Math.sign(d));
          }}
        >
          <motion.img
            key={p.id}
            src={p.src}
            alt={p.title}
            initial={{ opacity: 0.4 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.26 }}
          />
        </div>
        <section key={p.id}>
          <small>
            {p.region || "Italia"} · {p.theme}
          </small>
          <h2>{p.title}</h2>
          <em>{[place, p.year].filter(Boolean).join(" · ")}</em>
          {p.provisional && <div>Località indicativa</div>}
          {p.details && <p>{p.details}</p>}
          <details>
            <summary>
              <Bookmark size={18} /> Salva nelle raccolte
            </summary>
            {Object.entries(sets).map(([k, v]) => (
              <button
                key={k}
                aria-pressed={v.includes(p.id)}
                onClick={() =>
                  change({
                    ...sets,
                    [k]: v.includes(p.id)
                      ? v.filter((x) => x !== p.id)
                      : [...v, p.id],
                  })
                }
              >
                {v.includes(p.id) ? "✓ " : ""}
                {k}
              </button>
            ))}
            {!Object.keys(sets).length &&
              "Crea una raccolta nella sezione Raccolte."}
            {error}
          </details>
        </section>
      </div>
      {results.length > 1 && (
        <div className="neighbors">
          {[-1, 1].map((n) => (
            <button key={n} onClick={() => next(n)}>
              {n < 0 ? <ArrowLeft /> : <ArrowRight />}
              <img src={at(n).thumbnail || at(n).src} alt="" />
              {n < 0 ? "Precedente" : "Successiva"}
            </button>
          ))}
        </div>
      )}
    </dialog>
  );
}
