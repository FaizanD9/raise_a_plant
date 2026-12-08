/**
 * TABLEAU DE BORD (T06) : comparaison des deux méthodes de recommandation
 * 1. lance la même recherche avec "heuristic" et "vector"
 * 2. compare les temps et le nombre de résultats sous forme de barres
 **/

import {setupCriteriaForm, formToJson, escapeHtml} from "./criteres.js";
import {fetchRecommendations} from "./recherche.js";

const METHODS = [
  {key: "heuristic", name: "Heuristique", color: "var(--series-heuristic)"},
  {key: "vector", name: "Vectorielle", color: "var(--series-vector)"},
];

const form = document.getElementById("recommendation-form");
const resultsBox = document.getElementById("dashboard-results");
const tooltip = document.getElementById("tooltip");

setupCriteriaForm(form);


/**
 * PETITS OUTILS
 **/

const fmtMs = v => `${Number(v).toLocaleString("fr-FR", {maximumFractionDigits: 3})} ms`;
const fmtInt = v => Number(v).toLocaleString("fr-FR");

function legend() {
  return `<div class="legend">${METHODS.map(m =>
    `<span><span class="swatch" style="background:${m.color}"></span>${m.name}</span>`).join("")}</div>`;
}

// petit graphique : une barre horizontale par méthode, même échelle pour les deux
function barChart(title, subtitle, values, format) {
  const max = Math.max(...values, 0) || 1;
  const rows = METHODS.map((m, i) => {
    const pct = (values[i] / max) * 100;
    return `<div class="bar-row">
      <span class="bar-name">${m.name}</span>
      <span class="bar-zone">
        <span class="bar" style="width:${pct}%; background:${m.color};" data-tip="${m.name} : ${format(values[i])}"></span>
        <span class="bar-value">${format(values[i])}</span>
      </span>
    </div>`;
  }).join("");
  return `<div class="chart-box">
    <div class="chart-title">${title}</div>
    <div class="chart-subtitle">${subtitle}</div>
    ${rows}
  </div>`;
}


/**
 * COMPARAISON D'UNE RECHERCHE
 **/

function renderComparison([heur, vect]) {
  const mh = heur.metrics, mv = vect.metrics;

  resultsBox.innerHTML = `
    <h2 class="section-title">Résultat de cette recherche</h2>
    ${legend()}
    <div class="dashboard-grid">
      ${barChart("Temps de l'algorithme", "score + tri, en millisecondes", [mh.algo_ms, mv.algo_ms], fmtMs)}
      ${barChart("Temps total côté serveur", "filtrage + calcul + pagination, en millisecondes", [mh.total_ms, mv.total_ms], fmtMs)}
      ${barChart("Plantes trouvées", "plantes avec un score supérieur à 0 (100 maximum)", [mh.result_count, mv.result_count], fmtInt)}
    </div>
  `;
}


/**
 * ÉVÉNEMENTS
 **/

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  const criteria = formToJson(form);
  resultsBox.innerHTML = `<p class="placeholder">Comparaison en cours…</p>`;

  try {
    // l'une après l'autre, pour que les temps ne se gênent pas
    const answers = [];
    for (const m of METHODS) answers.push(await fetchRecommendations(m.key, criteria, 1));
    renderComparison(answers);
  } catch (error) {
    resultsBox.innerHTML = `<p class="error">${escapeHtml(error.message)}</p>`;
  }
});

// infobulle au survol des barres
document.addEventListener("mousemove", (event) => {
  const el = event.target.closest("[data-tip]");
  if (!el) { tooltip.hidden = true; return; }
  tooltip.textContent = el.dataset.tip;
  tooltip.hidden = false;
  tooltip.style.left = `${event.clientX + 12}px`;
  tooltip.style.top = `${event.clientY + 12}px`;
});
