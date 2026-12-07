import { useCallback, useEffect, useState } from 'react'
import api, { getErrorMessage } from '../services/api'

export function useApiResource(path, key) {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const refresh = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const response = await api.get(path)
      setData(key ? response.data[key] : response.data)
      return response.data
    } catch (requestError) {
      setError(getErrorMessage(requestError))
      return null
    } finally {
      setLoading(false)
    }
  }, [path, key])

  useEffect(() => {
    let active = true
    api.get(path)
      .then((response) => {
        if (active) setData(key ? response.data[key] : response.data)
      })
      .catch((requestError) => {
        if (active) setError(getErrorMessage(requestError))
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [path, key])

  return { data, setData, loading, error, refresh }
}

