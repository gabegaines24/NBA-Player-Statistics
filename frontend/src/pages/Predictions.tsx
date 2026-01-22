import { useState, useEffect } from "react"
import { useSearchParams } from "react-router-dom"
import { api } from "@/lib/api"
import type { ModelInfo, PredictionResponse } from "@/types/api"
import { STAT_OPTIONS } from "@/types/api"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select } from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
import { Spinner } from "@/components/ui/spinner"
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  LineChart,
  Line,
} from "recharts"
import { BarChart3, TrendingUp, AlertCircle } from "lucide-react"

export function Predictions() {
  const [searchParams] = useSearchParams()
  const preselectedModel = searchParams.get("model")

  const [models, setModels] = useState<ModelInfo[]>([])
  const [selectedModel, setSelectedModel] = useState<string>(preselectedModel || "")
  const [playerName, setPlayerName] = useState("")
  const [numPredictions, setNumPredictions] = useState(10)
  const [predictions, setPredictions] = useState<PredictionResponse | null>(null)
  const [loading, setLoading] = useState(false)
  const [modelsLoading, setModelsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Load available models on mount
  useEffect(() => {
    async function loadModels() {
      try {
        const response = await api.listModels()
        setModels(response.models)
        if (preselectedModel) {
          setSelectedModel(preselectedModel)
        }
      } catch (err) {
        console.error("Failed to load models:", err)
      } finally {
        setModelsLoading(false)
      }
    }
    loadModels()
  }, [preselectedModel])

  // Extract target column from model filename (e.g., "random_forest_PTS_..." -> "PTS")
  const getTargetFromModel = (modelPath: string) => {
    const filename = modelPath.split("/").pop() || ""
    for (const stat of STAT_OPTIONS) {
      if (filename.includes(`_${stat.value}_`)) {
        return stat.value
      }
    }
    return "PTS"
  }

  const handlePredict = async () => {
    if (!selectedModel || !playerName.trim()) {
      setError("Please select a model and enter a player name")
      return
    }

    setLoading(true)
    setError(null)
    setPredictions(null)

    try {
      const response = await api.predict({
        model_path: selectedModel,
        player_name: playerName,
        target_column: getTargetFromModel(selectedModel),
        n_predictions: numPredictions,
      })
      setPredictions(response)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to get predictions")
    } finally {
      setLoading(false)
    }
  }

  // Prepare chart data
  const chartData = predictions
    ? predictions.predictions.map((pred, index) => ({
        game: predictions.game_dates?.[index]
          ? new Date(predictions.game_dates[index]).toLocaleDateString("en-US", {
              month: "short",
              day: "numeric",
            })
          : `Game ${index + 1}`,
        predicted: Math.round(pred * 10) / 10,
        actual: predictions.actual_values?.[index] ?? null,
        error: predictions.errors?.[index] ?? null,
      }))
    : []

  // Calculate summary stats
  const avgPredicted = predictions
    ? predictions.predictions.reduce((a, b) => a + b, 0) / predictions.predictions.length
    : 0

  const avgActual = predictions?.actual_values
    ? predictions.actual_values.filter((v) => v !== null).reduce((a, b) => a + (b || 0), 0) /
      predictions.actual_values.filter((v) => v !== null).length
    : 0

  const avgError = predictions?.errors
    ? predictions.errors.filter((e) => e !== null).reduce((a, b) => a + (b || 0), 0) /
      predictions.errors.filter((e) => e !== null).length
    : 0

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Predictions</h1>
        <p className="text-muted-foreground">
          Use your trained models to predict player statistics
        </p>
      </div>

      {/* Prediction Form */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <TrendingUp className="h-5 w-5" />
            Make Predictions
          </CardTitle>
          <CardDescription>
            Select a model and player to see predicted stats
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Model Selection */}
            <div className="space-y-2">
              <Label htmlFor="model">Model</Label>
              {modelsLoading ? (
                <div className="h-10 flex items-center">
                  <Spinner size="sm" />
                </div>
              ) : models.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  No models available. Train a model first.
                </p>
              ) : (
                <Select
                  id="model"
                  options={models.map((m) => ({
                    value: m.path,
                    label: m.filename.replace(".pkl", ""),
                  }))}
                  value={selectedModel}
                  onChange={(e) => setSelectedModel(e.target.value)}
                  placeholder="Select a model"
                />
              )}
            </div>

            {/* Player Name */}
            <div className="space-y-2">
              <Label htmlFor="player">Player Name</Label>
              <Input
                id="player"
                placeholder="e.g., LeBron James"
                value={playerName}
                onChange={(e) => setPlayerName(e.target.value)}
              />
            </div>

            {/* Number of Predictions */}
            <div className="space-y-2">
              <Label htmlFor="numPredictions">Number of Games</Label>
              <Input
                id="numPredictions"
                type="number"
                min={1}
                max={50}
                value={numPredictions}
                onChange={(e) => setNumPredictions(parseInt(e.target.value) || 10)}
              />
            </div>

            {/* Submit Button */}
            <div className="space-y-2">
              <Label className="invisible">Action</Label>
              <Button
                onClick={handlePredict}
                disabled={loading || !selectedModel || !playerName.trim()}
                className="w-full"
              >
                {loading ? (
                  <>
                    <Spinner size="sm" className="mr-2" />
                    Loading...
                  </>
                ) : (
                  <>
                    <BarChart3 className="h-4 w-4 mr-2" />
                    Get Predictions
                  </>
                )}
              </Button>
            </div>
          </div>

          {/* Error Message */}
          {error && (
            <div className="p-4 bg-destructive/10 border border-destructive/20 rounded-lg flex items-start gap-3">
              <AlertCircle className="h-5 w-5 text-destructive mt-0.5" />
              <div>
                <p className="font-medium text-destructive">Error</p>
                <p className="text-sm text-destructive/80">{error}</p>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Results */}
      {predictions && (
        <>
          {/* Summary Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Card>
              <CardHeader className="pb-2">
                <CardDescription>Average Predicted</CardDescription>
                <CardTitle className="text-3xl">{avgPredicted.toFixed(1)}</CardTitle>
              </CardHeader>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardDescription>Average Actual</CardDescription>
                <CardTitle className="text-3xl">
                  {avgActual ? avgActual.toFixed(1) : "N/A"}
                </CardTitle>
              </CardHeader>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardDescription>Average Error</CardDescription>
                <CardTitle className="text-3xl flex items-center gap-2">
                  {avgError ? avgError.toFixed(1) : "N/A"}
                  {avgError && avgError < 5 && (
                    <Badge variant="success">Good</Badge>
                  )}
                  {avgError && avgError >= 5 && avgError < 10 && (
                    <Badge variant="warning">Fair</Badge>
                  )}
                  {avgError && avgError >= 10 && (
                    <Badge variant="destructive">High</Badge>
                  )}
                </CardTitle>
              </CardHeader>
            </Card>
          </div>

          {/* Bar Chart - Predicted vs Actual */}
          <Card>
            <CardHeader>
              <CardTitle>Predicted vs Actual</CardTitle>
              <CardDescription>
                Comparison of model predictions against actual game results
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="h-80">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="game" />
                    <YAxis />
                    <Tooltip />
                    <Legend />
                    <Bar dataKey="predicted" fill="#1e293b" name="Predicted" />
                    <Bar dataKey="actual" fill="#22c55e" name="Actual" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>

          {/* Line Chart - Trend */}
          <Card>
            <CardHeader>
              <CardTitle>Prediction Trend</CardTitle>
              <CardDescription>
                How predictions and actual values trend over games
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="h-80">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="game" />
                    <YAxis />
                    <Tooltip />
                    <Legend />
                    <Line
                      type="monotone"
                      dataKey="predicted"
                      stroke="#1e293b"
                      strokeWidth={2}
                      name="Predicted"
                    />
                    <Line
                      type="monotone"
                      dataKey="actual"
                      stroke="#22c55e"
                      strokeWidth={2}
                      name="Actual"
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>

          {/* Data Table */}
          <Card>
            <CardHeader>
              <CardTitle>Detailed Results</CardTitle>
              <CardDescription>Game-by-game prediction breakdown</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b">
                      <th className="text-left py-3 px-4">Game</th>
                      <th className="text-left py-3 px-4">Matchup</th>
                      <th className="text-right py-3 px-4">Predicted</th>
                      <th className="text-right py-3 px-4">Actual</th>
                      <th className="text-right py-3 px-4">Error</th>
                    </tr>
                  </thead>
                  <tbody>
                    {chartData.map((row, index) => (
                      <tr key={index} className="border-b hover:bg-muted/50">
                        <td className="py-3 px-4">{row.game}</td>
                        <td className="py-3 px-4">
                          {predictions.matchups?.[index] || "-"}
                        </td>
                        <td className="py-3 px-4 text-right font-medium">
                          {row.predicted}
                        </td>
                        <td className="py-3 px-4 text-right">
                          {row.actual !== null ? row.actual : "-"}
                        </td>
                        <td className="py-3 px-4 text-right">
                          {row.error !== null ? (
                            <span
                              className={
                                row.error < 3
                                  ? "text-green-600"
                                  : row.error < 7
                                  ? "text-yellow-600"
                                  : "text-red-600"
                              }
                            >
                              {row.error.toFixed(1)}
                            </span>
                          ) : (
                            "-"
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  )
}
