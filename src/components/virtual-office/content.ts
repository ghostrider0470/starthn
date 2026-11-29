const bs = {
  pageTitle: 'Virtuelni ured Sarajevo',
  seoDescription:
    'Registrujte sjedište firme na Ilidži. Poslovna adresa i prijem pošte od 100 KM + PDV mjesečno. Računovodstvo se ugovara odvojeno.',
  title: 'Poslovna adresa i računovodstvo dostupni na istoj lokaciji',
  intro:
    'Registrujte sjedište firme na Ilidži, osigurajte prijem poslovne pošte i, ako vam je potrebno, posebno ugovorite računovodstvene i knjigovodstvene usluge sa agencijom START HN.',
  choose: 'Odaberite paket',
  inquiry: 'Pošaljite upit',
  location: 'Ilidža, Sarajevo',
  starting: 'Paketi od',
  monthly: '+ PDV mjesečno',
  packagesTitle: 'Ponuda virtuelnog ureda',
  popular: 'Najčešći izbor',
  select: 'Odaberite',
  packages: {
    address: {
      name: 'Poslovna adresa',
      price: 100,
      features: [
        'Adresa za registraciju sjedišta firme',
        'Ugovor za registraciju sjedišta',
        'Prijem i čuvanje pošte',
        'Obavijest o pristigloj pošti',
        'Lično preuzimanje pošte na lokaciji',
      ],
    },
    digital: {
      name: 'Digitalni ured',
      price: 150,
      features: [
        'Sve iz paketa Poslovna adresa',
        'Evidencija pristigle pošte',
        'Skeniranje i slanje do 20 dokumenata mjesečno putem e-maila',
      ],
    },
    international: {
      name: 'International Virtual Office',
      price: 300,
      features: [
        'Sve iz paketa Digitalni ured',
        'Komunikacija i korisnička podrška na engleskom jeziku',
        'Obavijesti i digitalno dostavljanje pošte na engleskom jeziku',
      ],
    },
  },
  exclusions:
    'Paketi virtuelnog ureda ne uključuju kancelariju, radno mjesto, coworking prostor niti salu za sastanke.',
  accountingTitle: 'Potrebno vam je i računovodstvo?',
  accounting:
    'Računovodstvene i knjigovodstvene usluge možete posebno ugovoriti sa računovodstvenom agencijom START HN, koja posluje na istoj adresi. Dokumentaciju za računovodstvo i poslovnu poštu tako možete rješavati na jednom mjestu.',
  accountingNote:
    'Računovodstvene usluge nisu uključene u cijenu virtuelnog ureda i ugovaraju se odvojeno.',
  accountingLink: 'Računovodstvene i knjigovodstvene usluge',
  how: 'Kako funkcioniše',
  steps: [
    'Odaberete paket koji vam odgovara.',
    'Potpišete ugovor za registraciju sjedišta.',
    'Poštu zaprimamo i obavještavamo vas u skladu sa odabranim paketom.',
  ],
  contactTitle: 'Kontakt i upit',
  contactIntro:
    'Odaberite paket i ostavite kontakt. Javite nam ako vam je potrebno i računovodstvo.',
  form: {
    name: 'Ime i prezime',
    company: 'Naziv firme',
    companyHint:
      'Za firmu koja još nije registrovana upišite „Firma u osnivanju”.',
    contact: 'Telefon ili e-mail',
    contactHint: 'Dovoljan je jedan način da vas kontaktiramo.',
    package: 'Odabrani paket',
    packagePlaceholder: 'Odaberite paket',
    message: 'Poruka',
    messagePlaceholder: 'Napišite šta vam je potrebno…',
    optional: '(opcionalno)',
    submit: 'Pošaljite upit',
    sending: 'Slanje upita…',
    success:
      'Vaš upit je poslan. Kontaktirat ćemo vas putem navedenog telefona ili e-maila.',
    error:
      'Upit nije poslan. Pokušajte ponovo ili nas kontaktirajte telefonom ili e-mailom.',
    required: 'Popunite ovo polje.',
    invalidContact: 'Unesite ispravan e-mail ili broj telefona (7–15 cifara).',
    verification: 'Dovršite sigurnosnu provjeru prije slanja.',
    verificationError:
      'Sigurnosna provjera nije dostupna. Pokušajte ponovo ili nas kontaktirajte direktno.',
    retry: 'Pokušajte ponovo',
    privacy: 'Podatke koristimo za odgovor na vaš upit.',
    privacyLink: 'Politika privatnosti',
  },
}
export type VirtualOfficeCopy = typeof bs
const en: VirtualOfficeCopy = {
  pageTitle: 'Virtual Office Sarajevo',
  seoDescription:
    'Register your company in Ilidža. Business address and mail reception from KM 100 + VAT per month. Accounting is contracted separately.',
  title: 'A business address and accounting at the same location',
  intro:
    'Register your company’s headquarters in Ilidža, arrange business mail reception and, if needed, contract accounting and bookkeeping services separately with START HN.',
  choose: 'Choose a package',
  inquiry: 'Send an enquiry',
  location: 'Ilidža, Sarajevo',
  starting: 'Packages from',
  monthly: '+ VAT per month',
  packagesTitle: 'Virtual office packages',
  popular: 'Most popular',
  select: 'Choose',
  packages: {
    address: {
      name: 'Business Address',
      price: 100,
      features: [
        'An address for registering your company’s headquarters',
        'An agreement for headquarters registration',
        'Mail reception and storage',
        'Notifications when mail arrives',
        'In-person mail collection at the location',
      ],
    },
    digital: {
      name: 'Digital Office',
      price: 150,
      features: [
        'Everything in the Business Address package',
        'A record of incoming mail',
        'Scanning and emailing up to 20 documents per month',
      ],
    },
    international: {
      name: 'International Virtual Office',
      price: 300,
      features: [
        'Everything in the Digital Office package',
        'Communication and customer support in English',
        'Mail notifications and digital delivery in English',
      ],
    },
  },
  exclusions:
    'Virtual office packages do not include an office, workstation, coworking space or meeting room.',
  accountingTitle: 'Need accounting too?',
  accounting:
    'You can contract accounting and bookkeeping services separately with START HN, the accounting agency operating at the same address. This lets you handle your accounting documents and business mail in one place.',
  accountingNote:
    'Accounting services are not included in the virtual office price and are contracted separately.',
  accountingLink: 'Accounting and bookkeeping services',
  how: 'How it works',
  steps: [
    'Choose the package that suits you.',
    'Sign the agreement for headquarters registration.',
    'We receive your mail and notify you according to your chosen package.',
  ],
  contactTitle: 'Contact and enquiries',
  contactIntro:
    'Choose a package and leave your contact details. Let us know if you also need accounting.',
  form: {
    name: 'Full name',
    company: 'Company name',
    companyHint:
      'If your company is not registered yet, enter “Company in formation”.',
    contact: 'Phone or email',
    contactHint: 'One way to contact you is enough.',
    package: 'Selected package',
    packagePlaceholder: 'Choose a package',
    message: 'Message',
    messagePlaceholder: 'Tell us what you need…',
    optional: '(optional)',
    submit: 'Send an enquiry',
    sending: 'Sending enquiry…',
    success:
      'Your enquiry has been sent. We will contact you using the phone number or email you provided.',
    error:
      'Your enquiry was not sent. Please try again or contact us by phone or email.',
    required: 'Please complete this field.',
    invalidContact: 'Enter a valid email or phone number (7–15 digits).',
    verification: 'Complete the security check before sending.',
    verificationError:
      'The security check is unavailable. Please retry or contact us directly.',
    retry: 'Try again',
    privacy: 'We use your details to respond to your enquiry.',
    privacyLink: 'Privacy policy',
  },
}
export function getVirtualOfficeCopy(locale?: string): VirtualOfficeCopy {
  return !locale || /^(bs|hr|sr)(-|$)/.test(locale) ? bs : en
}
export function virtualOfficeHead(locale?: string) {
  const copy = getVirtualOfficeCopy(locale)
  const title = `${copy.pageTitle} | START HN`
  return {
    meta: [
      { title },
      { name: 'description', content: copy.seoDescription },
      { property: 'og:title', content: title },
      { property: 'og:description', content: copy.seoDescription },
      { name: 'twitter:title', content: title },
      { name: 'twitter:description', content: copy.seoDescription },
    ],
  }
}
