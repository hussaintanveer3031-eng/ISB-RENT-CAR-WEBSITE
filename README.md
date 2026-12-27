# ISB Rent A Car website

Five pages (Home, Fleet, Services, Gallery, Contact), a page for each car, a three-step booking at `/book`, and a dashboard at `/admin`.
Built with React, TypeScript, three.js and Supabase.

    npm install
    npm run dev      # local site
    npm test
    npm run build    # output in dist/

## How it works

- Cars, prices and enquiries live in Supabase. `src/data/cars.json` is a copy used only if the database cannot be reached and the visitor has not been here before.
- `src/three/car.ts` builds the 3D cars in code, one per body type. `public/models` holds pictures of them, shown only for a car with no photo at all.
- `Proof.tsx` shows real reviews and office photos from the dashboard, and nothing until there are some.
- Services, common questions, the address and the site's own address and description are plain JSON in `src/data` (`services`, `faq`, `business`, `site`). The pages, the search engine text and the sitemap all read the same files.
- `src/components/Spin.tsx` turns a car from the pictures in `public/turn/<car>` (288 for large screens, and 144 smaller ones in `<car>-s`). A car gets it when the `spin` column in the database holds `/cars/<car>-spin-01.webp`. Other cars slide between their photos (`Turn.tsx`).
- Some photos are free to use only if the photographer is named. `src/components/Credit.tsx` shows that line on those cars, from `src/data/photo-sources.json`. Keep it as long as those photos are used.
- `supabase/migrations` holds the database schema and `supabase/seed.sql` the first car list.
- `vercel.json` sets the security headers. On another host, set the same ones there.

- `src/style.css` starts with the design system: colours, type, radii, spacing and timings are variables, and `.light` switches a section to the light palette.
- A visitor's trip (place, dates, times, passengers) is kept in `TripContext` and follows them from the search bar to the fleet, the car and the booking.
- Prices: `quote()` in `src/lib.ts` and `private.price_enquiry()` in the database use the same rule. The database works out the stored estimate itself.
- Booked dates: set a request to "booked" on the dashboard and the site marks that car as taken on those dates. "How many you have" sets how many bookings it takes. Bookings made by phone are not known to the site unless they are entered as a request.

## Publish

- GitHub Pages: `npm run build:pages`, then push the contents of `dist/` to the `gh-pages` branch. `scripts/pages.mjs` writes a page for every address, because Pages cannot rewrite them, with the title, text and facts that search engines read, plus `sitemap.xml`, `robots.txt` and `llms.txt`. When the site moves to its own domain, change `url` in `src/data/site.json` and the addresses in `index.html`.
- Vercel or your own domain: `npm run build`. `vercel.json` already holds the settings.

## Dashboard

- `/admin` has four parts: bookings, cars, the WhatsApp number with the social pages, and people. A saved change is live at once. Visitors with the site already open get it when they come back to the tab or open it again.
- Every request is saved, then opens WhatsApp to the number set on the dashboard. The customer still has to press send there.
- Uploaded photos are resized in the browser and stored in two sizes in the `photos` bucket. Pictures with a see-through background are placed on the studio floor.
- People join with a one-time link made under "People". `supabase/functions/admin-signup` turns it into an account. For the first admin, or if everyone is locked out, make a link in the Supabase SQL editor and open `/admin#invite=` followed by the code:

      with c as (select encode(extensions.gen_random_bytes(20), 'hex') code),
           i as (insert into private.admin_invites (code_hash) select private.invite_hash(code) from c)
      select code from c;

## How the home page starts

The page never waits for the database. It opens with the cars this visitor saw last time, or with `src/data/cars.json`, and takes the live list when it arrives. So update `cars.json` now and then after larger changes on the dashboard. `scripts/pages.mjs` writes the headline and the first car into `index.html` and asks for the six cars in `site.json` (`lead`) early, and `Home.tsx` shows the first of them as a plain picture until the 3D scene is ready.

## Cars on the ramp

`src/data/stance.json` holds, for every photo in `public/cars`, the camera angle and the spot where the car meets the ground (worked out from its tyres), plus the car's length, width, wheelbase and track. `Ground.tsx` draws the ramp and the shadow with that same camera, so the tyres always touch it. A new photo without an entry gets a plain three-quarter ramp.

The turntable pictures already have the shadow and the tyre marks under the car, so the ramp under them has neither. The marks round its edge are on a small canvas of their own and turn with the car, by the angles under `turns` in `stance.json`. Every 24th picture (every 12th in the small set) is one of the maker's 12 real photos. The rest are bent from those photos and only carry the movement between two of them, so `Spin.tsx` never lets the car rest on one. `turntable.ts` only ever draws one finished picture, and unpacks the next ones away from the main thread. Keep it that way: mixing pictures while the car turns made slower computers lag.
