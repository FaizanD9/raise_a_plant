from flask import Blueprint, current_app, jsonify, request

plantes_bp = Blueprint("plantes", __name__, url_prefix="/api/plants")


def _service():
    return current_app.extensions["plante_service"]


@plantes_bp.get("")
def list_plants():
    """catalogue paginé : /api/plants?family=&search=&page=&per_page="""
    page = max(1, request.args.get("page", 1, type=int))
    per_page = max(1, min(request.args.get("per_page", 24, type=int), 100))
    family = request.args.get("family") or None
    search = (request.args.get("search") or "").strip() or None

    return jsonify(_service().getPlantsPage(
        family=family, search=search, page=page, per_page=per_page
    ))


@plantes_bp.get("/families")
def list_families():
    """familles avec leur nombre de plantes"""
    return jsonify(_service().getFamilies())


@plantes_bp.get("/count")
def count_plants():
    return jsonify({"count": _service().countPlants()})


@plantes_bp.get("/<int:plant_id>")
def get_plant(plant_id):
    """fiche d'une plante (le service renvoie déjà un dictionnaire)"""
    plant = _service().getPlantById(plant_id)
    if plant is None:
        return jsonify({"error": f"Plante {plant_id} introuvable"}), 404
    return jsonify(plant)
