import { useEffect, useRef, useState } from 'react'
import { useForm } from '@tanstack/react-form'
import { Link } from '@tanstack/react-router'
import { z } from 'zod'
import { Loader2 } from 'lucide-react'
import { isEnquiryContact } from './validation'
import type { VirtualOfficeCopy } from './content'
import type { VirtualOfficePackage } from '@/lib/virtual-office'
import { VIRTUAL_OFFICE_PACKAGES } from '@/lib/virtual-office'
import { submitContactForm } from '@/services/contact.service'
import { analytics } from '@/lib/analytics'
import { loadTurnstileScript } from '@/lib/turnstile'
import { withLocalePath } from '@/lib/i18n-utils'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'

export function VirtualOfficeForm({
  copy,
  locale,
  selectedPackage,
  onPackageChange,
}: {
  copy: VirtualOfficeCopy
  locale: string
  selectedPackage: VirtualOfficePackage | ''
  onPackageChange: (value: VirtualOfficePackage | '') => void
}) {
  const c = copy.form
  const [status, setStatus] = useState<'success' | 'error' | 'verify' | null>(
    null,
  )
  const [token, setToken] = useState<string | null>(null)
  const [verificationFailed, setVerificationFailed] = useState(false)
  const [attempt, setAttempt] = useState(0)
  const slot = useRef<HTMLDivElement>(null)
  const widget = useRef<string | null>(null)
  const schema = z.object({
    name: z.string().trim().min(1, c.required).max(200),
    company: z.string().trim().min(1, c.required).max(200),
    contact: z
      .string()
      .trim()
      .max(320)
      .refine(isEnquiryContact, c.invalidContact),
    message: z.string().trim().max(4000),
  })
  const form = useForm({
    defaultValues: { name: '', company: '', contact: '', message: '' },
    validators: { onSubmit: schema },
    onSubmit: async ({ value }) => {
      if (!selectedPackage || !token) {
        setStatus('verify')
        return
      }
      setStatus(null)
      const contact = value.contact.trim()
      try {
        const result = await submitContactForm({
          name: value.name.trim(),
          company: value.company.trim(),
          email: contact.includes('@') ? contact : '',
          phone: contact.includes('@') ? undefined : contact,
          subject: 'virtual-office',
          message: `Virtual office / Virtuelni ured\nPackage / Paket: ${copy.packages[selectedPackage].name} (${copy.packages[selectedPackage].price} KM + PDV / VAT)\nContact / Kontakt: ${contact}\n\n${value.message.trim()}`,
          turnstileToken: token,
        })
        if (!result.success) throw new Error('Enquiry rejected')
        // The conversion: a sent enquiry (GA4's recommended lead event).
        void analytics.event('generate_lead', {
          form: 'virtual_office',
          package: selectedPackage,
        })
        setStatus('success')
        form.reset()
        onPackageChange('')
      } catch {
        setStatus('error')
      } finally {
        setToken(null)
        if (widget.current) window.turnstile?.reset(widget.current)
      }
    },
  })

  // The existing spam check is loaded only when the enquiry form is nearby.
  useEffect(() => {
    const container = slot.current
    if (!container) return
    let cancelled = false
    const render = async () => {
      try {
        await loadTurnstileScript()
        if (cancelled || !window.turnstile) return
        widget.current = window.turnstile.render(container, {
          sitekey: '0x4AAAAAADU9_4ZjC1jF2VSK',
          theme: 'auto',
          language: locale.startsWith('en') ? 'en' : 'auto',
          callback: (value: string) => {
            setToken(value)
            setVerificationFailed(false)
          },
          'expired-callback': () => setToken(null),
          'error-callback': () => {
            setToken(null)
            setVerificationFailed(true)
          },
        })
      } catch {
        if (!cancelled) setVerificationFailed(true)
      }
    }
    const observer =
      typeof IntersectionObserver === 'undefined'
        ? null
        : new IntersectionObserver(
            (entries) => {
              if (entries.some((entry) => entry.isIntersecting)) {
                observer?.disconnect()
                void render()
              }
            },
            { rootMargin: '400px' },
          )
    if (observer) observer.observe(container)
    else void render()
    return () => {
      cancelled = true
      observer?.disconnect()
      if (widget.current) {
        window.turnstile?.remove(widget.current)
        widget.current = null
      }
    }
  }, [attempt, locale])

  // Field order follows the client brief: package comes before the message.
  const renderField = (name: 'name' | 'company' | 'contact' | 'message') => (
    <form.Field
      key={name}
      name={name}
      validators={{ onBlur: schema.shape[name] }}
    >
      {(field) => {
        const invalid = field.state.meta.errors.length > 0
        const hint =
          name === 'company'
            ? c.companyHint
            : name === 'contact'
              ? c.contactHint
              : undefined
        const props = {
          id: `office-${name}`,
          name,
          value: field.state.value,
          onBlur: field.handleBlur,
          onChange: (
            event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
          ) => field.handleChange(event.target.value),
          'aria-invalid': invalid,
          'aria-describedby':
            [
              hint ? `office-${name}-hint` : '',
              invalid ? `office-${name}-error` : '',
            ]
              .filter(Boolean)
              .join(' ') || undefined,
          required: name !== 'message',
          maxLength: name === 'message' ? 4000 : name === 'contact' ? 320 : 200,
        }
        return (
          <div className="space-y-2">
            <Label htmlFor={props.id}>
              {c[name]}{' '}
              {name === 'message' && (
                <span className="font-normal text-muted-foreground">
                  {c.optional}
                </span>
              )}
            </Label>
            {name === 'message' ? (
              <Textarea
                {...props}
                rows={4}
                placeholder={c.messagePlaceholder}
              />
            ) : (
              <Input
                {...props}
                autoComplete={
                  name === 'name'
                    ? 'name'
                    : name === 'company'
                      ? 'organization'
                      : 'off'
                }
                type="text"
              />
            )}
            {hint && (
              <p
                id={`office-${name}-hint`}
                className="text-sm leading-6 text-muted-foreground"
              >
                {hint}
              </p>
            )}
            {invalid && (
              <p
                id={`office-${name}-error`}
                role="alert"
                className="text-sm text-destructive"
              >
                {field.state.meta.errors
                  .map((error) => error?.message)
                  .join(' ')}
              </p>
            )}
          </div>
        )
      }}
    </form.Field>
  )
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault()
        void form.handleSubmit()
      }}
      className="space-y-5"
    >
      {(['name', 'company', 'contact'] as const).map(renderField)}
      <div className="space-y-2">
        <Label htmlFor="office-package">{c.package}</Label>
        <select
          id="office-package"
          name="package"
          required
          value={selectedPackage}
          onChange={(event) =>
            onPackageChange(event.target.value as VirtualOfficePackage)
          }
          className="h-11 w-full rounded-md border border-input bg-background px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <option value="" disabled>
            {c.packagePlaceholder}
          </option>
          {VIRTUAL_OFFICE_PACKAGES.map((id) => (
            <option key={id} value={id}>
              {copy.packages[id].name} — {copy.packages[id].price} KM{' '}
              {copy.monthly}
            </option>
          ))}
        </select>
      </div>
      {renderField('message')}
      <div ref={slot} className="min-h-16" />
      {verificationFailed && (
        <div role="alert" className="space-y-2 text-sm text-destructive">
          <p>{c.verificationError}</p>
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              setVerificationFailed(false)
              setToken(null)
              setAttempt((n) => n + 1)
            }}
          >
            {c.retry}
          </Button>
        </div>
      )}
      <div aria-live="polite" aria-atomic="true">
        {status && (
          <p
            role={status === 'success' ? 'status' : 'alert'}
            className={
              status === 'success'
                ? 'font-medium text-foreground'
                : 'text-sm text-destructive'
            }
          >
            {status === 'success'
              ? c.success
              : status === 'verify'
                ? c.verification
                : c.error}
          </p>
        )}
      </div>
      <form.Subscribe selector={(state) => state.isSubmitting}>
        {(isSubmitting) => (
          <Button
            type="submit"
            size="lg"
            disabled={isSubmitting}
            className="w-full sm:w-auto"
          >
            {isSubmitting && (
              <Loader2 aria-hidden className="size-4 animate-spin" />
            )}
            {isSubmitting ? c.sending : c.submit}
          </Button>
        )}
      </form.Subscribe>
      <p className="text-xs leading-6 text-muted-foreground">
        {c.privacy}{' '}
        <Link
          to={withLocalePath('/privacy', locale)}
          className="underline underline-offset-4"
        >
          {c.privacyLink}
        </Link>
      </p>
    </form>
  )
}
