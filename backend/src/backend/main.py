from contextlib import asynccontextmanager
import time
from typing import Annotated

from backend.scoring import calculate_score_of_food
from fastapi import Depends, FastAPI, HTTPException, Query
import httpx
from sqlalchemy import inspect
from pydantic import BaseModel
from sqlmodel import JSON, Column, Field, Session, SQLModel, create_engine, select

sqlite_file_name = "scanned_products.db"
sqlite_url = f"sqlite:///{sqlite_file_name}"
engine = create_engine(sqlite_url)

class Product(SQLModel, table=True):
    barcode: str = Field(primary_key=True)
    name: str = Field(index=True)
    ingredients: list[str] = Field(default_factory=list, sa_column=Column(JSON))
    nutrients: dict = Field(default_factory=dict, sa_column=Column(JSON))
    rating: dict = Field(default_factory=dict, sa_column=Column(JSON))
    serving_size: str = Field(default="unknown")
    serving_quantity: int = Field(default=100)
    additives_n: int = Field(default=0)
    allergens: list[str] = Field(default_factory=list, sa_column=Column(JSON))
    traces: list[str] = Field(default_factory=list, sa_column=Column(JSON))
    ingredients_analysis: list[str] = Field(default_factory=list, sa_column=Column(JSON))
    image_url: str | None = Field(default=None)

def create_db_and_tables():
    SQLModel.metadata.create_all(engine)
    columns = {column["name"] for column in inspect(engine).get_columns("product")}
    if "image_url" not in columns:
        with engine.begin() as connection:
            connection.exec_driver_sql("ALTER TABLE product ADD COLUMN image_url VARCHAR")

def get_session():
    with Session(engine) as session:
        yield session

SessionDep = Annotated[Session, Depends(get_session)]     

@asynccontextmanager
async def lifespan(app: FastAPI):
    create_db_and_tables()
    yield

app = FastAPI(lifespan=lifespan)

# routes

@app.get("/")
def read_root():
    return {"message": "Hello World"}

@app.post("/products/")
def add_product(product: Product, session: SessionDep):
    existing_product = session.get(Product, product.barcode)
    if existing_product:
        raise HTTPException(status_code=400, detail="Barcode already exists")
    session.add(product)
    session.commit()
    session.refresh(product)
    return product

@app.get("/products/{barcode}")
async def scan_barcode(barcode: str, session: SessionDep) -> Product:
    barcode = normalize_barcode(barcode)
    product = session.get(Product, barcode)
    if not product:
        product = await scan_barcode_from_api(barcode)
        session.add(product)
        session.commit()
        session.refresh(product)
    return with_current_rating(product, session)

@app.get("/products/")
def read_products(
    session: SessionDep,
    offset: int = 0,
    limit: Annotated[int, Query(le=100)] = 100,
    barcodes: Annotated[list[str] | None, Query(max_length=200)] = None,
) -> list[Product]:
    if barcodes is not None:
        wanted = [normalize_barcode(barcode) for barcode in barcodes]
        statement = select(Product).where(Product.barcode.in_(wanted))
    else:
        statement = select(Product).offset(offset).limit(limit)
    products = session.exec(statement).all()
    return [with_current_rating(product, session) for product in products]

class SearchResult(BaseModel):
    barcode: str
    name: str
    brand: str
    quantity: str | None
    image_url: str | None
    score: float | None

class SearchPage(BaseModel):
    results: list[SearchResult]
    has_more: bool

SEARCH_URL = "https://search.openfoodfacts.org/search"
SEARCH_CACHE_SECONDS = 10 * 60
SEARCH_CACHE_MAX = 200
search_cache: dict[tuple[str, int, int], tuple[float, SearchPage]] = {}

@app.get("/search")
async def search_products(
    q: Annotated[str, Query(min_length=2, max_length=100)],
    offset: Annotated[int, Query(ge=0, le=500)] = 0,
    limit: Annotated[int, Query(ge=1, le=50)] = 20,
) -> SearchPage:
    # Open Food Facts pages by page number, so the offset has to land on a page boundary
    if offset % limit != 0:
        raise HTTPException(status_code=422, detail="offset must be a multiple of limit")

    query = " ".join(q.lower().split())
    key = (query, offset, limit)
    cached = search_cache.get(key)
    if cached and time.monotonic() - cached[0] < SEARCH_CACHE_SECONDS:
        return cached[1]

    page = offset // limit + 1
    params = {
        "q": query,
        "page": page,
        "page_size": limit,
        "fields": "code,product_name,brands,quantity,image_front_small_url,nutriments",
        "sort_by": "-unique_scans_n",
    }
    async with httpx.AsyncClient() as client:
        try:
            response = await client.get(SEARCH_URL, params=params, timeout=8.0)
            response.raise_for_status()
        except httpx.HTTPError:
            raise HTTPException(status_code=502, detail="Search isn't working right now. Try again soon.")

    data = response.json()
    result = SearchPage(
        results=parse_search_hits(data.get("hits", [])),
        has_more=page < (data.get("page_count") or 0),
    )

    if len(search_cache) >= SEARCH_CACHE_MAX:
        search_cache.pop(next(iter(search_cache)))
    search_cache[key] = (time.monotonic(), result)
    return result

def parse_search_hits(hits: list[dict]) -> list[SearchResult]:
    results = []
    seen = set()
    for hit in hits:
        name = " ".join((hit.get("product_name") or "").split())
        brands = hit.get("brands") or []
        if isinstance(brands, str):
            brands = brands.split(",")
        brand = brands[0].split(":")[-1].strip() if brands else ""
        if brand.casefold() == "unknown":
            brand = ""
        if not hit.get("code") or not name or not brand:
            continue
        rating = calculate_score_of_food(parse_nutrients(hit.get("nutriments") or {}))
        if rating["score"] is None:
            continue
        key = search_result_key(name, brand)
        if key in seen:
            continue
        seen.add(key)
        results.append(SearchResult(
            barcode=normalize_barcode(hit["code"]),
            name=name,
            brand=brand,
            quantity=(hit.get("quantity") or "").strip() or None,
            image_url=hit.get("image_front_small_url"),
            score=rating["score"],
        ))
    return results

def search_result_key(name: str, brand: str) -> str:
    return f"{name.casefold()}|{brand.casefold()}"

@app.delete("/products/{barcode}") # delete a product from the local db
def delete_product(barcode: str, session: SessionDep):
    product = session.get(Product, barcode)
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    session.delete(product)
    session.commit()
    return {"ok": True}

def with_current_rating(product: Product, session: Session) -> Product:
    session.expunge(product)
    product.rating = calculate_score_of_food(product.nutrients)
    return product

def parse_nutrients(raw_nutrients: dict) -> dict:
    calories = raw_nutrients.get("energy-kcal_100g")
    if calories is None and raw_nutrients.get("energy-kj_100g") is not None:
        calories = raw_nutrients["energy-kj_100g"] / 4.184

    nutrients = {
        "calories": calories,
        "fat": raw_nutrients.get("fat_100g", 0),
        "saturated_fat": raw_nutrients.get("saturated-fat_100g", 0),
        "carbohydrates": raw_nutrients.get("carbohydrates_100g", 0),
        "sugars": raw_nutrients.get("sugars_100g", 0),
        "protein": raw_nutrients.get("proteins_100g"),
        "fiber": raw_nutrients.get("fiber_100g", 0),
        "salt": raw_nutrients.get("salt_100g", 0),
        "sodium": raw_nutrients.get("sodium_100g", 0),
    }
    return nutrients

def parse_off_product(raw_json: dict) -> Product:
    product_data = raw_json["product"]
    nutrients = parse_nutrients(product_data.get("nutriments", {}))

    ingredients_text = product_data.get("ingredients_text", "")
    ingredients = [item.strip() for item in ingredients_text.split(",") if item.strip()]

    product_type = product_data.get("product_type", "unknown")
    serving_size = product_data.get("serving_size", "unknown")
    serving_quantity = product_data.get("serving_quantity", 100)
    additives_n = product_data.get("additives_n", 0)
    allergens = product_data.get("allergens_tags", [])
    traces = product_data.get("traces_tags", [])
    ingredients_analysis = product_data.get("ingredients_analysis_tags", [])
    image_url = product_data.get("image_front_url") or product_data.get("image_url")

    if product_type != "food":
        raise HTTPException(status_code=404, detail="Product is not a food")

    rating = calculate_score_of_food(nutrients)

    return Product(
        barcode=raw_json["code"],
        name=product_data.get("product_name", "Unknown"),
        ingredients=ingredients,
        nutrients=nutrients,
        rating=rating,
        serving_size=serving_size,
        serving_quantity=serving_quantity,
        additives_n=additives_n,
        allergens=allergens,
        traces=traces,
        ingredients_analysis=ingredients_analysis,
        image_url=image_url,
    )

async def scan_barcode_from_api(barcode: str) -> Product:
    url = f"https://world.openfoodfacts.net/api/v2/product/{barcode}?fields=product_name,ingredients_text,nutriments,product_type,serving_size,serving_quantity,additives_n,allergens_tags,traces_tags,ingredients_analysis_tags,image_front_url,image_url"
    
    async with httpx.AsyncClient() as client:
        response = await client.get(url, timeout=5.0)

        try:
            response.raise_for_status()
        except httpx.HTTPStatusError:
            data = response.json()
            status_verbose = data.get("status_verbose", "")
            if "different product type" in status_verbose:
                raise HTTPException(status_code=404, detail="Product is not a food")
            raise HTTPException(status_code=404, detail="Product not found in database")

        data = response.json()

        if data.get("status") == 0:
            raise HTTPException(status_code=404, detail="Product not found in database")

        product = parse_off_product(data)
        return product

def normalize_barcode(barcode: str) -> str:
    return barcode.zfill(13)