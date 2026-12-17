import { Product } from "@/types/product";
import AsyncStorage from "@react-native-async-storage/async-storage";

export interface Warning {
  message: string;
  isDanger: boolean;
}

const STORAGE_KEY = "dietaryRestrictions";

export async function getRestrictions(): Promise<string[]> {
  const saved = await AsyncStorage.getItem(STORAGE_KEY);
  return saved ? JSON.parse(saved) : [];
}

export async function saveRestrictions(restrictions: string[]) {
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(restrictions));
}

function checkDiet(product: Product, diet: string): Warning | null {
  const tags = product.ingredients_analysis;

  if (tags.includes(`en:non-${diet}`)) {
    return { message: `Not ${diet}`, isDanger: true };
  }
  if (tags.includes(`en:maybe-${diet}`)) {
    return { message: `May not be ${diet}`, isDanger: false };
  }
  if (!tags.includes(`en:${diet}`)) {
    return { message: `Couldn't check if this is ${diet}`, isDanger: false };
  }
  return null;
}

function checkPeanuts(product: Product): Warning | null {
  if (product.allergens.includes("en:peanuts")) {
    return { message: "Contains peanuts", isDanger: true };
  }
  if (product.traces.includes("en:peanuts")) {
    return { message: "May contain traces of peanuts", isDanger: false };
  }
  if (product.ingredients.length === 0) {
    return { message: "Couldn't check for peanuts", isDanger: false };
  }
  return null;
}

export function getWarnings(product: Product, restrictions: string[]) {
  const warnings: (Warning | null)[] = [];

  if (restrictions.includes("Peanut Allergy")) {
    warnings.push(checkPeanuts(product));
  }
  if (restrictions.includes("Vegetarian")) {
    warnings.push(checkDiet(product, "vegetarian"));
  }
  if (restrictions.includes("Vegan")) {
    warnings.push(checkDiet(product, "vegan"));
  }

  return warnings.filter((warning) => warning !== null);
}
