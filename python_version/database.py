# =====================================================
# בול פגיעה - יאיר טפר
# מסד הנתונים של המשחק
# =====================================================
#
# מה זה מסד נתונים?
#   מקום ששומר מידע לתמיד - גם אחרי שסוגרים את המחשב.
#   המידע שמור בטבלאות, בדיוק כמו טבלה באקסל:
#   לכל טבלה יש עמודות (כותרות), וכל פריט שנשמר הוא שורה אחת.
#
# איפה המידע נשמר?
#   בקובץ אחד בשם game.db, באותה תיקייה של המשחק.
#   משתמשים ב-SQLite - מסד נתונים קטן שמגיע מובנה עם פייתון (לא צריך להתקין כלום).
#
# שתי הטבלאות שלנו:
#
#   users (משתמשים):
#   | username (שם משתמש) | password (סיסמה מוצפנת) |
#   |---------------------|--------------------------|
#   | dana                | 03ac674216f3e1...        |
#
#   games (משחקים):
#   | id | username | mode     | secret       | guesses          | won | date             |
#   |----|----------|----------|--------------|------------------|-----|------------------|
#   | 1  | dana     | regular  | [3, 6, 1, 5] | [{"guess": ...}] | 1   | 2026-12-16 18:30 |
#
# איך מדברים עם מסד הנתונים?
#   בשפה שנקראת SQL. משתמשים רק ב-3 פקודות:
#     CREATE TABLE - יוצרת טבלה חדשה
#     INSERT       - מוסיפה שורה לטבלה
#     SELECT       - מחפשת וקוראת שורות מהטבלה
#
# כל פונקציה כאן עושה את אותם צעדים:
#   1. פותחים את מסד הנתונים       (sqlite3.connect)
#   2. שולחים פקודת SQL             (execute)
#   3. אם צריך - קוראים את התשובה   (fetchone / fetchall)
#   4. שומרים וסוגרים               (commit / close)

import sqlite3       # הספרייה של מסד הנתונים (מגיעה עם פייתון)
import json          # הופכת מערך (רשימה) לטקסט ובחזרה - כי בטבלה שומרים טקסט
import hashlib       # מצפינה סיסמאות
from datetime import datetime   # התאריך והשעה של עכשיו

DATABASE_FILE = "game.db"       # שם הקובץ של מסד הנתונים


# =====================================================
# יצירת הטבלאות
# =====================================================

def create_tables():
    """יוצרת את שתי הטבלאות. נקראת פעם אחת, כשהשרת מתחיל לעבוד.
    "IF NOT EXISTS" = רק אם הטבלה עוד לא קיימת, כדי לא למחוק מידע שכבר שמור."""
    connection = sqlite3.connect(DATABASE_FILE)     # 1. פותחים את מסד הנתונים
    cursor = connection.cursor()                    # ה"עט" שבעזרתו כותבים פקודות

    # טבלת המשתמשים.
    # TEXT = טקסט. PRIMARY KEY = אסור ששני משתמשים יהיו עם אותו שם.
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS users (
            username TEXT PRIMARY KEY,
            password TEXT
        )
    """)

    # טבלת המשחקים.
    # id = מספר המשחק. INTEGER PRIMARY KEY AUTOINCREMENT = מסד הנתונים נותן לבד מספר חדש לכל משחק (1, 2, 3...)
    # secret ו-guesses הם מערכים, ולכן שומרים אותם כטקסט (בעזרת json).
    # won = 1 אם המשתמש ניצח, 0 אם הפסיד.
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS games (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            username TEXT,
            mode TEXT,
            secret TEXT,
            guesses TEXT,
            won INTEGER,
            date TEXT
        )
    """)

    connection.commit()     # 4. שומרים ("commit" = "שמור את השינויים")
    connection.close()      #    וסוגרים


# =====================================================
# הצפנת סיסמה
# =====================================================

def encrypt_password(password):
    """מצפינה סיסמה.
    לא שומרים את הסיסמה עצמה - כדי שגם מי שפותח את מסד הנתונים לא יוכל לקרוא אותה.
    sha256 הופכת כל טקסט לטקסט ארוך של אותיות ומספרים, ואי אפשר לחזור ממנו לסיסמה.
    אותה סיסמה תמיד נותנת אותה תוצאה - ולכן אפשר לבדוק סיסמה בלי לדעת אותה."""
    return hashlib.sha256(password.encode()).hexdigest()


# =====================================================
# משתמשים
# =====================================================

def user_exists(username):
    """בודקת אם כבר יש משתמש עם השם הזה. מחזירה True או False."""
    connection = sqlite3.connect(DATABASE_FILE)
    cursor = connection.cursor()

    # SELECT = "תמצא לי". סימן השאלה (?) מתמלא בערך שנותנים בסוגריים אחרי הפקודה.
    # (לא מחברים את השם לפקודה בעצמנו - ככה אי אפשר "להשתיל" פקודות זדוניות בשם המשתמש)
    cursor.execute("SELECT username FROM users WHERE username = ?", (username,))
    row = cursor.fetchone()     # fetchone = השורה הראשונה שנמצאה, או None אם לא נמצא כלום

    connection.close()
    return row is not None


def add_user(username, password):
    """יוצרת חשבון חדש.
    מחזירה True אם החשבון נוצר, או False אם שם המשתמש כבר תפוס."""
    if user_exists(username):
        return False

    connection = sqlite3.connect(DATABASE_FILE)
    cursor = connection.cursor()

    # INSERT = "תוסיף שורה". שומרים את השם ואת הסיסמה המוצפנת (לא את הסיסמה עצמה!)
    cursor.execute("INSERT INTO users (username, password) VALUES (?, ?)",
                   (username, encrypt_password(password)))

    connection.commit()
    connection.close()
    return True


def check_login(username, password):
    """בודקת אם שם המשתמש והסיסמה נכונים.
    מחזירה True אם המשתמש רשום והסיסמה נכונה, אחרת False."""
    connection = sqlite3.connect(DATABASE_FILE)
    cursor = connection.cursor()

    # מחפשים את הסיסמה המוצפנת ששמורה למשתמש הזה
    cursor.execute("SELECT password FROM users WHERE username = ?", (username,))
    row = cursor.fetchone()
    connection.close()

    # אין משתמש כזה
    if row is None:
        return False

    # row[0] = הסיסמה המוצפנת ששמורה במסד הנתונים.
    # מצפינים את הסיסמה שהמשתמש הקליד, ובודקים אם יוצא בדיוק אותו דבר.
    saved_password = row[0]
    return encrypt_password(password) == saved_password


# =====================================================
# משחקים
# =====================================================

def save_game(username, mode, secret, guesses, won):
    """שומרת משחק אחד שנגמר.
      username = מי שיחק
      mode     = סוג המשחק: "regular" (רגיל), "computer" (נגד המחשב),
                 "paper" (צירוף על דף), "network" (ברשת)
      secret   = הצירוף הסודי - מערך של מספרים, למשל [3, 6, 1, 5]
                 (None אם לא ידוע - בצירוף על דף שהמחשב לא ניחש)
      guesses  = מערך של כל הניחושים והמשובים
      won      = True אם המשתמש ניצח, False אם הפסיד"""
    connection = sqlite3.connect(DATABASE_FILE)
    cursor = connection.cursor()

    # json.dumps הופכת מערך לטקסט, למשל: [3, 6, 1, 5] -> "[3, 6, 1, 5]"
    secret_text = json.dumps(secret)
    guesses_text = json.dumps(guesses)

    # התאריך והשעה של עכשיו, למשל "2026-12-16 18:30"
    date = datetime.now().strftime("%Y-%m-%d %H:%M")

    # ב-won שומרים 1 (ניצחון) או 0 (הפסד)
    if won:
        won_number = 1
    else:
        won_number = 0

    cursor.execute("""
        INSERT INTO games (username, mode, secret, guesses, won, date)
        VALUES (?, ?, ?, ?, ?, ?)
    """, (username, mode, secret_text, guesses_text, won_number, date))

    connection.commit()
    connection.close()


def get_games(username):
    """מחזירה את כל המשחקים של משתמש, מהחדש לישן.
    כל משחק מוחזר כמילון (dict), למשל:
    {"mode": "regular", "secret": [3, 6, 1, 5], "guesses": [...], "won": True, "date": "..."}"""
    connection = sqlite3.connect(DATABASE_FILE)
    cursor = connection.cursor()

    # ORDER BY id DESC = מסדרים לפי מספר המשחק מהגדול לקטן, כלומר מהחדש לישן
    cursor.execute("""
        SELECT mode, secret, guesses, won, date FROM games
        WHERE username = ?
        ORDER BY id DESC
    """, (username,))
    rows = cursor.fetchall()    # fetchall = כל השורות שנמצאו (מערך של שורות)
    connection.close()

    # הופכים כל שורה למילון. row[0] = mode, row[1] = secret, וכן הלאה - לפי הסדר ב-SELECT.
    games = []
    for row in rows:
        game = {
            "mode": row[0],
            "secret": json.loads(row[1]),     # json.loads הופכת את הטקסט בחזרה למערך
            "guesses": json.loads(row[2]),
            "won": row[3] == 1,
            "date": row[4],
        }
        games.append(game)
    return games
