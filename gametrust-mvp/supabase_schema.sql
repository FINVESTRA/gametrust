-- GameTrust Supabase schema

-- Profiles linked to Supabase Auth users
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  name text not null,
  email text not null,
  phone text,
  role text not null default 'user' check (role in ('user', 'admin')),
  created_at timestamptz not null default now()
);

create unique index if not exists profiles_email_key on public.profiles(email);
create unique index if not exists profiles_phone_key on public.profiles(phone) where phone is not null;

-- Items catalog
create table if not exists public.items (
  id bigserial primary key,
  title text not null,
  game text not null,
  description text,
  price integer not null check (price >= 0),
  stock integer not null default 1 check (stock >= 0),
  status text not null default 'active' check (status in ('active', 'inactive')),
  category text,
  badge text,
  created_at timestamptz not null default now()
);

create index if not exists items_game_idx on public.items(game);
create index if not exists items_status_idx on public.items(status);

-- Buy orders
create table if not exists public.buy_orders (
  id bigserial primary key,
  user_id uuid not null references public.profiles(id) on delete cascade,
  item_id bigint not null references public.items(id) on delete restrict,
  quantity integer not null default 1 check (quantity > 0),
  total_price integer not null check (total_price >= 0),
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected', 'completed')),
  created_at timestamptz not null default now()
);

create index if not exists buy_orders_user_idx on public.buy_orders(user_id);
create index if not exists buy_orders_item_idx on public.buy_orders(item_id);

-- Sell requests
create table if not exists public.sell_requests (
  id bigserial primary key,
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  game text not null,
  description text,
  asking_price integer not null check (asking_price >= 0),
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  created_at timestamptz not null default now()
);

create index if not exists sell_requests_user_idx on public.sell_requests(user_id);

-- Ratings (optional feature)
create table if not exists public.ratings (
  id bigserial primary key,
  item_id bigint not null references public.items(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  rating integer not null check (rating between 1 and 5),
  comment text,
  created_at timestamptz not null default now(),
  unique (item_id, user_id)
);

create index if not exists ratings_item_idx on public.ratings(item_id);
create index if not exists ratings_user_idx on public.ratings(user_id);

-- Helper: admin check
create or replace function public.is_admin(uid uuid)
returns boolean
language sql
stable
as $$
  select exists(
    select 1 from public.profiles p where p.id = uid and p.role = 'admin'
  );
$$;

-- Auto-create profile on signup
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, name, email)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'name', split_part(new.email, '@', 1)),
    new.email
  )
  on conflict (id) do update set email = excluded.email;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- RLS
alter table public.profiles enable row level security;
alter table public.items enable row level security;
alter table public.buy_orders enable row level security;
alter table public.sell_requests enable row level security;
alter table public.ratings enable row level security;

-- Profiles: user can read/update own, admin can read/update all
create policy "profiles_read_own_or_admin"
  on public.profiles for select
  using (auth.uid() = id or public.is_admin(auth.uid()));

create policy "profiles_update_own_or_admin"
  on public.profiles for update
  using (auth.uid() = id or public.is_admin(auth.uid()))
  with check (auth.uid() = id or public.is_admin(auth.uid()));

-- Items: public read active, admin full write
create policy "items_read_active_or_admin"
  on public.items for select
  using (status = 'active' or public.is_admin(auth.uid()));

create policy "items_admin_insert"
  on public.items for insert
  with check (public.is_admin(auth.uid()));

create policy "items_admin_update"
  on public.items for update
  using (public.is_admin(auth.uid()))
  with check (public.is_admin(auth.uid()));

create policy "items_admin_delete"
  on public.items for delete
  using (public.is_admin(auth.uid()));

-- Buy orders: owner can insert/read, admin can read/update
create policy "buy_orders_insert_self"
  on public.buy_orders for insert
  with check (auth.uid() = user_id);

create policy "buy_orders_read_self_or_admin"
  on public.buy_orders for select
  using (auth.uid() = user_id or public.is_admin(auth.uid()));

create policy "buy_orders_update_admin"
  on public.buy_orders for update
  using (public.is_admin(auth.uid()))
  with check (public.is_admin(auth.uid()));

-- Sell requests: owner can insert/read, admin can read/update
create policy "sell_requests_insert_self"
  on public.sell_requests for insert
  with check (auth.uid() = user_id);

create policy "sell_requests_read_self_or_admin"
  on public.sell_requests for select
  using (auth.uid() = user_id or public.is_admin(auth.uid()));

create policy "sell_requests_update_admin"
  on public.sell_requests for update
  using (public.is_admin(auth.uid()))
  with check (public.is_admin(auth.uid()));

-- Ratings: owner can insert/read, admin can read
create policy "ratings_insert_self"
  on public.ratings for insert
  with check (auth.uid() = user_id);

create policy "ratings_read_self_or_admin"
  on public.ratings for select
  using (auth.uid() = user_id or public.is_admin(auth.uid()));

-- Optional seed data (run once)
-- insert into public.items (title, game, description, price, stock, category, badge)
-- values
-- ('1k Diamond', 'Lagend of Ymir', 'Top up diamond resmi Lagend of Ymir, aman dan cepat.', 165000, 40, 'Koin Game', 'Official');
