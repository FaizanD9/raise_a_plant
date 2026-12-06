/**
 * OUTILS COMMUNS AUX PAGES "VECTORIELLE" ET "DASHBOARD"
 * - comportement du formulaire de critères (mêmes critères que la page heuristique)
 * - transformation du formulaire en JSON
 * - traductions et petites fonctions d'affichage
 **/

export const LABELS = {
  cycle: {perennial: "Vivace", annual: "Annuelle", biennial: "Bisannuelle", biannual: "Biannuelle"},
  watering: {minimum: "Arrosage minimum", average: "Arrosage moyen", frequent: "Arrosage fréquent"},
  care_level: {low: "Entretien facile", medium: "Entretien moyen", high: "Entretien élevé"},
  sunlight: {full_shade: "Ombre complète", part_shade: "Ombre partielle", "sun-part_shade": "Ensoleillement partiel", full_sun: "Plein soleil"},
  soil: {acidic: "Acide", rocky: "Rocheux", gravelly: "Caillouteux", dry: "Sec", "well-drained": "Bien drainé", moist: "Humide"},
};

// "Full sun" -> "full_sun" (même normalisation que make_token côté backend)
export function norm(value) {
  return String(value).trim().toLowerCase().replace(/ /g, "_");
}

export function label(kind, value) {
  const key = norm(value);
  return (LABELS[kind] && LABELS[kind][key]) || value;
}

export function escapeHtml(text) {
  return String(text ?? "").replace(/[&<>"']/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"}[c]));
}

// le backend peut renvoyer "{Full sun,part shade}" (tableau PostgreSQL) ou une vraie liste
export function toList(raw) {
  if (Array.isArray(raw)) return raw;
  if (!raw) return [];
  let s = String(raw).trim();
  if (s.startsWith("{") && s.endsWith("}")) s = s.slice(1, -1);
  return s.split(",").map(v => v.trim().replace(/^["']|["']$/g, "")).filter(Boolean);
}


/**
 * FORMULAIRE : "Peu importe" <-> cases à cocher (même comportement que la page heuristique)
 **/

function linkAnyWithCheckboxes(fieldsetId, anyId, onChange = () => {}) {
  const fieldset = document.getElementById(fieldsetId);
  const any = document.getElementById(anyId);
  const boxes = fieldset.querySelectorAll('input[type="checkbox"]');

  any.addEventListener("change", () => {
    if (any.checked) boxes.forEach(cb => cb.checked = false);
    onChange();
  });
  boxes.forEach(cb => cb.addEventListener("change", () => {
    if (cb.checked) any.checked = false;
    else if (![...boxes].some(c => c.checked)) any.checked = true;
    onChange();
  }));
  return boxes;
}

// à appeler une fois au chargement de la page
export function setupCriteriaForm(form) {
  linkAnyWithCheckboxes("sunlight-fieldset", "sunlight-any");

  const soilSummary = document.querySelector("#soil-fieldset").closest(".checkbox-dropdown").querySelector("summary");
  const soilBoxes = linkAnyWithCheckboxes("soil-fieldset", "soil-any", updateSoilSummary);

  function updateSoilSummary() {
    const n = [...soilBoxes].filter(cb => cb.checked).length;
    soilSummary.textContent = n === 0
      ? "Sélectionner les sols"
      : `${n} sol${n > 1 ? "s" : ""} sélectionné${n > 1 ? "s" : ""}`;
  }

  form.addEventListener("reset", () => setTimeout(updateSoilSummary, 0));  // après la remise à zéro du navigateur
}

// transforme le formulaire en JSON (même format que la page heuristique)
export function formToJson(formEl) {
  const data = new FormData(formEl);
  const str = name => (data.get(name) || null);
  const bool = name => (data.get(name) === "true" ? true : data.get(name) === "false" ? false : null);
  const arr = name => data.getAll(name).filter(v => v !== "");
  return {
    cycle: str("cycle"),
    watering: str("watering"),
    sunlight: arr("sunlight"),
    care_level: str("care_level"),
    soil: arr("soil"),
    indoor: bool("indoor"),
    fruits: bool("fruits"),
  };
}

// liste des tokens "critère__valeur" demandés (sert à surligner ce qui correspond)
export function queryTokens(c) {
  const t = [];
  if (c.cycle) t.push("cycle__" + norm(c.cycle));
  if (c.watering) t.push("watering__" + norm(c.watering));
  if (c.care_level) t.push("care__" + norm(c.care_level));
  (c.sunlight || []).forEach(s => t.push("sunlight__" + norm(s)));
  (c.soil || []).forEach(s => t.push("soil__" + norm(s)));
  return t;
}
