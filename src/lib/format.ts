const listFormatter = new Intl.ListFormat('pt-BR')
const numberFormatter = new Intl.NumberFormat('pt-BR')

export const formatList = (items: string[]) => listFormatter.format(items)
export const formatNum = (n: number) => numberFormatter.format(n)
const secondsFormatter = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })
export const formatSeconds = (ms: number) => `${secondsFormatter.format(ms / 1000)} s`
