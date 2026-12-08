import { api } from "./api.js";

const STORAGE_KEY = "raiseAPlant_lastSearch";

const LABELS = {
    cycle: {
        perennial: "Vivace",
        annual: "Annuelle",
        biennial: "Bisannuelle",
        biannual: "Biannuelle"
    },
    watering: {
        minimum: "Minimum",
        average: "Moyen",
        frequent: "Fréquent"
    },
    sunlight: {
        full_shade: "Ombre complète",
        part_shade: "Ombre partielle",
        "sun-part_shade": "Ensoleillement partiel",
        full_sun: "Plein soleil"
    },
    care_level: {
        low: "Facile",
        medium: "Moyen",
        high: "Élevé"
    },
    soil: {
        acidic: "Acide",
        rocky: "Rocheux",
        gravelly: "Caillouteux",
        dry: "Sec",
        "well-drained": "Bien drainé",
        moist: "Humide"
    }
};

function loadCriteria() {
    const params = new URLSearchParams(window.location.search);
    const fromUrl = params.get("criteria");
    if (fromUrl) {
        try {
            return JSON.parse(decodeURIComponent(fromUrl));
        } catch (_) {
            // Paramètre d'URL invalide : on bascule sur sessionStorage
        }
    }
    try {
        const raw = sessionStorage.getItem(STORAGE_KEY);
        return raw ? JSON.parse(raw) : null;
    } catch (_) {
        return null;
    }
}

function getApproach() {
    const params = new URLSearchParams(window.location.search);
    return params.get("mode") === "vector" ? "vector" : "heuristic";
}

function updateModeHeader(approach) {
    const isVector = approach === "vector";
    const titleEl = document.getElementById("results-title");
    const metaEl = document.getElementById("search-meta");
    const countNote = document.getElementById("tile-count-note");
    const timeNote = document.getElementById("tile-time-note");

    if (isVector) {
        titleEl.textContent = "Résultats — Approche vectorielle";
        metaEl.textContent = "Recherche effectuée avec la méthode vectorielle.";
        countNote.textContent = "Triées par similarité cosinus";
        timeNote.textContent = "Méthode vectorielle";
    } else {
        titleEl.textContent = "Résultats — Approche heuristique";
        metaEl.textContent = "Recherche effectuée avec la méthode heuristique (barème de points).";
        countNote.textContent = "Triées par score heuristique";
        timeNote.textContent = "Méthode heuristique";
    }
}

function formatBool(val) {
    if (val === true) return "Oui";
    if (val === false) return "Non";
    return null;
}

function renderCriteria(criteria) {
    const container = document.getElementById("active-criteria");
    container.innerHTML = "";

    const title = document.createElement("div");
    title.className = "criteria-box-title";
    title.textContent = "Critères sélectionnés";
    container.appendChild(title);

    if (!criteria) {
        const p = document.createElement("p");
        p.className = "hint";
        p.style.marginBottom = "0";
        p.textContent = "Aucun critère spécifique enregistré.";
        container.appendChild(p);
        return;
    }

    const chips = document.createElement("ul");
    chips.className = "chips";

    const items = [];
    if (criteria.cycle) items.push(`Cycle : ${LABELS.cycle[criteria.cycle] || criteria.cycle}`);
    if (criteria.watering) items.push(`Arrosage : ${LABELS.watering[criteria.watering] || criteria.watering}`);
    if (Array.isArray(criteria.sunlight) && criteria.sunlight.length > 0) {
        const sunText = criteria.sunlight.map((s) => LABELS.sunlight[s] || s).join(", ");
        items.push(`Ensoleillement : ${sunText}`);
    }
    if (criteria.care_level) items.push(`Entretien : ${LABELS.care_level[criteria.care_level] || criteria.care_level}`);
    if (Array.isArray(criteria.soil) && criteria.soil.length > 0) {
        const soilText = criteria.soil.map((s) => LABELS.soil[s] || s).join(", ");
        items.push(`Sol : ${soilText}`);
    }
    const indoorStr = formatBool(criteria.indoor);
    if (indoorStr) items.push(`Intérieur : ${indoorStr}`);
    const fruitsStr = formatBool(criteria.fruits);
    if (fruitsStr) items.push(`Fruits : ${fruitsStr}`);

    if (items.length === 0) {
        const li = document.createElement("li");
        li.className = "chip chip-category";
        li.textContent = "Tous critères (Peu importe)";
        chips.appendChild(li);
    } else {
        items.forEach((label, index) => {
            const li = document.createElement("li");
            li.className = `chip${index === 0 ? " chip-category" : ""}`;
            li.textContent = label;
            chips.appendChild(li);
        });
    }

    container.appendChild(chips);
}

function renderResults(response, approach) {
    const grid = document.getElementById("results-grid");
    const errorBox = document.getElementById("results-error");
    errorBox.hidden = true;
    grid.innerHTML = "";

    const rawResults = Array.isArray(response) ? response : (response?.results || []);
    const metrics = response?.metrics || {};
    const totalCount = metrics.result_count ?? rawResults.length;

    document.getElementById("tile-count").textContent = String(totalCount);
    document.getElementById("tile-exec-time").textContent =
        metrics.algo_ms != null ? `${metrics.algo_ms} ms` : "—";

    if (!rawResults.length) {
        document.getElementById("tile-top-score").textContent = "—";
        grid.innerHTML = '<p class="placeholder">Aucune plante ne correspond à ces critères.</p>';
        return;
    }

    const items = rawResults.map((entry) =>
        entry && entry.plant ? { ...entry.plant, score: entry.score } : entry
    );

    const maxScore = Math.max(...items.map((p) => Number(p.score) || 0), 0);
    const isVector = approach === "vector";

    document.getElementById("tile-top-score").textContent = isVector
        ? `${Math.round(maxScore * 100)}%`
        : `${maxScore.toFixed(1)} pts`;

    items.forEach((plant, idx) => {
        const score = Number(plant.score) || 0;
        const barPct = isVector
            ? Math.max(0, Math.min(100, Math.round(score * 100)))
            : (maxScore > 0 ? Math.round((score / maxScore) * 100) : 0);

        const card = document.createElement("article");
        card.className = "plant-card";

        const body = document.createElement("div");
        body.className = "plant-card-body";

        const head = document.createElement("div");
        head.className = "result-head";

        const h3 = document.createElement("h3");
        h3.style.margin = "0";
        const rankSpan = document.createElement("span");
        rankSpan.className = "result-rank";
        rankSpan.textContent = `#${idx + 1}`;
        h3.append(rankSpan, document.createTextNode(plant.common_name || "Plante sans nom"));

        const scoreSpan = document.createElement("span");
        scoreSpan.className = "result-score";
        scoreSpan.textContent = isVector ? `${Math.round(score * 100)}%` : `${score} pts`;

        head.append(h3, scoreSpan);

        const sciP = document.createElement("p");
        sciP.className = "scientific";
        sciP.style.margin = ".2rem 0 0";
        sciP.textContent = plant.scientific_name || "";

        const track = document.createElement("div");
        track.className = "score-track";
        const fill = document.createElement("div");
        fill.className = isVector ? "score-fill score-fill-score is-vector" : "score-fill score-fill-score";
        fill.style.width = `${barPct}%`;
        track.appendChild(fill);

        const chips = document.createElement("ul");
        chips.className = "chips";
        const metaChips = [
            plant.family,
            plant.cycle ? (LABELS.cycle[plant.cycle] || plant.cycle) : null,
            plant.care_level ? (LABELS.care_level[plant.care_level] || plant.care_level) : null,
            plant.indoor === true ? "Intérieur" : null,
            plant.fruits === true ? "Fruitière" : null
        ].filter(Boolean);

        metaChips.forEach((txt, i) => {
            const li = document.createElement("li");
            li.className = `chip${i === 0 ? " chip-category" : ""}`;
            li.textContent = txt;
            chips.appendChild(li);
        });

        const actions = document.createElement("div");
        actions.className = "plant-card-actions";

        const idSpan = document.createElement("span");
        idSpan.className = "hint";
        idSpan.textContent = `ID #${plant.id ?? idx + 1}`;

        const link = document.createElement("a");
        link.className = "button";
        link.href = `plante.html?id=${encodeURIComponent(plant.id ?? idx + 1)}`;
        link.textContent = "Voir la fiche";

        actions.append(idSpan, link);
        body.append(head, sciP, track, chips, actions);
        card.appendChild(body);
        grid.appendChild(card);
    });
}

function renderError(message) {
    const grid = document.getElementById("results-grid");
    const errorBox = document.getElementById("results-error");
    grid.innerHTML = "";
    errorBox.hidden = false;
    errorBox.textContent = message;
}

document.addEventListener("DOMContentLoaded", async () => {
    const criteria = loadCriteria();
    const approach = getApproach();

    updateModeHeader(approach);
    renderCriteria(criteria);

    try {
        const response = await api.recommend(criteria || {}, approach === "heuristic");
        renderResults(response, approach);
    } catch (error) {
        renderError(error.message || "Impossible de charger les recommandations.");
    }
});
