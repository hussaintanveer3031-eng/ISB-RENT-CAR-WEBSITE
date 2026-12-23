# ISB Rent A Car website

Five pages (Home, Fleet, Services, Gallery, Contact), a page for each car, and an admin page at `/admin`.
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

## Make someone an admin

1. In Supabase, open Authentication, then Users, and add the person with an email and password.
2. In the SQL editor, run: `insert into private.admins (user_id) select id from auth.users where email = 'their email';`
