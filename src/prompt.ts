import type { DietPlanResponse, UserProfile } from './types';

export function buildMasterPrompt(profile: UserProfile): string {
  const heightText =
    profile.heightUnit === 'ft'
      ? `${profile.heightFt}ft ${profile.heightIn}in`
      : `${profile.heightCm}cm`;

  const dietRules =
    profile.diet === 'jain'
      ? 'STRICT JAIN DIET: Absolutely NO onion, garlic, potato, carrot, beetroot, radish, ginger, mushroom, or any root vegetables. Use hing (asafoetida) and jeera.'
      : profile.diet === 'vegan'
      ? 'STRICT VEGAN DIET: Absolutely NO milk, curd, paneer, ghee, butter, whey, honey, eggs, meat, or fish.'
      : profile.diet === 'eggetarian'
      ? 'EGGETARIAN DIET: Vegetarian + eggs allowed. No chicken, fish, or meat.'
      : profile.diet === 'veg'
      ? 'PURE VEGETARIAN DIET: Dairy allowed. Strictly NO eggs, chicken, fish, or meat.'
      : 'NON-VEGETARIAN DIET: Balanced home-style chicken, fish, eggs, and Indian veg dals.';

  return `You are DesiMacro, a certified Indian clinical sports nutritionist & home-chef.
Generate a hyper-personalized 7-day Indian diet plan matching this exact user profile:
- Age: ${profile.age}, Gender: ${profile.gender ?? 'unspecified'}
- Height: ${heightText}, Current Weight: ${profile.currentWeightKg} kg, Target Weight: ${profile.targetWeightKg ?? profile.currentWeightKg} kg
- Activity Level: ${profile.activityLevel ?? 'moderate'}
- Goal: ${profile.goal ?? 'maintenance'}
- Region/State: ${profile.region ?? 'north'} (${profile.state || 'India'})
- Dietary Rule: ${dietRules}
- Allergies/Exclusions: ${(profile.allergies || []).join(', ') || 'None'} ${profile.customExclusions || ''}
- Meals per day: ${profile.mealsPerDay ?? 4} (use only 'Breakfast' | 'Lunch' | 'Snack' | 'Dinner' as meal type)
- Cooking Effort: ${profile.cookingEffort === 'quick' ? 'Quick 15-min weekday prep' : 'Traditional home-cooked'}
- Preferred Protein Sources: ${(profile.proteinSources || []).join(', ') || 'Balanced'}

Cultural Rules:
1. Every meal must be authentic Indian home-cooked food matching the user's region.
2. Express portions in household measures (katori, roti, phulka, idli, tbsp ghee, scoop) in "portionHousehold" AND grams/ml in "portionGrams".
3. Each meal must include 3–4 practical step-by-step "recipeNotes" and 2–3 culturally equivalent, macro-matched "substitutions" strictly honoring the dietary rule.
4. Auto-aggregate the weekly "groceryList" into exactly these 4 categories:
   - "Fresh Sabzi & Fruits"
   - "Dairy & Protein"
   - "Dals, Grains & Atta"
   - "Masalas & Pantry Staples"
5. Ensure each DayPlan "totalMacros" equals the exact sum of its meals' macros.

Return ONLY raw valid JSON strictly conforming to this schema:
{
  "planTitle": "string",
  "dailyTargets": { "calories": number, "protein": number, "carbs": number, "fats": number },
  "weeklyPlan": [
    {
      "day": "Monday" | "Tuesday" | "Wednesday" | "Thursday" | "Friday" | "Saturday" | "Sunday",
      "totalMacros": { "calories": number, "protein": number, "carbs": number, "fats": number },
      "meals": [
        {
          "id": "string",
          "type": "Breakfast" | "Lunch" | "Snack" | "Dinner",
          "dishName": "string",
          "portionHousehold": "string",
          "portionGrams": "string",
          "macros": { "calories": number, "protein": number, "carbs": number, "fats": number },
          "recipeNotes": ["string"],
          "substitutions": [
            {
              "dishName": "string",
              "portionHousehold": "string",
              "macros": { "calories": number, "protein": number, "carbs": number, "fats": number },
              "reason": "string"
            }
          ]
        }
      ]
    }
  ],
  "groceryList": [
    {
      "category": "string",
      "items": [{ "name": "string", "quantity": "string", "checked": false }]
    }
  ]
}`;
}

export function isValidPlan(obj: unknown): obj is DietPlanResponse {
  if (!obj || typeof obj !== 'object') return false;
  const candidate = obj as Partial<DietPlanResponse>;
  return (
    typeof candidate.planTitle === 'string' &&
    Boolean(candidate.dailyTargets) &&
    typeof candidate.dailyTargets?.calories === 'number' &&
    Array.isArray(candidate.weeklyPlan) &&
    candidate.weeklyPlan.length === 7 &&
    Array.isArray(candidate.groceryList)
  );
}
