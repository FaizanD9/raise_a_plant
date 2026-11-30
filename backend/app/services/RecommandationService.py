import json
import math
import time
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity

#Un Token c'est un soft_criteria (sunlight,watering,...) deux tirets et sa valeur. Ex : sunlight__full_sun


POIDS_HEURISTIQUE = {
    "watering": 3.0,
    "sunlight": 3.0,
    "care_level": 2.0,
    "soil": 2.0,
    "cycle": 1.0,
}

SOFT_CRITERIA_KEYS = ("cycle", "watering", "soil", "sunlight", "care_level")


def parse_pg_array(raw_value):
    """Transforme '{Full sun,part shade}' ou '{"Full sun","part shade"}' en liste ["Full sun","part shade"]"""
    if not raw_value:
        return []
    cleaned = str(raw_value).strip()
    if cleaned.startswith("{") and cleaned.endswith("}"):
        cleaned = cleaned[1:-1]
    if not cleaned:
        return []
    result = []
    for item in cleaned.split(","):
        val = item.strip().strip('"').strip("'")
        if val:
            result.append(val)
    return result


def make_token(prefix, value):
    """Normalise une valeur en token unique sans espace : 'sunlight__full_sun'.
    Exemple : prefix : sunlight value : full sun"""
    clean = str(value).strip().lower().replace(" ", "_")
    return f"{prefix}__{clean}"


class RecommendationService:
    def __init__(self, plante_dao, run_dao):
        self.plante_dao = plante_dao
        self.run_dao = run_dao

        # Chargement unique du catalogue et pré-calcul de la matrice TF-IDF
        self._plants = self.plante_dao.findAll()
        self._prepared_plants = [self._prepare_plant(p) for p in self._plants]

        self._vectorizer = TfidfVectorizer()
        documents = [" ".join(item["tokens"]) for item in self._prepared_plants] #une liste avec chaque token en chaine de caractère pour chaque plante
        self._tfidf_matrix = (
            self._vectorizer.fit_transform(documents) if documents else None
        ) #Crées la matrice à partir du document

    def _prepare_plant(self, plant):
        """Pré-extrait les champs normalisés de chaque plante.
        Crées pour chaque plante sa fiche identité avec ses tokens notamment."""
        sunlights = parse_pg_array(plant.sunlight)
        soils = parse_pg_array(plant.soil)

        tokens = []
        if plant.cycle:
            tokens.append(make_token("cycle", plant.cycle))
        if plant.watering:
            tokens.append(make_token("watering", plant.watering))
        if plant.care_level:
            tokens.append(make_token("care", plant.care_level))
        for s in sunlights:
            tokens.append(make_token("sunlight", s))
        for soil in soils:
            tokens.append(make_token("soil", soil))

        return {
            "plant": plant,
            "indoor": bool(plant.indoor),
            "fruits": bool(plant.fruits),
            "cycle": plant.cycle.strip().lower() if plant.cycle else None,
            "watering": plant.watering.strip().lower() if plant.watering else None,
            "care_level": plant.care_level.strip().lower() if plant.care_level else None,
            "sunlights": {s.strip().lower() for s in sunlights},
            "soils": {s.strip().lower() for s in soils},
            "tokens": tokens,
        }

    def _filter_candidates(self, indoor_only=False, fruits_only=False):
        """Applique les règles strictes et retourne les (index, plante_préparée).
        Comme ça l'algo renvoie que les plantes indoor si indoor est coché, pareil pour fruits."""
        candidates = []
        for idx, item in enumerate(self._prepared_plants):
            if indoor_only and not item["indoor"]:
                continue
            if fruits_only and not item["fruits"]:
                continue
            candidates.append((idx, item))
        return candidates

    def recommend(self, approach, criteria, page=1, per_page=24, max_results=100):
        """
        Calcule les recommandations pour une approche ('heuristic' ou 'vector'),
        plafonne à max_results et renvoie la page demandée.
        Criteria : dictionnaire avec les critères de l'utilisateur
        """
        if approach not in ("heuristic", "vector"):
            raise ValueError(f"Approche inconnue : {approach}")

        page = max(1, int(page))
        per_page = max(1, min(int(per_page), max_results))

        t_total_start = time.perf_counter()

        indoor_only = bool(criteria.get("indoor"))
        fruits_only = bool(criteria.get("fruits"))
        has_soft_criteria = any(
            bool(criteria.get(k) and str(criteria.get(k)).strip())
            for k in SOFT_CRITERIA_KEYS
        )

        # 1. Filtrage strict (définit corpus_size) : On filtre indoor et fruits, et ça nous donne la liste des candidats.
        candidates = self._filter_candidates(
            indoor_only=indoor_only,
            fruits_only=fruits_only,
        )
        corpus_size = len(candidates)

        # 2. Scoring + tri : Donne une liste avec pour chaque plante son score et son identité.
        t_algo_start = time.perf_counter()

        if corpus_size == 0:
            scored = []
        elif not has_soft_criteria:
            # Cas limite : uniquement indoor/fruits (ou aucun critère) -> on garde tout à score 0
            scored = [(item["plant"], 0.0) for _, item in candidates]
        elif approach == "heuristic":
            scored = self._score_heuristic(candidates, criteria)
        else:
            scored = self._score_vector(candidates, criteria)

        # Tri déterministe : meilleur score d'abord, puis id croissant en cas d'égalité. Tri décroissant.
        scored.sort(key=lambda pair: (-pair[1], pair[0].id))

        # Plafonnement à 100 résultats max
        capped = scored[:max_results]

        algo_ms = round((time.perf_counter() - t_algo_start) * 1000, 3)

        # 3. Pagination (24 par page)
        total_results = len(capped)
        total_pages = math.ceil(total_results / per_page) if total_results > 0 else 0
        start = (page - 1) * per_page
        page_items = capped[start : start + per_page] # Les plantes de la liste, du numéro start jusqu'à start+per_page

        total_ms = round((time.perf_counter() - t_total_start) * 1000, 3)

        # 4. Journalisation uniquement sur la page 1 pour ne pas fausser les stats
        if page == 1:
            self.run_dao.add(
                approach=approach,
                algo_ms=algo_ms,
                total_ms=total_ms,
                result_count=total_results,
                corpus_size=corpus_size,
                query_text=json.dumps(criteria, ensure_ascii=False),
            )

        return {
            "approach": approach,
            "metrics": {
                "algo_ms": algo_ms,
                "total_ms": total_ms,
                "result_count": total_results,
                "corpus_size": corpus_size,
            },
            "pagination": {
                "page": page,
                "per_page": per_page,
                "total_results": total_results,
                "total_pages": total_pages,
            },
            "results": [
                {
                    "score": score,
                    "plant": plant.to_dict(),
                }
                for plant, score in page_items
            ],
        }

    def _score_heuristic(self, candidates, criteria):
        """Algorithme 1 : règles if/then avec barème de points."""
        cycle_q = criteria.get("cycle", "").strip().lower() if criteria.get("cycle") else None
        watering_q = criteria.get("watering", "").strip().lower() if criteria.get("watering") else None
        care_q = criteria.get("care_level", "").strip().lower() if criteria.get("care_level") else None
        sunlight_q = criteria.get("sunlight", "").strip().lower() if criteria.get("sunlight") else None
        soil_q = criteria.get("soil", "").strip().lower() if criteria.get("soil") else None

        results = []
        for _, item in candidates:
            score = 0.0

            if cycle_q and item["cycle"] == cycle_q:
                score += POIDS_HEURISTIQUE["cycle"]
            if watering_q and item["watering"] == watering_q:
                score += POIDS_HEURISTIQUE["watering"]
            if care_q and item["care_level"] == care_q:
                score += POIDS_HEURISTIQUE["care_level"]
            if sunlight_q and sunlight_q in item["sunlights"]:
                score += POIDS_HEURISTIQUE["sunlight"]
            if soil_q and soil_q in item["soils"]:
                score += POIDS_HEURISTIQUE["soil"]

            if score > 0:
                results.append((item["plant"], score))

        return results

    def _score_vector(self, candidates, criteria):
        """Algorithme 2 : TF-IDF pré-calculé + similarité cosinus."""
        query_tokens = []
        if criteria.get("cycle"):
            query_tokens.append(make_token("cycle", criteria["cycle"]))
        if criteria.get("watering"):
            query_tokens.append(make_token("watering", criteria["watering"]))
        if criteria.get("care_level"):
            query_tokens.append(make_token("care", criteria["care_level"]))
        if criteria.get("sunlight"):
            query_tokens.append(make_token("sunlight", criteria["sunlight"]))
        if criteria.get("soil"):
            query_tokens.append(make_token("soil", criteria["soil"]))

        if not query_tokens or self._tfidf_matrix is None:
            return []

        query_vec = self._vectorizer.transform([" ".join(query_tokens)])
        candidate_indices = [idx for idx, _ in candidates]
        sub_matrix = self._tfidf_matrix[candidate_indices]

        scores = cosine_similarity(query_vec, sub_matrix)[0]

        results = []
        for (_, item), raw_score in zip(candidates, scores):
            score = round(float(raw_score), 4)
            if score > 0:
                results.append((item["plant"], score))

        return results