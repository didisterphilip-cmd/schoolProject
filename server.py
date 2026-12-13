# =====================================================
# בול פגיעה - יאיר טפר
# השרת: האתר, התחברות משתמשים, שמירת משחקים, ומשחק ברשת
# =====================================================
#
# השרת עושה ארבעה דברים, וכולם על אותו פורט:
# 1. שולח לדפדפן את האתר עצמו (index.html ו-script.js).
#    לכן פותחים את המשחק בכתובת של השרת, למשל http://localhost:8765
# 2. התחברות: מקבל שם משתמש וסיסמה ובודק אותם מול מסד הנתונים (database.py).
# 3. משחקים: שומר כל משחק שנגמר, ומחזיר לכל משתמש את ההיסטוריה שלו.
# 4. משחק ברשת: שני שחקנים מתחברים דרך WebSocket, כמו קודם.
#    השרת שומר את הצירוף אצלו ולא שולח אותו למנחש, בודק כל ניחוש,
#    ובסוף המשחק שומר אותו בהיסטוריה של שני השחקנים.
#
# הדפדפן מדבר עם השרת בבקשות שכתובתן מתחילה ב-/api/, וכל ההודעות הן בפורמט JSON.
#
# התקנה (פעם אחת):   pip install -r requirements.txt
# הפעלה:              python server.py

import json          # הופכת טקסט JSON למילון (dict) של פייתון ובחזרה
import os            # כדי לקרוא משתני סביבה (הפורט, כש-Render מריץ את השרת)
import socket        # משמשת רק כדי למצוא את כתובת ה-IP של המחשב ברשת
from aiohttp import web, WSMsgType   # הספרייה של השרת: בקשות רגילות + WebSocket

import database      # הקובץ database.py שלנו

PORT = int(os.environ.get("PORT", "8765"))   # Render קובע את הפורט בעצמו; אצלנו 8765
MAX_ATTEMPTS = 7     # מספר הניסיונות של המנחש במשחק ברשת

# ----- משתנים של המשחק ברשת -----
players = []        # החיבורים של השחקנים. players[0] = יוצר הצירוף, players[1] = המנחש
player_names = []   # שמות המשתמשים של השחקנים, באותו סדר
player_tokens = []  # ה-token של כל שחקן, באותו סדר (כדי לשמור את המשחק אצל כל אחד מהם)
secret = []         # הצירוף הסודי - רשימה של מספרי צבעים
spots = 0           # מספר המקומות בצירוף
colors = 0          # מספר הצבעים במשחק
attempt = 0         # מספר הניסיון הנוכחי של המנחש
moves = []          # כל הניחושים והמשובים של המשחק הנוכחי (כדי לשמור אותם בסוף)


# =====================================================
# חלק 1: האתר עצמו
# =====================================================

async def index_page(request):
    """שולחת לדפדפן את הדף הראשי"""
    return web.FileResponse("index.html")


async def script_file(request):
    """שולחת לדפדפן את קובץ ה-JavaScript"""
    return web.FileResponse("script.js")


# =====================================================
# חלק 2: התחברות משתמשים
# =====================================================

def get_token(request):
    """מוציאה את ה-token מהבקשה. הדפדפן שולח אותו בכותרת בשם Authorization."""
    header = request.headers.get("Authorization", "")
    if header.startswith("Bearer "):
        return header[7:]
    return ""


async def api_login(request):
    """התחברות. אם שם המשתמש חדש - נוצר משתמש חדש עם הסיסמה הזו."""
    data = await request.json()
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
    print("User logged in:", username, "(new user)" if is_new else "")
    return web.json_response({"ok": True, "token": token, "username": username, "isNew": is_new})


async def api_me(request):
    """בודקת אם ה-token עדיין טוב (כשפותחים את האתר שוב), ומחזירה את שם המשתמש"""
    user = database.get_user(get_token(request))
    if user is None:
        return web.json_response({"ok": False})
    return web.json_response({"ok": True, "username": user[1]})


async def api_logout(request):
    """התנתקות - מוחקים את ה-token"""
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
    user_id, username = user
    data = await request.json()

    mode = data.get("mode")
    if mode not in ["regular", "computer", "paper"]:
        return web.json_response({"ok": False, "error": "סוג משחק לא מוכר"})

    # נגד מי שיחקו: במשחק הרגיל הצירוף יכול להיות של המחשב או של שחקן אחר באותו מחשב
    if mode == "regular" and data.get("against") == "player":
        opponent = "שחקן אחר"
    else:
        opponent = "המחשב"

    # מי ניצח: המשתמש עצמו, או היריב
    if data.get("userWon") == True:
        winner = username
    else:
        winner = opponent

    rows = data.get("rows", [])
    if not isinstance(rows, list) or len(rows) > 20:
        return web.json_response({"ok": False, "error": "רשימת ניחושים לא תקינה"})

    database.save_game(user_id, mode, opponent, int(data.get("spots", 0)), int(data.get("colors", 0)),
                       data.get("secret"), winner, rows)
    return web.json_response({"ok": True})


async def api_get_games(request):
    """מחזירה את כל המשחקים של המשתמש המחובר (בשביל לשונית ההיסטוריה)"""
    user = database.get_user(get_token(request))
    if user is None:
        return web.json_response({"ok": False, "error": "לא מחובר"})
    return web.json_response({"ok": True, "username": user[1], "games": database.get_games(user[0])})


# =====================================================
# חלק 4: משחק ברשת (WebSocket)
# =====================================================

def get_feedback(guess):
    """משווה ניחוש לצירוף הסודי ומחזירה רשימת משוב באותו אורך:
    "green" = צבע נכון במקום הנכון
    "yellow" = הצבע קיים בצירוף אבל במקום אחר
    "gray" = הצבע לא קיים בצירוף"""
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
    """שולחת הודעה לכל השחקנים המחוברים"""
    for player in players:
        await send(player, message)


def save_network_game(won):
    """שומרת משחק ברשת שנגמר - בהיסטוריה של שני השחקנים.
    won = True אם המנחש פיצח את הצירוף."""
    creator_name = player_names[0]
    guesser_name = player_names[1]
    if won:
        winner = guesser_name
    else:
        winner = creator_name
    for i in range(2):
        user = database.get_user(player_tokens[i])
        if user is not None:
            # היריב של כל שחקן הוא השחקן השני
            opponent = player_names[1 - i]
            database.save_game(user[0], "network", opponent, spots, colors, secret, winner, moves)


async def websocket_handler(request):
    """הפונקציה הזו רצה בנפרד לכל שחקן שמתחבר, כל עוד הוא מחובר"""
    global secret, spots, colors, attempt, moves

    websocket = web.WebSocketResponse()
    await websocket.prepare(request)

    # רק משתמש מחובר יכול לשחק ברשת. ה-token מגיע בכתובת: /ws?token=...
    token = request.query.get("token", "")
    user = database.get_user(token)
    if user is None:
        await send(websocket, {"type": "notLoggedIn"})
        await websocket.close()
        return websocket

    # אם כבר יש שני שחקנים - אין מקום לשחקן נוסף
    if len(players) >= 2:
        await send(websocket, {"type": "full"})
        await websocket.close()
        return websocket

    # מוסיפים את השחקן לרשימה ואומרים לו מה התפקיד שלו
    players.append(websocket)
    player_names.append(user[1])
    player_tokens.append(token)
    if len(players) == 1:
        print("Player 1 (code creator) connected:", user[1])
        await send(websocket, {"type": "role", "role": "creator"})
    else:
        print("Player 2 (guesser) connected:", user[1])
        await send(websocket, {"type": "role", "role": "guesser", "partner": player_names[0]})
        await send(players[0], {"type": "partner", "partner": user[1]})
        # אם יוצר הצירוף כבר שלח צירוף - המנחש יכול להתחיל מיד
        if len(secret) > 0:
            await send(websocket, {"type": "start", "spots": spots, "colors": colors})

    try:
        # הלולאה מקבלת כל הודעה שהשחקן הזה שולח
        async for msg in websocket:
            if msg.type != WSMsgType.TEXT:
                continue
            message = json.loads(msg.data)

            # יוצר הצירוף שלח את הצירוף הסודי
            if message["type"] == "secret" and websocket == players[0]:
                secret = message["secret"]
                spots = message["spots"]
                colors = message["colors"]
                attempt = 0
                moves = []
                print("Secret code received:", secret)
                # אם המנחש כבר מחובר - אומרים לו להתחיל
                if len(players) == 2:
                    await send(players[1], {"type": "start", "spots": spots, "colors": colors})

            # המנחש שלח ניחוש
            elif message["type"] == "guess" and len(players) == 2 and websocket == players[1]:
                guess = message["guess"]
                attempt = attempt + 1
                feedback = get_feedback(guess)
                moves.append({"guess": guess, "feedback": feedback})
                print("Attempt", attempt, ":", guess, "->", feedback)

                # שולחים את הניחוש והמשוב לשני השחקנים
                await send_to_all({"type": "feedback", "guess": guess,
                                   "feedback": feedback, "attempt": attempt})

                # בודקים אם המשחק נגמר - ואם כן, שומרים אותו בהיסטוריה של שניהם
                if feedback.count("green") == spots:
                    save_network_game(True)
                    await send_to_all({"type": "end", "won": True,
                                       "attempt": attempt, "secret": secret})
                elif attempt == MAX_ATTEMPTS:
                    save_network_game(False)
                    await send_to_all({"type": "end", "won": False,
                                       "attempt": attempt, "secret": secret})
    finally:
        # השחקן התנתק (סגר את הדף, המשחק נגמר וכו')
        print("A player disconnected")
        index = players.index(websocket)
        players.pop(index)
        player_names.pop(index)
        player_tokens.pop(index)
        secret = []
        attempt = 0
        moves = []
        # מודיעים לשחקן השני (אם נשאר) שהמשחק הופסק
        for player in players:
            try:
                await send(player, {"type": "left"})
            except Exception:
                pass
    return websocket


# =====================================================
# הפעלת השרת
# =====================================================

def get_my_ip():
    """מחזירה את כתובת ה-IP של המחשב ברשת המקומית (למשל 192.168.1.15)"""
    s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
    try:
        # לא באמת שולחים כלום - רק בודקים דרך איזה חיבור רשת המחשב יוצא החוצה
        s.connect(("8.8.8.8", 80))
        ip = s.getsockname()[0]
    except OSError:
        ip = "127.0.0.1"   # לא הצלחנו למצוא - ואז צריך לבדוק עם ipconfig
    finally:
        s.close()
    return ip


def main():
    database.create_tables()   # יוצרים את הטבלאות במסד הנתונים (אם הן עוד לא קיימות)

    # מחברים כל כתובת לפונקציה שמטפלת בה
    app = web.Application()
    app.router.add_get("/", index_page)
    app.router.add_get("/script.js", script_file)
    app.router.add_post("/api/login", api_login)
    app.router.add_get("/api/me", api_me)
    app.router.add_post("/api/logout", api_logout)
    app.router.add_post("/api/games", api_save_game)
    app.router.add_get("/api/games", api_get_games)
    app.router.add_get("/ws", websocket_handler)

    if database.USE_POSTGRES:
        print("Database: Render (PostgreSQL)")
    else:
        print("Database: local file bulls.db")
    print("Open the game on this computer:      http://localhost:" + str(PORT))
    print("Open the game on another computer:   http://" + get_my_ip() + ":" + str(PORT))
    web.run_app(app, host="0.0.0.0", port=PORT, print=None)


main()
