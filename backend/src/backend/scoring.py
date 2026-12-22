"""Scores a food out of 100 for how well it suits a diet.

Every food starts at BASE_SCORE. Protein and fiber (relative to calories) and
a low calorie density raise the score. A high calorie density, sugar,
saturated fat and sodium lower it. All nutrients are per 100g, sodium in grams.
"""

BASE_SCORE = 50


def calculate_score_of_food(nutrients: dict) -> dict:
    calories = nutrients.get("calories")
    protein = nutrients.get("protein")

    if calories is None or protein is None:
        return {"score": None, "base": BASE_SCORE, "breakdown": None}

    fiber = nutrients.get("fiber") or 0
    sugars = nutrients.get("sugars") or 0
    satfat = nutrients.get("saturated_fat") or 0
    sodium = (nutrients.get("sodium") or 0) * 1000

    breakdown = {
        "calories": round(calorie_points(calories)),
        "protein": round(protein_points(protein, calories)),
        "fiber": round(fiber_points(fiber, calories)),
        "sugars": round(sugar_points(sugars, fiber, calories)),
        "saturated_fat": round(scale(satfat, 2, 10, 0, -15)),
        "sodium": round(scale(sodium, 300, 1500, 0, -15)),
    }
    score = max(0, min(100, BASE_SCORE + sum(breakdown.values())))

    return {"score": score, "base": BASE_SCORE, "breakdown": breakdown}


def scale(
    value: float, low: float, high: float, at_low: float, at_high: float
) -> float:
    """Map value from the range low-high onto at_low-at_high, stopping at the ends."""
    position = max(0, min(1, (value - low) / (high - low)))
    return at_low + position * (at_high - at_low)


def calorie_points(calories: float) -> float:
    """+15 at 0 kcal, 0 at 175 kcal, -30 at 450 kcal or more."""
    if calories <= 175:
        return scale(calories, 0, 175, 15, 0)
    return scale(calories, 175, 450, 0, -30)


def protein_points(protein: float, calories: float) -> float:
    """Up to +45, based on how much of the food's calories come from protein."""
    if calories <= 0:
        return 0
    calorie_share = protein * 4 / calories
    return min(scale(calorie_share, 0.15, 0.5, 0, 45), protein * 5)


def fiber_points(fiber: float, calories: float) -> float:
    """Up to +25, reached at 5g of fiber per 100 kcal."""
    if calories <= 0:
        return 0
    return min(scale(fiber / calories * 100, 0, 5, 0, 25), fiber * 8)


def sugar_points(sugars: float, fiber: float, calories: float) -> float:
    """Down to -30, based on how much of the food's calories come from sugar."""
    if calories <= 0 or sugars <= 0:
        return 0
    penalty = scale(sugars * 4 / calories, 0.1, 1, 0, -30)
    whole_food = scale(fiber / sugars, 0, 0.2, 0, 1) * scale(calories, 100, 200, 1, 0)
    return penalty * (1 - whole_food)
