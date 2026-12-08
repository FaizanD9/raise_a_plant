from flask import Blueprint, current_app, jsonify

stats_bp = Blueprint("stats", __name__, url_prefix="/api/stats")

APPROACHES = ("heuristic", "vector")


def _summary(values):
    return {
        "min": round(min(values), 3),
        "max": round(max(values), 3),
        "avg": round(sum(values) / len(values), 3),
    }


@stats_bp.get("")
def get_stats():
    """temps min / max / moyen de chaque méthode"""
    runs = current_app.extensions["run_dao"].findAll()

    result = {}
    for approach in APPROACHES:
        approach_runs = [r for r in runs if r.approach == approach]
        if not approach_runs:
            result[approach] = {"count": 0, "algo_ms": None, "total_ms": None}
            continue
        result[approach] = {
            "count": len(approach_runs),
            "algo_ms": _summary([r.algo_ms for r in approach_runs]),
            "total_ms": _summary([r.total_ms for r in approach_runs]),
        }
    return jsonify(result)


@stats_bp.get("/runs")
def list_runs():
    """historique brut des recherches (pour un graphique)"""
    runs = current_app.extensions["run_dao"].findAll()
    return jsonify([r.to_dict() for r in runs])
