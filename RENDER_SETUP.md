# העלאת המשחק ל-Render

## איך זה עובד
- **GitHub** שומר את הקוד.
- **Render** לוקח את הקוד מ-GitHub ומריץ את השרת (`server.py`) על מחשב בענן, 24 שעות ביממה.
- כל פעם שעולה ל-GitHub קוד חדש, Render מעדכן את האתר לבד.
- Render נותן לאתר כתובת קבועה, למשל `https://bulls-game.onrender.com`. נכנסים אליה מכל מחשב בעולם, ובמשחק ברשת לא צריך IP.

## שלב 1: יצירת חשבון
1. נכנסים ל-https://render.com ונרשמים עם **Sign in with GitHub** (עם אותו חשבון GitHub של הפרויקט).

## שלב 2: יצירת מסד הנתונים
1. לוחצים **New +** ובוחרים **Postgres**.
2. ממלאים:
   - **Name:** `bulls-db`
   - **Database:** `bulls`
   - **Region:** `Frankfurt (EU Central)` (הכי קרוב לישראל)
   - **Plan / Instance Type:** `Free`
3. לוחצים **Create Database** ומחכים שהמצב יהיה **Available**.
4. בעמוד של מסד הנתונים מעתיקים את **Internal Database URL**. זו הכתובת של מסד הנתונים, כולל הסיסמה שלו, אז לא משתפים אותה עם אף אחד.

## שלב 3: יצירת השרת
1. לוחצים **New +** ובוחרים **Web Service**.
2. מחברים את GitHub (אם Render מבקש הרשאה, מאשרים), ובוחרים את הריפוזיטורי `schoolproject`.
3. ממלאים:
   - **Name:** `bulls-game` (זה יהיה חלק מכתובת האתר)
   - **Branch:** `claude/laughing-dirac-6xj4h6`
   - **Region:** אותו אזור כמו מסד הנתונים (`Frankfurt`)
   - **Language / Runtime:** `Python 3`
   - **Build Command:** `pip install -r requirements.txt`
   - **Start Command:** `python server.py`
   - **Instance Type:** `Free`
4. בחלק **Environment Variables** מוסיפים משתנה אחד:
   - **Key:** `DATABASE_URL`
   - **Value:** ה-**Internal Database URL** שהעתקתם בשלב 2
5. לוחצים **Create Web Service** (או **Deploy**) ומחכים כמה דקות, עד שכתוב **Live**.
6. הכתובת של האתר מופיעה למעלה בעמוד של השרת. פותחים אותה, ומשחקים!

## חשוב לדעת (התוכנית החינמית)
- **השרת "נרדם":** אחרי זמן בלי שימוש, השרת החינמי נכבה. הכניסה הראשונה אחרי זה לוקחת קצת זמן (בערך דקה) עד שהוא מתעורר. זה רגיל.
- **מסד הנתונים החינמי מוגבל בזמן:** Render מוחק מסדי נתונים חינמיים אחרי תקופה מסוימת (בדקו באתר של Render כמה זמן, וגם Render שולח מייל לפני). אם זה קורה, יוצרים מסד נתונים חדש (שלב 2) ומעדכנים את `DATABASE_URL` בשרת. המשתמשים והמשחקים הישנים יימחקו.
- **אם משהו לא עובד:** בעמוד של השרת ב-Render יש לשונית **Logs**. שם רואים את מה שהשרת מדפיס, כולל שגיאות.

## הפעלה במחשב שלכם (לא חובה)
אפשר להריץ את השרת גם במחשב שלכם, עם אותו מסד נתונים של Render:
1. בעמוד של מסד הנתונים ב-Render מעתיקים את **External Database URL** (לא את ה-Internal).
2. בתיקייה של הפרויקט מריצים, פעם אחת: `pip install -r requirements.txt`
3. מגדירים את הכתובת ומפעילים את השרת:
   - **ב-Command Prompt:**
     ```
     set DATABASE_URL=הכתובת-שהעתקתם
     python server.py
     ```
   - **ב-PowerShell:**
     ```
     $env:DATABASE_URL="הכתובת-שהעתקתם"
     python server.py
     ```
4. פותחים בדפדפן את `http://localhost:8765`.
