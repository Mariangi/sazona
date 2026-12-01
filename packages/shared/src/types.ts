export interface UserResponse {
  id: number;
  email: string;
  username: string;
  avatarUrl: string | null;
  createdAt: string;
}

export interface AuthResponse {
  user: UserResponse;
  token: string;
}

export interface ApiError {
  message: string;
  statusCode: number;
}

export interface Ingredient {
  name: string;
  quantity: string;
  unit: string;
}

export interface Step {
  description: string;
}

/** Datos que el servidor agrega a las respuestas con imágenes de uploads/. */
export interface ImageInfo {
  imageThumbUrl?: string;
  imageWidth?: number;
  imageHeight?: number;
}

export interface RecipeResponse {
  id: number;
  userId: number;
  name: string;
  imageUrl: string | null;
  servings: number;
  prepTime: number;
  category: string | null;
  difficulty: number | null;
  ingredients: Ingredient[];
  steps: Step[];
  createdAt: string;
  updatedAt: string;
}

export interface RecipeListItem extends ImageInfo {
  id: number;
  name: string;
  imageUrl: string | null;
  servings: number;
  prepTime: number;
  category: string | null;
  difficulty: number | null;
  ingredientCount: number;
  stepCount: number;
  createdAt: string;
}

export interface RecipeMatch extends ImageInfo {
  id: number;
  name: string;
  imageUrl: string | null;
  servings: number;
  prepTime: number;
  matchCount: number;
  totalCount: number;
  matchPercentage: number;
  missingIngredients: string[];
}

export interface FamilyGroup {
  id: number;
  name: string;
  inviteCode: string;
  createdBy: number;
  memberCount: number;
  createdAt: string;
}

export interface FamilyMember {
  id: number;
  userId: number;
  username: string;
  avatarUrl: string | null;
  role: string;
}

export interface GroupMessage {
  id: number;
  groupId: number;
  userId: number;
  username: string;
  avatarUrl: string | null;
  recipeId: number | null;
  recipeName: string | null;
  message: string | null;
  status: string;
  votes: { si: number; no: number; tal_vez: number };
  userVote: string | null;
  createdAt: string;
}

export interface ShoppingList {
  id: number;
  groupId: number | null;
  userId: number;
  name: string;
  groupName: string | null;
  itemCount: number;
  checkedCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface ShoppingListItem {
  id: number;
  listId: number;
  name: string;
  quantity: string | null;
  unit: string | null;
  checked: boolean;
  orderIndex: number;
  checkedBy: number | null;
  checkedByUsername: string | null;
  checkedByAvatarUrl: string | null;
  checkedAt: string | null;
}

export interface SavedRecipe extends ImageInfo {
  id: number;
  recipeId: number;
  name: string;
  imageUrl: string | null;
  servings: number;
  prepTime: number;
  category: string | null;
  difficulty: number | null;
  ingredientCount: number;
  stepCount: number;
  savedAt: string;
}

export interface MealPlan {
  id: number;
  weekStart: string;
  servingsMultiplier: number;
  createdAt: string;
  entries: MealPlanEntry[];
}

export interface MealPlanEntry {
  dayOfWeek: number;
  mealType: string; // 'breakfast' | 'lunch' | 'snack' | 'dinner'
  recipeId: number;
  recipeName: string;
  recipeImage: string | null;
}

export interface ShoppingListDetail {
  id: number;
  groupId: number | null;
  userId: number;
  name: string;
  groupName: string | null;
  items: ShoppingListItem[];
  createdAt: string;
  updatedAt: string;
}

export interface SwipeSessionParticipant {
  userId: number;
  username: string;
  avatarUrl: string | null;
  joinedAt: string;
}

export interface SwipeSessionStatus {
  id: number;
  groupId: number;
  status: string; // 'active' | 'completed'
  createdAt: string;
  completedAt: string | null;
  deck: RecipeListItem[];
  participants: SwipeSessionParticipant[];
  myLikedRecipeIds: number[];
  matchedRecipeId: number | null;
  matchedRecipeName: string | null;
  shoppingListId: number | null;
}

export interface SwipeLikeResult {
  matched: boolean;
  matchedRecipeId?: number;
  matchedRecipeName?: string;
  shoppingListId?: number;
}

export interface RecognizeIngredientsResponse {
  ingredients: string[];
}

export interface AnalyzeMealResponse {
  foodName: string;
  servingDescription: string;
  calories: number;
  protein: number;
  fat: number;
  carbs: number;
}

export interface RecipeDraft {
  name: string;
  category: string | null;
  difficulty: number | null;
  servings: number | null;
  prepTime: number | null;
  ingredients: { name: string; quantity: string; unit: string }[];
  steps: { description: string }[];
}

export interface RecipeFromAudioResponse {
  transcript: string;
  recipe: RecipeDraft;
}

export interface NutritionLogEntry extends ImageInfo {
  id: number;
  imageUrl: string | null;
  foodName: string;
  servingDescription: string | null;
  calories: number;
  protein: number;
  fat: number;
  carbs: number;
  createdAt: string;
}

/** Objetivo diario. Las calorías son obligatorias; cada macro (en gramos) es opcional. */
export interface NutritionGoal {
  calories: number;
  protein: number | null;
  fat: number | null;
  carbs: number | null;
}

export interface NutritionGoalResponse {
  goal: NutritionGoal | null;
}
