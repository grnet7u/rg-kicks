-- Botxon returns qrText (what bank apps scan) and bank deeplinks ({ name, logo, link }).
-- The checkout function saves them; the payment window draws the QR from qr_text.
alter table public.payments
  add column qr_text text check (char_length(qr_text) <= 2000),
  add column bank_links jsonb not null default '[]'::jsonb check (jsonb_typeof(bank_links) = 'array');
