const form = document.querySelector("#dossierForm");
const budgetForm = document.querySelector("#budgetForm");
const modePanel = document.querySelector("#modePanel");
const modeLabel = document.querySelector("#modeLabel");
const docSwitch = document.querySelector("#docSwitch");
const homeButton = document.querySelector("#homeButton");
const editButton = document.querySelector("#editButton");
const printButton = document.querySelector("#printButton");
const ordenForm = document.querySelector("#ordenForm");
const appViews = document.querySelectorAll(".app-view");
const text = (id, value, empty = "—") => document.querySelector(id).textContent = value || empty;
const formatDate = (value) => value ? new Intl.DateTimeFormat("es-ES", { day:"2-digit", month:"2-digit", year:"numeric" }).format(new Date(value + "T12:00:00")) : "—";
const readingZones = [
  ["Capó", "capo"],
  ["Techo", "techo"],
  ["Portón", "porton"],
  ["Puerta izq.", "puertaIzq"],
  ["Puerta der.", "puertaDer"],
  ["Aleta del. izq.", "aletaDelIzq"],
  ["Aleta del. der.", "aletaDelDer"],
  ["Aleta tras. izq.", "aletaTrasIzq"],
  ["Aleta tras. der.", "aletaTrasDer"],
];
let photoItems = [];
let ordenTasks = [];
let ordenTaskId = 0;

function showMode(mode) {
  document.body.dataset.mode = mode;
  modePanel.hidden = mode !== "home";
  appViews.forEach((view) => view.hidden = true);
  docSwitch.hidden = mode === "home";
  docSwitch.querySelectorAll("button").forEach((button) => button.classList.toggle("is-active", button.dataset.mode === mode));
  homeButton.hidden = mode === "home";
  editButton.hidden = mode === "home";
  printButton.hidden = mode === "home";
  modeLabel.textContent = mode === "dossier" ? "Dossier de intervención" : mode === "presupuesto" ? "Presupuesto" : mode === "orden" ? "Orden de trabajo" : "Panel principal";

  if (mode === "dossier") {
    document.querySelector("#dossierHero").hidden = false;
    document.querySelector("#dossierWorkspace").hidden = false;
  }

  if (mode === "presupuesto") {
    document.querySelector("#budgetWorkspace").hidden = false;
  }

  if (mode === "orden") {
    document.querySelector("#ordenWorkspace").hidden = false;
  }

  window.scrollTo({ top: 0, behavior: "smooth" });
}

function updatePreview() {
  const data = new FormData(form);
  text("#pVehiculo", data.get("vehiculo"), "Vehículo");
  text("#pCliente", data.get("cliente"), "Cliente");
  text("#pMatricula", data.get("matricula"));
  text("#pKilometraje", data.get("kilometraje"));
  text("#pEntrada", formatDate(data.get("fechaEntrada")));
  text("#pEntrega", formatDate(data.get("fechaEntrega")));
  text("#pDiagnostico", data.get("diagnostico"), "La valoración técnica aparecerá aquí.");
  text("#pIntervencion", data.get("intervencion"), "Los trabajos realizados aparecerán aquí.");
  text("#pResultado", data.get("resultado"), "El resultado final y las recomendaciones aparecerán aquí.");
  updateReadings(data);
  localStorage.setItem("sw-dossier-borrador", JSON.stringify(Object.fromEntries(data.entries())));
}

function updateReadings(data) {
  const output = document.querySelector("#pReadings");
  const rows = readingZones
    .map(([label, key]) => ({
      label,
      espesorInicial: data.get(key + "EspesorInicial"),
      espesorFinal: data.get(key + "EspesorFinal"),
      brilloInicial: data.get(key + "BrilloInicial"),
      brilloFinal: data.get(key + "BrilloFinal"),
    }))
    .filter((row) => row.espesorInicial || row.espesorFinal || row.brilloInicial || row.brilloFinal);

  output.hidden = rows.length === 0;
  output.innerHTML = "";
  if (rows.length === 0) return;

  const head = document.createElement("div");
  head.className = "measurement-head";
  ["Sitio", "Inicial espesor", "Inicial brillo", "Final espesor", "Final brillo"].forEach((label) => {
    const cell = document.createElement("span");
    cell.textContent = label;
    head.append(cell);
  });
  output.append(head);

  rows.forEach((row) => {
    const item = document.createElement("div");
    item.className = "measurement-line";
    [row.label, row.espesorInicial || "—", row.brilloInicial || "—", row.espesorFinal || "—", row.brilloFinal || "—"].forEach((value, index) => {
      const cell = document.createElement(index === 0 ? "strong" : "span");
      cell.textContent = value;
      item.append(cell);
    });
    output.append(item);
  });
}

function updateBudgetReadings(data) {
  const section = document.querySelector("#bReadingsSection");
  const output = document.querySelector("#bReadings");
  const rows = readingZones
    .map(([label, key]) => ({
      label,
      espesor: data.get(key + "EspesorInicial"),
      brillo: data.get(key + "BrilloInicial"),
    }))
    .filter((row) => row.espesor || row.brillo);

  section.hidden = rows.length === 0;
  output.innerHTML = "";
  if (rows.length === 0) return;

  const head = document.createElement("div");
  head.className = "measurement-head";
  ["Sitio", "Espesor inicial", "Brillo inicial"].forEach((label) => {
    const cell = document.createElement("span");
    cell.textContent = label;
    head.append(cell);
  });
  output.append(head);

  rows.forEach((row) => {
    const item = document.createElement("div");
    item.className = "measurement-line";
    [row.label, row.espesor || "—", row.brillo || "—"].forEach((value, i) => {
      const cell = document.createElement(i === 0 ? "strong" : "span");
      cell.textContent = value;
      item.append(cell);
    });
    output.append(item);
  });
}

function updateBudgetPreview() {
  const data = new FormData(budgetForm);
  text("#bSubtitulo", data.get("subtitulo"), "Un espacio privado para automóviles especiales.");
  text("#bProyecto", data.get("proyecto") ? "Proyecto: " + data.get("proyecto") : "Proyecto");
  text("#bVehiculo", data.get("vehiculo"), "Vehículo");
  text("#bIntroduccion", data.get("introduccion"), "");
  text("#bCapoTexto", data.get("capoTexto"), "");
  text("#bCapoPrecio", data.get("capoPrecio") ? "Inversión estimada " + data.get("capoPrecio") : "");
  text("#bPortonTexto", data.get("portonTexto"), "");
  text("#bPortonPrecio", data.get("portonPrecio") ? "Inversión estimada " + data.get("portonPrecio") : "");
  text("#bAcabadosTexto", data.get("acabadosTexto"), "");
  text("#bAcabadosPrecio", data.get("acabadosPrecio") ? "Inversión estimada " + data.get("acabadosPrecio") : "");
  text("#bPinturaTexto", data.get("pinturaTexto"), "");
  text("#bPinturaPrecio", data.get("pinturaPrecio") ? "Inversión estimada " + data.get("pinturaPrecio") : "");
  text("#bPendientes", data.get("pendientes"), "");
  text("#bRecomendacion", data.get("recomendacion"), "");
  text("#bResumen", data.get("resumen"), "");
  text("#bTotal", data.get("total"), "—");
  text("#bObservaciones", data.get("observaciones"), "");
  text("#bAutor", data.get("autor"), "");
  updateBudgetReadings(data);
  localStorage.setItem("sw-presupuesto-borrador", JSON.stringify(Object.fromEntries(data.entries())));
}

function restoreDraft() {
  const saved = JSON.parse(localStorage.getItem("sw-dossier-borrador") || "null");
  if (saved) {
    for (const [key, value] of Object.entries(saved)) {
      const field = form.elements.namedItem(key);
      if (field && field.type !== "file") field.value = value;
    }
  }
  // Import initial readings from budget if dossier fields are empty
  const budgetSaved = JSON.parse(localStorage.getItem("sw-presupuesto-borrador") || "null");
  if (budgetSaved) {
    readingZones.forEach(([, key]) => {
      ["EspesorInicial", "BrilloInicial"].forEach((suffix) => {
        const fieldName = key + suffix;
        const field = form.elements.namedItem(fieldName);
        if (field && !field.value && budgetSaved[fieldName]) field.value = budgetSaved[fieldName];
      });
    });
  }
  updatePreview();
}

function restoreBudgetDraft() {
  const saved = JSON.parse(localStorage.getItem("sw-presupuesto-borrador") || "null");
  if (!saved) return;
  for (const [key, value] of Object.entries(saved)) {
    const field = budgetForm.elements.namedItem(key);
    if (field) field.value = value;
  }
  updateBudgetPreview();
}

function addOrdenTask(nombre = "", descripcion = "", productos = "") {
  ordenTaskId++;
  ordenTasks.push({ id: ordenTaskId, nombre, descripcion, productos });
  renderOrdenTaskEditor();
  renderOrdenTaskOutput();
}

function removeOrdenTask(id) {
  ordenTasks = ordenTasks.filter((t) => t.id !== id);
  renderOrdenTaskEditor();
  renderOrdenTaskOutput();
}

function renderOrdenTaskEditor() {
  const list = document.querySelector("#ordenTaskEditorList");
  list.innerHTML = "";
  ordenTasks.forEach((task) => {
    const card = document.createElement("div");
    card.className = "orden-editor-task";

    const head = document.createElement("div");
    head.className = "orden-editor-task-head";

    const nameInput = document.createElement("input");
    nameInput.value = task.nombre;
    nameInput.placeholder = "Nombre de la tarea";
    nameInput.addEventListener("input", () => { task.nombre = nameInput.value; renderOrdenTaskOutput(); saveOrdenDraft(); });

    const removeBtn = document.createElement("button");
    removeBtn.type = "button";
    removeBtn.className = "small-button";
    removeBtn.textContent = "Quitar";
    removeBtn.addEventListener("click", () => removeOrdenTask(task.id));

    head.append(nameInput, removeBtn);

    const descLabel = document.createElement("label");
    descLabel.textContent = "Instrucciones";
    const descArea = document.createElement("textarea");
    descArea.rows = 2;
    descArea.value = task.descripcion;
    descArea.placeholder = "Qué hay que hacer, cómo, qué zonas...";
    descArea.addEventListener("input", () => { task.descripcion = descArea.value; renderOrdenTaskOutput(); saveOrdenDraft(); });
    descLabel.append(descArea);

    const prodsLabel = document.createElement("label");
    prodsLabel.textContent = "Productos / materiales";
    const prodsInput = document.createElement("input");
    prodsInput.value = task.productos;
    prodsInput.placeholder = "Ej. Koch Chemie APC, pad naranja, Menzerna 400...";
    prodsInput.addEventListener("input", () => { task.productos = prodsInput.value; renderOrdenTaskOutput(); saveOrdenDraft(); });
    prodsLabel.append(prodsInput);

    card.append(head, descLabel, prodsLabel);
    list.append(card);
  });
}

function renderOrdenTaskOutput() {
  const output = document.querySelector("#oTaskList");
  output.innerHTML = "";
  if (ordenTasks.length === 0) {
    output.innerHTML = '<p style="font-size:.76rem;color:var(--muted);padding:10px 0">Sin tareas añadidas aún.</p>';
    return;
  }
  ordenTasks.forEach((task, i) => {
    const item = document.createElement("div");
    item.className = "orden-task-item";

    const check = document.createElement("div");
    check.className = "orden-check-sq";

    const content = document.createElement("div");

    const name = document.createElement("p");
    name.className = "orden-task-name";
    name.textContent = (i + 1) + ". " + (task.nombre || "Tarea sin nombre");
    content.append(name);

    if (task.descripcion) {
      const desc = document.createElement("p");
      desc.className = "orden-task-desc";
      desc.textContent = task.descripcion;
      content.append(desc);
    }
    if (task.productos) {
      const prods = document.createElement("p");
      prods.className = "orden-task-prods";
      prods.textContent = "Productos: " + task.productos;
      content.append(prods);
    }

    item.append(check, content);
    output.append(item);
  });
}

function updateOrdenPreview() {
  const data = new FormData(ordenForm);
  text("#oVehiculo", data.get("vehiculo"));
  text("#oMatricula", data.get("matricula"));
  text("#oColor", data.get("color"));
  text("#oKilometraje", data.get("kilometraje"));
  text("#oCliente", data.get("cliente"));
  text("#oEntrada", formatDate(data.get("fechaEntrada")));
  text("#oEntrega", formatDate(data.get("fechaEntrega")));
  text("#oTecnico", data.get("tecnico"));
  text("#oNotas", data.get("notas"), "");
  const prioridad = data.get("prioridad");
  document.querySelector("#oPrioridadNormal").className = "orden-badge" + (prioridad === "normal" ? " is-normal" : "");
  document.querySelector("#oPrioridadUrgente").className = "orden-badge" + (prioridad === "urgente" ? " is-urgente" : "");
  saveOrdenDraft();
}

function saveOrdenDraft() {
  const data = new FormData(ordenForm);
  localStorage.setItem("sw-orden-borrador", JSON.stringify({ fields: Object.fromEntries(data.entries()), tasks: ordenTasks, taskId: ordenTaskId }));
}

function restoreOrdenDraft() {
  const saved = JSON.parse(localStorage.getItem("sw-orden-borrador") || "null");
  if (!saved) return;
  for (const [key, value] of Object.entries(saved.fields || {})) {
    const field = ordenForm.elements.namedItem(key);
    if (field) field.value = value;
  }
  ordenTasks = saved.tasks || [];
  ordenTaskId = saved.taskId || 0;
  renderOrdenTaskEditor();
  renderOrdenTaskOutput();
  updateOrdenPreview();
}

function updatePhotos() {
  renderPhotoEditor();
  renderPhotoOutput();
}

function renderPhotoEditor() {
  const editor = document.querySelector("#photoEditor");
  editor.hidden = photoItems.length === 0;
  editor.innerHTML = "";

  photoItems.forEach((item) => {
    const card = document.createElement("div");
    card.className = "photo-edit-card";

    const image = document.createElement("img");
    image.src = item.url;
    image.alt = "";
    image.style.objectPosition = item.position;

    const controls = document.createElement("div");
    controls.className = "photo-edit-controls";

    const captionLabel = document.createElement("label");
    captionLabel.textContent = "Título";
    const captionInput = document.createElement("input");
    captionInput.value = item.caption;
    captionInput.addEventListener("input", () => {
      item.caption = captionInput.value;
      renderPhotoOutput();
    });
    captionLabel.append(captionInput);

    const positionLabel = document.createElement("label");
    positionLabel.textContent = "Encuadre";
    const positionSelect = document.createElement("select");
    [
      ["center center", "Centro"],
      ["center top", "Arriba"],
      ["center bottom", "Abajo"],
      ["left center", "Izquierda"],
      ["right center", "Derecha"],
    ].forEach(([value, label]) => {
      const option = document.createElement("option");
      option.value = value;
      option.textContent = label;
      option.selected = item.position === value;
      positionSelect.append(option);
    });
    positionSelect.addEventListener("change", () => {
      item.position = positionSelect.value;
      image.style.objectPosition = item.position;
      renderPhotoOutput();
    });
    positionLabel.append(positionSelect);

    const removeButton = document.createElement("button");
    removeButton.type = "button";
    removeButton.className = "small-button";
    removeButton.textContent = "Quitar";
    removeButton.addEventListener("click", () => {
      photoItems = photoItems.filter((photo) => photo.slot !== item.slot);
      const input = document.querySelector(`input[data-slot="${item.slot}"]`);
      if (input) input.value = "";
      updatePhotos();
    });

    controls.append(captionLabel, positionLabel, removeButton);
    card.append(image, controls);
    editor.append(card);
  });
}

function renderPhotoOutput() {
  const output = document.querySelector("#photoOutput");
  output.innerHTML = "";
  document.querySelector("#photoSection").hidden = photoItems.length === 0;
  photoItems.forEach((item) => {
    const figure = document.createElement("figure");
    figure.className = "photo-card";
    const image = document.createElement("img");
    image.src = item.url;
    image.alt = item.caption;
    image.style.objectPosition = item.position;
    const label = document.createElement("figcaption");
    label.textContent = item.caption;
    figure.append(image, label);
    output.append(figure);
  });
}

form.addEventListener("input", updatePreview);
form.addEventListener("submit", (event) => { event.preventDefault(); updatePreview(); document.querySelector(".preview-shell").scrollIntoView({ behavior:"smooth", block:"start" }); });
budgetForm.addEventListener("input", updateBudgetPreview);
budgetForm.addEventListener("submit", (event) => { event.preventDefault(); updateBudgetPreview(); document.querySelector("#budgetWorkspace .preview-shell").scrollIntoView({ behavior:"smooth", block:"start" }); });
ordenForm.addEventListener("input", updateOrdenPreview);
ordenForm.addEventListener("submit", (event) => { event.preventDefault(); updateOrdenPreview(); document.querySelector("#ordenWorkspace .preview-shell").scrollIntoView({ behavior:"smooth", block:"start" }); });
document.querySelector("#addOrdenTask").addEventListener("click", () => addOrdenTask());
document.querySelectorAll('input[type="file"]').forEach((input) => input.addEventListener("change", () => {
  const file = input.files[0];
  if (!file) return;
  const existing = photoItems.find((item) => item.slot === input.dataset.slot);
  const nextItem = {
    slot: input.dataset.slot,
    url: URL.createObjectURL(file),
    caption: existing?.caption || input.dataset.caption,
    position: existing?.position || "center center",
  };
  photoItems = photoItems.filter((item) => item.slot !== input.dataset.slot);
  photoItems.push(nextItem);
  updatePhotos();
}));
document.querySelectorAll(".mode-card, .doc-switch button").forEach((button) => button.addEventListener("click", () => showMode(button.dataset.mode)));
homeButton.addEventListener("click", () => showMode("home"));
editButton.addEventListener("click", () => {
  const target = document.body.dataset.mode === "presupuesto" ? budgetForm : form;
  target.scrollIntoView({ behavior: "smooth", block: "start" });
});
printButton.addEventListener("click", () => window.print());
window.addEventListener("beforeprint", () => {
  if (document.body.dataset.mode === "dossier") updatePreview();
  if (document.body.dataset.mode === "presupuesto") updateBudgetPreview();
  if (document.body.dataset.mode === "orden") updateOrdenPreview();
});
restoreDraft();
restoreBudgetDraft();
updatePreview();
updateBudgetPreview();
restoreOrdenDraft();
updateOrdenPreview();
showMode("home");
