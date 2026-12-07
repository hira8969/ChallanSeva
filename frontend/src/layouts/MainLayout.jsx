import { useRef } from 'react'
import { Link } from 'react-router-dom'
import { useMotionValueEvent, useScroll, useSpring } from 'framer-motion'
import { CarFront, Search } from 'lucide-react'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'
import './MainLayout.css'

export default function MainLayout({ children }) {
  const progressRef = useRef(null)
  const { scrollYProgress } = useScroll()
  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 260,
    damping: 32,
    restDelta: 0.001,
  })

  useMotionValueEvent(smoothProgress, 'change', (latest) => {
    if (progressRef.current) {
      progressRef.current.style.setProperty('--cs-scroll-progress', String(latest))
    }
  })

  return (
    <div className="cs-main-layout">
      <div ref={progressRef} className="cs-scroll-progress-bar" aria-hidden="true" />
      <Navbar />
      <main className="cs-main-content">{children}</main>
      <Footer />
      <div className="cs-mobile-sticky-bar">
        <Link to="/vehicle-information" className="cs-btn cs-btn-secondary cs-btn-sm">
          <CarFront size={16} /> Vehicle Info
        </Link>
        <Link to="/check-challan" className="cs-btn cs-btn-primary cs-btn-sm">
          <Search size={16} /> Check Challan
        </Link>
      </div>
    </div>
  )
}
