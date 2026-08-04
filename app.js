const form = document.querySelector("#dossierForm");
const text = (id, value, empty = "—") => document.querySelector(id).textContent = value || empty;
const formatDate = (value) => value ? new Intl.DateTimeFormat("es-ES", { day:"2-digit", month:"2-digit", year:"numeric" }).format(new Date(value + "T12:00:00")) : "—";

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
  text("#pEspesor", data.get("espesorInicial"));
  text("#pBrillo", data.get("brilloInicial"));
  text("#pEspesorFinal", data.get("espesorFinal") ? "Final: " + data.get("espesorFinal") : "");
  text("#pBrilloFinal", data.get("brilloFinal") ? "Final: " + data.get("brilloFinal") : "");
  localStorage.setItem("sw-dossier-borrador", JSON.stringify(Object.fromEntries(data.entries())));
}

function restoreDraft() {
  const saved = JSON.parse(localStorage.getItem("sw-dossier-borrador") || "null");
  if (!saved) return;
  for (const [key, value] of Object.entries(saved)) {
    const field = form.elements.namedItem(key);
    if (field && field.type !== "file") field.value = value;
  }
  updatePreview();
}

function updatePhotos() {
  const output = document.querySelector("#photoOutput");
  output.innerHTML = "";
  const files = [...document.querySelectorAll('input[type="file"]')]
    .map((input) => ({ file: input.files[0], caption: input.dataset.caption }))
    .filter(({ file }) => file);
  document.querySelector("#photoSection").hidden = files.length === 0;
  files.forEach(({ file, caption }) => {
    const figure = document.createElement("figure");
    figure.className = "photo-card";
    const image = document.createElement("img");
    image.src = URL.createObjectURL(file);
    image.alt = caption;
    const label = document.createElement("figcaption");
    label.textContent = caption;
    figure.append(image, label);
    output.append(figure);
  });
}

form.addEventListener("input", updatePreview);
form.addEventListener("submit", (event) => { event.preventDefault(); updatePreview(); document.querySelector(".preview-shell").scrollIntoView({ behavior:"smooth", block:"start" }); });
document.querySelectorAll('input[type="file"]').forEach((input) => input.addEventListener("change", updatePhotos));
document.querySelector("#printButton").addEventListener("click", () => window.print());
restoreDraft();
updatePreview();