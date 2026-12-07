export const money = (paisa = 0) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 2,
  }).format((Number(paisa) || 0) / 100)

export const rupees = (val = 0) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(Number(val) || 0)

export const formatDate = (value) =>
  value ? new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium' }).format(new Date(value)) : '—'

export const formatDateTime = (value) =>
  value
    ? new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value))
    : '—'

export const titleCase = (value = '') =>
  String(value).replaceAll('_', ' ').replace(/\b\w/g, (letter) => letter.toUpperCase())

export const normalizeRegNo = (value = '') =>
  String(value).replace(/[\s-]/g, '').toUpperCase()

