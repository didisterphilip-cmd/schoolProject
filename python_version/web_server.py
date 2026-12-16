# =====================================================
# בול פגיעה - יאיר טפר
# שרת האתר: מציג את האתר, ומחבר אותו למסד הנתונים
# =====================================================
#
# למה צריך את השרת הזה?
#   הדפדפן לא יכול לפתוח את מסד הנתונים בעצמו. לכן הדפדפן שולח בקשה לשרת הזה,
#   והשרת עושה את העבודה מול מסד הנתונים (database.py) ושולח תשובה.
#
# מה השרת יודע לעשות?
#   GET  /              -> שולח את הדף index.html
#   GET  /script.js     -> שולח את קובץ ה-JavaScript
#   POST /register      -> יוצר חשבון חדש
#   POST /login         -> בודק שם משתמש וסיסמה
#   POST /save_game     -> שומר משחק שנגמר
#   POST /games         -> מחזיר את כל המשחקים של משתמש
#
#   GET  = "תן לי" (לקבל קובץ).  POST = "קח ממני" (לשלוח מידע לשרת).
#   המידע נשלח בפורמט JSON, למשל: {"username": "dana", "password": "1234"}
#
# הפעלה:  python web_server.py
# ואז פותחים בדפדפן:  http://localhost:8000
# (למשחק ברשת צריך להפעיל גם את server.py, כמו קודם)

import json
import os
from http.server import HTTPServer, BaseHTTPRequestHandler   # שרת שמגיע מובנה עם פייתון

# עובדים מתוך התיקייה של הקובץ הזה - כדי שהשרת ימצא את index.html, script.js ו-database.py
# גם כשפותחים אותו בלחיצה כפולה
os.chdir(os.path.dirname(os.path.abspath(__file__)))

try:
    import database      # הקובץ database.py שלנו
except ImportError:
    print("Error: database.py was not found. It must be in the same folder as web_server.py.")
    input("Press Enter to close...")
    raise SystemExit

PORT = 8000          # הפורט של האתר


class GameServer(BaseHTTPRequestHandler):
    """כל פעם שהדפדפן שולח בקשה, פייתון מפעיל את do_GET או את do_POST"""

    # ----- פונקציות עזר: שליחת תשובה לדפדפן -----

    def send_file(self, file_name, file_type):
        """שולחת קובץ מהתיקייה לדפדפן"""
        file = open(file_name, "rb")
        content = file.read()
        file.close()
        self.send_response(200)                          # 200 = "הכל בסדר"
        self.send_header("Content-Type", file_type)
        self.end_headers()
        self.wfile.write(content)

    def send_json(self, data):
        """שולחת לדפדפן תשובה בפורמט JSON (data הוא מילון)"""
        self.send_response(200)
        self.send_header("Content-Type", "application/json")
        self.end_headers()
        self.wfile.write(json.dumps(data).encode())

    def read_json(self):
        """קוראת את ה-JSON שהדפדפן שלח, ומחזירה אותו כמילון"""
        length = int(self.headers["Content-Length"])     # כמה תווים הדפדפן שלח
        text = self.rfile.read(length)
        return json.loads(text)

    # ----- בקשות GET: הדפדפן מבקש קובץ -----

    def do_GET(self):
        if self.path == "/":
            self.send_file("index.html", "text/html; charset=utf-8")
        elif self.path == "/script.js":
            self.send_file("script.js", "text/javascript; charset=utf-8")
        else:
            self.send_response(404)                      # 404 = "לא נמצא"
            self.end_headers()

    # ----- בקשות POST: הדפדפן שולח מידע -----

    def do_POST(self):
        data = self.read_json()

        # --- יצירת חשבון חדש ---
        if self.path == "/register":
            username = data["username"].strip()
            password = data["password"]
            if len(username) < 2 or len(password) < 4:
                self.send_json({"ok": False, "message": "שם משתמש: לפחות 2 תווים. סיסמה: לפחות 4 תווים."})
            elif database.add_user(username, password):
                self.send_json({"ok": True})
            else:
                self.send_json({"ok": False, "message": "שם המשתמש הזה כבר תפוס. בחר שם אחר."})

        # --- התחברות ---
        elif self.path == "/login":
            username = data["username"].strip()
            if database.check_login(username, data["password"]):
                self.send_json({"ok": True})
            else:
                self.send_json({"ok": False, "message": "שם משתמש או סיסמה לא נכונים."})

        # --- שמירת משחק ---
        elif self.path == "/save_game":
            database.save_game(data["username"], data["mode"], data["secret"], data["guesses"], data["won"])
            self.send_json({"ok": True})

        # --- כל המשחקים של משתמש ---
        elif self.path == "/games":
            games = database.get_games(data["username"])
            self.send_json({"ok": True, "games": games})

        else:
            self.send_response(404)
            self.end_headers()


# ----- הפעלת השרת -----
# אם משהו משתבש - מציגים הודעה ומחכים ל-Enter, כדי שהחלון לא ייסגר לפני שקוראים אותה
try:
    database.create_tables()    # יוצרים את הטבלאות (אם הן עוד לא קיימות)
    server = HTTPServer(("0.0.0.0", PORT), GameServer)   # 0.0.0.0 = גם מחשבים אחרים ברשת יכולים להיכנס
except OSError as error:
    print("The server could not start:", error)
    print("Maybe web_server.py is already open in another window (the port " + str(PORT) + " is taken).")
    input("Press Enter to close...")
    raise SystemExit

print("The game is running! Open in the browser: http://localhost:" + str(PORT))
print("Keep this window open while playing. To stop the server, close this window.")
server.serve_forever()          # השרת מחכה לבקשות, בלי סוף
