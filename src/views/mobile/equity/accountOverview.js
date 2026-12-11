import { demoOrderCash } from './orderModel.js'
import { demoCnyExchangeRates } from './positionCurrency.js'
import { currencyFor } from './orderCalculations.js'
import { decimalProduct, decimalSum, truncateDecimal } from './decimalMath.js'

export function orderAccountOverview(accountId, positions, cashBalances = demoOrderCash) {
  const ids = [...new Set(Array.isArray(accountId) ? accountId : [accountId])]
  const rows = positions.filter(row => ids.includes(row.account))
  const total = field => {
    const values = rows.map(row => decimalProduct(row[field], demoCnyExchangeRates[currencyFor(row)]))
    return values.every(Number.isFinite) ? truncateDecimal(decimalSum(...values), 2) : null
  }
  const balances = ids.map(id => cashBalances[id]).filter(value => value != null)
  return { available: balances.length ? truncateDecimal(decimalSum(...balances), 2) : null,
    marketValue: total('value'), dailyRealizedProfit: total('dailyRealizedProfit'), floatingProfit: total('floatingProfit') }
}

// 与 Customer 参考 NAV 一致；账户资金余额不使用扣除委托冻结后的实时可用资金。
export function accountReferenceNav(accountIds, floatingProfit, cashBalances) {
  const ids = [...new Set(Array.isArray(accountIds) ? accountIds : [accountIds])]
  const balances = ids.map(id => cashBalances[id])
  if (!ids.length || !Number.isFinite(floatingProfit) || !balances.every(Number.isFinite)) return null
  return truncateDecimal(decimalSum(...balances, floatingProfit), 2)
}
