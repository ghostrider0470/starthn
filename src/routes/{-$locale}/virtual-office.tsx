import { Link, createFileRoute } from '@tanstack/react-router'
import { ArrowRight, Check, Mail, MapPin, Phone } from 'lucide-react'
import { useState } from 'react'
import type { VirtualOfficePackage } from '@/lib/virtual-office'
import { Button } from '@/components/ui/button'
import { PageContainer } from '@/components/layout/PageContainer'
import { VirtualOfficeForm } from '@/components/virtual-office/VirtualOfficeForm'
import {
  getVirtualOfficeCopy,
  virtualOfficeHead,
} from '@/components/virtual-office/content'
import {
  VIRTUAL_OFFICE_EMAIL,
  VIRTUAL_OFFICE_PACKAGES,
  VIRTUAL_OFFICE_PHONE,
  VIRTUAL_OFFICE_TEL,
} from '@/lib/virtual-office'
import { withLocalePath } from '@/lib/i18n-utils'
import { cn } from '@/lib/utils'
import { analytics } from '@/lib/analytics'

export const Route = createFileRoute('/{-$locale}/virtual-office')({
  head: ({ params }) => virtualOfficeHead(params.locale),
  component: VirtualOfficePage,
})

function VirtualOfficePage() {
  const { locale = 'bs-BA' } = Route.useParams()
  const c = getVirtualOfficeCopy(locale)
  const [selectedPackage, setSelectedPackage] = useState<
    VirtualOfficePackage | ''
  >('')
  return (
    <div
      lang={/^(bs|hr|sr)(-|$)/.test(locale) ? 'bs' : 'en'}
      className="bg-background text-foreground"
    >
      <section className="border-b border-border py-16 md:py-24">
        <PageContainer spacing="none">
          <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_17rem] lg:items-end lg:gap-16">
            <div>
              <h1 className="max-w-4xl text-4xl font-bold leading-[1.12] tracking-tight text-balance md:text-5xl lg:text-6xl">
                {c.title}
              </h1>
              <p className="mt-6 max-w-2xl text-lg leading-relaxed text-muted-foreground">
                {c.intro}
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Button size="lg" asChild>
                  <a href="#packages">
                    {c.choose}
                    <ArrowRight aria-hidden className="size-4" />
                  </a>
                </Button>
                <Button size="lg" variant="outline" asChild>
                  <a href="#inquiry">{c.inquiry}</a>
                </Button>
              </div>
            </div>
            <aside className="border-t border-border pt-6 lg:border-t-0 lg:border-l lg:pl-8">
              <p className="flex items-center gap-2 text-sm font-medium">
                <MapPin aria-hidden className="size-4 text-primary" />
                {c.location}
              </p>
              <p className="mt-6 text-sm text-muted-foreground">{c.starting}</p>
              <p className="mt-1 text-5xl font-semibold tracking-tight tabular-nums">
                100 <span className="text-xl">KM</span>
              </p>
              <p className="mt-2 text-sm text-muted-foreground">{c.monthly}</p>
            </aside>
          </div>
        </PageContainer>
      </section>

      <section
        id="packages"
        className="scroll-mt-24 py-16 md:py-20"
        aria-labelledby="packages-title"
      >
        <PageContainer spacing="none">
          <h2
            id="packages-title"
            className="text-3xl font-bold tracking-tight md:text-4xl"
          >
            {c.packagesTitle}
          </h2>
          <div className="mt-10 grid gap-5 lg:grid-cols-3">
            {VIRTUAL_OFFICE_PACKAGES.map((id) => {
              const p = c.packages[id]
              const popular = id === 'digital'
              return (
                <article
                  key={id}
                  className={cn(
                    'relative flex flex-col rounded-xl border p-6 md:p-8',
                    popular ? 'border-primary bg-primary/5' : 'border-border',
                  )}
                >
                  <div className="min-h-8">
                    {popular && (
                      <span className="inline-block rounded-full bg-primary px-3 py-1 text-xs font-semibold text-primary-foreground">
                        {c.popular}
                      </span>
                    )}
                  </div>
                  <h3 className="mt-3 text-xl font-semibold">{p.name}</h3>
                  <p className="mt-6 text-4xl font-bold tracking-tight tabular-nums">
                    {p.price} <span className="text-lg font-medium">KM</span>
                  </p>
                  <p className="mt-2 text-sm text-muted-foreground">
                    {c.monthly}
                  </p>
                  <ul className="my-8 flex-1 space-y-4">
                    {p.features.map((feature) => (
                      <li
                        key={feature}
                        className="flex gap-3 text-sm leading-6"
                      >
                        <Check
                          aria-hidden
                          className="mt-1 size-4 shrink-0 text-primary"
                        />
                        <span>{feature}</span>
                      </li>
                    ))}
                  </ul>
                  <Button
                    variant={popular ? 'default' : 'outline'}
                    className="w-full"
                    asChild
                  >
                    <a
                      href="#inquiry"
                      onClick={() => {
                        setSelectedPackage(id)
                        void analytics.event('package_select', { package: id })
                      }}
                      aria-label={`${c.select}: ${p.name}`}
                    >
                      {c.select}
                      <ArrowRight aria-hidden className="size-4" />
                    </a>
                  </Button>
                </article>
              )
            })}
          </div>
          <p className="mt-6 max-w-4xl text-sm leading-6 text-muted-foreground">
            {c.exclusions}
          </p>
        </PageContainer>
      </section>

      <section className="border-y border-border bg-muted/30 py-14 md:py-20">
        <PageContainer
          spacing="none"
          className="grid gap-6 md:grid-cols-[0.8fr_1.2fr] md:gap-16"
        >
          <h2 className="text-3xl font-bold tracking-tight text-balance md:text-4xl">
            {c.accountingTitle}
          </h2>
          <div>
            <p className="text-base leading-8 text-muted-foreground">
              {c.accounting}
            </p>
            <p className="mt-5 text-sm font-medium leading-6">
              {c.accountingNote}
            </p>
            <Link
              to={withLocalePath('/services/bookkeeping-accounting', locale)}
              className="mt-6 inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-primary underline-offset-4 hover:underline"
            >
              {c.accountingLink}
              <ArrowRight aria-hidden className="size-4" />
            </Link>
          </div>
        </PageContainer>
      </section>

      <section className="py-16 md:py-20">
        <PageContainer spacing="none">
          <h2 className="text-3xl font-bold tracking-tight md:text-4xl">
            {c.how}
          </h2>
          <ol className="mt-10 grid gap-8 md:grid-cols-3">
            {c.steps.map((step, i) => (
              <li key={step} className="border-t border-border pt-5">
                <span className="text-sm font-semibold tabular-nums text-primary">
                  0{i + 1}
                </span>
                <p className="mt-3 max-w-sm text-lg leading-7">{step}</p>
              </li>
            ))}
          </ol>
        </PageContainer>
      </section>

      <section
        id="inquiry"
        aria-labelledby="inquiry-title"
        className="scroll-mt-24 border-t border-border py-16 md:py-20"
      >
        <PageContainer
          spacing="none"
          className="grid gap-10 lg:grid-cols-[0.8fr_1.2fr] lg:gap-16"
        >
          <div>
            <h2
              id="inquiry-title"
              className="text-3xl font-bold tracking-tight md:text-4xl"
            >
              {c.contactTitle}
            </h2>
            <p className="mt-5 max-w-sm leading-7 text-muted-foreground">
              {c.contactIntro}
            </p>
            <address className="mt-8 space-y-2 not-italic">
              <a
                href={`tel:${VIRTUAL_OFFICE_TEL}`}
                onClick={() => void analytics.telClick('virtual_office')}
                className="flex min-h-11 items-center gap-3 font-semibold hover:text-primary"
              >
                <Phone aria-hidden className="size-5 text-primary" />
                {VIRTUAL_OFFICE_PHONE}
              </a>
              <a
                href={`mailto:${VIRTUAL_OFFICE_EMAIL}`}
                onClick={() =>
                  void analytics.event('email_click', {
                    placement: 'virtual_office',
                  })
                }
                className="flex min-h-11 items-center gap-3 font-semibold hover:text-primary"
              >
                <Mail aria-hidden className="size-5 text-primary" />
                {VIRTUAL_OFFICE_EMAIL}
              </a>
            </address>
          </div>
          <VirtualOfficeForm
            copy={c}
            locale={locale}
            selectedPackage={selectedPackage}
            onPackageChange={setSelectedPackage}
          />
        </PageContainer>
      </section>
    </div>
  )
}
