import { z } from 'zod'

export function isEnquiryContact(value: string) {
  const contact = value.trim()
  return (
    z.string().email().safeParse(contact).success ||
    (contact.length <= 50 &&
      /^\+?[\d\s()/-]+$/.test(contact) &&
      /^\d{7,15}$/.test(contact.replace(/\D/g, '')))
  )
}
