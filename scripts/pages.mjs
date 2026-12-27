// Finishes a build for GitHub Pages: a page for every address with its own title, text and facts for search engines and
// AI assistants, a sitemap, link previews, and the security policy Pages cannot send as a header.
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'

const read = (name) => JSON.parse(readFileSync(`src/data/${name}.json`, 'utf8'))
const [site, business, cars, services, faq] = ['site', 'business', 'cars', 'services', 'faq'].map(read)
const csp = JSON.parse(readFileSync('vercel.json', 'utf8')).headers[0].headers.find((h) => h.key === 'Content-Security-Policy').value.replace(/ frame-ancestors [^;]+;/, '')
const text = (s) => s.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;')
const phone = `+${business.whatsapp.slice(0, 2)} ${business.whatsapp.slice(2, 5)} ${business.whatsapp.slice(5)}`
const home = `${site.url}/`
const today = new Date().toISOString().slice(0, 10)
const paths = []

const base = readFileSync('dist/index.html', 'utf8')
  .replace('<meta charset="utf-8" />', `<meta charset="utf-8" />\n    <meta http-equiv="Content-Security-Policy" content="${csp}" />`)

const crumbs = (...list) => ({ '@type': 'BreadcrumbList', itemListElement: [['Home', ''], ...list].map(([name, path], i) => ({ '@type': 'ListItem', position: i + 1, name, item: `${site.url}/${path}` })) })
const questions = (list) => ({ '@type': 'FAQPage', mainEntity: list.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) })
const link = (path, label) => `<a href="${site.url}/${path}">${text(label)}</a>`
const ul = (items) => `<ul>${items.map((i) => `<li>${i}</li>`).join('')}</ul>`
const qa = (list) => list.map(([q, a]) => `<h3>${text(q)}</h3><p>${text(a)}</p>`).join('')
// Prices are left out of these copies, because the dashboard can change them at any time. The live page adds them.
const carLine = (c) => `${link(`fleet/${c.slug}`, c.name)}, ${c.category.toLowerCase()}${c.seats ? `, ${c.seats} seats` : ''}`
const contact = `<p>ISB Rent A Car, ${text(business.address)}. Phone and WhatsApp: <a href="tel:+${business.whatsapp}">${phone}</a>.</p>`
const nav = `<nav>${[['', 'Home'], ['fleet', 'Fleet and prices'], ['services', 'Services'], ['gallery', 'Gallery'], ['book', 'Book a car'], ['contact', 'Contact']].map(([p, l]) => link(p, l)).join(' ')}</nav>`

/** The body is what a reader without JavaScript gets, which includes most AI crawlers. The app replaces it as it starts. */
function page(path, title, description, body, facts = [], head = '', shell = '') {
  const full = title ? `${title} | ISB Rent A Car` : site.title
  const url = `${site.url}/${path}`
  const graph = { '@context': 'https://schema.org', '@graph': [{ '@type': 'WebPage', '@id': url, url, name: full, description, isPartOf: { '@id': `${home}#site` }, about: { '@id': `${home}#business` } }, ...facts] }
  const html = base
    .replace(/<title>.*?<\/title>/, () => `<title>${text(full)}</title>`)
    .replace(/(<meta name="description" content=")[^"]*/, (_, a) => a + text(description))
    .replace('<div id="root"></div>', () => `<div id="root">${shell}<div class="plain page wrap">${nav}<main><h1>${text(title || 'Rent a car in Islamabad')}</h1><p>${text(description)}</p>${body}</main>${contact}</div></div>`)
    .replace('</head>', () => `  <link rel="canonical" href="${url}" />
    <meta property="og:type" content="website" />
    <meta property="og:site_name" content="ISB Rent A Car" />
    <meta property="og:title" content="${text(full)}" />
    <meta property="og:description" content="${text(description)}" />
    <meta property="og:url" content="${url}" />
    <meta property="og:image" content="${site.url}/og.jpg" />
    <meta name="twitter:card" content="summary_large_image" />
    <script type="application/ld+json">${JSON.stringify(graph).replaceAll('<', '\\u003c')}</script>
    ${head}
  </head>`)
  writeFileSync(`dist/${path || 'index'}.html`, html)
  paths.push(path)
}

// The home page asks for its first cars, their 3D scene and the typeface right away, instead of finding out about them one by one.
const root = base.match(/src="([^"]*)assets\/index-/)[1]
const files = readdirSync('dist/assets')
const early = [
  ...files.filter((f) => /^archivo-latin-wdth.*woff2$/.test(f)).map((f) => `<link rel="preload" as="font" type="font/woff2" crossorigin href="${root}assets/${f}" />`),
  ...files.filter((f) => /^(FloatingFleet|studio)-.*js$/.test(f)).map((f) => `<link rel="modulepreload" crossorigin fetchpriority="low" href="${root}assets/${f}" />`),
  ...site.lead.slice(1).map((slug) => cars.find((c) => c.slug === slug).photo_cutout.replace(/^\//, root).replace('.webp', '-640.webp')).map((src) => `<link rel="preload" as="fetch" crossorigin fetchpriority="low" href="${src}" />`),
].join('\n    ')

// What the visitor sees before the app has started: the headline and the first car, where the app will put them.
const shell = `<div class="hero shell" aria-hidden="true"><div class="pin"><img class="poster" src="${root}cars/${site.lead[0]}-front-640.webp" alt="" width="640" height="384" /><div class="hero-copy"><div class="wrap"><h1><span>Every road out of</span> <span>Islamabad starts here</span></h1><p>${cars.length} cars for rent in Islamabad, from a city hatchback to a 4x4 or a coaster.</p></div></div></div></div>`

mkdirSync('dist/fleet', { recursive: true })
mkdirSync('dist/services', { recursive: true })
const serviceList = ul(services.map((s) => `${link(`services/${s.slug}`, s.name)}: ${text(s.short)}`))
const carList = ul(cars.map(carLine))
const itemList = { '@type': 'ItemList', name: 'Cars for rent in Islamabad', numberOfItems: cars.length, itemListElement: cars.map((c, i) => ({ '@type': 'ListItem', position: i + 1, name: c.name, url: `${site.url}/fleet/${c.slug}` })) }
page('', '', site.description, `<h2>Services</h2>${serviceList}<h2>Cars</h2>${carList}<h2>Questions</h2>${qa(faq)}`, [questions(faq)], early, shell)
page('fleet', 'Cars for rent in Islamabad, with prices', 'Every car we rent in Islamabad, with photos, seats and daily prices in rupees: Alto, Corolla, Civic, Prado, Fortuner, Hiace, Coaster, Mercedes and Audi.', carList, [itemList, crumbs(['Fleet', 'fleet'])])
page('services', 'Car rental services in Islamabad', 'Cars in Islamabad for wedding events, corporate meetings, farewells, airport transfers, northern tours, trips to other cities and daily rental.', serviceList + qa(faq), [crumbs(['Services', 'services'])])
for (const s of services) {
  const picks = s.cars.flatMap((slug) => cars.find((c) => c.slug === slug) ?? [])
  page(`services/${s.slug}`, s.title, s.description, `${s.intro.map((t) => `<p>${text(t)}</p>`).join('')}<h2>Good for</h2>${ul(s.good.map(text))}<h2>Cars we suggest</h2>${ul(picks.map(carLine))}<h2>Questions</h2>${qa(s.faq)}`, [
    { '@type': 'Service', name: s.title, serviceType: s.name, description: s.short, url: `${site.url}/services/${s.slug}`, provider: { '@id': `${home}#business` }, areaServed: ['Islamabad', 'Rawalpindi'] },
    questions(s.faq), crumbs(['Services', 'services'], [s.name, `services/${s.slug}`]),
  ])
}
page('gallery', 'Car photos', 'Photos of every car we rent in Islamabad, from the front, the side and the rear.', carList)
page('contact', 'Contact and office map', 'Call, WhatsApp or visit ISB Rent A Car on Main PWD Road, PWD Housing Society, Islamabad. See the office on the map.', '', [crumbs(['Contact', 'contact'])])
page('book', 'Book a car', 'Send a booking request with your dates and see a price estimate in rupees.', '')
for (const c of cars) page(`fleet/${c.slug}`, `${c.name} for rent in Islamabad`, `Rent a ${c.name} in Islamabad or Rawalpindi. ${c.seats ? `${c.seats} seats. ` : ''}See photos and the price in rupees, and book on WhatsApp.`, `<p>${text(c.name)} is a ${c.category.toLowerCase()} by ${text(c.make)}${c.seats ? ` with ${c.seats} seats` : ''}. Send your dates and we will confirm the car and the price.</p><h2>Other cars</h2>${ul(cars.filter((x) => x.category === c.category && x !== c).map(carLine))}`, [crumbs(['Fleet', 'fleet'], [c.name, `fleet/${c.slug}`])])

const bare = base.replace('</head>', '  <meta name="robots" content="noindex" />\n  </head>')
writeFileSync('dist/404.html', bare)
writeFileSync('dist/admin.html', bare)
writeFileSync('dist/sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${paths.map((p) => `<url><loc>${site.url}/${p}</loc><lastmod>${today}</lastmod></url>`).join('\n')}\n</urlset>\n`)
// Search engines read robots.txt only at the top of a domain, so this one starts to count once the site has its own.
writeFileSync('dist/robots.txt', `User-agent: *\nAllow: /\n\nSitemap: ${site.url}/sitemap.xml\n`)
writeFileSync('dist/llms.txt', `# ISB Rent A Car\n\n> ${site.description}\n\n- Address: ${business.address}\n- Phone and WhatsApp: ${phone}\n- How to book: choose a car, send the dates on WhatsApp, and the office confirms the car and the price. Nothing is paid on the site.\n\n## Services\n\n${services.map((s) => `- [${s.name}](${site.url}/services/${s.slug}): ${s.short}`).join('\n')}\n\n## Cars\n\n${cars.map((c) => `- [${c.name}](${site.url}/fleet/${c.slug}): ${c.category}${c.seats ? `, ${c.seats} seats` : ''}`).join('\n')}\n`)
writeFileSync('dist/.nojekyll', '')
