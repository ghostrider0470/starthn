/** Dedicated service contacts from the virtual-office brief. */
export const VIRTUAL_OFFICE_PATH = '/virtual-office'
export const VIRTUAL_OFFICE_EMAIL = 'info@starthn.ba'
export const VIRTUAL_OFFICE_PHONE = '061/135-377'
export const VIRTUAL_OFFICE_TEL = '+38761135377'
export const VIRTUAL_OFFICE_PACKAGES = [
  'address',
  'digital',
  'international',
] as const
export type VirtualOfficePackage = (typeof VIRTUAL_OFFICE_PACKAGES)[number]

export function virtualOfficeLabel(locale: string) {
  return /^(bs|hr|sr)(-|$)/.test(locale) ? 'Virtuelni ured' : 'Virtual office'
}

/** One-line summary shown under the label in the services menu. */
export function virtualOfficeDescription(locale: string) {
  return /^(bs|hr|sr)(-|$)/.test(locale)
    ? 'Adresa za sjedište firme i prijem poslovne pošte na Ilidži'
    : 'A company registration address and business mail reception in Ilidža'
}
