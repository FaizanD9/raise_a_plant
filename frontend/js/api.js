/** 
 * VÉRIFICATION DE L'URL VERS LE BACKEND 
 **/

import {API_URL} from "./config.js";


/**
 * ENVOIE DE DONNÉES POST VERS LE BACKEND 
 **/

async function request(path, options = {}) {
    let response;
    try {
        response = await fetch(API_URL + path, options);
    } catch (networkError) {
        throw new Error(
        `Impossible de joindre l'API (${API_URL})`
        );
    }

    let data = null;
    try {
        data = await response.json();
    } catch (parseError) {
        // Réponse sans JSON : on garde data = null.
    }

    if (!response.ok) {
        throw new Error((data && data.error) || `Erreur ${response.status}`);
    }
    return data;
}

// prépare les options pour la requête post
function post(path, body) {
    return request(path, {
        method: "POST",
        headers: {"Content-Type": "application/json" },
        body: JSON.stringify(body),
    });
}


/**
 * ROUTES VERS LE BACKEND
 **/

// fonctions importée par les autres fichiers js
export const api = {
  // recommandation de plantes pour un environnement donné à partir du form
  // criteria -> JSON
  // approach -> booléen (si TRUE = heuristique else vectorielle)
  recommend: (criteria, approach) => post("/recommendations", { criteria, approach }),
};