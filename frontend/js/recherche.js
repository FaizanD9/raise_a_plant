/**
 * APPEL AU BACKEND POUR UNE RECOMMANDATION
 * Même format de réponse que RecommandationService.recommend() :
 * {approach, metrics, pagination, results}
 **/

import {API_URL} from "./config.js";

export const PER_PAGE = 24;

/**
 * approach : "heuristic" ou "vector"
 * criteria : JSON du formulaire (voir formToJson dans criteres.js)
 **/
export async function fetchRecommendations(approach, criteria, page = 1) {
  let response;
  try {
    response = await fetch(API_URL + "/recommendations", {
      method: "POST",
      headers: {"Content-Type": "application/json"},
      body: JSON.stringify({criteria, approach, page, per_page: PER_PAGE}),
    });
  } catch (networkError) {
    throw new Error(`Impossible de joindre l'API (${API_URL})`);
  }

  let data = null;
  try { data = await response.json(); } catch (e) { /* réponse sans JSON */ }
  if (!response.ok) {
    throw new Error((data && data.error) || `Erreur ${response.status}`);
  }
  return data;
}
