import { BrowserRouter, Routes, Route } from "react-router-dom"
import { Layout } from "@/components/Layout"
import { Dashboard } from "@/pages/Dashboard"
import { TrainModel } from "@/pages/TrainModel"
import { Predictions } from "@/pages/Predictions"

function ModelsPage() {
  return <div className="text-center py-12 text-muted-foreground">Models page coming soon...</div>
}

function App() {
  return (
    <BrowserRouter>
      <Layout>
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/train" element={<TrainModel />} />
          <Route path="/predictions" element={<Predictions />} />
          <Route path="/models" element={<ModelsPage />} />
        </Routes>
      </Layout>
    </BrowserRouter>
  )
}

export default App
