-- =====================================================
-- בול פגיעה - יאיר טפר
-- מסד הנתונים של המשחק (ב-Supabase)
-- =====================================================
--
-- איך משתמשים בקובץ הזה?
--   ב-Supabase נכנסים ל-SQL Editor, מדביקים את כל הקובץ ולוחצים Run. פעם אחת בלבד.
--
-- מה זה Supabase?
--   שירות חינמי שמחזיק בשבילנו מסד נתונים (PostgreSQL) באינטרנט.
--   האתר שלנו מדבר איתו ישירות, בלי שצריך להפעיל שרת משלנו.
--
-- שלוש טבלאות (כמו טבלאות באקסל):
--   users    - המשתמשים: שם משתמש וסיסמה מוצפנת
--   sessions - "כרטיסי כניסה": קוד אקראי שמשתמש מקבל כשהוא מתחבר
--   games    - כל משחק שנגמר: של מי, סוג המשחק, הצירוף, הניחושים, האם ניצח, ומתי
--
-- חשוב: האתר לא יכול לקרוא או לשנות את הטבלאות ישירות!
--   הוא יכול רק להפעיל את הפונקציות שבסוף הקובץ (register, login, save_game...).
--   כל פונקציה בודקת את הדברים שצריך לבדוק, ורק אז ניגשת לטבלאות.
--   ככה אף אחד לא יכול לראות סיסמאות של אחרים או לשנות משחקים של מישהו אחר.


-- =====================================================
-- הטבלאות
-- =====================================================

-- טבלת המשתמשים.
-- primary key = אסור ששני משתמשים יהיו עם אותו שם.
-- not null = חובה שיהיה ערך.
create table if not exists users (
    username text primary key,
    password text not null              -- הסיסמה המוצפנת (לא הסיסמה עצמה!)
);

-- טבלת כרטיסי הכניסה.
-- references users = שם המשתמש חייב להיות של משתמש שקיים בטבלת users.
create table if not exists sessions (
    token text primary key,
    username text not null references users,
    created_at timestamptz default now()  -- default now() = אם לא נותנים ערך, נכנס הזמן של עכשיו
);

-- טבלת המשחקים.
-- id = מספר המשחק. "generated always as identity" = מסד הנתונים נותן לבד מספר חדש לכל משחק.
-- jsonb = עמודה ששומרת מערכים (רשימות), למשל [3, 6, 1, 5].
create table if not exists games (
    id bigint generated always as identity primary key,
    username text not null references users,
    mode text not null,                   -- סוג המשחק: regular / computer / paper / network
    secret jsonb,                         -- הצירוף הסודי (מערך), או null אם לא ידוע
    guesses jsonb not null,               -- כל הניחושים והמשובים (מערך)
    won boolean not null,                 -- true = המשתמש ניצח
    played_at timestamptz default now()   -- מתי המשחק נגמר
);

-- "Row Level Security" = שמירה על הטבלאות.
-- מפעילים אותה בלי לתת שום הרשאה, ולכן מבחוץ אי אפשר לקרוא או לכתוב בטבלאות ישירות -
-- רק דרך הפונקציות שלמטה.
alter table users enable row level security;
alter table sessions enable row level security;
alter table games enable row level security;


-- =====================================================
-- הפונקציות שהאתר מפעיל
-- =====================================================
--
-- איך קוראים פונקציה?
--   create or replace function שם(פרמטרים) returns מה_היא_מחזירה
--   ובין $$ ל-$$ - הקוד של הפונקציה.
--
-- "security definer" = הפונקציה רצה עם ההרשאות של מי שיצר אותה (אנחנו), ולכן היא כן יכולה
--   לגשת לטבלאות - בזמן שהאתר עצמו לא יכול.
--
-- הצפנת הסיסמה: crypt(הסיסמה, gen_salt('bf')) מצפינה את הסיסמה עם "מלח" אקראי.
--   כדי לבדוק סיסמה: crypt(הסיסמה_שהוקלדה, הסיסמה_השמורה) מחזירה את אותה תוצאה רק אם הסיסמה נכונה.
--   הפונקציות האלה מגיעות מתוסף בשם pgcrypto, שכבר מותקן ב-Supabase.

create extension if not exists pgcrypto with schema extensions;


-- ----- יצירת חשבון חדש -----
-- מחזירה טקסט: 'ok' אם החשבון נוצר, 'short' אם השם או הסיסמה קצרים מדי, 'taken' אם השם תפוס.
create or replace function register(new_username text, new_password text)
returns text
language plpgsql
security definer
set search_path = public, extensions
as $$
begin
    -- שם משתמש: לפחות 2 תווים. סיסמה: לפחות 4 תווים.
    if length(trim(new_username)) < 2 or length(new_password) < 4 then
        return 'short';
    end if;

    -- האם כבר יש משתמש עם השם הזה?
    if exists (select 1 from users where username = trim(new_username)) then
        return 'taken';
    end if;

    -- שומרים את המשתמש עם הסיסמה המוצפנת
    insert into users (username, password)
    values (trim(new_username), crypt(new_password, gen_salt('bf')));

    return 'ok';
end;
$$;


-- ----- התחברות -----
-- אם שם המשתמש והסיסמה נכונים - יוצרת כרטיס כניסה (token) ומחזירה אותו.
-- אחרת מחזירה null (כלום).
create or replace function login(the_username text, the_password text)
returns text
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
    new_token text;
begin
    -- בודקים: יש משתמש כזה, וההצפנה של הסיסמה שהוקלדה יוצאת כמו הסיסמה השמורה?
    if exists (select 1 from users
               where username = trim(the_username)
               and password = crypt(the_password, password)) then
        -- כרטיס כניסה: 48 תווים אקראיים שאי אפשר לנחש
        new_token := encode(gen_random_bytes(24), 'hex');
        insert into sessions (token, username) values (new_token, trim(the_username));
        return new_token;
    end if;

    return null;
end;
$$;


-- ----- למי שייך כרטיס הכניסה? -----
-- מחזירה את שם המשתמש, או null אם הכרטיס לא קיים. (כשפותחים את האתר שוב - כדי להישאר מחוברים)
create or replace function check_token(user_token text)
returns text
language sql
security definer
set search_path = public
as $$
    select username from sessions where token = user_token;
$$;


-- ----- התנתקות -----
-- מוחקת את כרטיס הכניסה, ואחרי זה הוא כבר לא עובד.
create or replace function logout(user_token text)
returns void
language sql
security definer
set search_path = public
as $$
    delete from sessions where token = user_token;
$$;


-- ----- שמירת משחק -----
-- שומרת משחק שנגמר אצל המשתמש שהכרטיס שלו נשלח.
-- אם הכרטיס לא קיים - לא נשמר כלום (ה-select לא מוצא שורה).
create or replace function save_game(user_token text, game_mode text, game_secret jsonb,
                                     game_guesses jsonb, game_won boolean)
returns void
language sql
security definer
set search_path = public
as $$
    insert into games (username, mode, secret, guesses, won)
    select username, game_mode, game_secret, game_guesses, game_won
    from sessions where token = user_token;
$$;


-- ----- כל המשחקים של המשתמש -----
-- מחזירה את המשחקים של בעל הכרטיס בלבד, מהחדש לישן (order by id desc).
-- join = מחברים את טבלת המשחקים לטבלת הכרטיסים לפי שם המשתמש.
create or replace function get_games(user_token text)
returns setof games
language sql
security definer
set search_path = public
as $$
    select games.* from games
    join sessions on sessions.username = games.username
    where sessions.token = user_token
    order by games.id desc;
$$;


-- ----- מי מורשה להפעיל את הפונקציות -----
-- anon = כל מי שנכנס לאתר. מותר לו להפעיל את הפונקציות (אבל לא לגעת בטבלאות).
grant execute on function register(text, text) to anon;
grant execute on function login(text, text) to anon;
grant execute on function check_token(text) to anon;
grant execute on function logout(text) to anon;
grant execute on function save_game(text, text, jsonb, jsonb, boolean) to anon;
grant execute on function get_games(text) to anon;
