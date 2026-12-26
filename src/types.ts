export interface Env {
  /**
   * Secret environment variable injected via Cloudflare Worker secrets (production)
   * or backend/.dev.vars (local `wrangler dev`). Never exposed to the frontend UI.
   */
  GEMINI_API_KEY?: string;
  /** Optional model override; defaults to 'gemini-2.5-flash'. */
  GEMINI_MODEL?: string;
  /** Comma-separated list of allowed CORS origins (e.g. 'https://desimacro.pages.dev'). */
  ALLOWED_ORIGINS?: string;
}

export interface MacroSummary {
  calories: number;
  protein: number;
  carbs: number;
  fats: number;
}

export interface MealSubstitution {
  dishName: string;
  portionHousehold: string;
  macros: MacroSummary;
  reason: string;
}

export interface MealItem {
  id: string;
  type: 'Breakfast' | 'Lunch' | 'Snack' | 'Dinner';
  dishName: string;
  portionHousehold: string;
  portionGrams: string;
  macros: MacroSummary;
  recipeNotes: string[];
  substitutions: MealSubstitution[];
}

export interface DayPlan {
  day: string;
  totalMacros: MacroSummary;
  meals: MealItem[];
}

export interface GroceryItem {
  name: string;
  quantity: string;
  checked?: boolean;
}

export interface GroceryCategory {
  category: string;
  items: GroceryItem[];
}

export interface DietPlanResponse {
  planTitle: string;
  dailyTargets: MacroSummary;
  weeklyPlan: DayPlan[];
  groceryList: GroceryCategory[];
}

export interface PlanMetadata {
  generatedAt: string;
  source: 'gemini' | 'local-engine';
  regionLabel: string;
  dietLabel: string;
  goalLabel: string;
  hydrationLiters: number;
}

export interface UserProfile {
  name?: string;
  age: number;
  gender?: string;
  heightUnit?: 'cm' | 'ft';
  heightCm?: number;
  heightFt?: number;
  heightIn?: number;
  currentWeightKg: number;
  targetWeightKg?: number;
  activityLevel?: string;
  goal?: string;
  region?: string;
  state?: string;
  diet?: string;
  allergies?: string[];
  customExclusions?: string;
  mealsPerDay?: number;
  cookingEffort?: string;
  proteinSources?: string[];
}
