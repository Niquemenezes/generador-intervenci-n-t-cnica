import React, { useContext, useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { Context } from "../store/appContext";
import { toast } from "../utils/toast";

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

const EMPTY_DATOS = {
  subtitulo: "Un espacio privado para automóviles especiales.",
  introduccion: "",
  capoEspesorInicial: "", capoBrilloInicial: "",
  techoEspesorInicial: "", techoBrilloInicial: "",
  portonEspesorInicial: "", portonBrilloInicial: "",
  puertaIzqEspesorInicial: "", puertaIzqBrilloInicial: "",
  puertaDerEspesorInicial: "", puertaDerBrilloInicial: "",
  aletaDelIzqEspesorInicial: "", aletaDelIzqBrilloInicial: "",
  aletaDelDerEspesorInicial: "", aletaDelDerBrilloInicial: "",
  aletaTrasIzqEspesorInicial: "", aletaTrasIzqBrilloInicial: "",
  aletaTrasDerEspesorInicial: "", aletaTrasDerBrilloInicial: "",
  capoTexto: "", capoPrecio: "",
  portonTexto: "", portonPrecio: "",
  acabadosTexto: "", acabadosPrecio: "",
  pinturaTexto: "", pinturaPrecio: "",
  pendientes: "",
  recomendacion: "",
  resumen: "",
  observaciones: "",
  autor: "",
};

const EMPTY_META = {
  cliente_nombre: "",
  cliente_telefono: "",
  cliente_email: "",
  vehiculo: "",
  matricula: "",
  importe_estimado: "",
};

const itemToMeta = (item) => ({
  cliente_nombre: item?.cliente_nombre || "",
  cliente_telefono: item?.cliente_telefono || "",
  cliente_email: item?.cliente_email || "",
  vehiculo: item?.vehiculo || "",
  matricula: item?.matricula || "",
  importe_estimado: item?.importe_estimado || "",
});

const storageKey = (id) => `sw-presupuesto-previo-doc-${id}`;

// ── Estilos del documento ──────────────────────────────────────────────────────
const D = {
  doc: {
    width: "min(100%, 720px)", margin: "0 auto",
    background: "#f8f6f1", boxShadow: "0 4px 16px rgba(48,40,26,0.06)",
    fontFamily: "Manrope, Arial, sans-serif",
  },
  cover: {
    minHeight: 320, padding: 36, background: "#fff", color: "#1e1b18",
    display: "flex", flexDirection: "column", borderTop: "3px solid #c79b48",
  },
  logoFrame: { display: "block", width: 178, height: 61, overflow: "hidden", flexShrink: 0, alignSelf: "center" },
  logo: { display: "block", width: "100%", height: "100%", objectFit: "contain" },
  coverTitle: { fontFamily: "'Playfair Display', serif", fontSize: "clamp(1.6rem,3.5vw,2.6rem)", lineHeight: 1.08, margin: "28px 0 8px", fontWeight: 700 },
  coverSub: { color: "#6b6560", fontSize: "0.88rem", margin: "0 0 4px" },
  coverMeta: { fontSize: "0.72rem", fontFamily: "'DM Mono', monospace", color: "#c79b48", letterSpacing: "0.06em", margin: "4px 0 0" },
  kicker: { fontFamily: "'DM Mono', monospace", fontSize: "0.65rem", letterSpacing: "0.13em", margin: "28px 0 8px", color: "#625f59", textTransform: "uppercase" },
  kickerGold: { color: "#c79b48" },
  h3: { fontFamily: "'Playfair Display', serif", fontSize: "1.3rem", lineHeight: 1.2, margin: "0 0 10px", fontWeight: 700 },
  body: { whiteSpace: "pre-line", color: "#45413d", margin: "0 0 4px", fontSize: "0.9rem", lineHeight: 1.65 },
  price: { display: "inline-block", fontFamily: "'DM Mono', monospace", fontSize: "0.75rem", letterSpacing: "0.05em", color: "#c79b48", margin: "6px 0 22px" },
  pages: { padding: "36px 42px" },
  divider: { borderTop: "1px solid #d9d2c7", margin: "24px 0" },
  totalRow: { display: "flex", justifyContent: "space-between", alignItems: "baseline", borderTop: "2px solid #c79b48", paddingTop: 14, marginTop: 20 },
  totalLabel: { fontFamily: "'DM Mono', monospace", fontSize: "0.7rem", letterSpacing: "0.08em", color: "#625f59", textTransform: "uppercase" },
  totalValue: { fontFamily: "'Playfair Display', serif", fontSize: "2rem", fontWeight: 700, color: "#1e1b18" },
  docFooter: { display: "flex", justifyContent: "space-between", fontSize: "0.68rem", fontFamily: "'DM Mono', monospace", letterSpacing: "0.07em", color: "#817d75", borderTop: "1px solid #d9d2c7", marginTop: 32, paddingTop: 12 },
  readHead: { display: "grid", gridTemplateColumns: "1.4fr 1fr 1fr", background: "#f8f6f1", fontSize: "0.58rem", fontFamily: "'DM Mono', monospace", letterSpacing: "0.06em", textTransform: "uppercase", color: "#817d75", border: "1px solid #d9d2c7" },
  readRow: { display: "grid", gridTemplateColumns: "1.4fr 1fr 1fr", borderTop: "1px solid #d9d2c7" },
  cell: { padding: "7px 9px", fontSize: "0.72rem" },
};

const Lbl = ({ children }) => (
  <label style={{ display: "grid", gap: "0.35rem", fontSize: "0.75rem", fontWeight: 600, color: "var(--sw-muted)" }}>
    {children}
  </label>
);

const PresupuestoPrevioDocPage = () => {
  const { id } = useParams();
  const { actions } = useContext(Context);
  const navigate = useNavigate();

  const [item, setItem] = useState(null);
  const [datos, setDatos] = useState(EMPTY_DATOS);
  const [meta, setMeta] = useState(EMPTY_META);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const [sendingEmail, setSendingEmail] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    actions.getPresupuestoPrevio(Number(id))
      .then((data) => {
        if (!active) return;
        setItem(data);
        // Merge: local draft > API datos > defaults
        const draft = JSON.parse(localStorage.getItem(storageKey(id)) || "null");
        setDatos({ ...EMPTY_DATOS, ...(data.datos || {}), ...(draft?.datos || {}) });
        setMeta({ ...itemToMeta(data), ...(draft?.meta || {}) });
      })
      .catch((err) => {
        if (!active) return;
        setError(err?.message || "No se pudo cargar el presupuesto");
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [actions, id]);

  // Autoguardado local
  useEffect(() => {
    if (!item) return;
    localStorage.setItem(storageKey(id), JSON.stringify({ datos, meta }));
  }, [datos, meta, item, id]);

  const set = (field) => (e) => {
    setSaved(false);
    setDatos((prev) => ({ ...prev, [field]: e.target.value }));
  };

  const setM = (field) => (e) => {
    setSaved(false);
    setMeta((prev) => ({ ...prev, [field]: e.target.value }));
  };

  const guardar = async () => {
    setSaving(true);
    setError("");
    try {
      // Preserve existing non-doc datos keys
      const existingDatos = item?.datos || {};
      const updated = await actions.actualizarPresupuestoPrevio(item.id, {
        ...meta,
        datos: { ...existingDatos, ...datos },
      });
      setItem(updated);
      localStorage.removeItem(storageKey(id));
      setSaved(true);
    } catch (err) {
      setError(err?.message || "No se pudo guardar.");
    } finally {
      setSaving(false);
    }
  };

  const hasReadings = ZONAS.some(([, key]) => datos[`${key}EspesorInicial`] || datos[`${key}BrilloInicial`]);

  const enviarPorWhatsapp = () => {
    const proyectoCodigo = item.id ? `SWS-${String(item.id).padStart(2, "0")}` : `#${id}`;
    const mensaje = [
      `Hola ${meta.cliente_nombre || ""},`.trim(),
      "",
      `Te compartimos el presupuesto ${proyectoCodigo}${meta.vehiculo ? ` para ${meta.vehiculo}` : ""}.`,
      meta.importe_estimado ? `Inversión estimada: ${meta.importe_estimado}` : "",
      "",
      "En breve te enviamos el documento en PDF. Cualquier duda, quedamos atentos.",
      "",
      "SW Studio",
    ].filter(Boolean).join("\n");

    const digitsOnly = (meta.cliente_telefono || "").replace(/[^\d+]/g, "");
    const telefono = window.prompt(
      "Confirmá el número de WhatsApp con código de país (ej. +34 600 000 000):",
      digitsOnly
    );
    if (!telefono) return;

    const telefonoLimpio = telefono.replace(/[^\d]/g, "");
    const url = `https://wa.me/${telefonoLimpio}?text=${encodeURIComponent(mensaje)}`;
    window.open(url, "_blank", "noopener,noreferrer");
  };

  const enviarPorEmail = async () => {
    const email = window.prompt("Confirmá el email del cliente:", meta.cliente_email || "");
    if (!email) return;

    setSendingEmail(true);
    try {
      const data = await actions.enviarEmailPresupuestoPrevio(item.id, { to: email });
      toast.success(data?.msg || `Correo enviado a ${email}`);
    } catch (err) {
      toast.error(err?.message || "No se pudo enviar el correo.");
    } finally {
      setSendingEmail(false);
    }
  };

  if (loading) return <div style={{ padding: "3rem", textAlign: "center", color: "var(--sw-muted)" }}>Cargando…</div>;
  if (error && !item) return <div style={{ padding: "3rem", textAlign: "center", color: "#f87171" }}>{error}</div>;
  if (!item) return null;

  const proyecto = item.id ? `SWS-${String(item.id).padStart(2, "0")}` : "—";

  return (
    <>
      {/* ── Barra de acciones ── */}
      <div className="sw-veh-hero print-hide">
        <div className="sw-veh-hero-inner container">
          <div className="sw-veh-hero-body">
            <button className="btn btn-outline-secondary" onClick={() => navigate(-1)}>← Volver</button>
            <div style={{ flex: 1 }}>
              <p className="sw-home-eyebrow" style={{ marginBottom: 0 }}>
                Presupuesto previo · {meta.matricula || meta.cliente_nombre || `#${id}`}
              </p>
              <h1 className="sw-veh-hero-title">Documento de presupuesto</h1>
            </div>
            <button
              className="btn btn-outline-secondary"
              onClick={guardar}
              disabled={saving}
              style={{ marginRight: 8 }}
            >
              {saving ? "Guardando…" : saved ? "Guardado ✓" : "Guardar"}
            </button>
            <button
              className="btn btn-outline-secondary"
              onClick={enviarPorWhatsapp}
              style={{ marginRight: 8 }}
            >
              <i className="fab fa-whatsapp" style={{ marginRight: 6 }} />
              WhatsApp
            </button>
            <button
              className="btn btn-outline-secondary"
              onClick={enviarPorEmail}
              disabled={sendingEmail}
              style={{ marginRight: 8 }}
            >
              <i className="fas fa-envelope" style={{ marginRight: 6 }} />
              {sendingEmail ? "Enviando…" : "Email"}
            </button>
            <button className="sw-ent-submit-btn" onClick={() => window.print()}>
              <i className="fas fa-print" style={{ marginRight: 6 }} />
              Imprimir / PDF
            </button>
          </div>
        </div>
      </div>

      {error && (
        <div className="container" style={{ paddingTop: "1rem" }}>
          <div style={{ padding: "0.75rem 1rem", borderRadius: 8, background: "rgba(239,68,68,0.08)", border: "1px solid rgba(239,68,68,0.25)", color: "#fca5a5", fontSize: "0.85rem" }}>
            {error}
          </div>
        </div>
      )}

      <div className="container" style={{ paddingTop: "1.5rem", paddingBottom: "3rem" }}>
        <div className="doc-layout-grid" style={{ display: "grid", gridTemplateColumns: "minmax(300px, 460px) minmax(0, 1fr)", gap: 36, alignItems: "start" }}>

          {/* ── Formulario (izquierda) ── */}
          <div className="sw-ent-card print-hide" style={{ position: "sticky", top: 80, maxHeight: "calc(100vh - 110px)", overflowY: "auto" }}>
            <div className="sw-ent-card-body" style={{ display: "grid", gap: "1rem" }}>

              <p style={{ fontWeight: 700, fontSize: "0.85rem", color: "var(--sw-text)", marginBottom: 0 }}>Cliente y vehículo</p>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.75rem" }}>
                <Lbl>
                  Cliente
                  <input className="form-control sw-pinput" value={meta.cliente_nombre} onChange={setM("cliente_nombre")} placeholder="Nombre del cliente" />
                </Lbl>
                <Lbl>
                  Teléfono
                  <input className="form-control sw-pinput" value={meta.cliente_telefono} onChange={setM("cliente_telefono")} placeholder="600 000 000" />
                </Lbl>
              </div>
              <Lbl>
                Email
                <input className="form-control sw-pinput" value={meta.cliente_email} onChange={setM("cliente_email")} placeholder="cliente@email.com" />
              </Lbl>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.75rem" }}>
                <Lbl>
                  Vehículo
                  <input className="form-control sw-pinput" value={meta.vehiculo} onChange={setM("vehiculo")} placeholder="Marca, modelo, versión" />
                </Lbl>
                <Lbl>
                  Matrícula
                  <input className="form-control sw-pinput" value={meta.matricula} onChange={setM("matricula")} placeholder="0000ABC" />
                </Lbl>
              </div>
              <Lbl>
                Importe estimado
                <input className="form-control sw-pinput" value={meta.importe_estimado} onChange={setM("importe_estimado")} placeholder="Ej. 1.550€" />
              </Lbl>

              <p style={{ fontWeight: 700, fontSize: "0.85rem", color: "var(--sw-text)", marginBottom: 0, marginTop: "0.5rem" }}>Datos del presupuesto</p>

              <Lbl>
                Subtítulo
                <input className="form-control sw-pinput" value={datos.subtitulo} onChange={set("subtitulo")} placeholder="Un espacio privado para automóviles especiales." />
              </Lbl>

              <Lbl>
                Introducción
                <textarea className="form-control sw-pinput" rows={5} value={datos.introduccion} onChange={set("introduccion")} placeholder="Texto de presentación del presupuesto…" />
              </Lbl>

              {/* Lecturas iniciales */}
              <div>
                <p style={{ fontSize: "0.75rem", fontWeight: 600, color: "var(--sw-muted)", marginBottom: "0.5rem" }}>
                  Lecturas iniciales <span style={{ fontWeight: 400 }}>(espesor μm · brillo GU)</span>
                </p>
                <div style={{ overflowX: "auto", border: "1px solid var(--sw-border)", borderRadius: 6 }}>
                  <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.72rem" }}>
                    <thead>
                      <tr style={{ background: "var(--sw-surface-2)", color: "var(--sw-muted)" }}>
                        <th style={{ padding: "6px 8px", fontWeight: 600, textAlign: "left" }}>Zona</th>
                        <th style={{ padding: "6px 6px", fontWeight: 600, textAlign: "center" }}>Espesor</th>
                        <th style={{ padding: "6px 6px", fontWeight: 600, textAlign: "center" }}>Brillo</th>
                      </tr>
                    </thead>
                    <tbody>
                      {ZONAS.map(([label, key]) => (
                        <tr key={key} style={{ borderTop: "1px solid var(--sw-border)" }}>
                          <td style={{ padding: "4px 8px", fontWeight: 600 }}>{label}</td>
                          {[`${key}EspesorInicial`, `${key}BrilloInicial`].map((field) => (
                            <td key={field} style={{ padding: "2px 4px" }}>
                              <input
                                style={{ width: 70, border: "1px solid var(--sw-border)", background: "var(--sw-surface)", color: "var(--sw-text)", padding: "4px 5px", fontSize: "0.72rem", textAlign: "center" }}
                                value={datos[field]}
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

              {/* Partidas */}
              <p style={{ fontWeight: 700, fontSize: "0.8rem", color: "var(--sw-text)", margin: "0.25rem 0 0" }}>Partidas</p>

              {[
                ["Capó", "capo"],
                ["Portón del maletero", "porton"],
                ["Acabados originales", "acabados"],
                ["Acabado de pintura", "pintura"],
              ].map(([nombre, key]) => (
                <div key={key} style={{ border: "1px solid var(--sw-border)", borderRadius: 8, padding: "0.75rem", display: "grid", gap: "0.5rem" }}>
                  <p style={{ fontWeight: 700, fontSize: "0.78rem", color: "var(--sw-text)", margin: 0 }}>{nombre}</p>
                  <Lbl>
                    Descripción
                    <textarea className="form-control sw-pinput" rows={3} value={datos[`${key}Texto`]} onChange={set(`${key}Texto`)} placeholder="Descripción del trabajo…" />
                  </Lbl>
                  <Lbl>
                    Inversión estimada
                    <input className="form-control sw-pinput" value={datos[`${key}Precio`]} onChange={set(`${key}Precio`)} placeholder="Ej. 350€" />
                  </Lbl>
                </div>
              ))}

              {/* Cierre */}
              <p style={{ fontWeight: 700, fontSize: "0.8rem", color: "var(--sw-text)", margin: "0.25rem 0 0" }}>Cierre</p>

              <Lbl>
                Elementos pendientes
                <textarea className="form-control sw-pinput" rows={4} value={datos.pendientes} onChange={set("pendientes")} placeholder="Piezas pendientes de localizar, repuestos…" />
              </Lbl>
              <Lbl>
                Recomendación técnica
                <textarea className="form-control sw-pinput" rows={4} value={datos.recomendacion} onChange={set("recomendacion")} placeholder="Protección cerámica, mantenimiento…" />
              </Lbl>
              <Lbl>
                Resumen final
                <textarea className="form-control sw-pinput" rows={4} value={datos.resumen} onChange={set("resumen")} placeholder="Conclusión del presupuesto…" />
              </Lbl>
              <Lbl>
                Elaborado por
                <input className="form-control sw-pinput" value={datos.autor} onChange={set("autor")} placeholder="Nombre del responsable" />
              </Lbl>
              <Lbl>
                Observaciones
                <textarea className="form-control sw-pinput" rows={3} value={datos.observaciones} onChange={set("observaciones")} placeholder="Notas adicionales…" />
              </Lbl>

              <button className="sw-ent-submit-btn" onClick={guardar} disabled={saving}>
                {saving ? "Guardando…" : "Guardar cambios"}
              </button>
            </div>
          </div>

          {/* ── Documento formateado (derecha) ── */}
          <div id="printArea">
            <div className="doc-print-card" style={D.doc}>

              {/* Portada */}
              <div style={D.cover}>
                <span style={D.logoFrame}>
                  <img style={D.logo} src="/sw studio dorado.png" alt="SW Studio"
                    onError={(e) => { e.target.style.display = "none"; }} />
                </span>
                <p style={{ fontSize: "0.82rem", color: "#6b6560", margin: "28px 0 6px" }}>
                  {datos.subtitulo || "Un espacio privado para automóviles especiales."}
                </p>
                <h2 style={D.coverTitle}>Proyecto de intervención</h2>
                <p style={D.coverSub}><strong>{proyecto}</strong> · {meta.vehiculo || "Vehículo"}</p>
                {meta.cliente_nombre && (
                  <p style={{ ...D.coverMeta, color: "#7a7470" }}>{meta.cliente_nombre}</p>
                )}
              </div>

              {/* Páginas */}
              <div style={D.pages}>

                {/* Introducción */}
                {datos.introduccion && (
                  <>
                    <p style={{ ...D.kicker, ...D.kickerGold }}>Introducción</p>
                    <p style={D.body}>{datos.introduccion}</p>
                  </>
                )}

                {/* Lecturas */}
                {hasReadings && (
                  <>
                    <div style={D.divider} />
                    <p style={{ ...D.kicker, ...D.kickerGold }}>Lecturas iniciales</p>
                    <div style={{ marginBottom: 22 }}>
                      <div style={D.readHead}>
                        {["Sitio", "Espesor inicial", "Brillo inicial"].map((h) => (
                          <span key={h} style={{ ...D.cell, fontWeight: 600 }}>{h}</span>
                        ))}
                      </div>
                      {ZONAS.filter(([, key]) => datos[`${key}EspesorInicial`] || datos[`${key}BrilloInicial`]).map(([label, key]) => (
                        <div key={key} style={D.readRow}>
                          <span style={{ ...D.cell, fontWeight: 700 }}>{label}</span>
                          <span style={{ ...D.cell, borderLeft: "1px solid #d9d2c7", color: "#45413d" }}>{datos[`${key}EspesorInicial`] || "—"}</span>
                          <span style={{ ...D.cell, borderLeft: "1px solid #d9d2c7", color: "#45413d" }}>{datos[`${key}BrilloInicial`] || "—"}</span>
                        </div>
                      ))}
                    </div>
                  </>
                )}

                {/* Partidas */}
                {[
                  ["Recuperación de la carrocería", [["Capó", "capo"], ["Portón del maletero", "porton"]]],
                  ["Recuperación de los acabados originales", [["Acabados originales", "acabados"]]],
                  ["Recuperación del acabado de la pintura", [["Acabado de pintura", "pintura"]]],
                ].map(([seccion, partidas]) => {
                  const visible = partidas.some(([, key]) => datos[`${key}Texto`] || datos[`${key}Precio`]);
                  if (!visible) return null;
                  return (
                    <React.Fragment key={seccion}>
                      <div style={D.divider} />
                      <p style={{ ...D.kicker, ...D.kickerGold }}>{seccion}</p>
                      {partidas.map(([nombre, key]) => (
                        (datos[`${key}Texto`] || datos[`${key}Precio`]) ? (
                          <div key={key} style={{ marginBottom: 20 }}>
                            {partidas.length > 1 && <h3 style={D.h3}>{nombre}</h3>}
                            {datos[`${key}Texto`] && <p style={D.body}>{datos[`${key}Texto`]}</p>}
                            {datos[`${key}Precio`] && (
                              <span style={D.price}>Inversión estimada {datos[`${key}Precio`]}</span>
                            )}
                          </div>
                        ) : null
                      ))}
                    </React.Fragment>
                  );
                })}

                {/* Pendientes */}
                {datos.pendientes && (
                  <>
                    <div style={D.divider} />
                    <p style={{ ...D.kicker, ...D.kickerGold }}>Elementos pendientes de localización</p>
                    <p style={D.body}>{datos.pendientes}</p>
                  </>
                )}

                {/* Recomendación */}
                {datos.recomendacion && (
                  <>
                    <div style={D.divider} />
                    <p style={{ ...D.kicker, ...D.kickerGold }}>Recomendación técnica</p>
                    <p style={D.body}>{datos.recomendacion}</p>
                  </>
                )}

                {/* Resumen + Total */}
                {(datos.resumen || meta.importe_estimado) && (
                  <>
                    <div style={D.divider} />
                    <p style={{ ...D.kicker, ...D.kickerGold }}>Inversión estimada</p>
                    {datos.resumen && <p style={D.body}>{datos.resumen}</p>}
                    {meta.importe_estimado && (
                      <div style={D.totalRow}>
                        <span style={D.totalLabel}>Total primera fase</span>
                        <strong style={D.totalValue}>{meta.importe_estimado}</strong>
                      </div>
                    )}
                  </>
                )}

                {/* Observaciones + footer */}
                {(datos.observaciones || datos.autor) && (
                  <>
                    <div style={D.divider} />
                    {datos.observaciones && (
                      <>
                        <p style={{ ...D.kicker, ...D.kickerGold }}>Observaciones</p>
                        <p style={D.body}>{datos.observaciones}</p>
                      </>
                    )}
                  </>
                )}

                <div style={D.docFooter}>
                  <span>Elaborado por: <strong>{datos.autor || "SW Studio"}</strong></span>
                  <span>SW Studio</span>
                </div>

              </div>
            </div>
          </div>

        </div>
      </div>
    </>
  );
};

export default PresupuestoPrevioDocPage;
