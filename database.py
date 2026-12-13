# =====================================================
# בול פגיעה - יאיר טפר
# מסד הנתונים: משתמשים, התחברות ומשחקים שמורים
# =====================================================
#
# הקובץ הזה מטפל בכל מה שקשור למסד הנתונים. השרת (server.py) משתמש בפונקציות שלו.
#
# שני סוגי מסד נתונים:
# - כשהשרת רץ ב-Render, יש משתנה סביבה בשם DATABASE_URL עם הכתובת של מסד הנתונים
#   של Render (PostgreSQL). אז משתמשים בו.
# - כשמריצים את השרת במחשב שלנו בלי DATABASE_URL, משתמשים בקובץ מקומי בשם bulls.db
#   (מסד נתונים מסוג SQLite), כדי שאפשר יהיה לבדוק את הכל גם בבית.
# שני הסוגים עובדים עם אותן פקודות SQL, ולכן שאר הקוד לא צריך לדעת באיזה מהם משתמשים.
#
# שלוש טבלאות:
#   users    - המשתמשים: שם משתמש, וסיסמה מוצפנת (לא שומרים את הסיסמה עצמה!)
#   sessions - "כרטיסי כניסה": אחרי התחברות מוצלחת המשתמש מקבל קוד (token),
#              ואיתו הוא מוכיח לשרת מי הוא בכל בקשה, בלי לשלוח שוב את הסיסמה
#   games    - כל המשחקים שנגמרו: מי שיחק, נגד מי, הצירוף, מי ניצח, מתי, וכל הניחושים (בעמודה moves)

import os            # כדי לקרוא את משתנה הסביבה DATABASE_URL
import json          # כדי לשמור רשימות (כמו הניחושים) כטקסט במסד הנתונים
import hashlib       # להצפנת סיסמאות
import secrets       # ליצירת קודים אקראיים בטוחים (מלח לסיסמה, token)
import sqlite3       # מסד הנתונים המקומי (מגיע עם פייתון)
from datetime import datetime, timezone

DATABASE_URL = os.environ.get("DATABASE_URL", "")
USE_POSTGRES = DATABASE_URL != ""      # True = מסד הנתונים של Render


def connect():
    """פותחת חיבור למסד הנתונים (של Render, או לקובץ המקומי)"""
    if USE_POSTGRES:
        import psycopg                 # הספרייה שמתחברת ל-PostgreSQL
        return psycopg.connect(DATABASE_URL)
    return sqlite3.connect("bulls.db")


def run(sql, params=(), fetch=""):
    """מריצה פקודת SQL אחת.
    params = הערכים שנכנסים במקום סימני השאלה (?) בפקודה.
    fetch = "one" כדי לקבל שורה אחת, "all" כדי לקבל את כל השורות, או "" כדי לא לקבל כלום.

    חשוב: הערכים נשלחים בנפרד מהפקודה (ולא מחוברים אליה כטקסט),
    וכך משתמש לא יכול "להשתיל" פקודת SQL בתוך שם משתמש או סיסמה (SQL Injection)."""
    if USE_POSTGRES:
        sql = sql.replace("?", "%s")   # ב-PostgreSQL מסמנים ערך ב-%s ולא ב-?
    connection = connect()
    try:
        cursor = connection.cursor()
        cursor.execute(sql, params)
        result = None
        if fetch == "one":
            result = cursor.fetchone()
        elif fetch == "all":
            result = cursor.fetchall()
        connection.commit()            # שומרים את השינויים
        return result
    finally:
        connection.close()


def now_text():
    """מחזירה את התאריך והשעה עכשיו (בשעון עולמי UTC) כטקסט.
    הדפדפן יציג אותם בשעון המקומי של המשתמש."""
    return datetime.now(timezone.utc).isoformat()


def create_tables():
    """יוצרת את הטבלאות, אם הן עוד לא קיימות. נקראת פעם אחת כשהשרת עולה."""
    if USE_POSTGRES:
        id_column = "SERIAL PRIMARY KEY"                   # מספר רץ אוטומטי ב-PostgreSQL
    else:
        id_column = "INTEGER PRIMARY KEY AUTOINCREMENT"    # מספר רץ אוטומטי ב-SQLite

    run("""CREATE TABLE IF NOT EXISTS users (
               id """ + id_column + """,
               username TEXT UNIQUE NOT NULL,
               password_hash TEXT NOT NULL,
               salt TEXT NOT NULL,
               created_at TEXT NOT NULL)""")

    run("""CREATE TABLE IF NOT EXISTS sessions (
               token TEXT PRIMARY KEY,
               user_id INTEGER NOT NULL,
               created_at TEXT NOT NULL)""")

    run("""CREATE TABLE IF NOT EXISTS games (
               id """ + id_column + """,
               user_id INTEGER NOT NULL,
               mode TEXT NOT NULL,
               opponent TEXT NOT NULL,
               spots INTEGER NOT NULL,
               colors INTEGER NOT NULL,
               secret TEXT NOT NULL,
               winner TEXT NOT NULL,
               moves TEXT NOT NULL,
               played_at TEXT NOT NULL)""")


# ----- סיסמאות -----

def hash_password(password, salt):
    """מצפינה סיסמה. לא שומרים את הסיסמה עצמה במסד הנתונים - רק את התוצאה של ההצפנה.
    salt ("מלח") הוא טקסט אקראי שונה לכל משתמש, כדי ששתי סיסמאות זהות ייראו שונות.
    pbkdf2 מצפין 100,000 פעמים, כדי שיהיה מאוד איטי לנחש סיסמאות."""
    result = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt.encode("utf-8"), 100000)
    return result.hex()


# ----- משתמשים והתחברות -----

def login_or_register(username, password):
    """מתחברת עם שם משתמש וסיסמה.
    אם שם המשתמש עוד לא קיים - יוצרת משתמש חדש עם הסיסמה הזו (זו "הפעם הראשונה").
    מחזירה (token, is_new) אם הצליח, או (None, False) אם הסיסמה שגויה."""
    row = run("SELECT id, password_hash, salt FROM users WHERE username = ?", (username,), "one")

    if row is None:
        # משתמש חדש: יוצרים מלח אקראי, מצפינים את הסיסמה ושומרים
        salt = secrets.token_hex(16)
        run("INSERT INTO users (username, password_hash, salt, created_at) VALUES (?, ?, ?, ?)",
            (username, hash_password(password, salt), salt, now_text()))
        row = run("SELECT id, password_hash, salt FROM users WHERE username = ?", (username,), "one")
        is_new = True
    else:
        # משתמש קיים: מצפינים את הסיסמה שהוקלדה ובודקים אם יוצא אותו דבר
        user_id, saved_hash, salt = row
        if hash_password(password, salt) != saved_hash:
            return None, False
        is_new = False

    # יוצרים "כרטיס כניסה" (token) אקראי ושומרים אותו
    token = secrets.token_hex(24)
    run("INSERT INTO sessions (token, user_id, created_at) VALUES (?, ?, ?)", (token, row[0], now_text()))
    return token, is_new


def get_user(token):
    """מחזירה (user_id, username) של המשתמש שה-token שייך לו, או None אם ה-token לא קיים"""
    if not token:
        return None
    return run("""SELECT users.id, users.username FROM sessions
                  JOIN users ON users.id = sessions.user_id
                  WHERE sessions.token = ?""", (token,), "one")


def logout(token):
    """מוחקת את ה-token - אחרי זה הוא כבר לא עובד"""
    run("DELETE FROM sessions WHERE token = ?", (token,))


# ----- משחקים -----

def save_game(user_id, mode, opponent, spots, colors, secret, winner, rows):
    """שומרת משחק אחד שנגמר.
    mode     = סוג המשחק: "regular" / "computer" / "paper" / "network"
    opponent = נגד מי שיחקו: "המחשב", "שחקן אחר" או שם של משתמש
    secret   = הצירוף הסודי (רשימת מספרים), או None אם לא ידוע
    winner   = השם של מי שניצח (שם המשתמש, "המחשב" או "שחקן אחר")
    rows     = רשימת כל הניחושים והמשובים
    הרשימות נשמרות כטקסט JSON."""
    run("""INSERT INTO games (user_id, mode, opponent, spots, colors, secret, winner, moves, played_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)""",
        (user_id, mode, opponent, spots, colors, json.dumps(secret), winner, json.dumps(rows), now_text()))


def get_games(user_id):
    """מחזירה את כל המשחקים של משתמש, מהחדש לישן, כרשימה של מילונים"""
    result = run("""SELECT id, mode, opponent, spots, colors, secret, winner, moves, played_at
                    FROM games WHERE user_id = ? ORDER BY id DESC""", (user_id,), "all")
    games = []
    for row in result:
        games.append({
            "id": row[0], "mode": row[1], "opponent": row[2], "spots": row[3], "colors": row[4],
            "secret": json.loads(row[5]), "winner": row[6], "rows": json.loads(row[7]),
            "played_at": row[8],
        })
    return games
