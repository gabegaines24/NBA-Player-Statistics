import { useEffect, useState } from "react"
import { Link } from "react-router-dom"
import { api } from "@/lib/api"
import type { ModelInfo, HealthResponse } from "@/types/api"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Spinner } from "@/components/ui/spinner"
import { Brain, BarChart3, FolderOpen, CheckCircle, XCircle } from "lucide-react"

export function Dashboard() {
  const [models, setModels] = useState<ModelInfo[]>([])
  const [health, setHealth] = useState<HealthResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    async function fetchData() {
      try {
        setLoading(true)
        const [healthRes, modelsRes] = await Promise.all([
          api.healthCheck().catch(() => null),
          api.listModels().catch(() => ({ count: 0, models: [] })),
        ])
        setHealth(healthRes)
        setModels(modelsRes.models)
        setError(null)
      } catch (err) {
        setError("Failed to connect to the API. Make sure the backend is running.")
      } finally {
        setLoading(false)
      }
    }
    fetchData()
  }, [])

  const isConnected = health?.status === "healthy"

  return (
    <div className="space-y-8">
      {/* Welcome Section */}
      <div className="space-y-2">
        <h1 className="text-3xl font-bold tracking-tight">Welcome to NBA Stats Predictor</h1>
        <p className="text-muted-foreground">
          Train machine learning models to predict NBA player statistics like points, assists, and rebounds.
        </p>
      </div>

      {/* Connection Status */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-lg flex items-center gap-2">
            API Status
            {loading ? (
              <Spinner size="sm" />
            ) : isConnected ? (
              <Badge variant="success" className="ml-2">
                <CheckCircle className="h-3 w-3 mr-1" />
                Connected
              </Badge>
            ) : (
              <Badge variant="destructive" className="ml-2">
                <XCircle className="h-3 w-3 mr-1" />
                Disconnected
              </Badge>
            )}
          </CardTitle>
          {!isConnected && !loading && (
            <CardDescription className="text-destructive">
              {error || "Start the backend server: cd backend && python3 api.py"}
            </CardDescription>
          )}
        </CardHeader>
      </Card>

      {/* Quick Actions */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card className="hover:border-primary/50 transition-colors">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Brain className="h-5 w-5 text-primary" />
              Train a Model
            </CardTitle>
            <CardDescription>
              Create a new prediction model for any NBA player
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button asChild className="w-full">
              <Link to="/train">Start Training</Link>
            </Button>
          </CardContent>
        </Card>

        <Card className="hover:border-primary/50 transition-colors">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <BarChart3 className="h-5 w-5 text-primary" />
              View Predictions
            </CardTitle>
            <CardDescription>
              See predictions from your trained models
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button asChild variant="secondary" className="w-full">
              <Link to="/predictions">View Predictions</Link>
            </Button>
          </CardContent>
        </Card>

        <Card className="hover:border-primary/50 transition-colors">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FolderOpen className="h-5 w-5 text-primary" />
              Manage Models
            </CardTitle>
            <CardDescription>
              View and manage your saved models
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button asChild variant="outline" className="w-full">
              <Link to="/models">View Models</Link>
            </Button>
          </CardContent>
        </Card>
      </div>

      {/* Recent Models */}
      <Card>
        <CardHeader>
          <CardTitle>Your Models</CardTitle>
          <CardDescription>
            {models.length === 0
              ? "No models trained yet. Train your first model to get started!"
              : `You have ${models.length} trained model${models.length !== 1 ? "s" : ""}`}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex justify-center py-8">
              <Spinner />
            </div>
          ) : models.length === 0 ? (
            <div className="text-center py-8">
              <p className="text-muted-foreground mb-4">Get started by training your first model</p>
              <Button asChild>
                <Link to="/train">Train Your First Model</Link>
              </Button>
            </div>
          ) : (
            <div className="space-y-3">
              {models.slice(0, 5).map((model) => (
                <div
                  key={model.filename}
                  className="flex items-center justify-between p-3 rounded-lg border bg-card"
                >
                  <div>
                    <p className="font-medium">{model.filename}</p>
                    <p className="text-sm text-muted-foreground">
                      {new Date(model.modified).toLocaleDateString()} · {model.size_mb} MB
                    </p>
                  </div>
                  <Button asChild variant="ghost" size="sm">
                    <Link to={`/predictions?model=${encodeURIComponent(model.path)}`}>
                      Use Model
                    </Link>
                  </Button>
                </div>
              ))}
              {models.length > 5 && (
                <Button asChild variant="link" className="w-full">
                  <Link to="/models">View all {models.length} models</Link>
                </Button>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
