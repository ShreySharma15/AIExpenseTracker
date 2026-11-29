/** Validate the financial clause only; notes are literal metadata. */
export function assertINRClause(text:string){
  if(/[\p{Sc}]/u.test(text.replaceAll('₹',''))||/\b(?:USD|EUR|GBP|JPY|CAD|AUD|NZD|SGD|HKD|CNY|RMB|CHF|AED|SAR|MYR|THB|KRW|RUB|BTC|ETH|USDT|dollars?|euros?|yen|pounds?|dirhams?)\b/iu.test(text))throw Error('Only INR entries are supported.');
}
