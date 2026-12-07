def parse_pg_array(raw_value):
    """Transforme '{Full sun,part shade}' ou '{"Full sun","part shade"}' en liste ["Full sun", "part shade"]."""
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
        if val != "":
            result.append(val)

    return result


def format_plant_dict(plant):
    """Convertit un objet Plante en dictionnaire prêt pour le JSON."""
    if plant is None:
        return None

    data = plant.to_dict()
    data["scientific_name"] = parse_pg_array(plant.scientific_name)
    data["sunlight"] = parse_pg_array(plant.sunlight)
    data["soil"] = parse_pg_array(plant.soil)
    return data