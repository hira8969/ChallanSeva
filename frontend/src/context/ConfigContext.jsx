import { createContext, useContext, useEffect } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import api from '../services/api'
import { setPublicConfig, setServicesCatalog } from '../store/configSlice'

/* eslint react-refresh/only-export-components: off */

const ConfigContext = createContext(null)

export function ConfigProvider({ children }) {
  const dispatch = useDispatch()
  const config = useSelector((state) => state.config)

  useEffect(() => {
    let active = true
    Promise.allSettled([api.get('/config'), api.get('/services')]).then(([cfgRes, svcRes]) => {
      if (!active) return
      if (cfgRes.status === 'fulfilled') dispatch(setPublicConfig(cfgRes.value.data))
      if (svcRes.status === 'fulfilled') dispatch(setServicesCatalog(svcRes.value.data.services))
    })
    return () => { active = false }
  }, [dispatch])

  return <ConfigContext.Provider value={config}>{children}</ConfigContext.Provider>
}

export function usePublicConfig() {
  const ctx = useContext(ConfigContext)
  const reduxCfg = useSelector((state) => state.config)
  return ctx || reduxCfg
}
