CREATE TABLE admin_user (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email         text NOT NULL UNIQUE,
  password_hash text NOT NULL,
  created_at    timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE category (
  id    text PRIMARY KEY,
  label text NOT NULL,
  sort  integer NOT NULL DEFAULT 0
);
INSERT INTO category (id, label, sort) VALUES
  ('bags', 'Bags', 1), ('clothing', 'Clothing', 2), ('shoes', 'Shoes', 3), ('accessories', 'Accessories', 4);

CREATE TABLE product (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug         text NOT NULL UNIQUE,
  name         text NOT NULL,
  blurb        text NOT NULL DEFAULT '',
  details      text[] NOT NULL DEFAULT '{}',
  category_id  text NOT NULL REFERENCES category(id),
  price_naira  integer NOT NULL CHECK (price_naira >= 0),
  images       text[] NOT NULL DEFAULT '{}',
  is_new       boolean NOT NULL DEFAULT false,
  active       boolean NOT NULL DEFAULT true,
  created_at   timestamptz NOT NULL DEFAULT now(),
  updated_at   timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX product_category_idx ON product (category_id) WHERE active;

CREATE TABLE variant (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id  uuid NOT NULL REFERENCES product(id) ON DELETE CASCADE,
  size        text NOT NULL,
  color       text NOT NULL,
  stock       integer NOT NULL DEFAULT 0 CHECK (stock >= 0),
  UNIQUE (product_id, size, color)
);

CREATE TABLE delivery_zone (
  state      text PRIMARY KEY,
  fee_naira  integer NOT NULL CHECK (fee_naira >= 0)
);

CREATE TABLE customer_order (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code            text NOT NULL UNIQUE,
  status          text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','paid','packed','shipped','delivered','cancelled')),
  name            text NOT NULL,
  email           text NOT NULL,
  phone           text NOT NULL,
  address         text NOT NULL,
  city            text NOT NULL,
  state           text NOT NULL,
  note            text NOT NULL DEFAULT '',
  subtotal_naira  integer NOT NULL,
  delivery_naira  integer NOT NULL,
  total_naira     integer NOT NULL,
  stock_taken     boolean NOT NULL DEFAULT false,
  created_at      timestamptz NOT NULL DEFAULT now(),
  paid_at         timestamptz
);
CREATE INDEX customer_order_status_idx ON customer_order (status, created_at DESC);

CREATE TABLE order_item (
  id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id         uuid NOT NULL REFERENCES customer_order(id) ON DELETE CASCADE,
  product_id       uuid REFERENCES product(id) ON DELETE SET NULL,
  variant_id       uuid REFERENCES variant(id) ON DELETE SET NULL,
  name             text NOT NULL,
  size             text NOT NULL,
  color            text NOT NULL,
  unit_price_naira integer NOT NULL,
  qty              integer NOT NULL CHECK (qty >= 1)
);
CREATE INDEX order_item_order_idx ON order_item (order_id);
