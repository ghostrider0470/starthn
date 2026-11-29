import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react'
import { VirtualOfficeForm } from './VirtualOfficeForm'
import { isEnquiryContact } from './validation'
import { getVirtualOfficeCopy } from './content'
import { submitContactForm } from '@/services/contact.service'

vi.mock('@tanstack/react-router', () => ({
  Link: ({ to, children, ...props }: any) => (
    <a href={to} {...props}>
      {children}
    </a>
  ),
}))
vi.mock('@/services/contact.service', () => ({ submitContactForm: vi.fn() }))
vi.mock('@/lib/turnstile', () => ({
  loadTurnstileScript: () => Promise.resolve(),
}))

beforeEach(() => {
  vi.clearAllMocks()
  vi.stubGlobal('IntersectionObserver', undefined)
  window.turnstile = {
    render: vi.fn((_container, options) => {
      ;(options.callback as (token: string) => void)('test-token')
      return 'test-widget'
    }),
    reset: vi.fn(),
    remove: vi.fn(),
  }
})
afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  delete window.turnstile
})

function setup() {
  const onPackageChange = vi.fn()
  render(
    <VirtualOfficeForm
      copy={getVirtualOfficeCopy('en-US')}
      locale="en-US"
      selectedPackage="digital"
      onPackageChange={onPackageChange}
    />,
  )
  fireEvent.change(screen.getByLabelText('Full name'), {
    target: { value: 'Test Person' },
  })
  fireEvent.change(screen.getByLabelText('Company name'), {
    target: { value: 'Company in formation' },
  })
  return { onPackageChange }
}

describe('virtual office enquiries', () => {
  it.each(['person@example.com', '+387 61 123 456', '061/135-377'])(
    'accepts a usable contact: %s',
    (value) => expect(isEnquiryContact(value)).toBe(true),
  )
  it.each(['', 'abc', 'person@', '123', '++38761123456', '1'.repeat(16)])(
    'rejects an unusable contact: %s',
    (value) => expect(isEnquiryContact(value)).toBe(false),
  )

  it.each(['person@example.com', '+387 61 123 456'])(
    'submits the selected package with contact %s',
    async (contact) => {
      vi.mocked(submitContactForm).mockResolvedValue({
        success: true,
        message: 'Sent',
      })
      const { onPackageChange } = setup()
      await waitFor(() => expect(window.turnstile?.render).toHaveBeenCalled())
      fireEvent.change(screen.getByLabelText('Phone or email'), {
        target: { value: contact },
      })
      fireEvent.click(screen.getByRole('button', { name: 'Send an enquiry' }))
      await waitFor(() =>
        expect(submitContactForm).toHaveBeenCalledWith(
          expect.objectContaining({
            subject: 'virtual-office',
            company: 'Company in formation',
            turnstileToken: 'test-token',
            email: contact.includes('@') ? contact : '',
            phone: contact.includes('@') ? undefined : contact,
            message: expect.stringContaining('Digital Office (150 KM'),
          }),
        ),
      )
      expect(await screen.findByText(/Your enquiry has been sent/)).toBeTruthy()
      expect(onPackageChange).toHaveBeenCalledWith('')
    },
  )

  it('keeps the enquiry available for retry when sending fails', async () => {
    vi.mocked(submitContactForm).mockRejectedValue(new Error('Offline'))
    setup()
    await waitFor(() => expect(window.turnstile?.render).toHaveBeenCalled())
    fireEvent.change(screen.getByLabelText('Phone or email'), {
      target: { value: 'person@example.com' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Send an enquiry' }))
    expect(await screen.findByText(/Your enquiry was not sent/)).toBeTruthy()
    expect(screen.getByLabelText<HTMLInputElement>('Full name').value).toBe('Test Person')
    expect(window.turnstile?.reset).toHaveBeenCalledWith('test-widget')
  })
})
