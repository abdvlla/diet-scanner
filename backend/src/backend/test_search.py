from .main import parse_search_hits


def test_search_hit_is_parsed_and_scored():
    hits = [{
        "code": "20577414",
        "product_name": " Greek Yogurt ",
        "brands": ["xx:Chobani", "other"],
        "image_front_small_url": "https://example.com/front.jpg",
        "nutriments": {"energy-kcal_100g": 86, "proteins_100g": 8.6},
    }]
    [result] = parse_search_hits(hits)
    assert result.barcode == "0000020577414"
    assert result.name == "Greek Yogurt"
    assert result.brand == "Chobani"
    assert result.image_url == "https://example.com/front.jpg"
    assert result.quantity is None
    assert result.score is not None


def test_search_hit_without_name_code_or_brand_is_skipped():
    nutriments = {"energy-kcal_100g": 100, "proteins_100g": 5}
    hits = [
        {"code": "1", "product_name": "", "brands": "Acme", "nutriments": nutriments},
        {"product_name": "No code", "brands": "Acme", "nutriments": nutriments},
        {"code": "2", "product_name": "No brand", "nutriments": nutriments},
        {"code": "3", "product_name": "Unknown brand", "brands": "xx:unknown", "nutriments": nutriments},
    ]
    assert parse_search_hits(hits) == []


def test_search_hit_without_enough_data_is_skipped():
    hits = [
        {"code": "1", "product_name": "No calories", "brands": "Acme", "nutriments": {"proteins_100g": 5}},
        {"code": "2", "product_name": "No protein", "brands": "Acme", "nutriments": {"energy-kcal_100g": 100}},
    ]
    assert parse_search_hits(hits) == []


def test_search_hit_brand_can_be_a_string():
    hits = [{
        "code": "1",
        "product_name": "Oats",
        "brands": "Acme, Other",
        "nutriments": {"energy-kcal_100g": 370, "proteins_100g": 13},
    }]
    [result] = parse_search_hits(hits)
    assert result.brand == "Acme"
    assert result.image_url is None


def test_duplicate_name_and_brand_keeps_the_first():
    nutriments = {"energy-kcal_100g": 480, "proteins_100g": 5}
    hits = [
        {"code": "1", "product_name": "Oreo Original", "brands": "xx:OREO", "quantity": "154 g", "nutriments": nutriments},
        {"code": "2", "product_name": "OREO  ORIGINAL", "brands": "oreo", "quantity": "176g", "nutriments": nutriments},
        {"code": "3", "product_name": "Oreo Double Cream", "brands": "Oreo", "nutriments": nutriments},
    ]
    results = parse_search_hits(hits)
    assert [r.barcode for r in results] == ["0000000000001", "0000000000003"]
    assert results[0].quantity == "154 g"
