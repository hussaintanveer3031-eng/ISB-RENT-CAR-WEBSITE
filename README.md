# ISB Rent A Car website

Five pages (Home, Fleet, Services, Gallery, Contact), a page for each car, a three-step booking at `/book`, and an admin page at `/admin`.
Built with React, TypeScript, three.js and Supabase.

    npm install
    npm run dev      # local site
    npm test
    npm run build    # output in dist/

## How it works

- Cars, prices and enquiries live in Supabase. `src/data/cars.json` is a copy used only if the database cannot be reached.
- `src/three/car.ts` builds the 3D cars in code, one per body type. `public/models` holds pictures of them, shown for any car without a photo.
- `supabase/migrations` holds the database schema and `supabase/seed.sql` the first car list.
- `vercel.json` sets the security headers. On another host, set the same ones there.

- `src/style.css` starts with the design system: colours, type, radii, spacing and timings are variables, and `.light` switches a section to the light palette.
- A visitor's trip (place, dates, times, passengers) is kept in `TripContext` and follows them from the search bar to the fleet, the car and the booking.
- Prices: `quote()` in `src/lib.ts` and `private.price_enquiry()` in the database use the same rule. The database works out the stored estimate itself.
- Booked dates: set a request to "booked" in the admin page and the site marks that car as taken on those dates. "How many you have" sets how many bookings it takes. Bookings made by phone are not known to the site unless they are entered as a request.

## Publish

- GitHub Pages: `npm run build:pages`, then push the contents of `dist/` to the `gh-pages` branch. `scripts/pages.mjs` writes a page for every address, because Pages cannot rewrite them.
- Vercel or your own domain: `npm run build`. `vercel.json` already holds the settings.

## Make someone an admin

1. In Supabase, open Authentication, then Users, and add the person with an email and password.
2. In the SQL editor, run: `insert into private.admins (user_id) select id from auth.users where email = 'their email';`
