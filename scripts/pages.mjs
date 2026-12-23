// Finishes a build for GitHub Pages: a file for every address, link previews, and the security policy Pages cannot send as a header.
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'

const site = 'https://hussaintanveer3031-eng.github.io/ISB-RENT-CAR-WEBSITE'
const cars = JSON.parse(readFileSync('src/data/cars.json', 'utf8'))
const csp = JSON.parse(readFileSync('vercel.json', 'utf8')).headers[0].headers.find((h) => h.key === 'Content-Security-Policy').value.replace(/ frame-ancestors [^;]+;/, '')
const base = readFileSync('dist/index.html', 'utf8').replace('<meta charset="utf-8" />', `<meta charset="utf-8" />\n    <meta http-equiv="Content-Security-Policy" content="${csp}" />`)
const text = (s) => s.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;')

function page(path, title, description) {
  const full = title ? `${title} | ISB Rent A Car` : 'ISB Rent A Car | Car rental in Islamabad'
  const url = `${site}/${path}`
  const html = base
    .replace(/<title>.*?<\/title>/, `<title>${text(full)}</title>`)
    .replace(/(<meta name="description" content=")[^"]*/, (_, a) => a + text(description))
    .replace('</head>', `  <link rel="canonical" href="${url}" />
    <meta property="og:type" content="website" />
    <meta property="og:title" content="${text(full)}" />
    <meta property="og:description" content="${text(description)}" />
    <meta property="og:url" content="${url}" />
    <meta property="og:image" content="${site}/og.jpg" />
    <meta name="twitter:card" content="summary_large_image" />
  </head>`)
  writeFileSync(`dist/${path || 'index'}.html`, html)
}

const home = 'Rent a car in Islamabad: hatchbacks, sedans, 4x4s, vans, coasters and luxury cars, with daily prices in rupees.'
// Prices are left out here, because the dashboard can change them at any time.
mkdirSync('dist/fleet', { recursive: true })
page('', '', home)
page('fleet', 'Fleet and prices', 'Every car we rent in Islamabad, with photos, seats and daily prices in rupees.')
page('services', 'Services', 'Airport transfers, weddings, corporate travel, northern tours, city to city and daily car rental from Islamabad.')
page('gallery', 'Gallery', 'Photos of every car in our Islamabad fleet, 360 degree views and 3D models.')
page('contact', 'Contact', 'Call, WhatsApp or visit ISB Rent A Car on Main PWD Road, Islamabad.')
page('book', 'Book a car', 'Send a booking request with your dates and see a price estimate in rupees.')
page('credits', 'Photo credits', 'Who took the photos on this site, and their licences.')
for (const c of cars) page(`fleet/${c.slug}`, c.name, `Rent the ${c.name} in Islamabad. Daily price, photos, seats and booking.`)
copyFileSync('dist/index.html', 'dist/404.html')
copyFileSync('dist/index.html', 'dist/admin.html')
writeFileSync('dist/.nojekyll', '')
