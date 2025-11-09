export const BASE_CURRENCY = 'KWD'
export const TOKEN_SYMBOL = 'CASH'

// Format amount in the user's preferred currency
export const formatCurrency = (amount: number, currency: string, maximumFractionDigits = 2) => {
  const value = Number.isFinite(amount) ? amount : 0
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
    maximumFractionDigits,
  }).format(value)
}

// Format amount without currency symbol (for display purposes)
export const formatAmount = (amount: number, maximumFractionDigits = 2) => {
  const value = Number.isFinite(amount) ? amount : 0
  return value.toLocaleString(undefined, { maximumFractionDigits })
}

// Get currency symbol
export const getCurrencySymbol = (currency: string) => {
  const symbols: { [key: string]: string } = {
    USD: '$',
    EUR: '€',
    GBP: '£',
    INR: '₹',
    KWD: 'KD',
    AED: 'د.إ',
    SAR: '﷼',
    JPY: '¥',
    CNY: '¥',
  }
  return symbols[currency] || currency
}

// Legacy functions for backward compatibility
export const formatTokens = (amount: number, maximumFractionDigits = 0) => {
  return formatAmount(amount, maximumFractionDigits)
}

export const formatFiat = (amount: number, currency: string) => {
  return formatCurrency(amount, currency)
}
