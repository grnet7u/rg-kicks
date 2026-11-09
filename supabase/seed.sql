-- Demo catalog. Prices and stock are fictional demo values, not NikeTown inventory.
-- source_url credits the NikeTown listing the product information came from.
-- No photos are seeded: the UI draws an original illustration until an approved image is uploaded.
-- Colors come from the colorway names; '{}' means NikeTown does not name the colorway.
-- Height: the eight original models are low-tops. NikeTown does not state the cut of the
-- Kobe 11 Elite Protro or the Kobe x Air Force 1, so their high/mid values are unverified demo values.
-- compare_at_mnt marks two demo sale items ("was" price); the charged price is price_mnt.

insert into public.categories (slug, name_mn, name_en) values
  ('kobe-3', 'Kobe 3', 'Kobe 3'),
  ('kobe-6', 'Kobe 6', 'Kobe 6'),
  ('kobe-8', 'Kobe 8', 'Kobe 8'),
  ('kobe-9', 'Kobe 9', 'Kobe 9'),
  ('kobe-11', 'Kobe 11', 'Kobe 11'),
  ('kobe-af1', 'Kobe x Air Force 1', 'Kobe x Air Force 1');

insert into public.products (category_id, slug, name, price_mnt, compare_at_mnt, height, colors, gender, brand, athlete,
                             source_url, status, description_mn, description_en)
select c.id, p.slug, p.name, p.price_mnt, p.compare_at_mnt, p.height, p.colors, 'men', 'Nike', 'Kobe Bryant',
       p.source_url, 'published', p.description_mn, p.description_en
from (values
  ('kobe-3', 'kobe-3-low-protro-grinch', 'Nike Kobe 3 Low Protro "Grinch"', 289000, null::integer, 'low', '{green,red}'::text[],
   'https://niketown.mn/products/51218/980921',
   'Тод ногоон өнгөтэй, намхан түрийтэй сагсан бөмбөгийн пүүз.', 'Bright green low-top basketball shoe.'),
  ('kobe-3', 'kobe-3-low-protro-orca', 'Nike Kobe 3 Low Protro "Orca"', 279000, 299000, 'low', '{black,white}',
   'https://niketown.mn/products/51218/980919',
   'Хар цагаан өнгийн хослолтой намхан түрийтэй пүүз.', 'Black and white low-top colorway.'),
  ('kobe-3', 'kobe-3-low-protro-platinum-grey', 'Nike Kobe 3 Low Protro "Platinum Grey"', 269000, 289000, 'low', '{grey,white}',
   'https://niketown.mn/products/51218/957828',
   'Саарал өнгөтэй, өдөр тутам өмсөхөд тохиромжтой.', 'Grey colorway that works on and off court.'),
  ('kobe-3', 'kobe-3-low-protro-fc-barcelona', 'Nike Kobe 3 Low Protro "FC Barcelona"', 319000, null, 'low', '{blue,red}',
   'https://niketown.mn/products/51218/957813',
   'FC Barcelona-гийн өнгөөр хийгдсэн хувилбар.', 'FC Barcelona themed colorway.'),
  ('kobe-6', 'kobe-6-protro', 'Nike Kobe 6 Protro', 349000, null, 'low', '{}',
   'https://niketown.mn/products/51218/815654',
   'Хөнгөн, хурдан хөдөлгөөнд зориулсан Kobe 6.', 'Lightweight Kobe 6 built for quick cuts.'),
  ('kobe-8', 'kobe-8-protro-mambacurial-suwon', 'Nike Kobe 8 Protro "Mambacurial Suwon"', 329000, null, 'low', '{blue}',
   'https://niketown.mn/products/51273/963515',
   'Хөнгөн дээд хэсэгтэй Kobe 8.', 'Kobe 8 with a light, breathable upper.'),
  ('kobe-9', 'kobe-9-elite-low-em-protro-game-royal', 'Nike Kobe 9 Elite Low EM Protro "Game Royal"', 359000, null, 'low', '{blue,white}',
   'https://niketown.mn/products/51218/734141',
   'Цэнхэр өнгийн Kobe 9 Elite Low.', 'Royal blue Kobe 9 Elite Low.'),
  ('kobe-9', 'kobe-9-elite-low-protro-moonwalker', 'Nike Kobe 9 Elite Low Protro "Moonwalker"', 369000, null, 'low', '{grey,white}',
   'https://niketown.mn/products/51218/736470',
   'Сарны өнгөөс санаа авсан Kobe 9 Elite Low.', 'Moon-inspired Kobe 9 Elite Low.'),
  ('kobe-11', 'kobe-11-elite-protro-black-metallic-gold', 'Nike Kobe 11 Elite Protro "Black and Metallic Gold"', 389000, null, 'high', '{black,yellow}',
   'https://niketown.mn/products/51218/858592',
   'Хар, алтлаг өнгийн Kobe 11 Elite.', 'Kobe 11 Elite in black and metallic gold.'),
  ('kobe-af1', 'kobe-x-air-force-1-court-purple', 'Kobe Bryant x Nike Air Force 1 "Court Purple"', 239000, null, 'mid', '{purple,white}',
   'https://niketown.mn/products/51218/734125',
   'Kobe Bryant-д зориулсан нил ягаан Air Force 1.', 'Court Purple Air Force 1 honouring Kobe Bryant.')
) as p (category_slug, slug, name, price_mnt, compare_at_mnt, height, colors, source_url, description_mn, description_en)
join public.categories c on c.slug = p.category_slug;

-- EU sizes 40–45 with small fictional stock; one size sold out to demo the empty state.
insert into public.product_variants (product_id, sku, size_eu, stock)
select p.id, upper(p.slug) || '-' || s.size_eu, s.size_eu,
       case when s.size_eu = 45 then 0 else 1 + (p.id + (s.size_eu * 2)::int) % 5 end
from public.products p
cross join (values (40.0), (40.5), (41.0), (42.0), (42.5), (43.0), (44.0), (45.0)) as s (size_eu);

-- Demo performance ratings (1–10). Illustrative values for the demo, NOT taken from real reviews;
-- source_label = 'demo' is shown in the UI. Replace with cited reviewer data when available.
insert into public.product_ratings (product_id, traction, cushion, support, aesthetics, technology, best_for_mn, best_for_en)
select p.id, r.traction, r.cushion, r.support, r.aesthetics, r.technology, r.best_for_mn, r.best_for_en
from (values
  ('kobe-3-low-protro-grinch', 8, 7, 7, 10, 7, 'Хурдан хамгаалагч, онцгой өнгө хүсэгчдэд', 'Quick guards who want a statement colorway'),
  ('kobe-3-low-protro-orca', 8, 7, 7, 8, 7, 'Өдөр бүр тоглох, хар цагаан хослол дуртай', 'Everyday hoopers who like a clean black/white look'),
  ('kobe-3-low-protro-platinum-grey', 8, 7, 7, 7, 7, 'Талбай болон гудамжинд хоёуланд нь', 'Splitting time between court and street'),
  ('kobe-3-low-protro-fc-barcelona', 8, 7, 7, 9, 7, 'Хөлбөмбөг ба сагсан бөмбөг хоёуланд дуртай', 'Fans of both football and basketball'),
  ('kobe-6-protro', 9, 8, 8, 9, 8, 'Бүх байрлалд, хурдан эргэлт хийдэг тоглогчид', 'All positions, players who cut hard'),
  ('kobe-8-protro-mambacurial-suwon', 9, 7, 6, 8, 8, 'Хөнгөн гутал хүсдэг хурдан тоглогчид', 'Fast players who want the lightest feel'),
  ('kobe-9-elite-low-em-protro-game-royal', 8, 8, 8, 8, 8, 'Тогтвортой, тэнцвэртэй гутал хүсэгчид', 'Players who want a balanced, stable shoe'),
  ('kobe-9-elite-low-protro-moonwalker', 8, 8, 8, 9, 8, 'Цуглуулагч ба тоглогч аль алинд', 'Collectors who still want to play'),
  ('kobe-11-elite-protro-black-metallic-gold', 8, 9, 9, 9, 9, 'Шагай хамгаалалт, зөөлөн суурь хүсэгчид', 'Players who want ankle support and soft cushioning'),
  ('kobe-x-air-force-1-court-purple', 6, 6, 7, 9, 5, 'Өдөр тутмын өмсгөл, Lakers-ийн шүтэн бишрэгчид', 'Everyday wear and Lakers fans')
) as r (slug, traction, cushion, support, aesthetics, technology, best_for_mn, best_for_en)
join public.products p on p.slug = r.slug;

-- Review video credited to its creator (embedded from YouTube, not copied).
update public.products set
  review_video_url = 'https://www.youtube.com/watch?v=0UOEzxiw1DY',
  review_video_title = 'Nike Kobe 3 Protro Orca Review: Worth $230? | Real Hoop Test',
  review_video_channel = 'Marlon Quarles (@Quarleskicks)'
where slug = 'kobe-3-low-protro-orca';
