import { BrowserRouter, Routes, Route } from "react-router-dom"
import { Layout } from "@/components/Layout"
import { Dashboard } from "@/pages/Dashboard"
import { TrainModel } from "@/pages/TrainModel"
import { Predictions } from "@/pages/Predictions"
import { Models } from "@/pages/Models"

function App() {
  return (
    <BrowserRouter>
      <Layout>
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/train" element={<TrainModel />} />
          <Route path="/predictions" element={<Predictions />} />
          <Route path="/models" element={<Models />} />
        </Routes>
      </Layout>
    </BrowserRouter>
  )
}

export default App
