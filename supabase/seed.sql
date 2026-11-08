-- Demo catalog. Prices and stock are fictional demo values, not NikeTown inventory.
-- source_url credits the NikeTown listing the product information came from.
-- No photos are seeded: the UI shows a local placeholder until an approved image is uploaded.

insert into public.categories (slug, name_mn, name_en) values
  ('kobe-3', 'Kobe 3', 'Kobe 3'),
  ('kobe-6', 'Kobe 6', 'Kobe 6'),
  ('kobe-8', 'Kobe 8', 'Kobe 8'),
  ('kobe-9', 'Kobe 9', 'Kobe 9');

insert into public.products (category_id, slug, name, price_mnt, source_url, status, description_mn, description_en)
select c.id, p.slug, p.name, p.price_mnt, p.source_url, 'published', p.description_mn, p.description_en
from (values
  ('kobe-3', 'kobe-3-low-protro-grinch', 'Nike Kobe 3 Low Protro "Grinch"', 289000,
   'https://niketown.mn/products/51218/980921',
   'Тод ногоон өнгөтэй, намхан түрийтэй сагсан бөмбөгийн пүүз.', 'Bright green low-top basketball shoe.'),
  ('kobe-3', 'kobe-3-low-protro-orca', 'Nike Kobe 3 Low Protro "Orca"', 279000,
   'https://niketown.mn/products/51218/980919',
   'Хар цагаан өнгийн хослолтой намхан түрийтэй пүүз.', 'Black and white low-top colorway.'),
  ('kobe-3', 'kobe-3-low-protro-platinum-grey', 'Nike Kobe 3 Low Protro "Platinum Grey"', 269000,
   'https://niketown.mn/products/51218/957828',
   'Саарал өнгөтэй, өдөр тутам өмсөхөд тохиромжтой.', 'Grey colorway that works on and off court.'),
  ('kobe-3', 'kobe-3-low-protro-fc-barcelona', 'Nike Kobe 3 Low Protro "FC Barcelona"', 319000,
   'https://niketown.mn/products/51218/957813',
   'FC Barcelona-гийн өнгөөр хийгдсэн хувилбар.', 'FC Barcelona themed colorway.'),
  ('kobe-6', 'kobe-6-protro', 'Nike Kobe 6 Protro', 349000,
   'https://niketown.mn/products/51218/815654',
   'Хөнгөн, хурдан хөдөлгөөнд зориулсан Kobe 6.', 'Lightweight Kobe 6 built for quick cuts.'),
  ('kobe-8', 'kobe-8-protro-mambacurial-suwon', 'Nike Kobe 8 Protro "Mambacurial Suwon"', 329000,
   'https://niketown.mn/products/51273/963515',
   'Хөнгөн дээд хэсэгтэй Kobe 8.', 'Kobe 8 with a light, breathable upper.'),
  ('kobe-9', 'kobe-9-elite-low-em-protro-game-royal', 'Nike Kobe 9 Elite Low EM Protro "Game Royal"', 359000,
   'https://niketown.mn/products/51218/734141',
   'Цэнхэр өнгийн Kobe 9 Elite Low.', 'Royal blue Kobe 9 Elite Low.'),
  ('kobe-9', 'kobe-9-elite-low-protro-moonwalker', 'Nike Kobe 9 Elite Low Protro "Moonwalker"', 369000,
   'https://niketown.mn/products/51218/736470',
   'Сарны өнгөөс санаа авсан Kobe 9 Elite Low.', 'Moon-inspired Kobe 9 Elite Low.')
) as p (category_slug, slug, name, price_mnt, source_url, description_mn, description_en)
join public.categories c on c.slug = p.category_slug;

-- EU sizes 40–45 with small fictional stock; one size sold out to demo the empty state.
insert into public.product_variants (product_id, sku, size_eu, stock)
select p.id, upper(p.slug) || '-' || s.size_eu, s.size_eu,
       case when s.size_eu = 45 then 0 else 1 + (p.id + (s.size_eu * 2)::int) % 5 end
from public.products p
cross join (values (40.0), (40.5), (41.0), (42.0), (42.5), (43.0), (44.0), (45.0)) as s (size_eu);
