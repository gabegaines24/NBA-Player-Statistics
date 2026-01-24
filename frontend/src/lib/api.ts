import type {
  TrainingRequest,
  TrainingResponse,
  PredictionRequest,
  PredictionResponse,
  ModelsListResponse,
  HealthResponse,
  ApiError,
  RegisteredModelsResponse,
  RegisteredModel,
  ModelPredictionResponse,
} from "@/types/api"

const API_BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:8000"

class ApiClient {
  private baseUrl: string

  constructor(baseUrl: string = API_BASE_URL) {
    this.baseUrl = baseUrl
  }

  private async request<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<T> {
    const url = `${this.baseUrl}${endpoint}`
    
    const response = await fetch(url, {
      headers: {
        "Content-Type": "application/json",
        ...options.headers,
      },
      ...options,
    })

    if (!response.ok) {
      const error: ApiError = await response.json().catch(() => ({
        detail: `Request failed with status ${response.status}`,
      }))
      throw new Error(error.detail)
    }

    return response.json()
  }

  // Health check
  async healthCheck(): Promise<HealthResponse> {
    return this.request<HealthResponse>("/health")
  }

  // Train a model
  async trainModel(request: TrainingRequest): Promise<TrainingResponse> {
    return this.request<TrainingResponse>("/train", {
      method: "POST",
      body: JSON.stringify(request),
    })
  }

  // Train a model with hyperparameter tuning
  async trainModelWithTuning(
    request: TrainingRequest,
    nIter?: number
  ): Promise<TrainingResponse> {
    const queryParams = nIter ? `?n_iter=${nIter}` : ""
    return this.request<TrainingResponse>(`/train/tuning${queryParams}`, {
      method: "POST",
      body: JSON.stringify(request),
    })
  }

  // Make predictions
  async predict(request: PredictionRequest): Promise<PredictionResponse> {
    return this.request<PredictionResponse>("/predict", {
      method: "POST",
      body: JSON.stringify(request),
    })
  }

  // List all models
  async listModels(): Promise<ModelsListResponse> {
    return this.request<ModelsListResponse>("/models")
  }

  // Delete a model
  async deleteModel(filename: string): Promise<{ success: boolean; message: string }> {
    return this.request(`/models/${encodeURIComponent(filename)}`, {
      method: "DELETE",
    })
  }

  // ==================== Registry Endpoints ====================
  // User-friendly model management

  // List registered models
  async listRegisteredModels(playerName?: string): Promise<RegisteredModelsResponse> {
    const queryParams = playerName ? `?player_name=${encodeURIComponent(playerName)}` : ""
    return this.request<RegisteredModelsResponse>(`/registry/models${queryParams}`)
  }

  // Get a registered model by ID
  async getRegisteredModel(modelId: string): Promise<RegisteredModel> {
    return this.request<RegisteredModel>(`/registry/models/${modelId}`)
  }

  // Delete a registered model
  async deleteRegisteredModel(modelId: string): Promise<{ success: boolean; message: string }> {
    return this.request(`/registry/models/${modelId}`, {
      method: "DELETE",
    })
  }

  // Get predictions from a registered model
  async predictWithModel(
    modelId: string,
    nPredictions: number = 5
  ): Promise<ModelPredictionResponse> {
    return this.request<ModelPredictionResponse>(
      `/registry/models/${modelId}/predict?n_predictions=${nPredictions}`
    )
  }
}

// Export a singleton instance
export const api = new ApiClient()

// Export the class for testing or custom instances
export { ApiClient }
