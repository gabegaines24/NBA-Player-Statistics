import type {
  TrainingRequest,
  TrainingResponse,
  PredictionRequest,
  PredictionResponse,
  ModelsListResponse,
  HealthResponse,
  ApiError,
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
}

// Export a singleton instance
export const api = new ApiClient()

// Export the class for testing or custom instances
export { ApiClient }
