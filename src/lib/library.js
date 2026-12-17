import { recentItems, fragments } from './content'
export const library = [
  ...recentItems(Infinity),
  ...fragments.map((f) => ({ ...f, kind: 'fragment', to: '/fragment/' + f.slug })),
].sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')))
