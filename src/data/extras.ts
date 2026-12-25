/** Food and drink menu (demo). Replace with the cinema's real menu from the API. */
export interface ExtraItem {
  id: string
  ar: string
  en: string
  price: number
  tone: string
}

export const EXTRAS: ExtraItem[] = [
  { id: 'pop-l', ar: 'فشار كبير', en: 'Large popcorn', price: 6000, tone: '#e1121a' },
  { id: 'pop-m', ar: 'فشار وسط', en: 'Medium popcorn', price: 4500, tone: '#e1121a' },
  { id: 'nachos', ar: 'ناتشوز بالجبن', en: 'Cheese nachos', price: 5500, tone: '#c9811a' },
  { id: 'cola', ar: 'مشروب غازي', en: 'Soft drink', price: 2500, tone: '#6b1b1b' },
  { id: 'water', ar: 'ماء', en: 'Water', price: 1000, tone: '#2a6fb8' },
  { id: 'combo', ar: 'كومبو (فشار + مشروبان)', en: 'Combo (popcorn + 2 drinks)', price: 10500, tone: '#b8871d' },
]

export const extraById = (id: string) => EXTRAS.find((e) => e.id === id)
