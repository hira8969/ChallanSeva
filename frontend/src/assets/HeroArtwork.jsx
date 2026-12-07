import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Bike, CheckCircle2, ShieldAlert, ShieldCheck, Zap } from 'lucide-react'
import heroSuvImg from './hero-suv.jpg'
import heroChallanImg from './hero-challan.jpg'
import heroInsuranceImg from './hero-insurance.jpg'
import heroFastagImg from './hero-fastag.jpg'
import heroBikeImg from './hero-bike.jpg'
import tileHistoryImg from './tile-history.jpg'
import tilePayImg from './tile-pay.jpg'
import './HeroArtwork.css'

const SHOWROOM_FLEET = [
  { id: 'suv', label: 'Compact SUV', src: heroSuvImg, alt: 'Pearl white compact SUV showroom view', flip: false, enterX: 44, enterY: 6 },
  { id: 'hatch', label: 'Family Hatchback', src: heroFastagImg, alt: 'Midnight blue hatchback showroom view', flip: true, enterX: -44, enterY: 0 },
  { id: 'sedan', label: 'Silver City Sedan', src: heroChallanImg, alt: 'Silver city sedan showroom view', flip: false, enterX: 38, enterY: -8 },
  { id: 'navy-sedan', label: 'Executive Sedan', src: tileHistoryImg, alt: 'Navy blue sedan showroom view', flip: true, enterX: -40, enterY: 10 },
  { id: 'commuter-sedan', label: 'Daily Sedan', src: tilePayImg, alt: 'Metallic silver everyday sedan showroom view', flip: false, enterX: 34, enterY: 0 },
  { id: 'bike', label: 'Street Motorcycle', src: heroBikeImg, alt: 'Everyday street motorcycle showroom view', flip: true, enterX: -36, enterY: 8 },
]

const MODE_CONFIG = {
  vehicle: {
    startIndex: 0,
    badgeIcon: CheckCircle2,
    badgeTone: 'blue',
    badgeTitle: 'RC & VAHAN Sync',
    badgeSub: 'Permitted Registration Data',
  },
  bike: {
    startIndex: 5,
    badgeIcon: Bike,
    badgeTone: 'navy',
    badgeTitle: 'Two-Wheeler Hub',
    badgeSub: 'Bike RC · Challan · Insurance',
  },
  challan: {
    startIndex: 1,
    badgeIcon: ShieldAlert,
    badgeTone: 'red',
    badgeTitle: 'e-Challan Radar',
    badgeSub: 'Pending & Paid Violations',
  },
  pay: {
    startIndex: 2,
    badgeIcon: ShieldCheck,
    badgeTone: 'blue',
    badgeTitle: 'Official Settlement',
    badgeSub: 'Parivahan & Virtual Court',
  },
  insurance: {
    startIndex: 3,
    badgeIcon: ShieldCheck,
    badgeTone: 'green',
    badgeTitle: 'Compliance Shield',
    badgeSub: 'Car & Bike Insurance · PUC',
  },
  puc: {
    startIndex: 3,
    badgeIcon: ShieldCheck,
    badgeTone: 'green',
    badgeTitle: 'Emission & Fitness',
    badgeSub: 'PUCC Validity Verification',
  },
  fastag: {
    startIndex: 4,
    badgeIcon: Zap,
    badgeTone: 'navy',
    badgeTitle: 'NETC & Sarathi',
    badgeSub: 'FASTag & Licence Hub',
  },
  tax: {
    startIndex: 3,
    badgeIcon: Zap,
    badgeTone: 'navy',
    badgeTitle: 'API Setu Tax Check',
    badgeSub: 'Road Tax Receipt Scope',
  },
}

const TILE_MEDIA = {
  challan: { src: heroChallanImg, tint: 'red', alt: 'Silver sedan beside traffic signal' },
  rc: { src: heroSuvImg, tint: 'blue', alt: 'Pearl white SUV studio profile' },
  bike: { src: heroBikeImg, tint: 'slate', alt: 'Naked sport motorcycle studio profile' },
  insurance: { src: heroInsuranceImg, tint: 'green', alt: 'Car and bike under green compliance shield' },
  history: { src: tileHistoryImg, tint: 'indigo', alt: 'Navy hatchback and vehicle inspection sheet' },
  fastag: { src: heroFastagImg, tint: 'amber', alt: 'Navy hatchback at automated toll barrier' },
  pay: { src: tilePayImg, tint: 'sky', alt: 'Silver sedan beside contactless payment terminal' },
}

export function HeroTelemetryBadge({ mode }) {
  const item = MODE_CONFIG[mode] || MODE_CONFIG.vehicle
  const BadgeIcon = item.badgeIcon

  return (
    <motion.div
      key={mode}
      className={`cs-floating-telemetry cs-tele-${item.badgeTone}`}
      initial={{ opacity: 0, y: -6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
    >
      <span className="cs-pulse-dot" aria-hidden="true" />
      <BadgeIcon size={15} />
      <div>
        <strong>{item.badgeTitle}</strong>
        <span>{item.badgeSub}</span>
      </div>
    </motion.div>
  )
}

export function HeroModeArtwork({ mode }) {
  const modeCfg = MODE_CONFIG[mode] || MODE_CONFIG.vehicle
  const [carIndex, setCarIndex] = useState(modeCfg.startIndex ?? 0)
  const [isDragging, setIsDragging] = useState(false)

  const stageRef = useRef(null)
  const dragStartXRef = useRef(0)

  useEffect(() => {
    Promise.resolve().then(() => {
      setCarIndex(modeCfg.startIndex ?? 0)
      stageRef.current?.style.setProperty('--cs-yaw', '0deg')
    })
  }, [modeCfg.startIndex])

  // Smooth non-squishing 3D showroom sway (±12 deg max) + automatic 6-car rotation
  useEffect(() => {
    if (isDragging) return undefined
    let rafId = 0
    const start = performance.now()
    const tick = (now) => {
      const elapsed = (now - start) / 1000
      const yaw = Math.sin(elapsed * 1.45) * 12
      stageRef.current?.style.setProperty('--cs-yaw', `${yaw.toFixed(2)}deg`)
      rafId = requestAnimationFrame(tick)
    }
    rafId = requestAnimationFrame(tick)

    const cycleTimer = setInterval(() => {
      setCarIndex((idx) => (idx + 1) % SHOWROOM_FLEET.length)
    }, 3600)

    return () => {
      cancelAnimationFrame(rafId)
      clearInterval(cycleTimer)
    }
  }, [isDragging])

  function handlePointerDown(event) {
    setIsDragging(true)
    dragStartXRef.current = event.clientX
    event.currentTarget.setPointerCapture?.(event.pointerId)
  }

  function handlePointerMove(event) {
    if (!isDragging) return
    const deltaX = event.clientX - dragStartXRef.current
    const clampedYaw = Math.max(-16, Math.min(16, deltaX * 0.14))
    stageRef.current?.style.setProperty('--cs-yaw', `${clampedYaw.toFixed(2)}deg`)
  }

  function handlePointerUp() {
    setIsDragging(false)
    stageRef.current?.style.setProperty('--cs-yaw', '0deg')
  }

  const activeCar = SHOWROOM_FLEET[carIndex] || SHOWROOM_FLEET[0]

  return (
    <div className="cs-photo-stage">
      <div
        ref={stageRef}
        className={`cs-car-photo-wrap cs-turntable-stage${isDragging ? ' dragging' : ''}`}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        role="region"
        aria-label={`Interactive showroom: ${activeCar.label}. Drag horizontally for 3D tilt.`}
      >
        <div className="cs-turntable-rotator">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeCar.id}
              className="cs-car-motion-slot"
              initial={{ opacity: 0, x: activeCar.enterX, y: activeCar.enterY, scale: 0.94 }}
              animate={{ opacity: 1, x: 0, y: 0, scale: 1 }}
              exit={{ opacity: 0, x: -activeCar.enterX * 0.75, scale: 0.95 }}
              transition={{ duration: 0.48, ease: [0.16, 1, 0.3, 1] }}
            >
              <img
                src={activeCar.src}
                alt={activeCar.alt}
                className={`cs-car-photo${activeCar.flip ? ' cs-car-photo-flip' : ''}`}
                loading="eager"
                decoding="async"
                draggable={false}
              />
            </motion.div>
          </AnimatePresence>
        </div>
        <div className="cs-turntable-ring" aria-hidden="true" />
      </div>
    </div>
  )
}

export function ServiceTileArtwork({ kind }) {
  const media = TILE_MEDIA[kind] || TILE_MEDIA.rc

  return (
    <div className={`cs-tile-art-box cs-tile-bg-${media.tint}`} aria-hidden="true">
      <img
        src={media.src}
        alt={media.alt}
        className="cs-tile-car-thumb"
        loading="lazy"
        decoding="async"
      />
    </div>
  )
}
