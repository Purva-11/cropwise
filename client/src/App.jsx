import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { LocationProvider } from './context/LocationContext'
import Layout from './components/Layout'
import Onboarding from './pages/Onboarding'
import Dashboard from './pages/Dashboard'
import WeeklyPlan from './pages/WeeklyPlan'
import Rotations from './pages/Rotations'
import LeafCheck from './pages/LeafCheck'
import Chat from './pages/Chat'
import Sensor from './pages/Sensor'
import FieldLog from './pages/FieldLog'
import NasaDataHub from './pages/NasaDataHub'

export default function App() {
  return (
    <LocationProvider>
      <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <Routes>
          <Route path="/" element={<Layout />}>
            <Route index element={<Navigate to="/dashboard" replace />} />
            <Route path="onboarding" element={<Onboarding />} />
            <Route path="dashboard" element={<Dashboard />} />
            <Route path="weekly-plan" element={<WeeklyPlan />} />
            <Route path="rotations" element={<Rotations />} />
            <Route path="leaf-check" element={<LeafCheck />} />
            <Route path="chat" element={<Chat />} />
            <Route path="sensor" element={<Sensor />} />
            <Route path="field-log" element={<FieldLog />} />
            <Route path="nasa-data" element={<NasaDataHub />} />
            <Route path="*" element={<Navigate to="/dashboard" replace />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </LocationProvider>
  )
}
