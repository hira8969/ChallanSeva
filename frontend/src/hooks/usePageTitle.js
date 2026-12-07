import { useEffect } from 'react'

const SITE_ORIGIN = 'https://www.challanseva.org'
const DEFAULT_DESC =
  'CHALAN SEVA.org (ChallanSeva) — Check pending traffic e-Challans, pay challans, verify RC details, RTO information, vehicle tax, insurance, PUC, fitness certificate, driving licence, and FASTag status across India.'

function upsertMeta(attr, key, value) {
  let el = document.querySelector(`meta[${attr}="${key}"]`)
  if (!el) {
    el = document.createElement('meta')
    el.setAttribute(attr, key)
    document.head.appendChild(el)
  }
  el.setAttribute('content', value)
}

function upsertCanonical(href) {
  let el = document.querySelector('link[rel="canonical"]')
  if (!el) {
    el = document.createElement('link')
    el.setAttribute('rel', 'canonical')
    document.head.appendChild(el)
  }
  el.setAttribute('href', href)
}

export function usePageTitle(title, description = DEFAULT_DESC) {
  useEffect(() => {
    const fullTitle = `${title} | CHALAN SEVA.org`
    const pathname = typeof window !== 'undefined' ? window.location.pathname : '/'
    const canonicalUrl = `${SITE_ORIGIN}${pathname}`
    const isPrivateRoute = /^\/(admin|customer|agent|login|register|forgot-password|reset-password)/.test(pathname)

    document.title = fullTitle
    upsertCanonical(canonicalUrl)
    upsertMeta('name', 'description', description)
    upsertMeta('name', 'robots', isPrivateRoute ? 'noindex, nofollow' : 'index, follow, max-image-preview:large')
    upsertMeta('property', 'og:title', fullTitle)
    upsertMeta('property', 'og:description', description)
    upsertMeta('property', 'og:url', canonicalUrl)
    upsertMeta('name', 'twitter:title', fullTitle)
    upsertMeta('name', 'twitter:description', description)
  }, [title, description])
}
