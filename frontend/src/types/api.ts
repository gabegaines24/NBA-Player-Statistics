// API Types for NBA Player Statistics

export interface ModelMetrics {
  train_mae: number
  train_rmse: number
  train_r2: number
  test_mae: number
  test_rmse: number
  test_r2: number
  cv_mae_mean?: number
  cv_mae_std?: number
  n_features: number
  n_train_samples: number
  n_test_samples: number
}

export interface FeatureImportance {
  feature: string
  importance: number
}

export interface TrainingRequest {
  player_name: string
  target_column?: string
  model_type?: string
  season_type?: string
  season_year?: number
  num_seasons?: number
  min_minutes?: number
  test_size?: number
  compare_models?: boolean
}

export interface TrainingResponse {
  success: boolean
  model_type: string
  target_column: string
  metrics: ModelMetrics
  model_path: string
  feature_importance?: FeatureImportance[]
}

export interface PredictionRequest {
  model_path: string
  player_name?: string
  target_column?: string
  n_predictions?: number
  opponent_team?: string
  game_data?: Record<string, unknown>
}

export interface PredictionResponse {
  success: boolean
  predictions: number[]
  actual_values?: (number | null)[]
  errors?: (number | null)[]
  game_dates?: string[]
  matchups?: string[]
}

export interface ModelInfo {
  filename: string
  path: string
  size_mb: number
  created: string
  modified: string
}

export interface ModelsListResponse {
  count: number
  models: ModelInfo[]
}

export interface HealthResponse {
  status: string
  timestamp: string
}

export interface ApiError {
  detail: string
}

// ==================== Model Registry Types ====================
// User-friendly model management

export interface RegisteredModelMetrics {
  test_r2: number
  test_mae: number
  test_rmse: number
  train_r2: number
  n_samples: number
}

export interface RegisteredModel {
  id: string
  display_name: string
  player_name: string
  target_column: string
  target_display: string
  model_type: string
  model_type_display: string
  file_path: string
  created_at: string
  metrics: RegisteredModelMetrics
  feature_importance?: FeatureImportance[]
  training_config?: {
    season_year: number
    season_type: string
    num_seasons: number
    min_minutes: number
    test_size: number
  }
}

export interface RegisteredModelsResponse {
  count: number
  models: RegisteredModel[]
}

export interface ModelPredictionResponse {
  success: boolean
  model_id: string
  display_name: string
  player_name: string
  target: string
  predictions: number[]
  actual_values?: (number | null)[]
  game_dates?: string[]
  matchups?: string[]
  model_metrics: RegisteredModelMetrics
}

// Friendly labels for non-technical users
export const STAT_OPTIONS = [
  { value: "PTS", label: "Points" },
  { value: "AST", label: "Assists" },
  { value: "REB", label: "Rebounds" },
  { value: "STL", label: "Steals" },
  { value: "BLK", label: "Blocks" },
] as const

export const MODEL_TYPE_OPTIONS = [
  { value: "random_forest", label: "Balanced (Random Forest)", description: "Best all-around accuracy and speed" },
  { value: "gradient_boosting", label: "High Accuracy (Gradient Boosting)", description: "Highest accuracy, slower training" },
  { value: "linear", label: "Simple (Linear)", description: "Fast and easy to understand" },
  { value: "ridge", label: "Stable (Ridge)", description: "Good for avoiding overfitting" },
] as const

export const SEASON_TYPE_OPTIONS = [
  { value: "Regular Season", label: "Regular Season" },
  { value: "Playoffs", label: "Playoffs" },
] as const
