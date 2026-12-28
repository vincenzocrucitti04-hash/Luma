import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { ArrowUpRight, Search, X } from "lucide-react";
import styles from "./Navigation.module.css";

function Brand({ onClick }) {
  return (
    <button
      className={styles.brand}
      onClick={onClick}
      aria-label="Luma, torna all’atlante"
    >
      <svg viewBox="-22 -22 44 44" aria-hidden="true">
        {Array.from({ length: 28 }, (_, i) => (
          <path
            key={i}
            transform={`rotate(${(i * 360) / 28})`}
            d={i % 2 ? "M0 -7V-19" : "M0 -5V-22"}
            stroke="currentColor"
            strokeWidth="1.85"
          />
        ))}
      </svg>
      Luma
    </button>
  );
}

export default function Navigation({ items, page, photos, route, search }) {
  const [panel, setPanel] = useState(null);
  const [query, setQuery] = useState("");
  const dialog = useRef(null);
  const reduced = useReducedMotion();
  const term = query.trim();
  const suggestions = useMemo(() => {
    const values = new Set();
    for (const p of photos) {
      for (const value of [
        p.title,
        p.place,
        p.locality,
        p.site,
        p.region,
        p.theme,
        p.year,
      ])
        if (value) values.add(String(value));
    }
    return Array.from(values, (label) => ({ label, key: label.toLowerCase() }));
  }, [photos]);
  const matches = [];
  if (panel === "search" && term) {
    const text = term.toLowerCase();
    for (const { key, label } of suggestions) {
      if (key.includes(text)) matches.push(label);
      if (matches.length === 5) break;
    }
  }
  function close() {
    dialog.current?.close();
    setPanel(null);
    setQuery("");
  }
  function visit(index) {
    close();
    route(index);
  }
  function submit(q) {
    close();
    search(q);
  }
  useEffect(() => {
    function shortcut(e) {
      if (
        (e.metaKey || e.ctrlKey) &&
        e.key.toLowerCase() === "k" &&
        !document.querySelector("dialog[open]")
      ) {
        e.preventDefault();
        setPanel("search");
      }
    }
    document.addEventListener("keydown", shortcut);
    return () => document.removeEventListener("keydown", shortcut);
  }, []);
  useLayoutEffect(() => {
    if (panel) {
      dialog.current.showModal();
      dialog.current.querySelector("input")?.focus({ preventScroll: true });
    }
  }, [panel]);
  return (
    <>
      <header className={styles.bar}>
        <Brand onClick={() => visit(0)} />
        <nav className={styles.tabs} aria-label="Principale">
          {items.map((label, i) => (
            <button
              key={label}
              aria-current={page === i ? "page" : undefined}
              onClick={() => visit(i)}
            >
              {page === i && (
                <motion.span
                  className={styles.pill}
                  layoutId="current-section"
                  transition={{
                    duration: reduced ? 0 : 0.38,
                    ease: [0.22, 0.72, 0.24, 1],
                  }}
                />
              )}
              <span>{label}</span>
            </button>
          ))}
        </nav>
        <div className={styles.actions}>
          <button
            aria-label="Cerca"
            aria-keyshortcuts="Control+k Meta+k"
            aria-haspopup="dialog"
            onClick={() => setPanel("search")}
          >
            <Search size={21} strokeWidth={1.6} />
          </button>
          <button
            aria-label="Menu"
            aria-haspopup="dialog"
            onClick={() => setPanel("menu")}
          >
            <span className={styles.lines} />
          </button>
        </div>
      </header>
      <dialog
        ref={dialog}
        className={panel === "menu" ? styles.menu : styles.search}
        aria-label={panel === "menu" ? "Indice" : "Ricerca"}
        onCancel={(e) => {
          e.preventDefault();
          close();
        }}
        onClick={(e) => {
          if (panel === "search" && e.target === e.currentTarget) close();
        }}
      >
        {panel === "menu" ? (
          <>
            <div className={styles.top}>
              <Brand onClick={() => visit(0)} />
              <button onClick={close}>
                Chiudi <span className={styles.lines} />
              </button>
            </div>
            <nav aria-label="Indice">
              {items.map((label, i) => (
                <button
                  key={label}
                  aria-current={page === i ? "page" : undefined}
                  onClick={() => visit(i)}
                  style={{ "--order": i }}
                >
                  <small>0{i + 1}</small>
                  {label}
                  <ArrowUpRight strokeWidth={1.2} />
                </button>
              ))}
            </nav>
            <em>L’Italia, nella sua luce.</em>
          </>
        ) : (
          <div className={styles.finder}>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                submit(term);
              }}
            >
              <button aria-label="Conferma ricerca">
                <Search size={20} />
              </button>
              <input
                aria-label="Cerca nell’archivio"
                placeholder="Cerca luoghi, fotografie, temi…"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
              <button type="button" aria-label="Chiudi ricerca" onClick={close}>
                <X size={20} />
              </button>
            </form>
            {term && (
              <div className={styles.results} aria-live="polite">
                {matches.length
                  ? matches.map((v) => (
                      <button key={v} onClick={() => submit(v)}>
                        {v}
                        <ArrowUpRight size={16} />
                      </button>
                    ))
                  : "Nessun suggerimento"}
              </div>
            )}
          </div>
        )}
      </dialog>
    </>
  );
}
