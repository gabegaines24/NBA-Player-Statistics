import { useState } from "react"
import { useNavigate } from "react-router-dom"
import { api } from "@/lib/api"
import type { TrainingRequest, TrainingResponse } from "@/types/api"
import { STAT_OPTIONS, MODEL_TYPE_OPTIONS, SEASON_TYPE_OPTIONS } from "@/types/api"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select } from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
import { Spinner } from "@/components/ui/spinner"
import { cn } from "@/lib/utils"
import { CheckCircle, ArrowRight, ArrowLeft, Brain, AlertCircle } from "lucide-react"

type Step = 1 | 2 | 3 | 4

interface FormData {
  playerName: string
  targetColumn: string
  modelType: string
  seasonType: string
  seasonYear: number
  numSeasons: number
}

export function TrainModel() {
  const navigate = useNavigate()
  const [step, setStep] = useState<Step>(1)
  const [formData, setFormData] = useState<FormData>({
    playerName: "",
    targetColumn: "PTS",
    modelType: "random_forest",
    seasonType: "Regular Season",
    seasonYear: 2024,
    numSeasons: 2,
  })
  const [isTraining, setIsTraining] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [result, setResult] = useState<TrainingResponse | null>(null)

  const steps = [
    { number: 1, title: "Player", description: "Choose a player" },
    { number: 2, title: "Stat", description: "What to predict" },
    { number: 3, title: "Model", description: "Choose model type" },
    { number: 4, title: "Train", description: "Review & train" },
  ]

  const canProceed = () => {
    switch (step) {
      case 1:
        return formData.playerName.trim().length > 0
      case 2:
        return formData.targetColumn.length > 0
      case 3:
        return formData.modelType.length > 0
      default:
        return true
    }
  }

  const handleTrain = async () => {
    setIsTraining(true)
    setError(null)

    const request: TrainingRequest = {
      player_name: formData.playerName,
      target_column: formData.targetColumn,
      model_type: formData.modelType,
      season_type: formData.seasonType,
      season_year: formData.seasonYear,
      num_seasons: formData.numSeasons,
    }

    try {
      const response = await api.trainModel(request)
      setResult(response)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Training failed. Please try again.")
    } finally {
      setIsTraining(false)
    }
  }

  // Helper to format metrics for display
  const formatAccuracy = (r2: number) => {
    const percentage = Math.round(r2 * 100)
    if (percentage >= 80) return { text: `${percentage}%`, color: "success" as const }
    if (percentage >= 60) return { text: `${percentage}%`, color: "warning" as const }
    return { text: `${percentage}%`, color: "destructive" as const }
  }

  // Success screen
  if (result) {
    const accuracy = formatAccuracy(result.metrics.test_r2)
    return (
      <div className="max-w-2xl mx-auto space-y-6">
        <Card className="border-green-200 bg-green-50/50">
          <CardHeader className="text-center">
            <div className="mx-auto mb-4 h-12 w-12 rounded-full bg-green-100 flex items-center justify-center">
              <CheckCircle className="h-6 w-6 text-green-600" />
            </div>
            <CardTitle className="text-2xl">Model Trained Successfully!</CardTitle>
            <CardDescription>
              Your model for {formData.playerName} is ready to make predictions
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Model Summary */}
            <div className="grid grid-cols-2 gap-4 p-4 bg-white rounded-lg border">
              <div>
                <p className="text-sm text-muted-foreground">Player</p>
                <p className="font-medium">{formData.playerName}</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Predicting</p>
                <p className="font-medium">
                  {STAT_OPTIONS.find((s) => s.value === formData.targetColumn)?.label}
                </p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Model Type</p>
                <p className="font-medium">
                  {MODEL_TYPE_OPTIONS.find((m) => m.value === formData.modelType)?.label}
                </p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Accuracy</p>
                <Badge variant={accuracy.color}>{accuracy.text}</Badge>
              </div>
            </div>

            {/* Performance Metrics */}
            <div className="p-4 bg-white rounded-lg border">
              <h4 className="font-medium mb-3">Performance Details</h4>
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Average Error:</span>
                  <span className="font-medium">{result.metrics.test_mae.toFixed(1)} pts</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Training Samples:</span>
                  <span className="font-medium">{result.metrics.n_train_samples} games</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Test Samples:</span>
                  <span className="font-medium">{result.metrics.n_test_samples} games</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Features Used:</span>
                  <span className="font-medium">{result.metrics.n_features}</span>
                </div>
              </div>
            </div>

            {/* Actions */}
            <div className="flex gap-3">
              <Button
                variant="outline"
                className="flex-1"
                onClick={() => {
                  setResult(null)
                  setStep(1)
                  setFormData({
                    playerName: "",
                    targetColumn: "PTS",
                    modelType: "random_forest",
                    seasonType: "Regular Season",
                    seasonYear: 2024,
                    numSeasons: 2,
                  })
                }}
              >
                Train Another
              </Button>
              <Button
                className="flex-1"
                onClick={() =>
                  navigate(`/predictions?model=${encodeURIComponent(result.model_path)}`)
                }
              >
                View Predictions
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Train a Model</h1>
        <p className="text-muted-foreground">
          Create a prediction model for any NBA player in just a few steps
        </p>
      </div>

      {/* Progress Steps */}
      <div className="flex items-center justify-between">
        {steps.map((s, index) => (
          <div key={s.number} className="flex items-center">
            <div className="flex flex-col items-center">
              <div
                className={cn(
                  "h-10 w-10 rounded-full flex items-center justify-center text-sm font-medium border-2 transition-colors",
                  step > s.number
                    ? "bg-primary border-primary text-primary-foreground"
                    : step === s.number
                    ? "border-primary text-primary"
                    : "border-muted text-muted-foreground"
                )}
              >
                {step > s.number ? <CheckCircle className="h-5 w-5" /> : s.number}
              </div>
              <span className="text-xs mt-1 text-muted-foreground">{s.title}</span>
            </div>
            {index < steps.length - 1 && (
              <div
                className={cn(
                  "h-0.5 w-16 mx-2",
                  step > s.number ? "bg-primary" : "bg-muted"
                )}
              />
            )}
          </div>
        ))}
      </div>

      {/* Form Card */}
      <Card>
        <CardHeader>
          <CardTitle>{steps[step - 1].title}</CardTitle>
          <CardDescription>{steps[step - 1].description}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Step 1: Player Name */}
          {step === 1 && (
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="playerName">Player Name</Label>
                <Input
                  id="playerName"
                  placeholder="e.g., LeBron James, Stephen Curry"
                  value={formData.playerName}
                  onChange={(e) =>
                    setFormData({ ...formData, playerName: e.target.value })
                  }
                  autoFocus
                />
                <p className="text-sm text-muted-foreground">
                  Enter the full name of an NBA player
                </p>
              </div>
              <div className="grid grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="seasonYear">Season Year</Label>
                  <Input
                    id="seasonYear"
                    type="number"
                    min={2000}
                    max={2025}
                    value={formData.seasonYear}
                    onChange={(e) =>
                      setFormData({ ...formData, seasonYear: parseInt(e.target.value) })
                    }
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="seasonType">Season Type</Label>
                  <Select
                    id="seasonType"
                    options={SEASON_TYPE_OPTIONS.map((o) => ({ value: o.value, label: o.label }))}
                    value={formData.seasonType}
                    onChange={(e) =>
                      setFormData({ ...formData, seasonType: e.target.value })
                    }
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="numSeasons">Seasons to Use</Label>
                  <Select
                    id="numSeasons"
                    options={[
                      { value: "1", label: "1 season" },
                      { value: "2", label: "2 seasons" },
                      { value: "3", label: "3 seasons" },
                      { value: "4", label: "4 seasons" },
                      { value: "5", label: "5 seasons" },
                    ]}
                    value={String(formData.numSeasons)}
                    onChange={(e) =>
                      setFormData({ ...formData, numSeasons: parseInt(e.target.value) })
                    }
                  />
                  <p className="text-xs text-muted-foreground">More = better accuracy</p>
                </div>
              </div>
            </div>
          )}

          {/* Step 2: Target Stat */}
          {step === 2 && (
            <div className="space-y-4">
              <p className="text-sm text-muted-foreground">
                Choose which statistic you want to predict for {formData.playerName}
              </p>
              <div className="grid grid-cols-1 gap-3">
                {STAT_OPTIONS.map((stat) => (
                  <button
                    key={stat.value}
                    type="button"
                    onClick={() => setFormData({ ...formData, targetColumn: stat.value })}
                    className={cn(
                      "flex items-center justify-between p-4 rounded-lg border text-left transition-colors",
                      formData.targetColumn === stat.value
                        ? "border-primary bg-primary/5"
                        : "hover:border-primary/50"
                    )}
                  >
                    <span className="font-medium">{stat.label}</span>
                    {formData.targetColumn === stat.value && (
                      <CheckCircle className="h-5 w-5 text-primary" />
                    )}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Step 3: Model Type */}
          {step === 3 && (
            <div className="space-y-4">
              <p className="text-sm text-muted-foreground">
                Choose the type of model to use for predictions
              </p>
              <div className="grid grid-cols-1 gap-3">
                {MODEL_TYPE_OPTIONS.map((model) => (
                  <button
                    key={model.value}
                    type="button"
                    onClick={() => setFormData({ ...formData, modelType: model.value })}
                    className={cn(
                      "flex flex-col items-start p-4 rounded-lg border text-left transition-colors",
                      formData.modelType === model.value
                        ? "border-primary bg-primary/5"
                        : "hover:border-primary/50"
                    )}
                  >
                    <div className="flex items-center justify-between w-full">
                      <span className="font-medium">{model.label}</span>
                      {formData.modelType === model.value && (
                        <CheckCircle className="h-5 w-5 text-primary" />
                      )}
                    </div>
                    <span className="text-sm text-muted-foreground mt-1">
                      {model.description}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Step 4: Review & Train */}
          {step === 4 && (
            <div className="space-y-4">
              <div className="p-4 bg-muted/50 rounded-lg space-y-3">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Player:</span>
                  <span className="font-medium">{formData.playerName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Predicting:</span>
                  <span className="font-medium">
                    {STAT_OPTIONS.find((s) => s.value === formData.targetColumn)?.label}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Model Type:</span>
                  <span className="font-medium">
                    {MODEL_TYPE_OPTIONS.find((m) => m.value === formData.modelType)?.label}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Season:</span>
                  <span className="font-medium">
                    {formData.seasonYear} {formData.seasonType}
                  </span>
                </div>
              </div>

              {error && (
                <div className="p-4 bg-destructive/10 border border-destructive/20 rounded-lg flex items-start gap-3">
                  <AlertCircle className="h-5 w-5 text-destructive mt-0.5" />
                  <div>
                    <p className="font-medium text-destructive">Training Failed</p>
                    <p className="text-sm text-destructive/80">{error}</p>
                  </div>
                </div>
              )}

              {isTraining && (
                <div className="p-6 text-center space-y-3">
                  <Spinner size="lg" className="mx-auto" />
                  <p className="text-muted-foreground">
                    Training your model... This may take a minute.
                  </p>
                </div>
              )}
            </div>
          )}

          {/* Navigation Buttons */}
          <div className="flex justify-between pt-4 border-t">
            <Button
              variant="ghost"
              onClick={() => setStep((s) => (s > 1 ? (s - 1) as Step : s))}
              disabled={step === 1 || isTraining}
            >
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back
            </Button>

            {step < 4 ? (
              <Button
                onClick={() => setStep((s) => (s < 4 ? (s + 1) as Step : s))}
                disabled={!canProceed()}
              >
                Next
                <ArrowRight className="h-4 w-4 ml-2" />
              </Button>
            ) : (
              <Button onClick={handleTrain} disabled={isTraining}>
                {isTraining ? (
                  <>
                    <Spinner size="sm" className="mr-2" />
                    Training...
                  </>
                ) : (
                  <>
                    <Brain className="h-4 w-4 mr-2" />
                    Train Model
                  </>
                )}
              </Button>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
