import pytest

from .scoring import calculate_score_of_food


def rate(calories, protein, sugars=0, fiber=0, satfat=0, sodium=0):
    return calculate_score_of_food(
        {
            "calories": calories,
            "protein": protein,
            "sugars": sugars,
            "fiber": fiber,
            "saturated_fat": satfat,
            "sodium": sodium,
        }
    )


# Typical values per 100g, sodium in grams
GREAT = {
    "tuna": rate(116, 25.5, satfat=0.2, sodium=0.25),
    "greek yogurt": rate(59, 10.2, sugars=3.2, satfat=0.1, sodium=0.036),
    "chicken breast": rate(165, 31, satfat=1, sodium=0.074),
    "broccoli": rate(34, 2.8, sugars=1.7, fiber=2.6, sodium=0.033),
    "blueberries": rate(57, 0.7, sugars=10, fiber=2.4),
    "apple": rate(52, 0.3, sugars=10.4, fiber=2.4),
    "eggs": rate(143, 12.6, sugars=0.4, satfat=3.1, sodium=0.142),
    "whey powder": rate(380, 80, sugars=5, satfat=2, sodium=0.2),
}
DECENT = {
    "orange juice": rate(45, 0.7, sugars=8.4, fiber=0.2),
    "diet soda": rate(0, 0, sodium=0.01),
    "diet soda with traces": rate(1, 0.1, sodium=0.01),
    "cooked white rice": rate(130, 2.7, fiber=0.4),
    "dry oats": rate(379, 13, sugars=1, fiber=10, satfat=1.2),
}
POOR = {
    # 180 kcal and 8g protein per 60g
    "breaded nuggets": rate(300, 13.3, sugars=1, fiber=1, satfat=3, sodium=0.5),
    "cola": rate(42, 0, sugars=10.6),
    "chips": rate(536, 7, sugars=0.4, fiber=4.4, satfat=3.4, sodium=0.5),
    "milk chocolate": rate(535, 7.6, sugars=52, fiber=3.4, satfat=18, sodium=0.08),
    "olive oil": rate(884, 0, satfat=14),
    "almonds": rate(579, 21, sugars=4.4, fiber=12.5, satfat=3.8),
}


@pytest.mark.parametrize("name", GREAT)
def test_great_foods_are_green(name):
    assert GREAT[name]["score"] >= 70


@pytest.mark.parametrize("name", DECENT)
def test_decent_foods_are_yellow(name):
    assert 40 <= DECENT[name]["score"] < 70


@pytest.mark.parametrize("name", POOR)
def test_poor_foods_are_red(name):
    assert POOR[name]["score"] < 40


@pytest.mark.parametrize("name", GREAT | DECENT | POOR)
def test_breakdown_adds_up_to_score(name):
    rating = (GREAT | DECENT | POOR)[name]
    total = rating["base"] + sum(rating["breakdown"].values())
    assert rating["score"] == max(0, min(100, total))


@pytest.mark.parametrize("missing", ["calories", "protein"])
def test_missing_data_is_not_scored(missing):
    nutrients = {"calories": 100, "protein": 10}
    nutrients[missing] = None
    rating = calculate_score_of_food(nutrients)
    assert rating["score"] is None
    assert rating["breakdown"] is None
