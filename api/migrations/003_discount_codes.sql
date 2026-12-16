CREATE TABLE discount_code (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code          text NOT NULL UNIQUE CHECK (code = upper(code)),
  kind          text NOT NULL CHECK (kind IN ('percent','fixed')),
  value         integer NOT NULL CHECK (value > 0),
  min_subtotal  integer NOT NULL DEFAULT 0 CHECK (min_subtotal >= 0),
  max_uses      integer CHECK (max_uses IS NULL OR max_uses > 0),
  used_count    integer NOT NULL DEFAULT 0 CHECK (used_count >= 0),
  expires_at    timestamptz,
  active        boolean NOT NULL DEFAULT true,
  created_at    timestamptz NOT NULL DEFAULT now(),
  CHECK (kind <> 'percent' OR value <= 90)
);
ALTER TABLE customer_order ADD COLUMN discount_code text;
ALTER TABLE customer_order ADD COLUMN discount_naira integer NOT NULL DEFAULT 0 CHECK (discount_naira >= 0);
