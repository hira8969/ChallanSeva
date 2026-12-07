import { motion } from 'framer-motion'
import './BrandLogo.css'

export default function BrandLogo({ variant = 'dark', compact = false }) {
  const src = variant === 'light'
    ? '/logochallanseva-light.png'
    : '/logochallanseva-transparent.png'

  return (
    <motion.span
      className={`cs-logo cs-logo-${variant}${compact ? ' cs-logo-compact' : ''}`}
      initial={{ opacity: 0, scale: 0.94, y: -2 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      whileHover={{ scale: 1.055, y: -1.5 }}
      whileTap={{ scale: 0.97 }}
      transition={{ duration: 0.36, ease: [0.16, 1, 0.3, 1] }}
    >
      <img
        className="cs-logo-img"
        src={src}
        alt="CHALAN SEVA.org"
        width="2021"
        height="400"
        decoding="async"
      />
    </motion.span>
  )
}
