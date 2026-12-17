ALTER TABLE public.profiles
  ADD COLUMN experience_level text NOT NULL DEFAULT 'advanced';

ALTER TABLE public.profiles
  ADD CONSTRAINT profiles_experience_level_check
  CHECK (experience_level IN ('beginner', 'intermediate', 'advanced'));

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
declare
  new_code text;
begin
  loop
    new_code := public.gen_friend_code();
    exit when not exists (select 1 from public.profiles where friend_code = new_code);
  end loop;

  insert into public.profiles (id, email, name, birthdate, job, yearly_goal, gender, friend_code, experience_level)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'name', split_part(coalesce(new.email,''), '@', 1)),
    nullif(new.raw_user_meta_data->>'birthdate','')::date,
    nullif(new.raw_user_meta_data->>'job',''),
    nullif(new.raw_user_meta_data->>'yearly_goal','')::numeric,
    coalesce(new.raw_user_meta_data->>'gender','other'),
    new_code,
    case
      when new.raw_user_meta_data->>'experience_level' in ('beginner', 'intermediate', 'advanced')
        then new.raw_user_meta_data->>'experience_level'
      else 'advanced'
    end
  )
  on conflict (id) do nothing;

  insert into public.categories (user_id, name, color, kind, icon) values
    (new.id, 'Aluguel/Moradia', '#540BD3', 'expense', 'home'),
    (new.id, 'Conta de luz',    '#FFCC00', 'expense', 'power'),
    (new.id, 'Conta de água',   '#22C3CC', 'expense', 'water'),
    (new.id, 'Internet',        '#006F77', 'expense', 'internet'),
    (new.id, 'Alimentação',     '#FF6B1A', 'expense', 'food'),
    (new.id, 'Lazer',           '#B388FF', 'expense', 'leisure'),
    (new.id, 'Tecnologia',      '#2BD9A1', 'expense', 'laptop'),
    (new.id, 'Estudo',          '#FFD700', 'expense', 'study'),
    (new.id, 'Transporte',      '#820432', 'expense', 'car'),
    (new.id, 'Animais',         '#FF8FA3', 'expense', 'dog'),
    (new.id, 'Saúde',           '#FF4D6D', 'expense', 'doctor'),
    (new.id, 'Assinaturas',     '#E50914', 'expense', 'tv'),
    (new.id, 'Salário',         '#2BD9A1', 'income',  'cash'),
    (new.id, 'Renda extra',     '#22C3CC', 'income',  'money');
  return new;
end;
$function$;