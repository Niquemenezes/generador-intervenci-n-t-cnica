export function createPresupuestosPreviosActions({ apiFetch, getStore, setStore }) {
  let _loading = false;

  return {
    getPresupuestosPrevios: async (options = {}) => {
      if (_loading) return getStore().presupuestosPrevios || [];
      _loading = true;
      try {
        const params = new URLSearchParams();
        if (options?.q) params.append("q", String(options.q));
        if (options?.estado) params.append("estado", String(options.estado));
        const suffix = params.toString() ? `?${params.toString()}` : "";
        const data = await apiFetch(`/api/presupuestos-previos${suffix}`);
        setStore({ presupuestosPrevios: Array.isArray(data) ? data : [] });
        return Array.isArray(data) ? data : [];
      } catch (err) {
        console.error("getPresupuestosPrevios:", err);
        return [];
      } finally {
        _loading = false;
      }
    },

    crearPresupuestoPrevio: async (payload) => {
      try {
        const item = await apiFetch("/api/presupuestos-previos", { method: "POST", body: payload });
        setStore({ presupuestosPrevios: [item, ...(getStore().presupuestosPrevios || [])] });
        return item;
      } catch (err) {
        console.error("crearPresupuestoPrevio:", err);
        throw err;
      }
    },

    actualizarPresupuestoPrevio: async (id, payload) => {
      try {
        const item = await apiFetch(`/api/presupuestos-previos/${id}`, { method: "PUT", body: payload });
        setStore({
          presupuestosPrevios: (getStore().presupuestosPrevios || []).map((p) => p.id === item.id ? item : p),
        });
        return item;
      } catch (err) {
        console.error("actualizarPresupuestoPrevio:", err);
        throw err;
      }
    },

    cambiarEstadoPresupuestoPrevio: async (id, estado) => {
      try {
        const item = await apiFetch(`/api/presupuestos-previos/${id}/estado`, { method: "PATCH", body: { estado } });
        setStore({
          presupuestosPrevios: (getStore().presupuestosPrevios || []).map((p) => p.id === item.id ? item : p),
        });
        return item;
      } catch (err) {
        console.error("cambiarEstadoPresupuestoPrevio:", err);
        throw err;
      }
    },

    convertirPresupuestoPrevio: async (id, payload = {}) => {
      try {
        const data = await apiFetch(`/api/presupuestos-previos/${id}/convertir`, { method: "POST", body: payload });
        const item = data?.presupuesto;
        if (item) {
          setStore({
            presupuestosPrevios: (getStore().presupuestosPrevios || []).map((p) => p.id === item.id ? item : p),
          });
        }
        return data;
      } catch (err) {
        console.error("convertirPresupuestoPrevio:", err);
        throw err;
      }
    },

    enviarEmailPresupuestoPrevio: async (id, payload = {}) => {
      try {
        return await apiFetch(`/api/presupuestos-previos/${id}/enviar-email`, { method: "POST", body: payload });
      } catch (err) {
        console.error("enviarEmailPresupuestoPrevio:", err);
        throw err;
      }
    },

    getPresupuestoPrevio: async (id) => {
      try {
        return await apiFetch(`/api/presupuestos-previos/${id}`);
      } catch (err) {
        console.error("getPresupuestoPrevio:", err);
        throw err;
      }
    },

    eliminarPresupuestoPrevio: async (id) => {
      try {
        await apiFetch(`/api/presupuestos-previos/${id}`, { method: "DELETE" });
        setStore({ presupuestosPrevios: (getStore().presupuestosPrevios || []).filter((p) => p.id !== id) });
        return true;
      } catch (err) {
        console.error("eliminarPresupuestoPrevio:", err);
        throw err;
      }
    },
  };
}
