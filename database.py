# =====================================================
# בול פגיעה - יאיר טפר
# מסד הנתונים: משתמשים, התחברות ומשחקים שמורים
# =====================================================
#
# מה זה מסד נתונים?
#   מקום שבו השרת שומר מידע לתמיד - גם אחרי שהשרת נכבה ונדלק מחדש.
#   המידע שמור בטבלאות, כמו בגיליון אלקטרוני: לכל טבלה יש עמודות, וכל פריט הוא שורה.
#
# איזה מסד נתונים?
#   PostgreSQL של Render. הכתובת שלו (כולל הסיסמה שלו) נמצאת במשתנה סביבה בשם DATABASE_URL.
#   משתנה סביבה = הגדרה שנשמרת מחוץ לקוד. ככה הסיסמה של מסד הנתונים לא כתובה בקוד
#   ולא מגיעה ל-GitHub. ב-Render מגדירים אותו באתר של Render.
#
# איך מדברים עם מסד הנתונים?
#   בשפה שנקראת SQL. ארבע פקודות מספיקות לנו:
#     CREATE TABLE - יוצרת טבלה
#     INSERT       - מוסיפה שורה לטבלה
#     SELECT       - קוראת שורות מהטבלה
#     DELETE       - מוחקת שורות מהטבלה
#
# הטבלאות שלנו:
#   users    - המשתמשים: שם משתמש, וסיסמה מוצפנת (את הסיסמה עצמה לא שומרים!)
#   sessions - "כרטיסי כניסה" (token): אחרי התחברות מוצלחת המשתמש מקבל קוד אקראי,
#              ושולח אותו בכל בקשה במקום לשלוח שוב את הסיסמה
#   games    - כל משחק שנגמר: של מי, איזה סוג, נגד מי, הצירוף, מי ניצח, מתי, וכל הניחושים
#
# כל פונקציה בקובץ עושה את אותם 4 צעדים:
#   1. מתחברים למסד הנתונים
#   2. שולחים פקודת SQL
#   3. אם צריך - קוראים את התשובה
#   4. שומרים (commit) וסוגרים את החיבור

import os            # כדי לקרוא את משתנה הסביבה DATABASE_URL
import json          # כדי לשמור רשימות (כמו הניחושים) כטקסט
import hashlib       # להצפנת סיסמאות
import secrets       # ליצירת קודים אקראיים שאי אפשר לנחש
import psycopg       # הספרייה שמדברת עם מסד נתונים מסוג PostgreSQL
from datetime import datetime, timezone

# הכתובת של מסד הנתונים (מגיעה ממשתנה הסביבה)
DATABASE_URL = os.environ.get("DATABASE_URL", "")


def connect():
    """פותחת חיבור חדש למסד הנתונים ומחזירה אותו"""
    return psycopg.connect(DATABASE_URL)


def now_text():
    """מחזירה את התאריך והשעה של עכשיו כטקסט (בשעון עולמי UTC).
    הדפדפן יציג אותם בשעון של המדינה של המשתמש."""
    return datetime.now(timezone.utc).isoformat()


# =====================================================
# יצירת הטבלאות
# =====================================================

def create_tables():
    """יוצרת את שלוש הטבלאות. נקראת פעם אחת כשהשרת עולה.
    IF NOT EXISTS = רק אם הטבלה עוד לא קיימת (כדי לא למחוק מידע שכבר שמור).

    סוגי העמודות:
      SERIAL PRIMARY KEY = מספר מזהה שמסד הנתונים נותן לבד לכל שורה (1, 2, 3...)
      TEXT               = טקסט
      INTEGER            = מספר שלם
      UNIQUE             = אסור ששתי שורות יהיו עם אותו ערך (אין שני משתמשים עם אותו שם)
      NOT NULL           = חובה שיהיה ערך"""
    connection = connect()
    cursor = connection.cursor()

    cursor.execute("""
        CREATE TABLE IF NOT EXISTS users (
            id SERIAL PRIMARY KEY,
            username TEXT UNIQUE NOT NULL,
            password_hash TEXT NOT NULL,
            salt TEXT NOT NULL,
            created_at TEXT NOT NULL
        )""")

    cursor.execute("""
        CREATE TABLE IF NOT EXISTS sessions (
            token TEXT PRIMARY KEY,
            user_id INTEGER NOT NULL,
            created_at TEXT NOT NULL
        )""")

    # בעמודה moves שמורים כל הניחושים והמשובים, ובעמודה secret הצירוף.
    # אלה רשימות, ולכן שומרים אותן כטקסט בפורמט JSON.
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS games (
            id SERIAL PRIMARY KEY,
            user_id INTEGER NOT NULL,
            mode TEXT NOT NULL,
            opponent TEXT NOT NULL,
            spots INTEGER NOT NULL,
            colors INTEGER NOT NULL,
            secret TEXT NOT NULL,
            winner TEXT NOT NULL,
            moves TEXT NOT NULL,
            played_at TEXT NOT NULL
        )""")

    connection.commit()     # commit = "שמור". בלי זה השינויים לא נשמרים
    connection.close()


# =====================================================
# סיסמאות
# =====================================================

def hash_password(password, salt):
    """מצפינה סיסמה, ומחזירה את התוצאה כטקסט.

    למה לא לשמור את הסיסמה עצמה? כי אם מישהו יראה את מסד הנתונים, הוא יראה את כל הסיסמאות.
    ההצפנה עובדת רק בכיוון אחד: מהסיסמה מקבלים את התוצאה, אבל מהתוצאה אי אפשר לחזור לסיסמה.
    כדי לבדוק סיסמה בהתחברות - מצפינים את מה שהמשתמש הקליד ובודקים אם יוצאת אותה תוצאה.

    salt ("מלח") = טקסט אקראי שונה לכל משתמש. בזכותו לשני משתמשים עם אותה סיסמה יש תוצאה שונה.
    pbkdf2_hmac מצפינה 100,000 פעמים ברצף - כדי שלנחש סיסמאות יהיה איטי מאוד."""
    result = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt.encode("utf-8"), 100000)
    return result.hex()


# =====================================================
# משתמשים והתחברות
# =====================================================

def find_user(username):
    """מחפשת משתמש לפי השם שלו.
    מחזירה שורה (id, password_hash, salt), או None אם אין משתמש כזה.

    שימו לב ל-%s: במקום להכניס את שם המשתמש לתוך הפקודה, שולחים אותו בנפרד.
    ככה משתמש לא יכול "להשתיל" פקודת SQL בתוך השם שלו (התקפה שנקראת SQL Injection)."""
    connection = connect()
    cursor = connection.cursor()
    cursor.execute("SELECT id, password_hash, salt FROM users WHERE username = %s", (username,))
    row = cursor.fetchone()          # fetchone = קח את השורה הראשונה מהתשובה (או None)
    connection.close()
    return row


def add_user(username, password):
    """מוסיפה משתמש חדש. שומרים את הסיסמה רק אחרי הצפנה."""
    salt = secrets.token_hex(16)                 # 32 תווים אקראיים
    password_hash = hash_password(password, salt)

    connection = connect()
    cursor = connection.cursor()
    cursor.execute(
        "INSERT INTO users (username, password_hash, salt, created_at) VALUES (%s, %s, %s, %s)",
        (username, password_hash, salt, now_text()))
    connection.commit()
    connection.close()


def create_session(user_id):
    """יוצרת "כרטיס כניסה" (token) חדש למשתמש, שומרת אותו, ומחזירה אותו"""
    token = secrets.token_hex(24)                # 48 תווים אקראיים - אי אפשר לנחש

    connection = connect()
    cursor = connection.cursor()
    cursor.execute("INSERT INTO sessions (token, user_id, created_at) VALUES (%s, %s, %s)",
                   (token, user_id, now_text()))
    connection.commit()
    connection.close()
    return token


def login_or_register(username, password):
    """התחברות. אם שם המשתמש עוד לא קיים - קודם יוצרים אותו ("הפעם הראשונה").
    מחזירה שני ערכים:
      token  - כרטיס הכניסה (או None אם הסיסמה שגויה)
      is_new - True אם המשתמש נוצר עכשיו"""
    is_new = False
    user = find_user(username)

    # אין משתמש עם השם הזה - יוצרים אותו
    if user is None:
        add_user(username, password)
        user = find_user(username)
        is_new = True

    # user[0] = המספר המזהה, user[1] = הסיסמה המוצפנת השמורה, user[2] = המלח
    user_id = user[0]
    saved_hash = user[1]
    salt = user[2]

    # מצפינים את הסיסמה שהוקלדה עם אותו מלח, ובודקים אם יוצאת אותה תוצאה
    if hash_password(password, salt) != saved_hash:
        return None, False

    token = create_session(user_id)
    return token, is_new


def get_user(token):
    """בודקת למי שייך כרטיס הכניסה (token).
    מחזירה שורה (user_id, username), או None אם הכרטיס לא קיים.

    JOIN מחבר שתי טבלאות: לוקחים את השורה מ-sessions, ולידה את המשתמש שלה מ-users."""
    if token == "":
        return None

    connection = connect()
    cursor = connection.cursor()
    cursor.execute("""
        SELECT users.id, users.username
        FROM sessions JOIN users ON users.id = sessions.user_id
        WHERE sessions.token = %s""", (token,))
    row = cursor.fetchone()
    connection.close()
    return row


def logout(token):
    """התנתקות: מוחקים את כרטיס הכניסה, ואחרי זה הוא כבר לא עובד"""
    connection = connect()
    cursor = connection.cursor()
    cursor.execute("DELETE FROM sessions WHERE token = %s", (token,))
    connection.commit()
    connection.close()


# =====================================================
# משחקים
# =====================================================

def save_game(user_id, mode, opponent, spots, colors, secret, winner, moves):
    """שומרת משחק אחד שנגמר.
      user_id  = של מי המשחק
      mode     = סוג המשחק: "regular" / "computer" / "paper" / "network"
      opponent = נגד מי: "המחשב", "שחקן אחר", או שם של משתמש
      secret   = הצירוף (רשימת מספרים), או None אם לא ידוע
      winner   = השם של מי שניצח
      moves    = רשימה של כל הניחושים והמשובים
    json.dumps הופכת רשימה לטקסט, כדי שאפשר יהיה לשמור אותה בעמודה מסוג TEXT."""
    connection = connect()
    cursor = connection.cursor()
    cursor.execute("""
        INSERT INTO games (user_id, mode, opponent, spots, colors, secret, winner, moves, played_at)
        VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s)""",
        (user_id, mode, opponent, spots, colors, json.dumps(secret), winner, json.dumps(moves), now_text()))
    connection.commit()
    connection.close()


def get_games(user_id):
    """מחזירה את כל המשחקים של משתמש, מהחדש לישן (ORDER BY id DESC).
    כל משחק מוחזר כמילון (dict), כדי שקל יהיה לשלוח אותו לדפדפן."""
    connection = connect()
    cursor = connection.cursor()
    cursor.execute("""
        SELECT id, mode, opponent, spots, colors, secret, winner, moves, played_at
        FROM games WHERE user_id = %s ORDER BY id DESC""", (user_id,))
    rows = cursor.fetchall()         # fetchall = קח את כל השורות מהתשובה
    connection.close()

    games = []
    for row in rows:
        game = {
            "id": row[0],
            "mode": row[1],
            "opponent": row[2],
            "spots": row[3],
            "colors": row[4],
            "secret": json.loads(row[5]),    # json.loads הופכת את הטקסט בחזרה לרשימה
            "winner": row[6],
            "rows": json.loads(row[7]),
            "played_at": row[8],
        }
        games.append(game)
    return games
