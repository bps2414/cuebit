const listFormatter = new Intl.ListFormat('pt-BR')
const numberFormatter = new Intl.NumberFormat('pt-BR')

export const formatList = (items: string[]) => listFormatter.format(items)
export const formatNum = (n: number) => numberFormatter.format(n)
