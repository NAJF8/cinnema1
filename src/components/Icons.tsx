import type { SVGProps } from 'react'

const base = { width: 20, height: 20, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true, focusable: false } as const
type P = SVGProps<SVGSVGElement>

export const IconArrow = (p: P) => (<svg {...base} {...p}><path d="M5 12h14M13 6l6 6-6 6" /></svg>)
export const IconCheck = (p: P) => (<svg {...base} {...p}><path d="m5 12.5 4.5 4.5L19 7.5" /></svg>)
export const IconX = (p: P) => (<svg {...base} {...p}><path d="M6 6l12 12M18 6 6 18" /></svg>)
export const IconChevron = (p: P) => (<svg {...base} {...p}><path d="m6 15 6-6 6 6" /></svg>)
export const IconCube = (p: P) => (<svg {...base} {...p}><path d="m12 3 8 4.5v9L12 21l-8-4.5v-9L12 3Zm0 9 8-4.5M12 12v9M12 12 4 7.5" /></svg>)
export const IconGrid = (p: P) => (<svg {...base} {...p}><rect x="4" y="4" width="6" height="6" rx="1.2" /><rect x="14" y="4" width="6" height="6" rx="1.2" /><rect x="4" y="14" width="6" height="6" rx="1.2" /><rect x="14" y="14" width="6" height="6" rx="1.2" /></svg>)
export const IconReset = (p: P) => (<svg {...base} {...p}><path d="M4 12a8 8 0 1 0 2.6-5.9M4 4v5h5" /></svg>)
export const IconEye = (p: P) => (<svg {...base} {...p}><path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12Z" /><circle cx="12" cy="12" r="2.8" /></svg>)
export const IconTicket = (p: P) => (<svg {...base} {...p}><path d="M3 9a2 2 0 0 0 0 6v3h18v-3a2 2 0 0 1 0-6V6H3v3Zm12-3v12" strokeDasharray="0 0" /></svg>)
export const IconInfo = (p: P) => (<svg {...base} {...p}><circle cx="12" cy="12" r="9" /><path d="M12 11v5M12 8h.01" /></svg>)
export const IconCash = (p: P) => (<svg {...base} {...p}><rect x="3" y="6.5" width="18" height="11" rx="2" /><circle cx="12" cy="12" r="2.4" /></svg>)
export const IconCard = (p: P) => (<svg {...base} {...p}><rect x="3" y="5.5" width="18" height="13" rx="2" /><path d="M3 10h18M7 15h3" /></svg>)
export const IconWallet = (p: P) => (<svg {...base} {...p}><path d="M4 7.5A2.5 2.5 0 0 1 6.5 5H18v3M4 7.5V17a2 2 0 0 0 2 2h13V8H6.5A2.5 2.5 0 0 1 4 7.5Z" /><circle cx="16" cy="13.5" r="1" fill="currentColor" /></svg>)
export const IconPlay = (p: P) => (<svg {...base} {...p}><path d="M8 5.5v13l11-6.5-11-6.5Z" fill="currentColor" /></svg>)
export const IconUsers = (p: P) => (<svg {...base} {...p}><circle cx="9" cy="9" r="3" /><circle cx="17" cy="10" r="2.4" /><path d="M3 19c.5-3 3-5 6-5s5.5 2 6 5M16 14.5c2.5 0 4.4 1.6 5 4" /></svg>)

export function BrandMark(p: P) {
  return (
    <svg viewBox="0 0 32 32" width="28" height="28" aria-hidden focusable="false" {...p}>
      <path d="M7 21V13a9 9 0 0 1 18 0v8" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M11 21v-7a5 5 0 0 1 10 0v7" fill="none" stroke="currentColor" strokeOpacity=".5" strokeWidth="2" strokeLinecap="round" />
      <rect x="9" y="23.5" width="14" height="3" rx="1.5" fill="#e5423f" />
    </svg>
  )
}
export const IconBulb = (p: P) => (<svg {...base} {...p}><path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3Z" /></svg>)
export const IconShare = (p: P) => (<svg {...base} {...p}><path d="M12 15V4M8 8l4-4 4 4M5 13v6a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-6" /></svg>)
export const IconPin = (p: P) => (<svg {...base} {...p}><path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11Z" /><circle cx="12" cy="10" r="2.4" /></svg>)
export const IconFilm = (p: P) => (<svg {...base} {...p}><rect x="4" y="5" width="16" height="15" rx="2" /><path d="M4 10h16M8 5l-2 5M13 5l-2 5M18 5l-2 5" /></svg>)
export const IconBuilding = (p: P) => (<svg {...base} {...p}><path d="M5 21V8l7-4 7 4v13M3 21h18M9 21v-5h6v5M9 11h.01M15 11h.01" /></svg>)
export const IconBasket = (p: P) => (<svg {...base} {...p}><path d="M5 10h14l-1.5 9a1 1 0 0 1-1 .8h-9a1 1 0 0 1-1-.8L5 10ZM9 10l3-6 3 6" /></svg>)
export const IconUser = (p: P) => (<svg {...base} {...p}><circle cx="12" cy="8" r="3.6" /><path d="M5 20c.6-3.6 3.4-5.5 7-5.5s6.4 1.9 7 5.5" /></svg>)
export const IconMinus = (p: P) => (<svg {...base} {...p}><path d="M5 12h14" /></svg>)
export const IconPlus = (p: P) => (<svg {...base} {...p}><path d="M12 5v14M5 12h14" /></svg>)

export const IconHeart = (p: P & { filled?: boolean }) => {
  const { filled, ...rest } = p
  return (<svg {...base} {...rest} fill={filled ? 'currentColor' : 'none'}><path d="M12 20.5s-7.5-4.6-7.5-10A4.3 4.3 0 0 1 12 7.7a4.3 4.3 0 0 1 7.5 2.8c0 5.4-7.5 10-7.5 10Z" /></svg>)
}

export const IconAccessible = (p: P) => (<svg {...base} {...p}><circle cx="11" cy="4.6" r="1.7" fill="currentColor" stroke="none" /><path d="M11 8.2v5h5.2l2.4 5.3M8.4 11.3h5.3" /><path d="M8.3 13.2a4.7 4.7 0 1 0 6.4 5.6" /></svg>)

export const IconBell = (p: P) => (<svg {...base} {...p}><path d="M6 17V11a6 6 0 1 1 12 0v6l1.6 2H4.4L6 17Z" /><path d="M10 21a2 2 0 0 0 4 0" /></svg>)
export const IconCalendar = (p: P) => (<svg {...base} {...p}><rect x="3.5" y="5" width="17" height="15" rx="2.5" /><path d="M3.5 10h17M8 3v4M16 3v4" /></svg>)

export const IconSearch = (p: P) => (<svg {...base} {...p}><circle cx="11" cy="11" r="6.5" /><path d="m16 16 4.5 4.5" /></svg>)
