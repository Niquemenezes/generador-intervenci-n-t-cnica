import React, { useContext, useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { Context } from "../store/appContext";

const formatDate = (value) => {
  if (!value) return "—";
  const d = new Date(value);
  if (isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("es-ES", { day: "2-digit", month: "2-digit", year: "numeric" });
};

const OrdenServicioPage = () => {
  const { inspeccion_id } = useParams();
  const { actions } = useContext(Context);
  const navigate = useNavigate();

  const [inspeccion, setInspeccion] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [tecnico, setTecnico] = useState("");
  const [fechaEntrega, setFechaEntrega] = useState("");
  const [notas, setNotas] = useState("");

  useEffect(() => {
    let active = true;
    setLoading(true);
    actions.getInspeccion(Number(inspeccion_id))
      .then((data) => {
        if (!active) return;
        setInspeccion(data);
        setNotas(data.averias_notas || "");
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

  if (loading) return <div style={{ padding: "3rem", textAlign: "center", color: "var(--sw-muted)" }}>Cargando…</div>;
  if (error) return <div style={{ padding: "3rem", textAlign: "center", color: "#f87171" }}>{error}</div>;
  if (!inspeccion) return null;

  const servicios = Array.isArray(inspeccion.servicios_aplicados) ? inspeccion.servicios_aplicados : [];

  return (
    <>
      {/* ── Barra de acciones (no se imprime) ── */}
      <div className="sw-veh-hero print-hide" style={{ printColorAdjust: "exact" }}>
        <div className="sw-veh-hero-inner container">
          <div className="sw-veh-hero-body">
            <button className="btn btn-outline-secondary" onClick={() => navigate(-1)} style={{ whiteSpace: "nowrap" }}>
              ← Volver
            </button>
            <div style={{ flex: 1 }}>
              <p className="sw-home-eyebrow" style={{ marginBottom: 0 }}>
                Proyecto · {inspeccion.matricula || inspeccion.coche_descripcion || `#${inspeccion_id}`}
              </p>
              <h1 className="sw-veh-hero-title">Orden de servicio</h1>
            </div>
            <button className="sw-ent-submit-btn" onClick={() => window.print()}>
              <i className="fas fa-print" style={{ marginRight: 6 }} />
              Imprimir
            </button>
          </div>
        </div>
      </div>

      {/* ── Campos editables antes de imprimir (no se imprimen) ── */}
      <div className="container print-hide" style={{ paddingTop: "1.5rem", paddingBottom: "1.25rem" }}>
        <div className="sw-ent-card">
          <div className="sw-ent-card-body">
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "1rem" }}>
              <label style={{ display: "grid", gap: "0.4rem", fontWeight: 600, fontSize: "0.78rem", color: "var(--sw-muted)" }}>
                Técnico asignado
                <input
                  className="form-control sw-pinput"
                  value={tecnico}
                  onChange={(e) => setTecnico(e.target.value)}
                  placeholder="Nombre del técnico"
                />
              </label>
              <label style={{ display: "grid", gap: "0.4rem", fontWeight: 600, fontSize: "0.78rem", color: "var(--sw-muted)" }}>
                Fecha límite de entrega
                <input
                  className="form-control sw-pinput"
                  type="date"
                  value={fechaEntrega}
                  onChange={(e) => setFechaEntrega(e.target.value)}
                />
              </label>
              <label style={{ display: "grid", gap: "0.4rem", fontWeight: 600, fontSize: "0.78rem", color: "var(--sw-muted)", gridColumn: "span 2" }}>
                Notas adicionales para el técnico
                <input
                  className="form-control sw-pinput"
                  value={notas}
                  onChange={(e) => setNotas(e.target.value)}
                  placeholder="Instrucciones especiales, cuidados específicos…"
                />
              </label>
            </div>
          </div>
        </div>
      </div>

      {/* ── Documento imprimible ── */}
      <div className="container" style={{ paddingBottom: "3rem" }}>
        <div id="printArea" className="orden-doc" style={{ maxWidth: 720, margin: "0 auto", fontFamily: "Manrope, Arial, sans-serif" }}>

          {/* Cabecera */}
          <div className="orden-header">
            <span className="cover-logo-frame">
              <img className="cover-logo" src="/sw studio negro.png" alt="SW Studio"
                onError={(e) => { e.target.style.display = "none"; }} />
            </span>
            <div className="orden-title-block">
              <h2>Orden de servicio</h2>
              <small>SW STUDIO · PROYECTO #{inspeccion_id}</small>
            </div>
          </div>

          <div className="orden-body">

            {/* Datos vehículo / cliente */}
            <div className="orden-info-grid">
              <div className="orden-info-col">
                <dl>
                  <dt>Vehículo</dt>
                  <dd>{inspeccion.coche_descripcion || "—"}</dd>
                  <dt>Matrícula</dt>
                  <dd>{inspeccion.matricula || "—"}</dd>
                  <dt>Kilometraje</dt>
                  <dd>{inspeccion.kilometros ? `${Number(inspeccion.kilometros).toLocaleString("es-ES")} km` : "—"}</dd>
                </dl>
              </div>
              <div className="orden-info-col">
                <dl>
                  <dt>Cliente</dt>
                  <dd>{inspeccion.cliente_nombre || "—"}</dd>
                  <dt>Técnico</dt>
                  <dd>{tecnico || "—"}</dd>
                  <dt>Entrada</dt>
                  <dd>{formatDate(inspeccion.fecha_entrada || inspeccion.creado_en)}</dd>
                  <dt>Entrega</dt>
                  <dd>{fechaEntrega ? formatDate(fechaEntrega + "T12:00:00") : "—"}</dd>
                </dl>
              </div>
            </div>

            {/* Servicios a realizar */}
            <p className="orden-section-label" style={{ marginTop: "1rem" }}>Servicios a realizar</p>
            <div id="oTaskList">
              {servicios.length === 0 && (
                <p style={{ color: "#7a7470", fontSize: "0.82rem", padding: "0.5rem 0" }}>Sin servicios registrados</p>
              )}
              {servicios.map((s, i) => (
                <div key={i} className="orden-task-item">
                  <div className="orden-check-sq" />
                  <div>
                    <p className="orden-task-name">{s.nombre || s.descripcion || "Servicio"}</p>
                    <span className="orden-task-prods">
                      {s.tipo_tarea && <span style={{ textTransform: "uppercase" }}>{s.tipo_tarea}</span>}
                      {s.tiempo_estimado_minutos > 0 && (
                        <span style={{ marginLeft: 8 }}>
                          {s.tiempo_estimado_minutos >= 60
                            ? `${(s.tiempo_estimado_minutos / 60).toFixed(1)} h`
                            : `${s.tiempo_estimado_minutos} min`}
                        </span>
                      )}
                      {s.precio > 0 && (
                        <span style={{ marginLeft: 8 }}>
                          {Number(s.precio).toLocaleString("es-ES", { style: "currency", currency: "EUR" })}
                        </span>
                      )}
                    </span>
                  </div>
                </div>
              ))}
            </div>

            {/* Notas */}
            {notas && (
              <div className="orden-notes-section">
                <p className="orden-section-label">Notas y observaciones</p>
                <p className="orden-notes-text">{notas}</p>
              </div>
            )}

            {/* Firmas */}
            <div className="orden-sign-row">
              <div className="orden-sign-slot">
                Recibido por técnico<span>Firma</span>
              </div>
              <div className="orden-sign-slot">
                Entregado al cliente<span>Fecha y firma</span>
              </div>
            </div>

          </div>
        </div>
      </div>
    </>
  );
};

export default OrdenServicioPage;
