interface Nutrients {
  calories: number | null;
  fat: number;
  saturated_fat: number;
  carbohydrates: number;
  sugars: number;
  protein: number | null;
  fiber: number;
  salt: number;
  sodium: number;
}

export interface RatingBreakdown {
  calories: number;
  protein: number;
  fiber: number;
  sugars: number;
  saturated_fat: number;
  sodium: number;
}

interface Rating {
  // null when there isn't enough data to score the product
  score: number | null;
  base: number;
  breakdown: RatingBreakdown | null;
}

export interface Product {
  barcode: string;
  name: string;
  ingredients: string[];
  nutrients: Nutrients;
  rating: Rating;
  serving_quantity: number;
  serving_size: string;
  additives_n: number;
  allergens: string[];
  traces: string[];
  ingredients_analysis: string[];
  image_url: string | null;
}

export interface SearchResult {
  barcode: string;
  name: string;
  brand: string;
  quantity: string | null;
  image_url: string | null;
  score: number | null;
}

export interface SearchPage {
  results: SearchResult[];
  has_more: boolean;
}
