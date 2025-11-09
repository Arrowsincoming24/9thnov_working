import { useCallback, useEffect, useState } from 'react'
import { useAuth } from '@/context/AuthContext'
import { formatCurrency, formatAmount } from '@/lib/currency'
import { api } from '@/lib/api'

// Simple exchange rates (in a real app, these would come from an API)
const EXCHANGE_RATES: Record<string, number> = {
  USD: 1.0,
  EUR: 0.92,
  GBP: 0.79,
  INR: 83.0,
  KWD: 0.31,
  AED: 3.67,
  SAR: 3.75,
  JPY: 149.0,
  CNY: 7.24,
}

// User wallet balance in their preferred currency
let cachedBalance: number = 0

export function useStablecoinConversion() {
  const { user, preferredCurrency } = useAuth()
  const [balance, setBalance] = useState<number>(cachedBalance)
  const [isLoading, setIsLoading] = useState(false)

  // Load user's wallet balance from API
  const loadBalance = useCallback(async () => {
    if (!user?.id) return
    
    setIsLoading(true)
    try {
      const response = await api.get(`/api/financials/stablecoin/balance/${user.id}`)
      const payload = response?.data?.data ?? response?.data
      const apiBalance = Number(payload?.balance ?? 0)
      const validBalance = Number.isFinite(apiBalance) ? apiBalance : 0
      cachedBalance = validBalance
      setBalance(validBalance)
    } catch (error) {
      console.error('Failed to load balance:', error)
      // Fallback to cached balance
      setBalance(cachedBalance)
    } finally {
      setIsLoading(false)
    }
  }, [user?.id])

  useEffect(() => {
    loadBalance()
  }, [loadBalance])

  // Convert between currencies
  const convertCurrency = useCallback((amount: number, from: string, to: string) => {
    const fromRate = EXCHANGE_RATES[from] || 1
    const toRate = EXCHANGE_RATES[to] || 1
    const usdAmount = amount / fromRate
    return usdAmount * toRate
  }, [])

  // Format amount in user's preferred currency
  const formatConvertedTokens = useCallback((amount: number, currency = preferredCurrency) => {
    return formatCurrency(amount, currency)
  }, [preferredCurrency])

  // Format tokens (now just formats amount without symbol)
  const formatTokens = useCallback((amount: number, maximumFractionDigits = 0) => {
    return formatAmount(amount, maximumFractionDigits)
  }, [])

  // Add money to wallet
  const addMoney = useCallback(async (amount: number, currency = preferredCurrency) => {
    if (!user?.id) return false
    
    try {
      // Call API to add money
      await api.post(`/api/financials/stablecoin/add`, {
        customerId: user.id,
        amount: amount,
        currency: currency
      })
      
      // Reload balance from server
      await loadBalance()
      
      // Refresh wallet display
      window.dispatchEvent(
        new CustomEvent("cashcached:refresh-wallet", {
          detail: {
            customerId: user.id,
            balance: balance,
            currency: preferredCurrency,
          },
        })
      )
      
      return true
    } catch (error) {
      console.error('Add money failed:', error)
      return false
    }
  }, [user?.id, balance, preferredCurrency, loadBalance])

  // Withdraw money from wallet
  const withdrawMoney = useCallback(async (amount: number, currency = preferredCurrency) => {
    if (!user?.id) return false
    
    if (amount > balance) {
      throw new Error('Insufficient balance')
    }
    
    try {
      // Call API to withdraw money
      await api.post(`/api/financials/stablecoin/withdraw`, {
        customerId: user.id,
        amount: amount,
        currency: currency
      })
      
      // Reload balance from server
      await loadBalance()
      
      // Refresh wallet display
      window.dispatchEvent(
        new CustomEvent("cashcached:refresh-wallet", {
          detail: {
            customerId: user.id,
            balance: balance,
            currency: preferredCurrency,
          },
        })
      )
      
      return true
    } catch (error) {
      console.error('Withdraw failed:', error)
      return false
    }
  }, [user?.id, balance, preferredCurrency, loadBalance])

  return {
    balance,
    isLoading,
    preferredCurrency,
    convertCurrency,
    formatConvertedTokens,
    formatTokens,
    addMoney,
    withdrawMoney,
    refreshBalance: loadBalance,
  }
}
