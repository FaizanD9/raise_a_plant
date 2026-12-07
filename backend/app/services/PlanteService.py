from app.services.utils import format_plant_dict


class PlanteService:
    """
    Service métier pour les plantes.
    Utilise le PlanteDAO.
    """

    def __init__(self, plante_dao):
        self.pdao = plante_dao

    def countPlants(self):
        """Nombre de plantes en base."""
        return self.pdao.count()

    def getAllPlants(self):
        """Toutes les plantes sous forme de liste de dictionnaires."""
        plants = self.pdao.findAll()
        result = []
        for plant in plants:
            result.append(format_plant_dict(plant))
        return result

    def getPlantById(self, plant_id):
        """Une plante par son id sous forme de dictionnaire, ou None."""
        plant = self.pdao.findById(plant_id)
        return format_plant_dict(plant)

    def getPlantsByIds(self, plant_ids):
        """Dictionnaire {id: plante_dict} pour les id demandés."""
        plants = self.pdao.findByIds(plant_ids)
        result = {}
        for plant in plants:
            result[plant.id] = format_plant_dict(plant)
        return result

    def getPlantIdsByFamily(self, family):
        """Liste des id des plantes d'une famille."""
        return self.pdao.findIdsByFamily(family)

    def getFamilies(self):
        """Familles avec le nombre de plantes de chacune."""
        families = []
        for category, plant_count in self.pdao.findAllFamiliesWithCount():
            item = {"family": category, "plant_count": plant_count}
            families.append(item)
        return families

    def getPlantsPage(self, family=None, search=None, page=1, per_page=24):
        """Page de la liste des plantes, avec filtres optionnels."""
        plants, total = self.pdao.findPage(
            family=family, search=search, page=page, per_page=per_page
        )

        items = []
        for plant in plants:
            items.append(format_plant_dict(plant))

        return {
            "items": items,
            "page": page,
            "per_page": per_page,
            "total": total,
            "pages": max(1, -(-total // per_page)),
        }