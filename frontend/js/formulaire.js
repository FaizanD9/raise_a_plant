//importe les fonction de requete vers le backend
import {api} from "./api.js";


/** 
 * AFFICHAGE DU FORMULAIRE
**/

document.addEventListener('DOMContentLoaded', () => {
    const sunlightFieldset = document.getElementById('sunlight-fieldset');
    const sunlightAny = document.getElementById('sunlight-any');
    const sunCheckboxes = sunlightFieldset.querySelectorAll('input[type="checkbox"]');

    const soilFieldset = document.getElementById('soil-fieldset');
    const soilAny = document.getElementById('soil-any');
    const soilCheckboxes = soilFieldset.querySelectorAll('input[type="checkbox"]');
    const soilSummary = soilFieldset.closest('.checkbox-dropdown').querySelector('summary');

    // 1. Quand "Peu importe" est coché -> décoche toutes les cases
    sunlightAny.addEventListener('change', () => {
        if (sunlightAny.checked) {
            sunCheckboxes.forEach(cb => cb.checked = false);
        }
    });

    // 2. Quand une case est cochée -> décoche "Peu importe"
    sunCheckboxes.forEach(cb => {
        cb.addEventListener('change', () => {
            if (cb.checked) {
                sunlightAny.checked = false;
            } else {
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
    soilAny.addEventListener('change', () => {
        if (soilAny.checked) {
            soilCheckboxes.forEach(cb => cb.checked = false);
            updateSoilSummary();
        }
    });

    // affiche le nombre de types de sols sélectionnés
    function updateSoilSummary() {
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
            if (cb.checked) {
                soilAny.checked = false;
            } else {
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
 * ENVOIE LES DONNEÉS DU FORMULAIRE (JSON) vers le backend
**/

const form = document.getElementById('recommendation-form');

function formTojson(form) {
  const formData = new FormData(form);

  //Helpers pour convertir les données du formulaire
  const getStringOrNull = (name) => {
    const val = formData.get(name);
    return val === "" ? null : val;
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
    sunlight: getArrayValues("sunlight"),      
    care_level: getStringOrNull("care_level"),
    soil: getArrayValues("soil"),
    indoor: getBooleanOrNull("indoor"),
    fruits: getBooleanOrNull("fruits"),
  };
}

form.addEventListener('submit', async (event) => {
  event.preventDefault();

  /* appelle fonction formTojson() pour transformer les données du form en JSON */
  criteria = formTojson(form);

  try {
    const result = await api.recommend(criteria);

    /* appelle fonction importée depuis un autre fichier js pour l'affichage des recommendations */

  } catch (error) {
    /* appelle fonction pour afficher les erreurs proprement */
  }


});