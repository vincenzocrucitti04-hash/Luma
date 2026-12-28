"use client";
import useAtlasMotion from "./useAtlasMotion";
import Gallery from "./Gallery";
import Navigation from "./Navigation";
import { useState, useEffect, useRef, useMemo } from "react";
import {
  Bookmark,
  Plus,
  Minus,
  ArrowUpRight,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  X,
  Grid2x2,
  List,
  Map as MapIcon,
  Upload,
  Info,
  ZoomIn,
} from "lucide-react";
import gsap from "gsap";
import { motion, MotionConfig, useReducedMotion } from "motion/react";
import { get, set } from "idb-keyval";
import rawCatalog from "./catalog.json";
import archiveOrder from "./archive-order.json";
import locations from "./locations.json";
import Sheet from "./Sheet";
const catalog = rawCatalog.map((p) => ({
  ...p,
  site: locations[p.locationId]?.parent ? locations[p.locationId].name : "",
}));
const archiveRank = new Map(archiveOrder.map((id, i) => [id, i]));
const nav = ["Atlante", "Archivio", "Raccolte", "Il progetto"];
const owner = process.env.NODE_ENV === "development";
const coords = (x, y) => [(x - 6) * 7.5, ((47.5 - y) * 100) / 12.2];
function Icon({ icon: I, label, ...props }) {
  return (
    <button title={label} aria-label={label} {...props}>
      <I size={21} strokeWidth={1.6} />
    </button>
  );
}
function Atlas({ photos, browse, open, active, reset }) {
  const box = useRef();
  const [focus, select] = useState(null),
    [zoom, scale] = useState(1);
  const [expanded, expand] = useState(false);
  const [site, setSite] = useState(null);
  const [city, setCity] = useState(null);
  const reduced = useReducedMotion();
  const [manual, setManual] = useState(false);
  useEffect(() => {
    if (zoom < 1.6) setSite(null);
  }, [zoom]);
  function adjust(delta) {
    setManual(true);
    scale((value) =>
      Math.min(3, Math.max(1, Math.round((value + delta) * 100) / 100)),
    );
  }
  function home() {
    setManual(false);
    expand(false);
    setSite(null);
    select(null);
    scale(1);
  }
  useEffect(() => {
    if (!active || reset) home();
  }, [active, reset]);

  useEffect(() => {
    if (!active || !focus) return;
    function handleEscape(event) {
      if (
        event.key !== "Escape" ||
        event.repeat ||
        event.defaultPrevented ||
        document.querySelector("dialog[open]")
      )
        return;
      home();
      box.current
        .querySelector('[aria-pressed="true"]')
        ?.focus({ preventScroll: true });
    }
    document.addEventListener("keydown", handleEscape);
    return () => document.removeEventListener("keydown", handleEscape);
  }, [active, focus]);

  const { places, groups } = useMemo(() => {
    const points = new Map(),
      groups = new Map();
    for (const p of photos) {
      const loc = locations[p.locationId] || p;
      const root = locations[loc.parent] || loc;
      if (!root.lat || !root.lon) continue;
      if (!groups.has(p.place)) groups.set(p.place, []);
      groups.get(p.place).push(p);
      if (!points.has(p.place))
        points.set(p.place, [
          p.place,
          +root.lon,
          +root.lat,
          p.place === "Isole Eolie",
          new Map(),
        ]);
      if (loc.parent) points.get(p.place)[4].set(p.locationId, loc);
    }
    return { places: Array.from(points.values()), groups };
  }, [photos]);
  useEffect(() => {
    let alive = true,
      tween;
    document.fonts.ready.then(() => {
      if (
        alive &&
        !matchMedia("(prefers-reduced-motion: reduce)").matches &&
        !box.current.closest("[data-moving]")
      )
        tween = gsap.fromTo(
          box.current,
          { opacity: 0.78 },
          { opacity: 1, duration: 0.32 },
        );
    });
    return () => {
      alive = false;
      tween?.revert();
    };
  }, []);
  const [a, b] = focus ? coords(focus[1], focus[2]) : [50, 50];
  useAtlasMotion(box, {
    active,
    focus,
    zoom,
    manual,
    reduced,
    places,
    a,
    b,
    setZoom: scale,
  });
  const all = groups.get(city?.[0]) || [];
  const local = site ? all.filter((p) => p.locationId === site) : all;
  const details =
    focus && zoom >= 1.6
      ? [...focus[4]].sort((a, b) => b[1].lat - a[1].lat)
      : [];

  return (
    <main
      tabIndex={0}
      aria-label="Atlante fotografico"
      data-zoomed={zoom > 1}
      hidden={!active}
      className={focus ? "hero focused" : "hero"}
    >
      <section className="intro" inert={!!focus}>
        <small>
          <i /> Atlante fotografico italiano
        </small>
        <h1>Luma</h1>
        <em>L’Italia, nella sua luce.</em>
        <button className="primary" onClick={() => browse("")}>
          Esplora l’archivio <ArrowUpRight size={19} />
        </button>
      </section>
      <div className="map" ref={box}>
        <div className="land">
          <img
            src="/italia.webp"
            srcSet="/italia-400.webp 400w, /italia-700.webp 700w, /italia-1000.webp 1000w, /italia-1400.webp 1400w, /italia.webp 2000w"
            sizes={zoom > 1 ? "2000px" : "(max-width: 850px) and (max-height: 760px) min(74vw, 275px), (max-width: 850px) min(76vw, 38svh), min(48vw, 69vh)"}
            width={2000}
            height={2440}
            alt=""
            draggable={false}
            fetchPriority="high"
          />
          <img
            className="map-shadow"
            src="/shadow.webp"
            width={880}
            height={1056}
            alt=""
            draggable={false}
            fetchPriority="high"
          />
        </div>
        {places.map((c) => {
          const [x, y] = coords(c[1], c[2]),
            n = groups.get(c[0])?.length || 0;
          return (
            <button
              key={c[0]}
              data-place={c[0]}
              aria-pressed={focus?.[0] === c[0]}
              inert={!!focus && focus[0] !== c[0]}
              className={
                "pin " +
                (c[3] ? "left " : "") +
                (n ? "active " : "") +
                (city?.[0] === c[0] ? "chosen" : "")
              }
              style={{
                left: x + "%",
                top: y + "%",
              }}
              onClick={() => {
                if (focus?.[0] === c[0]) return home();
                setManual(false);
                setSite(null);
                setCity(c);
                select(c);
                scale(1.85);
              }}
            >
              <span>
                {c[0]}
                {n ? " · " + n : ""}
              </span>
            </button>
          );
        })}
        {details.map(([key, point], i) => {
          const [x, y] = coords(point.lon, point.lat);
          const dy = (i - (details.length - 1) / 2) * 44;
          return (
            <div
              key={key}
              className="geo"
              style={{ left: x + "%", top: y + "%" }}
            >
              <svg
                width="64"
                height="240"
                viewBox="0 -120 64 240"
                aria-hidden="true"
              >
                <line x1="0" y1="0" x2="46" y2={dy} stroke="currentColor" />
              </svg>
              <button
                aria-pressed={site === key}
                style={{ top: dy }}
                onClick={() => setSite(site === key ? null : key)}
              >
                {point.name}
              </button>
            </div>
          );
        })}
      </div>
      <div className="compass">
        N
        <svg width="46" height="46" viewBox="0 0 46 46">
          <circle
            cx="23"
            cy="23"
            r="20"
            fill="none"
            stroke="#958d79"
            strokeWidth=".6"
          />
          <path d="M23 0L29 25L23 22Z M23 22L17 25L23 46Z" />
          <path d="M23 0L17 25L23 22Z M23 22L29 25L23 46Z" fill="#b9b19e" />
        </svg>
      </div>
      {city && (
        <aside
          className={expanded ? "contact expanded" : "contact"}
          key={city[0]}
          inert={!focus}
        >
          <Icon icon={X} label="Chiudi" onClick={home} />
          <button
            className="expand-contact"
            aria-expanded={expanded}
            onClick={() => expand(!expanded)}
          >
            {expanded ? "Riduci" : "Espandi"}
          </button>
          <small>
            {all[0]?.region || "Italia"} / {local.length} foto
          </small>
          <h2>{site ? locations[site].name : city[0]}</h2>
          {site && (
            <button onClick={() => setSite(null)}>
              Tutte le foto · {city[0]}
            </button>
          )}
          <div className="proofs" key={site || city[0]}>
            {local.map((p, i) => (
              <button key={p.id} onClick={() => open(p, local)}>
                <img
                  loading="lazy"
                  src={p.thumbnail || p.src}
                  alt={p.title}
                />
                <small>{String(i + 1).padStart(2, "0")}</small>
              </button>
            ))}
          </div>
          <button onClick={() => browse(city[0])}>
            Archivio · {city[0]} ↗
          </button>
        </aside>
      )}

      <div className="controls">
        <Icon
          icon={Plus}
          label="Avvicina"
          disabled={zoom >= 3}
          onClick={() => adjust(0.4)}
        />
        <Icon
          icon={Minus}
          label="Allontana"
          disabled={zoom <= 1}
          onClick={() => adjust(-0.4)}
        />
        <Icon icon={MapIcon} label="Mostra tutta la mappa" onClick={home} />
      </div>
      <footer>
        <button onClick={() => browse("")}>
          <ArrowDown size={16} /> Indice fotografico
        </button>
        <span>41°54′ N &nbsp; 12°29′ E</span>
        <span>
          Italia &nbsp; / &nbsp; {String(photos.length).padStart(3, "0")}{" "}
          fotografie
        </span>
      </footer>
    </main>
  );
}
export default function Home() {
  const [page, go] = useState(0),
    [atlasReset, resetAtlas] = useState(0),
    [photos, update] = useState(catalog),
    [sets, save] = useState({ Preferite: [] }),
    [group, choose] = useState(""),
    [filters, filter] = useState({}),
    [list, mode] = useState(false),
    [selection, setSelection] = useState([]),
    [id, show] = useState(null),
    [error, warn] = useState("");
  useEffect(() => {
    get("luma")
      .then((data) => {
        if (data) {
          save(data.sets);
          if (owner)
            update([
              ...catalog,
              ...(data.photos || []).filter(
                (p) => !p.hash && !catalog.some((item) => item.id === p.id),
              ),
            ]);
        }
      })
      .catch(() => warn("Memoria locale non disponibile"));
  }, []);
  async function persist(p = photos, s = sets) {
    try {
      const local = owner ? p.filter((item) => !item.hash) : [];
      await set("luma", { photos: local, sets: s });
      update(p);
      save(s);
      warn("");
      return true;
    } catch {
      warn("Salvataggio non riuscito. Verifica lo spazio disponibile.");
    }
  }
  function route(i) {
    if (i === 0 && page === 0) resetAtlas((k) => k + 1);
    show(null);
    choose("");
    filter({});
    go(i);
    window.scrollTo(0, 0);
  }
  function browse(place) {
    route(1);
    filter({ place: place || "" });
  }
  const results = photos.filter(
    (p) =>
      (!group || sets[group]?.includes(p.id)) &&
      Object.entries(filters).every(
        ([k, v]) =>
          !v ||
          (k === "q"
            ? [p.title, p.place, p.site, p.locality, p.region, p.theme, p.year]
                .join(" ")
                .toLowerCase()
                .includes(v.toLowerCase())
            : p[k] === v),
      ),
  );
  if (page === 1 && !group) {
    results.sort((a, b) =>
      (archiveRank.get(a.id) ?? archiveOrder.length) -
      (archiveRank.get(b.id) ?? archiveOrder.length),
    );
  }
  const sequence = page === 0 ? selection : results;
  const current = sequence.find((p) => p.id === id);
  return (
    <MotionConfig reducedMotion="user">
      <Navigation
        items={nav}
        page={page}
        photos={photos}
        route={route}
        search={(q) => {
          route(1);
          filter({ q });
        }}
      />
      {error && <p role="alert">{error}</p>}
      <Atlas
        active={page === 0}
        reset={atlasReset}
        open={(p, items) => {
          setSelection(items);
          show(p.id);
        }}
        photos={photos}
        browse={browse}
      />
      {current && (
        <Sheet
          current={current}
          results={sequence}
          source={
            page === 0
              ? "all’atlante"
              : group
                ? "alla raccolta"
                : "all’archivio"
          }
          {...{ show, sets, error }}
          change={(s) => persist(photos, s)}
        />
      )}
      {page !== 0 && (
        <motion.article
          key={page}
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <small>
            <i />
            Luma / 0{page}
          </small>
          <h2>{group || nav[page] || "Gestione"}</h2>
          {page === 1 && (
            <>
              <div className="row">
                <input
                  type="search"
                  id="query"
                  placeholder="Cerca fotografie"
                  value={filters.q || ""}
                  onChange={(e) => filter({ ...filters, q: e.target.value })}
                />
                {Object.entries({
                  place: "Luoghi",
                  region: "Regioni",
                  theme: "Temi",
                  year: "Anni",
                })
                  .filter(([k]) => photos.some((p) => p[k]))
                  .map(([k, label]) => (
                    <span key={k}>
                      <select
                        key={k}
                        aria-label={label}
                        value={filters[k] || ""}
                        onChange={(e) =>
                          filter({ ...filters, [k]: e.target.value })
                        }
                      >
                        <option value="" disabled hidden>
                          {label}
                        </option>
                        {[...new Set(photos.map((p) => p[k]).filter(Boolean))]
                          .sort()
                          .map((v) => (
                            <option key={v}>{v}</option>
                          ))}
                      </select>
                      {filters[k] && (
                        <button
                          aria-label={"Rimuovi filtro " + label}
                          onClick={() => filter({ ...filters, [k]: "" })}
                        >
                          <X size={15} />
                        </button>
                      )}
                    </span>
                  ))}
                <button onClick={() => filter({})}>Azzera</button>
                {results.length} foto
                <Icon
                  icon={Grid2x2}
                  label="Griglia"
                  className={!list ? "selected" : ""}
                  onClick={() => mode(false)}
                />
                <Icon
                  icon={List}
                  label="Elenco"
                  className={list ? "selected" : ""}
                  onClick={() => mode(true)}
                />
                {owner && (
                  <button onClick={() => route(4)}>
                    <Upload size={18} /> Gestisci
                  </button>
                )}
              </div>
              {!results.length && (
                <p>
                  {photos.length
                    ? "Nessuna fotografia trovata."
                    : "Il primo volume è in preparazione."}
                </p>
              )}
              <Gallery {...{ results, list, show }} />
            </>
          )}
          {page === 2 && (
            <>
              <form
                className="row"
                onSubmit={(e) => {
                  e.preventDefault();
                  const n = e.target.elements.name.value.trim();
                  if (n && !Object.hasOwn(sets, n)) {
                    persist(photos, { ...sets, [n]: [] });
                    e.target.reset();
                  }
                }}
              >
                <input name="name" required placeholder="Nome della raccolta" />
                <button>
                  <Plus />
                  Crea
                </button>
              </form>
              {Object.entries(sets).map(([k, ids]) => {
                const selected = photos.filter((p) => ids.includes(p.id));
                return (
                  <div className="row" key={k}>
                    {selected.length > 0 && (
                      <img
                        width="80"
                        src={selected[0].thumbnail || selected[0].src}
                        alt=""
                      />
                    )}
                    <button
                      onClick={() => {
                        route(1);
                        choose(k);
                      }}
                    >
                      <em>{k}</em> ({selected.length})
                    </button>
                    <button
                      onClick={() => {
                        const name = prompt("Nuovo nome", k)?.trim();
                        if (name && !Object.hasOwn(sets, name)) {
                          const copy = { ...sets, [name]: ids };
                          delete copy[k];
                          persist(photos, copy);
                        }
                      }}
                    >
                      Rinomina
                    </button>
                    <button
                      onClick={() => {
                        if (confirm("Eliminare la raccolta?")) {
                          const copy = { ...sets };
                          delete copy[k];
                          persist(photos, copy);
                        }
                      }}
                    >
                      Elimina
                    </button>
                  </div>
                );
              })}
              <p>
                Le raccolte restano su questo dispositivo. Apri una fotografia
                nell’archivio per aggiungerla.
              </p>
            </>
          )}
          {page === 3 && (
            <>
              <em>L’Italia, nella sua luce.</em>
              <p>
                Luma raccoglie fotografie d’Italia e le lega ai luoghi in cui
                sono nate. Dalla dorsale degli Appennini alle coste delle isole,
                ogni punto dell’atlante è un ingresso nel territorio.
              </p>
              <p>
                I nomi sulla carta indicano le città. Il numero accanto al nome
                indica gli scatti disponibili.
              </p>
              Rilievo con altitudini amplificate ·{" "}
              <a href="https://github.com/openpolis/geojson-italy">
                Confini ISTAT / Openpolis
              </a>{" "}
              ·{" "}
              <a href="https://github.com/tilezen/joerd/blob/master/docs/attribution.md">
                Terrain Tiles / Mapzen e fonti altimetriche
              </a>
            </>
          )}
          {owner && page === 4 && (
            <Editor
              photos={photos.filter((p) => !p.hash)}
              persist={persist}
              warn={warn}
            />
          )}
        </motion.article>
      )}
    </MotionConfig>
  );
}
function Editor({ photos, persist, warn }) {
  const [drafts, draft] = useState([]);
  async function load(files) {
    for (const f of files)
      try {
        const img = await createImageBitmap(f),
          c = document.createElement("canvas"),
          s = Math.min(1, 2400 / Math.max(img.width, img.height));
        c.width = img.width * s;
        c.height = img.height * s;
        c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
        img.close();
        const ex = await (
          await import("exifr")
        ).default
          .parse(f)
          .catch(() => null);
        const item = {
          id: crypto.randomUUID(),
          src: c.toDataURL("image/jpeg", 0.91),
          title: f.name.split(".")[0],
          year: ex?.DateTimeOriginal?.getFullYear?.(),
          details: [ex?.Make, ex?.Model, ex?.LensModel]
            .filter(Boolean)
            .join(" "),
          lat: ex?.latitude,
          lon: ex?.longitude,
        };
        draft((d) => [...d, item]);
      } catch {
        warn("Impossibile leggere " + f.name);
      }
  }
  return (
    <div
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => {
        e.preventDefault();
        load(e.dataTransfer.files);
      }}
    >
      <p>
        Prove locali sul dispositivo. Per pubblicare consulta
        GUIDA-FOTOGRAFIE.md.
      </p>
      <input
        type="file"
        accept="image/*"
        multiple
        onChange={(e) => load(e.target.files)}
      />
      <button
        onClick={() => {
          const a = document.createElement("a");
          a.href = URL.createObjectURL(new Blob([JSON.stringify(photos)]));
          a.download = "prove-locali.json";
          a.click();
          setTimeout(() => URL.revokeObjectURL(a.href), 2000);
        }}
      >
        Esporta prove locali ↗
      </button>
      {[...drafts, ...photos].map((p) => (
        <form
          key={p.id}
          className="row"
          onSubmit={async (e) => {
            e.preventDefault();
            const data = Object.fromEntries(new FormData(e.target));
            if (!data.gps) {
              data.lat = "";
              data.lon = "";
            }
            if (
              !(await persist([
                { ...p, gps: false, ...data },
                ...photos.filter((x) => x.id !== p.id),
              ]))
            )
              return;
            draft((d) => d.filter((x) => x !== p));
          }}
        >
          <img src={p.src} alt="" />
          {Object.entries({
            title: "Titolo",
            place: "Luogo",
            theme: "Tema",
            year: "Anno",
            details: "Dati tecnici",
            lat: "Latitudine",
            lon: "Longitudine",
          }).map(([k, label]) => (
            <label key={k}>
              {label}{" "}
              <input
                name={k}
                required={!["details", "lat", "lon"].includes(k)}
                defaultValue={p[k]}
                type={["lat", "lon", "year"].includes(k) ? "number" : "text"}
                step="any"
              />
            </label>
          ))}
          <label>
            <input type="checkbox" name="gps" defaultChecked={!!p.gps} />{" "}
            Includi coordinate
          </label>
          <button>Salva</button>
          <button
            type="button"
            onClick={() => {
              if (confirm("Rimuovere lo scatto?")) {
                draft((d) => d.filter((x) => x !== p));
                persist(photos.filter((x) => x !== p));
              }
            }}
          >
            Rimuovi
          </button>
        </form>
      ))}
    </div>
  );
}
