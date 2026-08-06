import React, { useContext, useEffect, useRef, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { Context } from "../store/appContext";

// ── Zonas de medición ──────────────────────────────────────────────────────────
const ZONAS = [
  ["Capó",             "capo"],
  ["Techo",            "techo"],
  ["Portón",           "porton"],
  ["Puerta izq.",      "puertaIzq"],
  ["Puerta der.",      "puertaDer"],
  ["Aleta del. izq.",  "aletaDelIzq"],
  ["Aleta del. der.",  "aletaDelDer"],
  ["Aleta tras. izq.", "aletaTrasIzq"],
  ["Aleta tras. der.", "aletaTrasDer"],
];

const emptyMedicion = () =>
  Object.fromEntries(
    ZONAS.flatMap(([, key]) => [
      [`${key}EspesorInicial`, ""],
      [`${key}BrilloInicial`,  ""],
      [`${key}EspesorFinal`,   ""],
      [`${key}BrilloFinal`,    ""],
    ])
  );

const EMPTY_FORM = {
  diagnostico:   "",
  intervencion:  "",
  resultado:     "",
  fechaEntrada:  "",
  fechaEntrega:  "",
  ...emptyMedicion(),
};

const storageKey = (id) => `sw-dossier-${id}`;

const formatDate = (value) => {
  if (!value) return "—";
  const d = new Date(value + (value.includes("T") ? "" : "T12:00:00"));
  if (isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("es-ES", { day: "2-digit", month: "2-digit", year: "numeric" });
};

// ── Estilos inline del documento (heredados de la app estática) ───────────────
const D = {
  doc: {
    width: "min(100%, 720px)", margin: "0 auto",
    background: "#f8f6f1", boxShadow: "0 20px 50px rgba(48,40,26,0.15)",
    fontFamily: "Manrope, Arial, sans-serif",
  },
  cover: {
    minHeight: 360, padding: 32, background: "#fff", color: "#1e1b18",
    display: "flex", flexDirection: "column", borderTop: "5px solid #c79b48",
  },
  coverHead: {
    display: "flex", alignItems: "flex-start", justifyContent: "space-between",
    gap: 20, fontSize: "0.6rem", fontFamily: "'DM Mono', monospace",
    letterSpacing: "0.1em", fontWeight: 500,
  },
  logoFrame: { display: "block", width: 178, height: 58, overflow: "hidden", flexShrink: 0 },
  logo: { display: "block", width: "100%", height: "100%", objectFit: "cover", transform: "scale(1.7)", transformOrigin: "center" },
  coverCopy: { margin: "auto 0 28px" },
  kicker: { fontFamily: "'DM Mono', monospace", fontSize: "0.68rem", letterSpacing: "0.13em", margin: "0 0 10px", color: "#625f59" },
  gold: { color: "#c79b48" },
  h2: { fontFamily: "'Playfair Display', serif", fontSize: "clamp(2rem,4vw,3.2rem)", lineHeight: 1.04, margin: "0 0 12px", fontWeight: 700 },
  vehicleData: { margin: 0, display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 14, borderTop: "1px solid #c79b48", paddingTop: 15 },
  dt: { fontSize: "0.55rem", fontFamily: "'DM Mono', monospace", letterSpacing: "0.08em", color: "#7a7470", textTransform: "uppercase", margin: 0 },
  dd: { fontSize: "0.72rem", marginTop: 3, marginBottom: 0, fontWeight: 600 },
  inside: { padding: "42px" },
  h3: { fontFamily: "'Playfair Display', serif", fontSize: "1.65rem", lineHeight: 1.15, margin: "0 0 13px", fontWeight: 700 },
  bodyCopy: { whiteSpace: "pre-line", color: "#45413d", margin: "0 0 32px", fontSize: "0.92rem", lineHeight: 1.6 },
  sectionKicker: { fontFamily: "'DM Mono', monospace", fontSize: "0.68rem", letterSpacing: "0.13em", margin: "32px 0 10px", color: "#625f59" },
  measureTable: { border: "1px solid #d9d2c7", marginBottom: 28 },
  measureHead: { display: "grid", gridTemplateColumns: "1.4fr repeat(4,1fr)", background: "#f8f6f1", fontSize: "0.58rem", fontFamily: "'DM Mono', monospace", letterSpacing: "0.07em", textTransform: "uppercase", color: "#817d75" },
  measureRow: { display: "grid", gridTemplateColumns: "1.4fr repeat(4,1fr)", borderTop: "1px solid #d9d2c7" },
  cell: { padding: "8px 9px", fontSize: "0.72rem" },
  footer: { fontFamily: "'DM Mono', monospace", fontSize: "0.58rem", letterSpacing: "0.08em", borderTop: "1px solid #d9d2c7", marginTop: 36, paddingTop: 12, color: "#817d75" },
};

// ── Componente principal ───────────────────────────────────────────────────────
const DossierPage = () => {
  const { inspeccion_id } = useParams();
  const { actions } = useContext(Context);
  const navigate = useNavigate();

  const [inspeccion, setInspeccion] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [form, setForm] = useState(EMPTY_FORM);
  const [fotos, setFotos] = useState([]); // [{ slot, url, caption }]
  const fileRefs = useRef({});

  // Cargar inspección
  useEffect(() => {
    let active = true;
    setLoading(true);
    actions.getInspeccion(Number(inspeccion_id))
      .then((data) => {
        if (!active) return;
        setInspeccion(data);
        // Restaurar borrador guardado, pre-rellenar fechas si no hay borrador
        const saved = JSON.parse(localStorage.getItem(storageKey(inspeccion_id)) || "null");
        if (saved) {
          setForm((prev) => ({ ...prev, ...saved }));
        } else {
          setForm((prev) => ({
            ...prev,
            fechaEntrada: data.fecha_entrada ? data.fecha_entrada.slice(0, 10) : "",
          }));
        }
      })
      .catch((err) => {
        if (!active) return;
        setError(err?.message || "No se pudo cargar la inspección");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [actions, inspeccion_id]);

  // Autoguardado en localStorage al cambiar el formulario
  useEffect(() => {
    if (!inspeccion) return;
    localStorage.setItem(storageKey(inspeccion_id), JSON.stringify(form));
  }, [form, inspeccion, inspeccion_id]);

  const set = (field) => (e) => setForm((prev) => ({ ...prev, [field]: e.target.value }));

  const addFoto = (slot, caption, file) => {
    const url = URL.createObjectURL(file);
    setFotos((prev) => {
      const filtered = prev.filter((f) => f.slot !== slot);
      return [...filtered, { slot, url, caption }];
    });
  };

  const removeFoto = (slot) => {
    setFotos((prev) => prev.filter((f) => f.slot !== slot));
    if (fileRefs.current[slot]) fileRefs.current[slot].value = "";
  };

  const hasAnyMedicion = ZONAS.some(([, key]) =>
    form[`${key}EspesorInicial`] || form[`${key}BrilloInicial`] ||
    form[`${key}EspesorFinal`]   || form[`${key}BrilloFinal`]
  );

  if (loading) return <div style={{ padding: "3rem", textAlign: "center", color: "var(--sw-muted)" }}>Cargando…</div>;
  if (error)   return <div style={{ padding: "3rem", textAlign: "center", color: "#f87171" }}>{error}</div>;
  if (!inspeccion) return null;

  const FOTO_SLOTS = [
    { slot: "microscopio",      caption: "Microscopio · Estado de la pintura" },
    { slot: "glossometro",      caption: "Glossómetro · Lectura de brillo"     },
    { slot: "espectrofotometro",caption: "Espectrofotómetro · Control de color" },
    { slot: "detalle",          caption: "Detalle · Acabado final"              },
  ];

  return (
    <>
      {/* ── Barra de acciones ── */}
      <div className="sw-veh-hero print-hide">
        <div className="sw-veh-hero-inner container">
          <div className="sw-veh-hero-body">
            <button className="btn btn-outline-secondary" onClick={() => navigate(-1)}>← Volver</button>
            <div style={{ flex: 1 }}>
              <p className="sw-home-eyebrow" style={{ marginBottom: 0 }}>
                Proyecto · {inspeccion.matricula || `#${inspeccion_id}`}
              </p>
              <h1 className="sw-veh-hero-title">Dossier de intervención técnica</h1>
            </div>
            <button className="sw-ent-submit-btn" onClick={() => window.print()}>
              <i className="fas fa-print" style={{ marginRight: 6 }} />
              Imprimir / PDF
            </button>
          </div>
        </div>
      </div>

      <div className="container" style={{ paddingTop: "1.5rem", paddingBottom: "3rem" }}>
        <div className="doc-layout-grid" style={{ display: "grid", gridTemplateColumns: "minmax(300px, 480px) minmax(0, 1fr)", gap: 36, alignItems: "start" }}>

          {/* ── Formulario (izquierda) ── */}
          <div className="sw-ent-card print-hide" style={{ position: "sticky", top: 80 }}>
            <div className="sw-ent-card-body" style={{ display: "grid", gap: "1rem" }}>

              <p style={{ fontWeight: 700, fontSize: "0.85rem", color: "var(--sw-text)", marginBottom: 0 }}>
                Datos del dossier
              </p>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.75rem" }}>
                <label style={{ display: "grid", gap: "0.4rem", fontSize: "0.75rem", fontWeight: 600, color: "var(--sw-muted)" }}>
                  Fecha de entrada
                  <input className="form-control sw-pinput" type="date" value={form.fechaEntrada} onChange={set("fechaEntrada")} />
                </label>
                <label style={{ display: "grid", gap: "0.4rem", fontSize: "0.75rem", fontWeight: 600, color: "var(--sw-muted)" }}>
                  Fecha de entrega
                  <input className="form-control sw-pinput" type="date" value={form.fechaEntrega} onChange={set("fechaEntrega")} />
                </label>
              </div>

              <label style={{ display: "grid", gap: "0.4rem", fontSize: "0.75rem", fontWeight: 600, color: "var(--sw-muted)" }}>
                Estado inicial del vehículo (diagnóstico)
                <textarea className="form-control sw-pinput" rows={4} value={form.diagnostico} onChange={set("diagnostico")}
                  placeholder="Describe el estado del vehículo y los defectos encontrados." />
              </label>

              {/* Tabla de mediciones */}
              <div>
                <p style={{ fontSize: "0.75rem", fontWeight: 600, color: "var(--sw-muted)", marginBottom: "0.5rem" }}>
                  Mediciones (espesor μm · brillo GU)
                </p>
                <div style={{ overflowX: "auto", border: "1px solid var(--sw-border)", borderRadius: 6 }}>
                  <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.72rem" }}>
                    <thead>
                      <tr style={{ background: "var(--sw-surface-2)", color: "var(--sw-muted)" }}>
                        <th style={{ padding: "6px 8px", fontWeight: 600, textAlign: "left" }}>Zona</th>
                        {["Esp. ini", "Bri. ini", "Esp. fin", "Bri. fin"].map((h) => (
                          <th key={h} style={{ padding: "6px 6px", fontWeight: 600, textAlign: "center" }}>{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {ZONAS.map(([label, key]) => (
                        <tr key={key} style={{ borderTop: "1px solid var(--sw-border)" }}>
                          <td style={{ padding: "4px 8px", fontWeight: 600 }}>{label}</td>
                          {[`${key}EspesorInicial`, `${key}BrilloInicial`, `${key}EspesorFinal`, `${key}BrilloFinal`].map((field) => (
                            <td key={field} style={{ padding: "2px 3px" }}>
                              <input
                                style={{ width: 58, border: "1px solid var(--sw-border)", background: "var(--sw-surface)", color: "var(--sw-text)", padding: "4px 5px", fontSize: "0.72rem", textAlign: "center" }}
                                value={form[field]}
                                onChange={set(field)}
                                placeholder="—"
                              />
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <label style={{ display: "grid", gap: "0.4rem", fontSize: "0.75rem", fontWeight: 600, color: "var(--sw-muted)" }}>
                Intervención realizada
                <textarea className="form-control sw-pinput" rows={4} value={form.intervencion} onChange={set("intervencion")}
                  placeholder="Lavado técnico, descontaminación, corrección, protección…" />
              </label>

              <label style={{ display: "grid", gap: "0.4rem", fontSize: "0.75rem", fontWeight: 600, color: "var(--sw-muted)" }}>
                Resultado y recomendaciones
                <textarea className="form-control sw-pinput" rows={4} value={form.resultado} onChange={set("resultado")}
                  placeholder="Acabado final, protección aplicada y pautas de mantenimiento." />
              </label>

              {/* Fotos */}
              <div>
                <p style={{ fontSize: "0.75rem", fontWeight: 600, color: "var(--sw-muted)", marginBottom: "0.5rem" }}>
                  Evidencias visuales (opcional)
                </p>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                  {FOTO_SLOTS.map(({ slot, caption }) => {
                    const foto = fotos.find((f) => f.slot === slot);
                    return (
                      <div key={slot}>
                        {foto ? (
                          <div style={{ position: "relative" }}>
                            <img src={foto.url} alt={caption} style={{ width: "100%", aspectRatio: "3/2", objectFit: "cover", display: "block" }} />
                            <button
                              type="button"
                              onClick={() => removeFoto(slot)}
                              style={{ position: "absolute", top: 4, right: 4, border: 0, background: "rgba(0,0,0,0.6)", color: "#fff", padding: "2px 6px", cursor: "pointer", fontSize: "0.72rem" }}
                            >
                              ✕
                            </button>
                          </div>
                        ) : (
                          <label style={{ display: "block", background: "var(--sw-surface-2)", border: "1px dashed var(--sw-border)", padding: "12px 8px", textAlign: "center", cursor: "pointer", fontSize: "0.72rem", color: "var(--sw-muted)" }}>
                            {caption.split(" · ")[0]}
                            <input
                              type="file"
                              accept="image/*"
                              style={{ display: "none" }}
                              ref={(el) => { fileRefs.current[slot] = el; }}
                              onChange={(e) => {
                                const file = e.target.files[0];
                                if (file) addFoto(slot, caption, file);
                              }}
                            />
                          </label>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

            </div>
          </div>

          {/* ── Preview del dossier (derecha) ── */}
          <div id="printArea">
            <div style={D.doc}>

              {/* Portada */}
              <div style={D.cover}>
                <div style={D.coverHead}>
                  <span style={D.logoFrame}>
                    <img style={D.logo} src="/sw studio negro.png" alt="SW Studio"
                      onError={(e) => { e.target.style.display = "none"; }} />
                  </span>
                  <span>INTERVENCIÓN TÉCNICA</span>
                </div>

                <div style={D.coverCopy}>
                  <p style={{ ...D.kicker, ...D.gold }}>DOSSIER PRIVADO</p>
                  <h2 style={D.h2}>{inspeccion.coche_descripcion || "Vehículo"}</h2>
                  <p style={{ color: "#6b6560", margin: 0 }}>{inspeccion.cliente_nombre || "Cliente"}</p>
                </div>

                <dl style={D.vehicleData}>
                  {[
                    ["Matrícula",    inspeccion.matricula || "—"],
                    ["Kilometraje",  inspeccion.kilometros ? `${Number(inspeccion.kilometros).toLocaleString("es-ES")} km` : "—"],
                    ["Entrada",      formatDate(form.fechaEntrada)],
                    ["Entrega",      formatDate(form.fechaEntrega)],
                  ].map(([label, value]) => (
                    <div key={label}>
                      <dt style={D.dt}>{label}</dt>
                      <dd style={D.dd}>{value}</dd>
                    </div>
                  ))}
                </dl>
              </div>

              {/* Interior */}
              <div style={D.inside}>

                <p style={{ ...D.kicker, ...D.gold }}>01 · VALORACIÓN TÉCNICA</p>
                <h3 style={D.h3}>Inspección inicial</h3>
                <p style={D.bodyCopy}>{form.diagnostico || "La valoración técnica aparecerá aquí."}</p>

                {/* Tabla de mediciones */}
                {hasAnyMedicion && (
                  <>
                    <p style={D.sectionKicker}>MEDICIONES</p>
                    <div style={D.measureTable}>
                      <div style={D.measureHead}>
                        {["Sitio", "Esp. ini.", "Bri. ini.", "Esp. fin.", "Bri. fin."].map((h) => (
                          <span key={h} style={{ ...D.cell, fontWeight: 600 }}>{h}</span>
                        ))}
                      </div>
                      {ZONAS.filter(([, key]) =>
                        form[`${key}EspesorInicial`] || form[`${key}BrilloInicial`] ||
                        form[`${key}EspesorFinal`]   || form[`${key}BrilloFinal`]
                      ).map(([label, key]) => (
                        <div key={key} style={D.measureRow}>
                          <span style={{ ...D.cell, fontWeight: 700 }}>{label}</span>
                          {[`${key}EspesorInicial`, `${key}BrilloInicial`, `${key}EspesorFinal`, `${key}BrilloFinal`].map((field) => (
                            <span key={field} style={{ ...D.cell, borderLeft: "1px solid #d9d2c7", color: "#45413d" }}>
                              {form[field] || "—"}
                            </span>
                          ))}
                        </div>
                      ))}
                    </div>
                  </>
                )}

                <p style={{ ...D.kicker, ...D.gold }}>02 · INTERVENCIÓN</p>
                <h3 style={D.h3}>Proceso realizado</h3>
                <p style={D.bodyCopy}>{form.intervencion || "Los trabajos realizados aparecerán aquí."}</p>

                <p style={{ ...D.kicker, ...D.gold }}>03 · RESULTADO</p>
                <h3 style={D.h3}>Entrega y mantenimiento</h3>
                <p style={D.bodyCopy}>{form.resultado || "El resultado final y las recomendaciones aparecerán aquí."}</p>

                {/* Evidencia fotográfica */}
                {fotos.length > 0 && (
                  <>
                    <p style={{ ...D.sectionKicker, ...D.gold }}>EVIDENCIA TÉCNICA</p>
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 13 }}>
                      {fotos.map((foto) => (
                        <figure key={foto.slot} style={{ margin: 0 }}>
                          <img src={foto.url} alt={foto.caption}
                            style={{ display: "block", width: "100%", aspectRatio: "3/2", objectFit: "cover" }} />
                          <figcaption style={{ fontFamily: "'DM Mono', monospace", fontSize: "0.6rem", letterSpacing: "0.06em", marginTop: 6, color: "#817d75", textTransform: "uppercase" }}>
                            {foto.caption}
                          </figcaption>
                        </figure>
                      ))}
                    </div>
                  </>
                )}

                <footer style={D.footer}>SW STUDIO · Dossier de intervención técnica</footer>
              </div>

            </div>
          </div>

        </div>
      </div>
    </>
  );
};

export default DossierPage;
