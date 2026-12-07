from flask import Blueprint, current_app, jsonify, request

reco_bp = Blueprint("recommandations", __name__, url_prefix="/api/recommendations")


@reco_bp.post("")
def recommend():
    """body : {criteria: {...}, approach: "heuristic"|"vector", page, per_page}"""
    body = request.get_json(silent=True) or {}

    criteria = body.get("criteria") or {}
    if not isinstance(criteria, dict):
        return jsonify({"error": "criteria doit être un objet JSON"}), 400

    approach = body.get("approach", "heuristic")
    # compatibilité avec le commentaire de api.js (booléen : true = heuristique)
    if isinstance(approach, bool):
        approach = "heuristic" if approach else "vector"

    try:
        result = current_app.extensions["reco_service"].recommend(
            approach,
            criteria,
            page=body.get("page", 1),
            per_page=body.get("per_page", 24),
        )
    except ValueError as e:  # approche inconnue ou page/per_page non numérique
        return jsonify({"error": str(e)}), 400

    return jsonify(result)
