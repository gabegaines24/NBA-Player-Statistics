import { useState, useEffect } from "react"
import { useNavigate } from "react-router-dom"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { api } from "@/lib/api"
import type { RegisteredModel, ModelPredictionResponse } from "@/types/api"
import { cn } from "@/lib/utils"

export function Models() {
  const navigate = useNavigate()
  const [models, setModels] = useState<RegisteredModel[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [selectedModel, setSelectedModel] = useState<RegisteredModel | null>(null)
  const [predictions, setPredictions] = useState<ModelPredictionResponse | null>(null)
  const [isPredicting, setIsPredicting] = useState(false)
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null)

  useEffect(() => {
    loadModels()
  }, [])

  const loadModels = async () => {
    setIsLoading(true)
    setError(null)
    try {
      const response = await api.listRegisteredModels()
      setModels(response.models)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load models")
    } finally {
      setIsLoading(false)
    }
  }

  const handleSeeResults = async (model: RegisteredModel) => {
    setSelectedModel(model)
    setPredictions(null)
    setIsPredicting(true)
    
    try {
      const response = await api.predictWithModel(model.id, 5)
      setPredictions(response)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to get predictions")
    } finally {
      setIsPredicting(false)
    }
  }

  const handleDelete = async (modelId: string) => {
    try {
      await api.deleteRegisteredModel(modelId)
      setModels(models.filter(m => m.id !== modelId))
      setDeleteConfirm(null)
      if (selectedModel?.id === modelId) {
        setSelectedModel(null)
        setPredictions(null)
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete model")
    }
  }

  const formatDate = (isoDate: string) => {
    return new Date(isoDate).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
    })
  }

  const getR2Badge = (r2: number) => {
    if (r2 >= 0.5) return "default"
    if (r2 >= 0.2) return "secondary"
    return "destructive"
  }

  const getR2Label = (r2: number) => {
    if (r2 >= 0.5) return "Good"
    if (r2 >= 0.2) return "Fair"
    if (r2 >= 0) return "Weak"
    return "Poor"
  }

  if (isLoading) {
    return (
      <div className="container mx-auto py-8 px-4">
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
            <p className="text-muted-foreground">Loading models...</p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="container mx-auto py-8 px-4">
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2">Your Models</h1>
        <p className="text-muted-foreground">
          View and manage your trained prediction models
        </p>
      </div>

      {error && (
        <Card className="mb-6 border-destructive">
          <CardContent className="pt-6">
            <p className="text-destructive">{error}</p>
            <Button variant="outline" className="mt-2" onClick={() => setError(null)}>
              Dismiss
            </Button>
          </CardContent>
        </Card>
      )}

      {models.length === 0 ? (
        <Card>
          <CardContent className="pt-12 pb-12 text-center">
            <h3 className="text-xl font-semibold mb-2">No models yet</h3>
            <p className="text-muted-foreground mb-4">
              Train your first model to start making predictions
            </p>
            <Button onClick={() => navigate("/train")}>
              Train a Model
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Models List */}
          <div className="space-y-4">
            <h2 className="text-lg font-semibold text-muted-foreground">
              {models.length} Model{models.length !== 1 ? "s" : ""}
            </h2>
            
            {models.map((model) => (
              <Card
                key={model.id}
                className={cn(
                  "cursor-pointer transition-all",
                  selectedModel?.id === model.id
                    ? "ring-2 ring-primary"
                    : "hover:shadow-md"
                )}
                onClick={() => handleSeeResults(model)}
              >
                <CardHeader className="pb-2">
                  <div className="flex items-start justify-between">
                    <div>
                      <CardTitle className="text-lg">{model.display_name}</CardTitle>
                      <CardDescription>
                        {model.model_type_display}
                      </CardDescription>
                    </div>
                    <Badge variant={getR2Badge(model.metrics.test_r2)}>
                      {getR2Label(model.metrics.test_r2)} (R²: {model.metrics.test_r2.toFixed(2)})
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center justify-between text-sm">
                    <div className="text-muted-foreground">
                      <span>Trained {formatDate(model.created_at)}</span>
                      <span className="mx-2">•</span>
                      <span>{model.metrics.n_samples} games</span>
                    </div>
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        variant="default"
                        onClick={(e) => {
                          e.stopPropagation()
                          handleSeeResults(model)
                        }}
                      >
                        See Results
                      </Button>
                      {deleteConfirm === model.id ? (
                        <div className="flex gap-1" onClick={(e) => e.stopPropagation()}>
                          <Button
                            size="sm"
                            variant="destructive"
                            onClick={() => handleDelete(model.id)}
                          >
                            Confirm
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => setDeleteConfirm(null)}
                          >
                            Cancel
                          </Button>
                        </div>
                      ) : (
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={(e) => {
                            e.stopPropagation()
                            setDeleteConfirm(model.id)
                          }}
                        >
                          Delete
                        </Button>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Results Panel */}
          <div className="lg:sticky lg:top-4 lg:self-start">
            {selectedModel && (
              <Card>
                <CardHeader>
                  <CardTitle>
                    {selectedModel.display_name}
                  </CardTitle>
                  <CardDescription>
                    Predicting {selectedModel.target_display} using {selectedModel.model_type_display}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {isPredicting ? (
                    <div className="flex items-center justify-center h-48">
                      <div className="text-center">
                        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
                        <p className="text-muted-foreground">Getting predictions...</p>
                      </div>
                    </div>
                  ) : predictions ? (
                    <div className="space-y-6">
                      {/* Model Performance */}
                      <div>
                        <h3 className="font-semibold mb-3">Model Performance</h3>
                        <div className="grid grid-cols-3 gap-3">
                          <div className="bg-muted rounded-lg p-3 text-center">
                            <div className="text-2xl font-bold">
                              {predictions.model_metrics.test_r2.toFixed(2)}
                            </div>
                            <div className="text-xs text-muted-foreground">R² Score</div>
                          </div>
                          <div className="bg-muted rounded-lg p-3 text-center">
                            <div className="text-2xl font-bold">
                              {predictions.model_metrics.test_mae.toFixed(1)}
                            </div>
                            <div className="text-xs text-muted-foreground">Avg Error</div>
                          </div>
                          <div className="bg-muted rounded-lg p-3 text-center">
                            <div className="text-2xl font-bold">
                              {predictions.model_metrics.n_samples}
                            </div>
                            <div className="text-xs text-muted-foreground">Games Used</div>
                          </div>
                        </div>
                      </div>

                      {/* Recent Predictions */}
                      <div>
                        <h3 className="font-semibold mb-3">Recent Predictions</h3>
                        <div className="space-y-2">
                          {predictions.predictions.map((pred, i) => (
                            <div
                              key={i}
                              className="flex items-center justify-between p-3 bg-muted/50 rounded-lg"
                            >
                              <div>
                                <div className="font-medium">
                                  {predictions.matchups?.[i] || `Game ${i + 1}`}
                                </div>
                                <div className="text-xs text-muted-foreground">
                                  {predictions.game_dates?.[i] || ""}
                                </div>
                              </div>
                              <div className="text-right">
                                <div className="font-bold text-lg">
                                  {pred.toFixed(1)} {predictions.target}
                                </div>
                                {predictions.actual_values?.[i] !== null &&
                                  predictions.actual_values?.[i] !== undefined && (
                                    <div className="text-xs text-muted-foreground">
                                      Actual: {predictions.actual_values[i]}
                                    </div>
                                  )}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Feature Importance */}
                      {selectedModel.feature_importance && selectedModel.feature_importance.length > 0 && (
                        <div>
                          <h3 className="font-semibold mb-3">Top Factors</h3>
                          <div className="space-y-2">
                            {selectedModel.feature_importance.slice(0, 5).map((feat, i) => (
                              <div key={i} className="flex items-center gap-2">
                                <div className="flex-1">
                                  <div className="text-sm">{feat.feature}</div>
                                  <div
                                    className="h-2 bg-primary rounded-full"
                                    style={{
                                      width: `${Math.min(100, feat.importance * 100)}%`,
                                    }}
                                  ></div>
                                </div>
                                <div className="text-xs text-muted-foreground w-12 text-right">
                                  {(feat.importance * 100).toFixed(0)}%
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="text-center text-muted-foreground py-8">
                      Click "See Results" to view predictions
                    </div>
                  )}
                </CardContent>
              </Card>
            )}

            {!selectedModel && (
              <Card className="bg-muted/30">
                <CardContent className="pt-12 pb-12 text-center">
                  <h3 className="text-lg font-medium mb-2">Select a model</h3>
                  <p className="text-muted-foreground">
                    Click on any model to see its predictions and performance
                  </p>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      )}

      {/* Train New Model Button */}
      <div className="mt-8 text-center">
        <Button variant="outline" size="lg" onClick={() => navigate("/train")}>
          Train a New Model
        </Button>
      </div>
    </div>
  )
}
