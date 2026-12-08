//importe les fonction de requete vers le backend
import { api } from "./api.js";

const STORAGE_KEY = "raiseAPlant_lastSearch";


/** 
 * AFFICHAGE DU FORMULAIRE
**/

document.addEventListener('DOMContentLoaded', () => {
    const sunlightFieldset = document.getElementById('sunlight-fieldset');
    const sunlightAny = document.getElementById('sunlight-any');
    const sunCheckboxes = sunlightFieldset
        ? sunlightFieldset.querySelectorAll('input[type="checkbox"]')
        : [];

    const soilFieldset = document.getElementById('soil-fieldset');
    const soilAny = document.getElementById('soil-any');
    const soilCheckboxes = soilFieldset
        ? soilFieldset.querySelectorAll('input[type="checkbox"]')
        : [];
    const soilSummary = soilFieldset
        ? soilFieldset.closest('.checkbox-dropdown')?.querySelector('summary')
        : null;

    // 1. Quand "Peu importe" est coché -> décoche toutes les cases
    if (sunlightAny) {
        sunlightAny.addEventListener('change', () => {
            if (sunlightAny.checked) {
                sunCheckboxes.forEach(cb => cb.checked = false);
            }
        });
    }

    // 2. Quand une case est cochée -> décoche "Peu importe"
    sunCheckboxes.forEach(cb => {
        cb.addEventListener('change', () => {
            if (cb.checked && sunlightAny) {
                sunlightAny.checked = false;
            } else if (sunlightAny) {
                // si l'utilisateur décoche toutes les cases manuellement,
                // on recoche automatiquement "Peu importe"
                const anyChecked = Array.from(sunCheckboxes).some(c => c.checked);
                if (!anyChecked) {
                    sunlightAny.checked = true;
                }
            }
        });
    });

    // 1. Quand "Peu importe" est coché -> décoche toutes les cases
    if (soilAny) {
        soilAny.addEventListener('change', () => {
            if (soilAny.checked) {
                soilCheckboxes.forEach(cb => cb.checked = false);
                updateSoilSummary();
            }
        });
    }

    // affiche le nombre de types de sols sélectionnés
    function updateSoilSummary() {
        if (!soilSummary) return;
        const selectedCount = Array.from(soilCheckboxes)
            .filter(cb => cb.checked)
            .length;

        if (selectedCount === 0) {
            soilSummary.textContent = 'Sélectionner les sols';
        } else {
            soilSummary.textContent =
                `${selectedCount} sol${selectedCount > 1 ? 's' : ''} sélectionné${selectedCount > 1 ? 's' : ''}`;
        }
    }

    // 2. Quand une case est cochée -> décoche "Peu importe"
    soilCheckboxes.forEach(cb => {
        cb.addEventListener('change', () => {
            if (cb.checked && soilAny) {
                soilAny.checked = false;
            } else if (soilAny) {
                // si l'utilisateur décoche toutes les cases manuellement,
                // on recoche automatiquement "Peu importe"
                const anyChecked = Array.from(soilCheckboxes).some(c => c.checked);
                if (!anyChecked) {
                    soilAny.checked = true;
                }
            }
            updateSoilSummary();
        });
    });
});


/** 
 * ENVOIE LES DONNEÉS DU FORMULAIRE (JSON) vers le backend & page resultats.html
**/

const form = document.getElementById('recommendation-form');

function formTojson(form) {
    const formData = new FormData(form);

    //Helpers pour convertir les données du formulaire
    const getStringOrNull = (name) => {
        const val = formData.get(name);
        return val === "" || val === null ? null : val;
    };

    const getBooleanOrNull = (name) => {
        const val = formData.get(name);
        if (val === "true") return true;
        if (val === "false") return false;
        return null;
    };

    const getArray = (name) => {
        return formData.getAll(name).filter((val) => val !== "");
    };

    //construit et retourne le json
    return {
        cycle: getStringOrNull("cycle"),
        watering: getStringOrNull("watering"),
        sunlight: getArray("sunlight"),
        care_level: getStringOrNull("care_level"),
        soil: getArray("soil"),
        indoor: getBooleanOrNull("indoor"),
        fruits: getBooleanOrNull("fruits"),
    };
}

function showFormError(message) {
    const resultsSection = document.getElementById('recommendation-results');
    if (resultsSection) {
        resultsSection.innerHTML = `<p class="error">${message}</p>`;
    }
}

if (form) {
    form.addEventListener('reset', () => {
        setTimeout(() => {
            const sunlightAny = document.getElementById('sunlight-any');
            const soilAny = document.getElementById('soil-any');
            const soilSummary = document.querySelector('#soil-fieldset')?.closest('.checkbox-dropdown')?.querySelector('summary');
            if (sunlightAny) sunlightAny.checked = true;
            if (soilAny) soilAny.checked = true;
            if (soilSummary) soilSummary.textContent = 'Sélectionner les sols';
        }, 0);
    });

    form.addEventListener('submit', async (event) => {
        event.preventDefault();

        /* appelle fonction formTojson() pour transformer les données du form en JSON */
        const criteria = formTojson(form);
        const approach = form.dataset.mode === "vector" ? "vector" : "heuristic";

        // Sauvegarde les critères pour que resultats.js les lise au chargement
        sessionStorage.setItem(STORAGE_KEY, JSON.stringify(criteria));

        try {
            // Vérifie/déclenche l'appel API si disponible, puis redirige vers resultats.html
            await api.recommend(criteria, approach === "heuristic");
        } catch (_) {
            // Même si l'API n'est pas encore joignable depuis l'accueil, on laisse resultats.js gérer l'affichage/erreur
        }

        window.location.href = `resultats.html?mode=${encodeURIComponent(approach)}`;
    });
}