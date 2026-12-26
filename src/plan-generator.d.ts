import type { DietPlanResponse, PlanMetadata, UserProfile } from './types';

export declare function generateIndianDietPlan(profile: UserProfile): {
  plan: DietPlanResponse;
  metadata: PlanMetadata;
};
