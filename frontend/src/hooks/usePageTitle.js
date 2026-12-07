import { useEffect } from 'react'

export function usePageTitle(title) {
  useEffect(() => {
    document.title = `${title} | CHALAN SEVA.org`
  }, [title])
}

