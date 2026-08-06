import React, { useContext, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Context } from "../store/appContext";
import { confirmar } from "../utils/confirmar";
import EmptyState from "../components/EmptyState.jsx";

const ESTADOS = [
  ["", "Todos"],
  ["borrador", "Borrador"],
  ["enviado", "Enviado"],
  ["aceptado", "Aceptado"],
  ["rechazado", "Rechazado"],
  ["convertido", "Convertido"],
];

const ESTADO_STYLE = {
  borrador: { background: "var(--sw-surface-2)", color: "var(--sw-muted)", border: "var(--sw-border)" },
  enviado: { background: "rgba(59,130,246,0.12)", color: "#93c5fd", border: "rgba(59,130,246,0.35)" },
  aceptado: { background: "rgba(34,197,94,0.12)", color: "#86efac", border: "rgba(34,197,94,0.35)" },
  rechazado: { background: "rgba(239,68,68,0.12)", color: "#fca5a5", border: "rgba(239,68,68,0.35)" },
  convertido: { background: "rgba(212,175,55,0.14)", color: "var(--sw-accent,#d4af37)", border: "rgba(212,175,55,0.38)" },
};

const EMPTY_FORM = {
  cliente_nombre: "",
  cliente_telefono: "",
  cliente_email: "",
  vehiculo: "",
  matricula: "",
  origen: "",
  estado: "borrador",
  importe_estimado: "",
  fecha_cita: "",
  notas: "",
  resumen: "",
  partidas: "",
  condiciones: "",
};

const Field = ({ label, children, required }) => (
  <div style={{ display: "flex", flexDirection: "column", gap: "0.35rem" }}>
    <label className="sw-plbl">
      {label}
      {required && <span style={{ color: "var(--sw-accent,#d4af37)", marginLeft: 2 }}>*</span>}
    </label>
    {children}
  </div>
);

const toDateTimeLocal = (value) => {
  if (!value) return "";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

const formatDate = (value) => {
  if (!value) return "-";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "-";
  return d.toLocaleString("es-ES", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });
};

const itemToForm = (item) => ({
  cliente_nombre: item?.cliente_nombre || "",
  cliente_telefono: item?.cliente_telefono || "",
  cliente_email: item?.cliente_email || "",
  vehiculo: item?.vehiculo || "",
  matricula: item?.matricula || "",
  origen: item?.origen || "",
  estado: item?.estado || "borrador",
  importe_estimado: item?.importe_estimado || "",
  fecha_cita: toDateTimeLocal(item?.fecha_cita),
  notas: item?.notas || "",
  resumen: item?.datos?.resumen || "",
  partidas: item?.datos?.partidas || "",
  condiciones: item?.datos?.condiciones || "",
});

const buildPayload = (form) => ({
  cliente_nombre: form.cliente_nombre,
  cliente_telefono: form.cliente_telefono,
  cliente_email: form.cliente_email,
  vehiculo: form.vehiculo,
  matricula: form.matricula,
  origen: form.origen,
  estado: form.estado,
  importe_estimado: form.importe_estimado,
  fecha_cita: form.fecha_cita || null,
  notas: form.notas,
  datos: {
    resumen: form.resumen,
    partidas: form.partidas,
    condiciones: form.condiciones,
  },
});

const downloadJson = (item) => {
  const name = [
    "presupuesto-previo",
    item?.id || "sin-id",
    (item?.cliente_nombre || "cliente").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""),
  ].filter(Boolean).join("-");
  const blob = new Blob([JSON.stringify(item, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `${name}.json`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
};

const EstadoBadge = ({ estado }) => {
  const style = ESTADO_STYLE[estado] || ESTADO_STYLE.borrador;
  return (
    <span style={{
      display: "inline-flex",
      alignItems: "center",
      border: `1px solid ${style.border}`,
      background: style.background,
      color: style.color,
      borderRadius: 8,
      padding: "0.22rem 0.55rem",
      fontSize: "0.72rem",
      fontWeight: 700,
      textTransform: "uppercase",
      letterSpacing: "0.04em",
    }}>
      {estado || "borrador"}
    </span>
  );
};

const PresupuestosPreviosPage = () => {
  const { store, actions } = useContext(Context);
  const navigate = useNavigate();
  const [busqueda, setBusqueda] = useState("");
  const [estadoFiltro, setEstadoFiltro] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [editando, setEditando] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [creando, setCreando] = useState(false);

  useEffect(() => {
    actions.getPresupuestosPrevios();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const presupuestos = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    return (store.presupuestosPrevios || []).filter((p) => {
      const matchEstado = !estadoFiltro || p.estado === estadoFiltro;
      const matchText = !q || [
        p.cliente_nombre,
        p.cliente_telefono,
        p.cliente_email,
        p.vehiculo,
        p.matricula,
        p.importe_estimado,
      ].some((value) => String(value || "").toLowerCase().includes(q));
      return matchEstado && matchText;
    });
  }, [store.presupuestosPrevios, busqueda, estadoFiltro]);

  const refrescar = async () => {
    setLoading(true);
    setError("");
    try {
      await actions.getPresupuestosPrevios();
    } catch (err) {
      setError(err?.message || "No se pudieron cargar los presupuestos.");
    } finally {
      setLoading(false);
    }
  };

  const nuevo = async () => {
    setError("");
    setCreando(true);
    try {
      const item = await actions.crearPresupuestoPrevio({
        cliente_nombre: "Nuevo presupuesto",
        estado: "borrador",
      });
      navigate(`/presupuesto-previo/${item.id}/documento`);
    } catch (err) {
      setError(err?.message || "No se pudo crear el presupuesto.");
    } finally {
      setCreando(false);
    }
  };

  const editar = (item) => {
    setEditando(item);
    setShowModal(true);
  };

  const cambiarEstado = async (item, estado) => {
    setError("");
    try {
      await actions.cambiarEstadoPresupuestoPrevio(item.id, estado);
    } catch (err) {
      setError(err?.message || "No se pudo cambiar el estado.");
    }
  };

  const convertir = async (item) => {
    const ok = await confirmar(`Convertir "${item.cliente_nombre}" en cliente${item.matricula ? " y coche" : ""}?\n\nSe abrirá la inspección de entrada con los datos pre-rellenados.`);
    if (!ok) return;
    setError("");
    try {
      const data = await actions.convertirPresupuestoPrevio(item.id);
      await actions.getClientes();
      await actions.getCoches();

      const params = new URLSearchParams();
      if (data?.cliente?.id) params.set("cliente_id", data.cliente.id);
      if (data?.coche?.id) params.set("coche_id", data.coche.id);
      params.set("from", "presupuesto");

      navigate(`/inspeccion-recepcion?${params.toString()}`);
    } catch (err) {
      setError(err?.message || "No se pudo convertir.");
    }
  };

  const eliminar = async (item) => {
    const ok = await confirmar(`Eliminar el presupuesto previo de "${item.cliente_nombre}"?`);
    if (!ok) return;
    setError("");
    try {
      await actions.eliminarPresupuestoPrevio(item.id);
    } catch (err) {
      setError(err?.message || "No se pudo eliminar.");
    }
  };

  return (
    <div className="sw-ent-wrapper">
      <div className="sw-veh-hero">
        <div className="sw-veh-hero-inner container">
          <div className="sw-veh-hero-body">
            <div className="sw-veh-hero-icon"><i className="fas fa-file-invoice-dollar" /></div>
            <div style={{ flex: 1 }}>
              <p className="sw-home-eyebrow" style={{ marginBottom: "0.2rem" }}>Comercial</p>
              <h1 className="sw-veh-hero-title">Presupuestos previos</h1>
              <p className="sw-veh-hero-sub">Presupuestos antes de recepcionar el vehículo</p>
            </div>
            <button className="sw-ent-submit-btn" onClick={nuevo} disabled={creando}>
              <i className="fas fa-plus" />
              {creando ? "Creando…" : "Nuevo presupuesto"}
            </button>
          </div>
        </div>
      </div>

      <div className="container sw-ent-content">
        {error && (
          <div style={{
            padding: "0.85rem 1.1rem",
            borderRadius: 10,
            background: error.startsWith("Convertido") ? "rgba(34,197,94,0.08)" : "rgba(239,68,68,0.08)",
            border: `1px solid ${error.startsWith("Convertido") ? "rgba(34,197,94,0.3)" : "rgba(239,68,68,0.3)"}`,
            color: error.startsWith("Convertido") ? "#86efac" : "#fca5a5",
            fontSize: "0.875rem",
            fontWeight: 500,
          }}>
            {error}
          </div>
        )}

        <div className="sw-ent-card">
          <div className="sw-ent-card-body" style={{ display: "grid", gridTemplateColumns: "minmax(220px, 1fr) 180px auto", gap: "0.75rem", alignItems: "end" }}>
            <Field label="Buscar">
              <input
                className="form-control sw-pinput"
                value={busqueda}
                onChange={(e) => setBusqueda(e.target.value)}
                placeholder="Cliente, teléfono, email, vehículo..."
              />
            </Field>
            <Field label="Estado">
              <select className="form-select sw-pinput" value={estadoFiltro} onChange={(e) => setEstadoFiltro(e.target.value)}>
                {ESTADOS.map(([value, label]) => <option key={value || "all"} value={value}>{label}</option>)}
              </select>
            </Field>
            <button className="btn btn-outline-secondary" onClick={refrescar} disabled={loading}>
              <i className="fas fa-rotate-right me-1" />
              Actualizar
            </button>
          </div>
        </div>

        <div className="sw-ent-table-card">
          <div className="sw-ent-table-header">
            <p className="sw-home-eyebrow" style={{ marginBottom: 0 }}>Pipeline</p>
            <h3 className="sw-ent-table-title">{presupuestos.length} presupuesto{presupuestos.length !== 1 ? "s" : ""}</h3>
          </div>
          <div className="table-responsive">
            <table className="table mb-0 sw-ent-table">
              <thead>
                <tr>
                  <th>Cliente</th>
                  <th>Vehículo</th>
                  <th>Importe</th>
                  <th>Estado</th>
                  <th>Fecha cita</th>
                  <th style={{ width: 210 }}></th>
                </tr>
              </thead>
              <tbody>
                {presupuestos.map((p) => (
                  <tr key={p.id}>
                    <td>
                      <div style={{ fontWeight: 700, fontSize: "0.88rem" }}>{p.cliente_nombre}</div>
                      <div style={{ color: "var(--sw-muted)", fontSize: "0.78rem" }}>
                        {[p.cliente_telefono, p.cliente_email].filter(Boolean).join(" · ") || "-"}
                      </div>
                    </td>
                    <td>
                      <div style={{ fontWeight: 600, fontSize: "0.84rem" }}>{p.vehiculo || "-"}</div>
                      <div style={{ color: "var(--sw-accent,#d4af37)", fontFamily: "monospace", fontSize: "0.78rem" }}>{p.matricula || ""}</div>
                    </td>
                    <td style={{ fontWeight: 700 }}>{p.importe_estimado || "-"}</td>
                    <td>
                      <div style={{ display: "flex", gap: "0.4rem", alignItems: "center", flexWrap: "wrap" }}>
                        <EstadoBadge estado={p.estado} />
                        <select
                          className="form-select form-select-sm"
                          value={p.estado || "borrador"}
                          onChange={(e) => cambiarEstado(p, e.target.value)}
                          style={{ width: 122, fontSize: "0.76rem" }}
                        >
                          {ESTADOS.filter(([value]) => value).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                        </select>
                      </div>
                    </td>
                    <td style={{ color: "var(--sw-muted)", fontSize: "0.8rem" }}>{formatDate(p.fecha_cita)}</td>
                    <td>
                      <div style={{ display: "flex", gap: 4, justifyContent: "flex-end", flexWrap: "wrap" }}>
                        <button className="sw-ent-icon-btn" title="Editar" onClick={() => editar(p)}><i className="fas fa-pen" /></button>
                        <button className="sw-ent-icon-btn" title="Ver documento / imprimir" onClick={() => navigate(`/presupuesto-previo/${p.id}/documento`)}><i className="fas fa-file-invoice" /></button>
                        <button className="sw-ent-icon-btn" title="Descargar copia" onClick={() => downloadJson(p)}><i className="fas fa-download" /></button>
                        <button className="sw-ent-icon-btn" title="Convertir a cliente" onClick={() => convertir(p)} disabled={p.estado === "convertido"}><i className="fas fa-user-check" /></button>
                        <button className="sw-ent-icon-btn sw-ent-icon-btn--danger" title="Eliminar" onClick={() => eliminar(p)}><i className="fas fa-trash" /></button>
                      </div>
                    </td>
                  </tr>
                ))}
                {presupuestos.length === 0 && (
                  <EmptyState
                    colSpan={6}
                    title="Sin presupuestos previos"
                    subtitle="Crea el primero desde Nuevo presupuesto."
                  />
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {showModal && (
        <PresupuestoModal
          item={editando}
          onClose={() => { setShowModal(false); setEditando(null); }}
          onSaved={() => { setShowModal(false); setEditando(null); }}
        />
      )}
    </div>
  );
};

const PresupuestoModal = ({ item, onClose, onSaved }) => {
  const { actions } = useContext(Context);
  const [form, setForm] = useState(() => item ? itemToForm(item) : EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [modalError, setModalError] = useState("");

  const change = (event) => {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const submit = async (event) => {
    event.preventDefault();
    if (!form.cliente_nombre.trim()) {
      setModalError("El nombre del cliente es obligatorio.");
      return;
    }
    setSaving(true);
    setModalError("");
    try {
      const payload = buildPayload(form);
      if (item) {
        await actions.actualizarPresupuestoPrevio(item.id, payload);
      } else {
        await actions.crearPresupuestoPrevio(payload);
      }
      onSaved();
    } catch (err) {
      setModalError(err?.message || "No se pudo guardar.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div style={{ position: "fixed", inset: 0, zIndex: 1050, display: "flex", alignItems: "center", justifyContent: "center", background: "var(--sw-overlay-bg, rgba(0,0,0,0.5))", padding: "1rem" }}>
      <div style={{ background: "var(--sw-surface)", border: "1px solid var(--sw-border)", borderRadius: 16, width: "100%", maxWidth: 900, maxHeight: "92vh", overflowY: "auto" }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "1.25rem 1.5rem", borderBottom: "1px solid var(--sw-border)", background: "var(--sw-surface-2)", borderRadius: "16px 16px 0 0" }}>
          <h5 style={{ margin: 0, fontWeight: 800, color: "var(--sw-text)", fontSize: "1rem" }}>
            {item ? "Editar presupuesto previo" : "Nuevo presupuesto previo"}
          </h5>
          <button onClick={onClose} style={{ background: "none", border: "none", color: "var(--sw-muted)", cursor: "pointer", fontSize: "1.1rem", lineHeight: 1, padding: 4 }}>X</button>
        </div>
        <form onSubmit={submit}>
          <div style={{ padding: "1.5rem", display: "grid", gap: "1rem" }}>
            {modalError && (
              <div style={{ padding: "0.75rem 1rem", borderRadius: 8, background: "rgba(239,68,68,0.08)", border: "1px solid rgba(239,68,68,0.25)", color: "#fca5a5", fontSize: "0.85rem" }}>
                {modalError}
              </div>
            )}

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))", gap: "0.85rem" }}>
              <Field label="Cliente" required><input className="form-control sw-pinput" name="cliente_nombre" value={form.cliente_nombre} onChange={change} /></Field>
              <Field label="Teléfono"><input className="form-control sw-pinput" name="cliente_telefono" value={form.cliente_telefono} onChange={change} /></Field>
              <Field label="Email"><input className="form-control sw-pinput" name="cliente_email" value={form.cliente_email} onChange={change} /></Field>
              <Field label="Origen"><input className="form-control sw-pinput" name="origen" value={form.origen} onChange={change} placeholder="WhatsApp, llamada, web..." /></Field>
              <Field label="Vehículo"><input className="form-control sw-pinput" name="vehiculo" value={form.vehiculo} onChange={change} placeholder="Marca, modelo, versión" /></Field>
              <Field label="Matrícula"><input className="form-control sw-pinput" name="matricula" value={form.matricula} onChange={change} /></Field>
              <Field label="Importe estimado"><input className="form-control sw-pinput" name="importe_estimado" value={form.importe_estimado} onChange={change} placeholder="Ej. 1.550€" /></Field>
              <Field label="Estado">
                <select className="form-select sw-pinput" name="estado" value={form.estado} onChange={change}>
                  {ESTADOS.filter(([value]) => value).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                </select>
              </Field>
              <Field label="Fecha cita"><input className="form-control sw-pinput" type="datetime-local" name="fecha_cita" value={form.fecha_cita} onChange={change} /></Field>
            </div>

            <Field label="Resumen">
              <textarea className="form-control sw-pinput" rows={3} name="resumen" value={form.resumen} onChange={change} />
            </Field>
            <Field label="Partidas">
              <textarea className="form-control sw-pinput" rows={6} name="partidas" value={form.partidas} onChange={change} />
            </Field>
            <Field label="Condiciones">
              <textarea className="form-control sw-pinput" rows={4} name="condiciones" value={form.condiciones} onChange={change} />
            </Field>
            <Field label="Notas internas">
              <textarea className="form-control sw-pinput" rows={3} name="notas" value={form.notas} onChange={change} />
            </Field>
          </div>
          <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.75rem", padding: "1rem 1.5rem", borderTop: "1px solid var(--sw-border)", background: "var(--sw-surface-2)" }}>
            <button type="button" className="btn btn-outline-secondary" onClick={onClose} disabled={saving}>Cancelar</button>
            <button type="submit" className="sw-ent-submit-btn" disabled={saving}>
              {saving ? "Guardando..." : "Guardar"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default PresupuestosPreviosPage;
