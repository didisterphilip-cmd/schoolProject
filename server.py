# =====================================================
# בול פגיעה - יאיר טפר
# השרת: האתר, התחברות, שמירת משחקים, ומשחק ברשת
# =====================================================
#
# מה השרת עושה? הוא מחכה לבקשות מהדפדפנים ועונה להן. יש ארבעה סוגי בקשות:
#   1. "תן לי את האתר"        -> שולח את index.html ואת script.js
#   2. "תחבר אותי"            -> בודק שם משתמש וסיסמה במסד הנתונים (/api/login)
#   3. "שמור משחק" / "היסטוריה" -> שומר משחק או מחזיר את כל המשחקים של המשתמש (/api/games)
#   4. משחק ברשת              -> חיבור WebSocket שנשאר פתוח בין שני שחקנים (/ws)
#
# למה צריך שרת בשביל מסד הנתונים? כי הדפדפן לא יכול לדבר ישר עם מסד הנתונים:
# הסיסמה של מסד הנתונים הייתה נחשפת לכל מי שפותח את האתר. לכן הדפדפן מבקש מהשרת,
# והשרת (שרק הוא יודע את הסיסמה) מדבר עם מסד הנתונים.
#
# הדפדפן והשרת מדברים בטקסט בפורמט JSON, למשל: {"username": "dana", "password": "1234"}
#
# async / await: השרת מטפל בהרבה שחקנים באותו זמן. async אומר שהפונקציה יכולה "לחכות"
# (await) למשהו - למשל להודעה מהשחקן - ובזמן הזה השרת ממשיך לטפל בשחקנים אחרים.
#
# התקנה (פעם אחת):  pip install -r requirements.txt
# הפעלה:             python server.py   (צריך שיהיה משתנה סביבה DATABASE_URL)

import json          # הופכת טקסט JSON למילון (dict) של פייתון ובחזרה
import os            # כדי לקרוא משתני סביבה
from aiohttp import web, WSMsgType   # הספרייה של השרת: בקשות רגילות + WebSocket

import database      # הקובץ database.py שלנו - כל מה שקשור למסד הנתונים

# הפורט שהשרת מקשיב בו. Render קובע את הפורט בעצמו (במשתנה הסביבה PORT).
# אצלנו במחשב, אם אין PORT - משתמשים ב-8765.
PORT = int(os.environ.get("PORT", "8765"))

MAX_ATTEMPTS = 7     # מספר הניסיונות של המנחש במשחק ברשת

# כל המידע על המשחק ברשת שמתנהל עכשיו, במילון אחד:
game = {
    "players": [],   # החיבורים של השחקנים: [0] = יוצר הצירוף, [1] = המנחש
    "names": [],     # שמות המשתמשים של השחקנים, באותו סדר
    "tokens": [],    # כרטיסי הכניסה של השחקנים, באותו סדר (כדי לשמור את המשחק אצל כל אחד)
    "secret": [],    # הצירוף הסודי - רשימה של מספרי צבעים
    "spots": 0,      # מספר המקומות בצירוף
    "colors": 0,     # מספר הצבעים במשחק
    "attempt": 0,    # מספר הניסיון הנוכחי של המנחש
    "moves": [],     # כל הניחושים והמשובים (כדי לשמור אותם בהיסטוריה בסוף)
}


# =====================================================
# חלק 1: שליחת האתר לדפדפן
# =====================================================

async def index_page(request):
    """הדף הראשי - כשנכנסים לכתובת של השרת"""
    return web.FileResponse("index.html")


async def script_file(request):
    """קובץ ה-JavaScript של האתר"""
    return web.FileResponse("script.js")


# =====================================================
# חלק 2: התחברות משתמשים
# =====================================================

def get_token(request):
    """מוציאה את כרטיס הכניסה (token) מהבקשה.
    הדפדפן שולח אותו בכותרת (header) בשם Authorization, בצורה: "Bearer <token>".
    מחזירה את ה-token, או "" אם אין."""
    header = request.headers.get("Authorization", "")
    if header.startswith("Bearer "):
        return header[7:]            # מורידים את 7 התווים הראשונים ("Bearer ")
    return ""


async def api_login(request):
    """התחברות. אם שם המשתמש חדש - נוצר משתמש חדש עם הסיסמה הזו."""
    data = await request.json()      # קוראים את מה שהדפדפן שלח (JSON -> מילון)
    username = str(data.get("username", "")).strip()
    password = str(data.get("password", ""))

    # בדיקות פשוטות לפני שפונים למסד הנתונים
    if len(username) < 2 or len(username) > 20:
        return web.json_response({"ok": False, "error": "שם המשתמש צריך להיות בין 2 ל-20 תווים"})
    if len(password) < 4:
        return web.json_response({"ok": False, "error": "הסיסמה צריכה להיות לפחות 4 תווים"})

    token, is_new = database.login_or_register(username, password)
    if token is None:
        return web.json_response({"ok": False, "error": "הסיסמה שגויה"})

    print("User logged in:", username)
    return web.json_response({"ok": True, "token": token, "username": username, "isNew": is_new})


async def api_me(request):
    """כשפותחים את האתר שוב: בודקת אם כרטיס הכניסה ששמור בדפדפן עדיין טוב"""
    user = database.get_user(get_token(request))
    if user is None:
        return web.json_response({"ok": False})
    return web.json_response({"ok": True, "username": user[1]})


async def api_logout(request):
    """התנתקות - מוחקים את כרטיס הכניסה"""
    database.logout(get_token(request))
    return web.json_response({"ok": True})


# =====================================================
# חלק 3: שמירת משחקים והיסטוריה
# =====================================================

async def api_save_game(request):
    """שומרת משחק שנגמר (משחק רגיל או משחק נגד המחשב).
    הדפדפן שולח: סוג המשחק, נגד מי שיחקו, הצירוף, האם המשתמש ניצח, וכל הניחושים."""
    user = database.get_user(get_token(request))
    if user is None:
        return web.json_response({"ok": False, "error": "לא מחובר"})
    user_id = user[0]
    username = user[1]

    data = await request.json()

    mode = data.get("mode")
    if mode != "regular" and mode != "computer" and mode != "paper":
        return web.json_response({"ok": False, "error": "סוג משחק לא מוכר"})

    # נגד מי שיחקו: במשחק הרגיל הצירוף יכול להיות של שחקן אחר באותו מחשב,
    # ובכל שאר המקרים - של המחשב
    if mode == "regular" and data.get("against") == "player":
        opponent = "שחקן אחר"
    else:
        opponent = "המחשב"

    # מי ניצח: המשתמש עצמו, או היריב
    if data.get("userWon") == True:
        winner = username
    else:
        winner = opponent

    database.save_game(user_id, mode, opponent, int(data.get("spots")), int(data.get("colors")),
                       data.get("secret"), winner, data.get("rows"))
    return web.json_response({"ok": True})


async def api_get_games(request):
    """מחזירה את כל המשחקים של המשתמש המחובר (בשביל לשונית ההיסטוריה)"""
    user = database.get_user(get_token(request))
    if user is None:
        return web.json_response({"ok": False, "error": "לא מחובר"})
    games = database.get_games(user[0])
    return web.json_response({"ok": True, "games": games})


# =====================================================
# חלק 4: משחק ברשת (WebSocket)
# =====================================================

def get_feedback(guess):
    """משווה ניחוש לצירוף הסודי ומחזירה רשימת משוב באותו אורך:
    "green" = צבע נכון במקום הנכון, "yellow" = הצבע קיים אבל במקום אחר, "gray" = לא קיים"""
    secret = game["secret"]
    feedback = []
    for i in range(len(guess)):
        if guess[i] == secret[i]:
            feedback.append("green")
        elif guess[i] in secret:
            feedback.append("yellow")
        else:
            feedback.append("gray")
    return feedback


async def send(player, message):
    """שולחת הודעה (מילון) לשחקן אחד, אחרי שהופכת אותה לטקסט JSON"""
    await player.send_str(json.dumps(message))


async def send_to_all(message):
    """שולחת הודעה לשני השחקנים"""
    for player in game["players"]:
        await send(player, message)


def save_network_game(guesser_won):
    """שומרת משחק ברשת שנגמר - בהיסטוריה של שני השחקנים.
    guesser_won = True אם המנחש פיצח את הצירוף (ואז הוא המנצח), אחרת יוצר הצירוף ניצח."""
    if guesser_won:
        winner = game["names"][1]
    else:
        winner = game["names"][0]

    # שומרים פעמיים: פעם אצל יוצר הצירוף (שחקן 0) ופעם אצל המנחש (שחקן 1).
    # היריב של כל שחקן הוא השחקן השני.
    for i in range(2):
        user = database.get_user(game["tokens"][i])
        if user is not None:
            opponent = game["names"][1 - i]
            database.save_game(user[0], "network", opponent, game["spots"], game["colors"],
                               game["secret"], winner, game["moves"])


async def websocket_handler(request):
    """רצה בנפרד לכל שחקן שמתחבר למשחק ברשת, כל עוד הוא מחובר"""
    websocket = web.WebSocketResponse()
    await websocket.prepare(request)

    # רק משתמש מחובר יכול לשחק ברשת. כרטיס הכניסה מגיע בכתובת: /ws?token=...
    token = request.query.get("token", "")
    user = database.get_user(token)
    if user is None:
        await send(websocket, {"type": "notLoggedIn"})
        await websocket.close()
        return websocket

    # אם כבר יש שני שחקנים - אין מקום לשחקן נוסף
    if len(game["players"]) >= 2:
        await send(websocket, {"type": "full"})
        await websocket.close()
        return websocket

    # מוסיפים את השחקן ואומרים לו מה התפקיד שלו
    game["players"].append(websocket)
    game["names"].append(user[1])
    game["tokens"].append(token)

    if len(game["players"]) == 1:
        print("Player 1 (code creator) connected:", user[1])
        await send(websocket, {"type": "role", "role": "creator"})
    else:
        print("Player 2 (guesser) connected:", user[1])
        await send(websocket, {"type": "role", "role": "guesser"})
        await send(game["players"][0], {"type": "partner", "partner": user[1]})
        # אם יוצר הצירוף כבר שלח צירוף - המנחש יכול להתחיל מיד
        if len(game["secret"]) > 0:
            await send(websocket, {"type": "start", "spots": game["spots"], "colors": game["colors"]})

    try:
        # הלולאה מקבלת כל הודעה שהשחקן הזה שולח, עד שהוא מתנתק
        async for msg in websocket:
            if msg.type != WSMsgType.TEXT:
                continue
            message = json.loads(msg.data)

            # יוצר הצירוף שלח את הצירוף הסודי
            if message["type"] == "secret" and websocket == game["players"][0]:
                game["secret"] = message["secret"]
                game["spots"] = message["spots"]
                game["colors"] = message["colors"]
                game["attempt"] = 0
                game["moves"] = []
                print("Secret code received:", game["secret"])
                # אם המנחש כבר מחובר - אומרים לו להתחיל
                if len(game["players"]) == 2:
                    await send(game["players"][1], {"type": "start", "spots": game["spots"], "colors": game["colors"]})

            # המנחש שלח ניחוש
            elif message["type"] == "guess" and len(game["players"]) == 2 and websocket == game["players"][1]:
                guess = message["guess"]
                game["attempt"] = game["attempt"] + 1
                feedback = get_feedback(guess)
                game["moves"].append({"guess": guess, "feedback": feedback})
                print("Attempt", game["attempt"], ":", guess, "->", feedback)

                # שולחים את הניחוש והמשוב לשני השחקנים
                await send_to_all({"type": "feedback", "guess": guess,
                                   "feedback": feedback, "attempt": game["attempt"]})

                # בודקים אם המשחק נגמר - ואם כן, שומרים אותו בהיסטוריה של שניהם
                if feedback.count("green") == game["spots"]:
                    save_network_game(True)
                    await send_to_all({"type": "end", "won": True,
                                       "attempt": game["attempt"], "secret": game["secret"]})
                elif game["attempt"] == MAX_ATTEMPTS:
                    save_network_game(False)
                    await send_to_all({"type": "end", "won": False,
                                       "attempt": game["attempt"], "secret": game["secret"]})
    finally:
        # השחקן התנתק (סגר את הדף, המשחק נגמר וכו') - מוציאים אותו מהמשחק
        print("A player disconnected")
        index = game["players"].index(websocket)
        game["players"].pop(index)
        game["names"].pop(index)
        game["tokens"].pop(index)
        game["secret"] = []
        game["attempt"] = 0
        game["moves"] = []
        # מודיעים לשחקן השני (אם נשאר) שהמשחק הופסק
        for player in game["players"]:
            try:
                await send(player, {"type": "left"})
            except Exception:
                pass
    return websocket


# =====================================================
# הפעלת השרת
# =====================================================

def main():
    if database.DATABASE_URL == "":
        print("Error: DATABASE_URL is missing.")
        print("Set it to the address of the Render database (see the instructions), then run again.")
        return

    database.create_tables()   # יוצרים את הטבלאות במסד הנתונים (אם הן עוד לא קיימות)

    # "מפת הכתובות": איזו פונקציה מטפלת בכל כתובת
    app = web.Application()
    app.router.add_get("/", index_page)
    app.router.add_get("/script.js", script_file)
    app.router.add_post("/api/login", api_login)
    app.router.add_get("/api/me", api_me)
    app.router.add_post("/api/logout", api_logout)
    app.router.add_post("/api/games", api_save_game)
    app.router.add_get("/api/games", api_get_games)
    app.router.add_get("/ws", websocket_handler)

    print("Server is running on port", PORT)
    # 0.0.0.0 = לקבל חיבורים מכל מחשב, ולא רק מהמחשב שהשרת רץ עליו
    web.run_app(app, host="0.0.0.0", port=PORT, print=None)


main()
