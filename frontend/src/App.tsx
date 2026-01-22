import { BrowserRouter, Routes, Route } from "react-router-dom"
import { Layout } from "@/components/Layout"
import { Dashboard } from "@/pages/Dashboard"

// Placeholder pages - will be implemented next
function TrainPage() {
  return <div className="text-center py-12 text-muted-foreground">Train Model page coming soon...</div>
}

function PredictionsPage() {
  return <div className="text-center py-12 text-muted-foreground">Predictions page coming soon...</div>
}

function ModelsPage() {
  return <div className="text-center py-12 text-muted-foreground">Models page coming soon...</div>
}

function App() {
  return (
    <BrowserRouter>
      <Layout>
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/train" element={<TrainPage />} />
          <Route path="/predictions" element={<PredictionsPage />} />
          <Route path="/models" element={<ModelsPage />} />
        </Routes>
      </Layout>
    </BrowserRouter>
  )
}

export default App
