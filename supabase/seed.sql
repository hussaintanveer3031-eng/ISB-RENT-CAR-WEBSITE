insert into public.cars (slug, name, make, category, shape, seats, price_day, featured, sort) values
  ('suzuki-alto', 'Suzuki Alto', 'Suzuki', 'Hatchback', 'hatch', 4, 4000, true, 10),
  ('suzuki-cultus', 'Suzuki Cultus', 'Suzuki', 'Hatchback', 'hatch', 5, 4500, false, 20),
  ('honda-city', 'Honda City New', 'Honda', 'Sedan', 'sedan', 5, 6000, false, 30),
  ('toyota-gli-2014', 'Toyota GLI 2014', 'Toyota', 'Sedan', 'sedan', 5, 5000, false, 40),
  ('suzuki-apv', 'Suzuki APV', 'Suzuki', 'Van', 'van', 8, 7000, false, 50),
  ('honda-brv', 'Honda BRV New Model', 'Honda', 'SUV', 'suv', 7, 7000, false, 60),
  ('honda-brv-7-seater', 'Honda BRV 7 Seater', 'Honda', 'SUV', 'suv', 7, 8000, false, 70),
  ('changan-karvaan', 'Changan Karvaan', 'Changan', 'Van', 'van', 7, 6000, false, 80),
  ('toyota-yaris', 'Toyota Yaris', 'Toyota', 'Sedan', 'sedan', 5, 6000, false, 90),
  ('toyota-gli-2017', 'Toyota GLI 2017', 'Toyota', 'Sedan', 'sedan', 5, 6000, false, 100),
  ('toyota-gli-2022', 'Toyota GLI 2022', 'Toyota', 'Sedan', 'sedan', 5, 7000, false, 110),
  ('honda-civic-2018', 'Honda Civic 2018', 'Honda', 'Sedan', 'sedan', 5, 7000, false, 120),
  ('honda-civic', 'Honda Civic', 'Honda', 'Sedan', 'sedan', 5, 12000, true, 130),
  ('changan-oshan-x7', 'Changan Oshan X7', 'Changan', 'SUV', 'suv', 7, 12000, false, 140),
  ('toyota-fortuner', 'Toyota Fortuner', 'Toyota', 'SUV', 'suv', 7, 15000, true, 150),
  ('toyota-vigo-2014', 'Toyota Vigo 2014', 'Toyota', 'Pickup', 'pickup', 5, 9000, false, 160),
  ('toyota-revo', 'Toyota Revo New Model', 'Toyota', 'Pickup', 'pickup', 5, 12000, true, 170),
  ('land-cruiser-prado-2019', 'Land Cruiser Prado 2019', 'Toyota', 'SUV', 'suv', 7, 15000, false, 180),
  ('land-cruiser-v8', 'Toyota Land Cruiser V8', 'Toyota', 'SUV', 'suv', 7, 25000, true, 190),
  ('toyota-hiace-200', 'Toyota Hiace 200', 'Toyota', 'Van', 'van', null, 8000, false, 200),
  ('toyota-hiace-214', 'Toyota Hiace 214', 'Toyota', 'Van', 'van', null, 9000, false, 210),
  ('toyota-grand-cabin-224', 'Toyota Grand Cabin 224', 'Toyota', 'Van', 'van', null, 10000, false, 220),
  ('toyota-coaster-4c', 'Toyota Coaster 4C Saloon', 'Toyota', 'Coaster', 'bus', null, 15000, false, 230),
  ('toyota-coaster-5c', 'Toyota Coaster 5C Saloon', 'Toyota', 'Coaster', 'bus', null, 18000, false, 240),
  ('mercedes-c300', 'Mercedes C300', 'Mercedes', 'Luxury', 'sedan', 5, null, false, 250),
  ('mercedes-e300', 'Mercedes E300', 'Mercedes', 'Luxury', 'sedan', 5, null, false, 260),
  ('mercedes-s400', 'Mercedes S400', 'Mercedes', 'Luxury', 'sedan', 5, null, false, 270),
  ('mercedes-s500', 'Mercedes S500', 'Mercedes', 'Luxury', 'sedan', 5, null, true, 280),
  ('range-rover-velar', 'Range Rover Velar', 'Range Rover', 'Luxury', 'suv', 5, null, false, 290),
  ('range-rover-sv', 'Range Rover SV Coupé', 'Range Rover', 'Luxury', 'suv', null, null, false, 300),
  ('range-rover-evoque', 'Range Rover Evoque', 'Range Rover', 'Luxury', 'suv', 5, null, false, 310),
  ('audi-a3', 'Audi A3', 'Audi', 'Luxury', 'sedan', 5, 30000, false, 320),
  ('audi-a4', 'Audi A4', 'Audi', 'Luxury', 'sedan', 5, 40000, false, 330),
  ('audi-a5', 'Audi A5', 'Audi', 'Luxury', 'sedan', null, 50000, false, 340),
  ('audi-a6', 'Audi A6', 'Audi', 'Luxury', 'sedan', 5, 60000, false, 350)
on conflict (slug) do nothing;

-- Photos shipped with the site
update public.cars set photo_front='/cars/suzuki-alto-front.webp', photo_side=null, photo_rear='/cars/suzuki-alto-rear.webp', photo_cutout='/cars/suzuki-alto-front.webp', spin=null where slug='suzuki-alto';
update public.cars set photo_front='/cars/suzuki-cultus-front.webp', photo_side=null, photo_rear='/cars/suzuki-cultus-rear.webp', photo_cutout='/cars/suzuki-cultus-front.webp', spin=null where slug='suzuki-cultus';
update public.cars set photo_front='/cars/honda-city-front.webp', photo_side=null, photo_rear='/cars/honda-city-rear.webp', photo_cutout='/cars/honda-city-front.webp', spin=null where slug='honda-city';
update public.cars set photo_front='/cars/toyota-gli-2014-front.webp', photo_side=null, photo_rear=null, photo_cutout='/cars/toyota-gli-2014-front.webp', spin=null where slug='toyota-gli-2014';
update public.cars set photo_front='/cars/suzuki-apv-front.webp', photo_side=null, photo_rear='/cars/suzuki-apv-rear.webp', photo_cutout='/cars/suzuki-apv-front.webp', spin=null where slug='suzuki-apv';
update public.cars set photo_front='/cars/honda-brv-front.webp', photo_side=null, photo_rear='/cars/honda-brv-rear.webp', photo_cutout='/cars/honda-brv-front.webp', spin=null where slug='honda-brv';
update public.cars set photo_front='/cars/honda-brv-7-seater-front.webp', photo_side=null, photo_rear='/cars/honda-brv-7-seater-rear.webp', photo_cutout='/cars/honda-brv-7-seater-front.webp', spin=null where slug='honda-brv-7-seater';
update public.cars set photo_front='/cars/changan-karvaan-front.webp', photo_side=null, photo_rear=null, photo_cutout='/cars/changan-karvaan-front.webp', spin=null where slug='changan-karvaan';
update public.cars set photo_front='/cars/toyota-yaris-front.webp', photo_side='/cars/toyota-yaris-side.webp', photo_rear='/cars/toyota-yaris-rear.webp', photo_cutout='/cars/toyota-yaris-front.webp', spin=null where slug='toyota-yaris';
update public.cars set photo_front='/cars/toyota-gli-2017-front.webp', photo_side=null, photo_rear='/cars/toyota-gli-2017-rear.webp', photo_cutout='/cars/toyota-gli-2017-front.webp', spin=null where slug='toyota-gli-2017';
update public.cars set photo_front='/cars/toyota-gli-2022-front.webp', photo_side=null, photo_rear='/cars/toyota-gli-2022-rear.webp', photo_cutout='/cars/toyota-gli-2022-front.webp', spin=null where slug='toyota-gli-2022';
update public.cars set photo_front='/cars/honda-civic-2018-front.webp', photo_side='/cars/honda-civic-2018-side.webp', photo_rear='/cars/honda-civic-2018-rear.webp', photo_cutout='/cars/honda-civic-2018-front.webp', spin=null where slug='honda-civic-2018';
update public.cars set photo_front='/cars/honda-civic-front.webp', photo_side=null, photo_rear='/cars/honda-civic-rear.webp', photo_cutout='/cars/honda-civic-front.webp', spin=null where slug='honda-civic';
update public.cars set photo_front='/cars/changan-oshan-x7-front.webp', photo_side=null, photo_rear='/cars/changan-oshan-x7-rear.webp', photo_cutout='/cars/changan-oshan-x7-front.webp', spin=null where slug='changan-oshan-x7';
update public.cars set photo_front='/cars/toyota-fortuner-front.webp', photo_side='/cars/toyota-fortuner-side.webp', photo_rear='/cars/toyota-fortuner-rear.webp', photo_cutout='/cars/toyota-fortuner-front.webp', spin=array(select '/cars/toyota-fortuner-spin-'||lpad(i::text,2,'0')||'.webp' from generate_series(1,12) i) where slug='toyota-fortuner';
update public.cars set photo_front='/cars/toyota-vigo-2014-front.webp', photo_side=null, photo_rear='/cars/toyota-vigo-2014-rear.webp', photo_cutout='/cars/toyota-vigo-2014-front.webp', spin=null where slug='toyota-vigo-2014';
update public.cars set photo_front='/cars/toyota-revo-front.webp', photo_side='/cars/toyota-revo-side.webp', photo_rear='/cars/toyota-revo-rear.webp', photo_cutout='/cars/toyota-revo-front.webp', spin=array(select '/cars/toyota-revo-spin-'||lpad(i::text,2,'0')||'.webp' from generate_series(1,12) i) where slug='toyota-revo';
update public.cars set photo_front='/cars/land-cruiser-prado-2019-front.webp', photo_side=null, photo_rear='/cars/land-cruiser-prado-2019-rear.webp', photo_cutout='/cars/land-cruiser-prado-2019-front.webp', spin=null where slug='land-cruiser-prado-2019';
update public.cars set photo_front='/cars/land-cruiser-v8-front.webp', photo_side=null, photo_rear='/cars/land-cruiser-v8-rear.webp', photo_cutout='/cars/land-cruiser-v8-front.webp', spin=null where slug='land-cruiser-v8';
update public.cars set photo_front='/cars/toyota-hiace-200-front.webp', photo_side='/cars/toyota-hiace-200-side.webp', photo_rear='/cars/toyota-hiace-200-rear.webp', photo_cutout='/cars/toyota-hiace-200-front.webp', spin=null where slug='toyota-hiace-200';
update public.cars set photo_front='/cars/toyota-hiace-214-front.webp', photo_side=null, photo_rear=null, photo_cutout='/cars/toyota-hiace-214-front.webp', spin=null where slug='toyota-hiace-214';
update public.cars set photo_front='/cars/toyota-grand-cabin-224-front.webp', photo_side=null, photo_rear=null, photo_cutout='/cars/toyota-grand-cabin-224-front.webp', spin=null where slug='toyota-grand-cabin-224';
update public.cars set photo_front='/cars/toyota-coaster-4c-front.webp', photo_side=null, photo_rear='/cars/toyota-coaster-4c-rear.webp', photo_cutout='/cars/toyota-coaster-4c-front.webp', spin=null where slug='toyota-coaster-4c';
update public.cars set photo_front='/cars/toyota-coaster-5c-front.webp', photo_side=null, photo_rear=null, photo_cutout='/cars/toyota-coaster-5c-front.webp', spin=null where slug='toyota-coaster-5c';
update public.cars set photo_front='/cars/mercedes-c300-front.webp', photo_side=null, photo_rear='/cars/mercedes-c300-rear.webp', photo_cutout='/cars/mercedes-c300-front.webp', spin=null where slug='mercedes-c300';
update public.cars set photo_front='/cars/mercedes-e300-front.webp', photo_side=null, photo_rear='/cars/mercedes-e300-rear.webp', photo_cutout='/cars/mercedes-e300-front.webp', spin=null where slug='mercedes-e300';
update public.cars set photo_front='/cars/mercedes-s400-front.webp', photo_side=null, photo_rear='/cars/mercedes-s400-rear.webp', photo_cutout='/cars/mercedes-s400-front.webp', spin=null where slug='mercedes-s400';
update public.cars set photo_front='/cars/mercedes-s500-front.webp', photo_side=null, photo_rear='/cars/mercedes-s500-rear.webp', photo_cutout='/cars/mercedes-s500-front.webp', spin=null where slug='mercedes-s500';
update public.cars set photo_front='/cars/range-rover-velar-front.webp', photo_side='/cars/range-rover-velar-side.webp', photo_rear='/cars/range-rover-velar-rear.webp', photo_cutout='/cars/range-rover-velar-front.webp', spin=null where slug='range-rover-velar';
update public.cars set photo_front='/cars/range-rover-sv-front.webp', photo_side=null, photo_rear='/cars/range-rover-sv-rear.webp', photo_cutout='/cars/range-rover-sv-front.webp', spin=null where slug='range-rover-sv';
update public.cars set photo_front='/cars/range-rover-evoque-front.webp', photo_side='/cars/range-rover-evoque-side.webp', photo_rear='/cars/range-rover-evoque-rear.webp', photo_cutout='/cars/range-rover-evoque-front.webp', spin=null where slug='range-rover-evoque';
update public.cars set photo_front='/cars/audi-a3-front.webp', photo_side=null, photo_rear='/cars/audi-a3-rear.webp', photo_cutout='/cars/audi-a3-front.webp', spin=null where slug='audi-a3';
update public.cars set photo_front='/cars/audi-a4-front.webp', photo_side='/cars/audi-a4-side.webp', photo_rear='/cars/audi-a4-rear.webp', photo_cutout='/cars/audi-a4-front.webp', spin=null where slug='audi-a4';
update public.cars set photo_front='/cars/audi-a5-front.webp', photo_side='/cars/audi-a5-side.webp', photo_rear='/cars/audi-a5-rear.webp', photo_cutout='/cars/audi-a5-front.webp', spin=null where slug='audi-a5';
update public.cars set photo_front='/cars/audi-a6-front.webp', photo_side=null, photo_rear='/cars/audi-a6-rear.webp', photo_cutout='/cars/audi-a6-front.webp', spin=null where slug='audi-a6';
