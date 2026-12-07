import { MotionConfig } from 'framer-motion'
import ScrollToTop from './components/ScrollToTop'
import { VehicleSessionProvider } from './context/VehicleSessionContext'
import AppRoutes from './routes/AppRoutes'

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <VehicleSessionProvider>
        <ScrollToTop />
        <AppRoutes />
      </VehicleSessionProvider>
    </MotionConfig>
  )
}
