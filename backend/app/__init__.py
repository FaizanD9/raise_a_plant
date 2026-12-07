from flask import Flask, jsonify
from flask_cors import CORS

from app.models import (
    Base, get_engine, create_session_factory, PlanteDAO, RecommendationRunORM,
)
from app.services import PlanteService, RecommendationService


def create_app(db_uri=None):
    app = Flask(__name__)
    app.json.sort_keys = False
    CORS(app, resources={r"/api/*": {"origins": "*"}})

    # base de données
    engine = get_engine(db_uri)
    Base.metadata.create_all(engine)  # crée recommendation_runs si elle n'existe pas
    session_factory = create_session_factory(engine)

    # DAO + services créés UNE seule fois (TF-IDF calculé au démarrage)
    plante_dao = PlanteDAO(session_factory)
    run_dao = RecommendationRunORM(session_factory)
    app.extensions["plante_service"] = PlanteService(plante_dao)
    app.extensions["reco_service"] = RecommendationService(plante_dao, run_dao)
    app.extensions["run_dao"] = run_dao

    # blueprints
    from app.blueprints import plantes_bp, reco_bp, stats_bp
    app.register_blueprint(plantes_bp)
    app.register_blueprint(reco_bp)
    app.register_blueprint(stats_bp)

    # erreurs en JSON (api.js lit data.error)
    @app.errorhandler(404)
    def not_found(e):
        return jsonify({"error": "Ressource introuvable"}), 404

    @app.errorhandler(500)
    def server_error(e):
        return jsonify({"error": "Erreur interne du serveur"}), 500

    return app
