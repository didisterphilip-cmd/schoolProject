// =====================================================
// בול פגיעה עם צבעים - יאיר טפר
// =====================================================

// ----- משתנים כלליים -----

// רשימת הצבעים הקבועה, לפי הסדר.
// בקוד כל צבע מיוצג על ידי מספר: צבע מספר 1 = המקום הראשון ברשימה (אדום),
// צבע מספר 2 = המקום השני (ירוק) וכן הלאה.
// לכן הצבע של מספר מסוים נמצא ברשימה במקום (מספר - 1).
let colorCodes = ["red", "green", "blue", "yellow", "magenta", "orange", "purple", "brown"];

// שמות הצבעים בעברית (באותו סדר), מוצגים כשמעבירים את העכבר מעל צבע
let colorNames = ["אדום", "ירוק", "כחול", "צהוב", "ורוד", "כתום", "סגול", "חום"];

let numSpots = 0;          // מספר המקומות בצירוף (נבחר במסך ההגדרות)
let numColors = 0;         // מספר הצבעים שמשתתפים במשחק (נבחר במסך ההגדרות)
let maxAttempts = 7;       // מספר הניסיונות שיש לשחקן

let secret = [];           // הצירוף הסודי - מערך של מספרי צבעים
let secretPick = [];       // הצירוף ששחקן 2 בונה במסך הבחירה (לפני האישור)
let currentGuess = [];     // הניחוש הנוכחי - מערך של מספרי צבעים (0 = קובייה ריקה)

let attempt = 0;           // מספר הניסיון הנוכחי (1, 2, 3 ...)
let selectedColor = 0;     // הצבע שהשחקן בחר כרגע מהלוח (0 = עדיין לא נבחר צבע)
let gameOver = false;      // האם המשחק נגמר (ניצחון או הפסד)
let currentFeedbackArea;   // אזור המשוב של השורה הנוכחית (שם יוצגו קוביות המשוב)
let gameAgainst = "computer"; // מי יצר את הצירוף: "computer" = המחשב, "player" = שחקן אחר (בשביל ההיסטוריה)
let gameRows = [];         // כל הניחושים והמשובים של המשחק (בשביל ההיסטוריה)


// ----- פונקציות עזר -----

// מציגה את המסך שהשם שלו התקבל, ומסתירה את שאר המסכים
function showScreen(screenId) {
    document.getElementById("settingsScreen").style.display = "none";
    document.getElementById("setupScreen").style.display = "none";
    document.getElementById("gameScreen").style.display = "none";
    document.getElementById("computerScreen").style.display = "none";
    document.getElementById("networkScreen").style.display = "none";
    document.getElementById("computerModeScreen").style.display = "none";
    document.getElementById("paperScreen").style.display = "none";
    document.getElementById("loginScreen").style.display = "none";
    document.getElementById("historyScreen").style.display = "none";
    document.getElementById(screenId).style.display = "block";
}

// כותבת הודעה בתוך האלמנט שהמזהה שלו התקבל
// (שולחים טקסט ריק "" כדי למחוק הודעה)
function showMessage(elementId, text) {
    document.getElementById(elementId).textContent = text;
}

// צובעת קובייה לפי מספר צבע.
// כאן המספר מתורגם לצבע אמיתי על המסך. אם המספר הוא 0 הקובייה נשארת לבנה (ריקה).
function paintCube(cube, colorNumber) {
    if (colorNumber == 0) {
        cube.style.backgroundColor = "white";
    } else {
        cube.style.backgroundColor = colorCodes[colorNumber - 1];
    }
}

// בודקת אם ערך מסוים נמצא בתוך מערך. מחזירה true אם כן, false אם לא.
function isInArray(array, value) {
    for (let i = 0; i < array.length; i++) {
        if (array[i] == value) {
            return true;
        }
    }
    return false;
}

// בודקת אם כל הקוביות מלאות, כלומר אין במערך אף 0
function isFull(array) {
    for (let i = 0; i < array.length; i++) {
        if (array[i] == 0) {
            return false;
        }
    }
    return true;
}

// בודקת אם יש צבע שמופיע פעמיים במערך.
// משווים כל איבר לכל האיברים שאחריו (שתי לולאות אחת בתוך השנייה).
function hasDuplicates(array) {
    for (let i = 0; i < array.length; i++) {
        for (let j = i + 1; j < array.length; j++) {
            if (array[i] == array[j]) {
                return true;
            }
        }
    }
    return false;
}

// בודקת אם צבע מסוים כבר נמצא בקובייה אחרת (לא בקובייה שבמקום index).
// משתמשים בזה כדי למנוע מהשחקן לשים את אותו צבע פעמיים.
function isColorUsedElsewhere(array, colorNumber, index) {
    for (let i = 0; i < array.length; i++) {
        if (i != index && array[i] == colorNumber) {
            return true;
        }
    }
    return false;
}

// יוצרת מערך באורך numSpots שכל התאים בו הם 0 (קוביות ריקות)
function createEmptyArray() {
    let array = [];
    for (let i = 0; i < numSpots; i++) {
        array.push(0);
    }
    return array;
}


// ----- לוח הצבעים -----

// בונה את לוח הצבעים בתוך האלמנט שהמזהה שלו התקבל.
// יוצרים כפתור אחד לכל צבע מ-1 ועד numColors (הצבעים הראשונים ברשימה הקבועה).
function buildPalette(containerId) {
    let container = document.getElementById(containerId);
    container.innerHTML = "";   // מוחקים כפתורים ממשחק קודם

    for (let colorNumber = 1; colorNumber <= numColors; colorNumber++) {
        createColorButton(container, colorNumber);
    }
}

// יוצרת כפתור של צבע אחד ומוסיפה אותו ללוח
function createColorButton(container, colorNumber) {
    let button = document.createElement("button");
    button.className = "colorButton";
    button.style.backgroundColor = colorCodes[colorNumber - 1];
    button.title = colorNames[colorNumber - 1];

    // לחיצה על הכפתור בוחרת את הצבע
    button.addEventListener("click", function () {
        selectedColor = colorNumber;

        // מורידים את הסימון מכל הכפתורים בלוח, ומסמנים רק את הכפתור שנלחץ
        let allButtons = container.children;
        for (let i = 0; i < allButtons.length; i++) {
            allButtons[i].className = "colorButton";
        }
        button.className = "colorButton selected";
    });

    container.appendChild(button);
}


// ----- מסך ההגדרות -----

// פועלת כשלוחצים על "התחל משחק"
function startButtonClicked() {
    // קוראים את הבחירות של השחקן. Number הופך את הטקסט מהרשימה למספר.
    numSpots = Number(document.getElementById("spotsSelect").value);
    numColors = Number(document.getElementById("colorsSelect").value);

    // צבעים לא יכולים לחזור על עצמם, לכן צריך לפחות צבע אחד לכל מקום
    if (numColors < numSpots) {
        showMessage("settingsMessage", "מספר הצבעים חייב להיות גדול או שווה למספר המקומות!");
        return;
    }
    showMessage("settingsMessage", "");

    // בודקים מי יוצר את הצירוף הסודי
    if (document.getElementById("modeRandom").checked) {
        gameAgainst = "computer";
        secret = createRandomSecret();
        startGame();
    } else {
        gameAgainst = "player";
        openSetupScreen();
    }
}

// יוצרת צירוף סודי אקראי בלי צבעים כפולים.
// מגרילים מספר בין 1 ל-numColors, ומוסיפים אותו רק אם הוא עוד לא במערך.
// ממשיכים עד שהמערך מגיע לאורך הנכון.
function createRandomSecret() {
    let result = [];
    while (result.length < numSpots) {
        let colorNumber = Math.floor(Math.random() * numColors) + 1;
        if (!isInArray(result, colorNumber)) {
            result.push(colorNumber);
        }
    }
    return result;
}


// ----- מסך בחירת הצירוף על ידי שחקן 2 -----

// מכינה את המסך שבו שחקן 2 בוחר את הצירוף הסודי
function openSetupScreen() {
    secretPick = createEmptyArray();
    selectedColor = 0;
    buildPalette("setupPalette");

    // יוצרים קובייה ריקה לכל מקום בצירוף
    let cubesArea = document.getElementById("setupCubes");
    cubesArea.innerHTML = "";
    for (let i = 0; i < numSpots; i++) {
        createSetupCube(cubesArea, i);
    }

    showMessage("setupMessage", "");
    showScreen("setupScreen");
}

// יוצרת קובייה אחת במסך הבחירה. index = המקום של הקובייה בצירוף.
function createSetupCube(cubesArea, index) {
    let cube = document.createElement("div");
    cube.className = "cube";

    // לחיצה על הקובייה שמה בה את הצבע שנבחר מהלוח
    cube.addEventListener("click", function () {
        if (selectedColor == 0) {
            showMessage("setupMessage", "קודם בחר צבע מהלוח");
            return;
        }
        // אם הצבע כבר נמצא בקובייה אחרת - קופצת הודעה והצבע לא מוכנס
        if (isColorUsedElsewhere(secretPick, selectedColor, index)) {
            alert("הצבע הזה כבר נמצא בצירוף! אסור להשתמש באותו צבע פעמיים.");
            return;
        }
        secretPick[index] = selectedColor;
        paintCube(cube, selectedColor);
        showMessage("setupMessage", "");
    });

    cubesArea.appendChild(cube);
}

// פועלת כשלוחצים על "אישור והתחלת המשחק"
function confirmSecretClicked() {
    if (!isFull(secretPick)) {
        showMessage("setupMessage", "יש לצבוע את כל הקוביות");
        return;
    }
    if (hasDuplicates(secretPick)) {
        alert("אסור להשתמש באותו צבע פעמיים");
        return;
    }

    // הצירוף תקין - שומרים אותו כצירוף הסודי ומתחילים.
    // המעבר למסך המשחק מסתיר את הצירוף מהשחקן שמנחש.
    secret = secretPick;
    startGame();
}


// ----- המשחק -----

// מאפסת את כל המשתנים ומתחילה משחק חדש
function startGame() {
    attempt = 0;
    gameRows = [];
    gameOver = false;
    selectedColor = 0;

    // מנקים את הלוח וההודעות ממשחק קודם
    document.getElementById("board").innerHTML = "";
    document.getElementById("secretReveal").innerHTML = "";
    document.getElementById("endMessage").textContent = "";
    document.getElementById("endMessage").className = "";
    showMessage("gameMessage", "");
    document.getElementById("guessButton").style.display = "inline-block";

    showMessage("gameInfo", "מספר מקומות: " + numSpots + " | מספר צבעים: " + numColors +
        " | מספר ניסיונות: " + maxAttempts);

    buildPalette("gamePalette");
    showScreen("gameScreen");
    addAttemptRow();
}

// מוסיפה ללוח שורה חדשה לניסיון הבא: קוביות ריקות + אזור משוב.
// השורות הקודמות נשארות על המסך.
function addAttemptRow() {
    attempt = attempt + 1;
    currentGuess = createEmptyArray();

    let row = document.createElement("div");
    row.className = "row";

    // הכותרת של השורה, למשל "ניסיון 3"
    let label = document.createElement("span");
    label.className = "rowLabel";
    label.textContent = "ניסיון " + attempt;
    row.appendChild(label);

    // הקוביות של הניחוש
    let cubesArea = document.createElement("div");
    cubesArea.className = "cubes";
    for (let i = 0; i < numSpots; i++) {
        createGuessCube(cubesArea, i, attempt);
    }
    row.appendChild(cubesArea);

    // אזור המשוב (בהתחלה רק הכיתוב "משוב:", הקוביות יתווספו אחרי הניחוש)
    let feedbackArea = document.createElement("div");
    feedbackArea.className = "feedback";
    feedbackArea.textContent = "משוב:";
    row.appendChild(feedbackArea);
    currentFeedbackArea = feedbackArea;

    document.getElementById("board").appendChild(row);
}

// יוצרת קובייה אחת בשורת ניחוש.
// index = המקום של הקובייה, rowNumber = מספר הניסיון שהשורה שייכת אליו.
function createGuessCube(cubesArea, index, rowNumber) {
    let cube = document.createElement("div");
    cube.className = "cube";

    cube.addEventListener("click", function () {
        // אפשר לשנות רק את השורה הנוכחית, ורק כשהמשחק עוד לא נגמר
        if (gameOver || rowNumber != attempt) {
            return;
        }
        if (selectedColor == 0) {
            showMessage("gameMessage", "קודם בחר צבע מהלוח");
            return;
        }
        // אם הצבע כבר נמצא בקובייה אחרת בשורה - קופצת הודעה והצבע לא מוכנס
        if (isColorUsedElsewhere(currentGuess, selectedColor, index)) {
            alert("הצבע הזה כבר נמצא בניחוש! אסור להשתמש באותו צבע פעמיים.");
            return;
        }
        currentGuess[index] = selectedColor;
        paintCube(cube, selectedColor);
        showMessage("gameMessage", "");
    });

    cubesArea.appendChild(cube);
}

// פועלת כשלוחצים על "נחש"
function guessButtonClicked() {
    if (gameOver) {
        return;
    }

    // בדיקה 1: כל הקוביות צריכות להיות מלאות
    if (!isFull(currentGuess)) {
        showMessage("gameMessage", "יש למלא את כל הקוביות לפני שמנחשים");
        return;
    }

    // בדיקה 2: אסור שאותו צבע יופיע פעמיים בניחוש
    if (hasDuplicates(currentGuess)) {
        alert("אסור להשתמש באותו צבע פעמיים בניחוש");
        return;
    }
    showMessage("gameMessage", "");

    // משווים את הניחוש לצירוף הסודי ומציגים את המשוב
    let feedback = getFeedback(currentGuess);
    showFeedback(feedback);

    // שומרים את הניחוש והמשוב בשביל ההיסטוריה
    gameRows.push({ guess: copyArray(currentGuess), feedback: feedback });

    // סופרים כמה קוביות ירוקות יש במשוב
    let greenCount = 0;
    for (let i = 0; i < feedback.length; i++) {
        if (feedback[i] == "green") {
            greenCount = greenCount + 1;
        }
    }

    if (greenCount == numSpots) {
        endGame(true);           // כל הקוביות ירוקות - ניצחון
    } else if (attempt == maxAttempts) {
        endGame(false);          // נגמרו הניסיונות - הפסד
    } else {
        addAttemptRow();         // ממשיכים לניסיון הבא
    }
}

// משווה ניחוש לצירוף הסודי ומחזירה מערך משוב באותו אורך.
// כל מקום במערך המשוב מתאים לאותו מקום בניחוש:
//   "green"  - הצבע נכון והמקום נכון
//   "yellow" - הצבע קיים בצירוף אבל במקום אחר
//   "gray"   - הצבע לא קיים בצירוף בכלל
function getFeedback(guess) {
    let feedback = [];
    for (let i = 0; i < numSpots; i++) {
        if (guess[i] == secret[i]) {
            feedback.push("green");
        } else if (isInArray(secret, guess[i])) {
            feedback.push("yellow");
        } else {
            feedback.push("gray");
        }
    }
    return feedback;
}

// מציגה את קוביות המשוב (הקטנות) באזור המשוב של השורה הנוכחית
function showFeedback(feedback) {
    for (let i = 0; i < feedback.length; i++) {
        let fbCube = document.createElement("div");
        // לדוגמה "fbCube fb-green" - הצבע נקבע לפי ה-CSS
        fbCube.className = "fbCube fb-" + feedback[i];
        currentFeedbackArea.appendChild(fbCube);
    }
}

// מסיימת את המשחק. won = true אם השחקן ניצח, false אם הפסיד.
function endGame(won) {
    gameOver = true;

    // שומרים את המשחק במסד הנתונים (הפונקציה saveGame נמצאת בחלק 5)
    saveGame({ mode: "regular", against: gameAgainst, spots: numSpots, colors: numColors,
               secret: secret, userWon: won, rows: gameRows });
    document.getElementById("guessButton").style.display = "none";

    let endMessage = document.getElementById("endMessage");

    if (won) {
        endMessage.className = "win";
        endMessage.textContent = "כל הכבוד! פיצחת את הצירוף! מספר ניסיונות: " + attempt;
    } else {
        endMessage.className = "lose";
        endMessage.textContent = "לא נורא, נגמרו הניסיונות. זה היה הצירוף הסודי:";

        // חושפים את הצירוף הסודי: קובייה צבועה לכל מספר במערך
        let revealArea = document.getElementById("secretReveal");
        for (let i = 0; i < secret.length; i++) {
            let cube = document.createElement("div");
            cube.className = "cube";
            paintCube(cube, secret[i]);
            revealArea.appendChild(cube);
        }
    }
}

// פועלת כשלוחצים על "משחק חדש" - חוזרים למסך ההגדרות
function newGameClicked() {
    showScreen("settingsScreen");
}


// ----- חיבור הכפתורים לפונקציות -----
document.getElementById("startButton").addEventListener("click", startButtonClicked);
document.getElementById("confirmSecretButton").addEventListener("click", confirmSecretClicked);
document.getElementById("guessButton").addEventListener("click", guessButtonClicked);
document.getElementById("newGameButton").addEventListener("click", newGameClicked);


// =====================================================================
// =====================================================================
// =====================================================================
//
//                  חלק 2: משחק נגד המחשב
//        השחקן בוחר צירוף סודי, והמחשב מנסה לנחש אותו
//
// =====================================================================
// =====================================================================
// =====================================================================

// איך המחשב חושב (לפי ההוראות):
// 1. בונים מערך S עם כל הצירופים שיכולים להיות הצירוף הסודי.
// 2. המחשב מנחש ניחוש ראשון ומקבל משוב: כמה בול וכמה פגיעה.
// 3. עוברים על כל צירוף ב-S ושואלים: "אם זה היה הצירוף הסודי,
//    האם הניחוש היה מקבל בדיוק את אותו משוב?" אם לא - הצירוף בלתי אפשרי ונמחק מ-S.
// 4. סופרים איזה צבע הכי נפוץ בצירופים שנשארו ב-S.
// 5. נותנים לכל צירוף ב-S ניקוד: צירוף שבנוי מצבעים נפוצים יותר מקבל ניקוד גבוה יותר.
// 6. המחשב מנחש את הצירוף עם הניקוד הכי גבוה.
// 7. מקבלים משוב וחוזרים לשלב 3, עד שהמחשב מוצא את הצירוף.
//
// שינוי קטן מההוראות: בהוראות הניחוש הראשון הוא (אדום, אדום, כחול, כחול),
// אבל במשחק שלנו אסור לחזור על צבע. לכן הניחוש הראשון הוא הצבעים הראשונים
// ברשימה לפי הסדר, למשל עבור 4 מקומות: [1, 2, 3, 4] = אדום, ירוק, כחול, צהוב.
//
// מושגים:
//   בול   = צבע נכון במקום הנכון (קובייה ירוקה במשוב)
//   פגיעה = צבע שקיים בצירוף אבל במקום אחר (קובייה צהובה במשוב)


// ----- משתנים של המשחק נגד המחשב -----

let possibleCodes = [];       // זה המערך S - כל הצירופים שעדיין יכולים להיות הצירוף הסודי
let playerCode = [];          // הצירוף שהשחקן בונה (0 = קובייה ריקה)
let computerGuess = [];       // הניחוש הבא שהמחשב ינחש
let computerAttempts = 0;     // כמה ניחושים המחשב כבר עשה
let computerPlaying = false;  // האם המחשב כבר התחיל לנחש (ואז אסור לשנות את הצירוף)
let computerRows = [];        // כל הניחושים של המחשב והמשובים (בשביל ההיסטוריה)


// ----- פונקציות עזר לחלק 2 -----

// יוצרת עותק חדש של מערך (כדי ששינוי במערך אחד לא ישנה את השני)
function copyArray(array) {
    let newArray = [];
    for (let i = 0; i < array.length; i++) {
        newArray.push(array[i]);
    }
    return newArray;
}

// סופרת כמה "בול" יש: כמה מקומות שבהם הצבע בניחוש שווה לצבע בצירוף
function countBulls(guess, code) {
    let bulls = 0;
    for (let i = 0; i < guess.length; i++) {
        if (guess[i] == code[i]) {
            bulls = bulls + 1;
        }
    }
    return bulls;
}

// סופרת כמה "פגיעה" יש: כמה צבעים מהניחוש נמצאים בצירוף, אבל לא באותו מקום
function countHits(guess, code) {
    let hits = 0;
    for (let i = 0; i < guess.length; i++) {
        if (guess[i] != code[i] && isInArray(code, guess[i])) {
            hits = hits + 1;
        }
    }
    return hits;
}


// ----- פתיחת המשחק נגד המחשב -----

// פועלת כשלוחצים על "שחק נגד מחשב" במסך ההגדרות
function computerButtonClicked() {
    // קוראים את ההגדרות, בדיוק כמו במשחק הרגיל
    numSpots = Number(document.getElementById("spotsSelect").value);
    numColors = Number(document.getElementById("colorsSelect").value);

    // אותה בדיקה כמו במשחק הרגיל: צריך לפחות צבע אחד לכל מקום
    if (numColors < numSpots) {
        showMessage("settingsMessage", "מספר הצבעים חייב להיות גדול או שווה למספר המקומות!");
        return;
    }
    showMessage("settingsMessage", "");

    // מאפסים את כל המשתנים של המשחק נגד המחשב
    playerCode = createEmptyArray();
    computerAttempts = 0;
    computerPlaying = false;
    computerRows = [];
    selectedColor = 0;

    // בונים את לוח הצבעים ואת הקוביות הריקות של הצירוף
    buildPalette("computerPalette");
    let cubesArea = document.getElementById("computerSecretCubes");
    cubesArea.innerHTML = "";
    for (let i = 0; i < numSpots; i++) {
        createPlayerCodeCube(cubesArea, i);
    }

    // מראים את החלק של בחירת הצירוף, ומסתירים את מה ששייך לניחושים
    document.getElementById("computerSetupPart").style.display = "block";
    document.getElementById("computerStartButton").style.display = "inline-block";
    document.getElementById("computerNextButton").style.display = "none";
    document.getElementById("computerBoard").innerHTML = "";
    document.getElementById("computerEndMessage").textContent = "";
    document.getElementById("computerEndMessage").className = "";
    showMessage("computerMessage", "");
    showMessage("computerInfo", "מספר מקומות: " + numSpots + " | מספר צבעים: " + numColors);

    showScreen("computerScreen");
}

// יוצרת קובייה אחת בצירוף של השחקן. index = המקום של הקובייה.
function createPlayerCodeCube(cubesArea, index) {
    let cube = document.createElement("div");
    cube.className = "cube";

    cube.addEventListener("click", function () {
        // אחרי שהמחשב התחיל לנחש אסור לשנות את הצירוף
        if (computerPlaying) {
            return;
        }
        if (selectedColor == 0) {
            showMessage("computerMessage", "קודם בחר צבע מהלוח");
            return;
        }
        // אם הצבע כבר נמצא בקובייה אחרת - קופצת הודעה והצבע לא מוכנס
        if (isColorUsedElsewhere(playerCode, selectedColor, index)) {
            alert("הצבע הזה כבר נמצא בצירוף! אסור להשתמש באותו צבע פעמיים.");
            return;
        }
        playerCode[index] = selectedColor;
        paintCube(cube, selectedColor);
        showMessage("computerMessage", "");
    });

    cubesArea.appendChild(cube);
}

// פועלת כשלוחצים על "אישור - שהמחשב יתחיל לנחש"
function computerStartClicked() {
    if (!isFull(playerCode)) {
        showMessage("computerMessage", "יש לצבוע את כל הקוביות");
        return;
    }
    if (hasDuplicates(playerCode)) {
        alert("אסור להשתמש באותו צבע פעמיים");
        return;
    }
    showMessage("computerMessage", "");

    // הצירוף תקין. מסתירים את לוח הצבעים ואת כפתור האישור.
    computerPlaying = true;
    document.getElementById("computerSetupPart").style.display = "none";
    document.getElementById("computerStartButton").style.display = "none";

    // שלב 1: בונים את המערך S עם כל הצירופים האפשריים
    possibleCodes = [];
    buildAllCodes([]);
    showMessage("computerInfo", "המחשב בנה רשימה של " + possibleCodes.length +
        " צירופים אפשריים. למחשב יש " + maxAttempts + " ניסיונות. לחץ על \"הניחוש הבא של המחשב\" כדי לראות אותו מנחש.");

    // שלב 2: הניחוש הראשון - הצבעים הראשונים לפי הסדר: 1, 2, 3 ...
    computerGuess = [];
    for (let i = 1; i <= numSpots; i++) {
        computerGuess.push(i);
    }

    document.getElementById("computerNextButton").style.display = "inline-block";
}


// ----- שלב 1: בניית המערך S -----

// בונה את כל הצירופים האפשריים (בלי צבעים כפולים) ושומרת אותם ב-possibleCodes.
// זו פונקציה רקורסיבית (פונקציה שקוראת לעצמה):
// current הוא הצירוף שנבנה עד עכשיו. בכל קריאה מוסיפים לו צבע אחד שעוד לא נמצא בו,
// וממשיכים לבנות את שאר המקומות. כשהצירוף מגיע לאורך numSpots - הוא מוכן ונשמר.
// לדוגמה עם 3 צבעים ו-2 מקומות נקבל: [1,2] [1,3] [2,1] [2,3] [3,1] [3,2]
function buildAllCodes(current) {
    // תנאי עצירה: הצירוף מלא - שומרים עותק שלו ב-S
    if (current.length == numSpots) {
        possibleCodes.push(copyArray(current));
        return;
    }

    // מנסים להוסיף כל צבע שעוד לא נמצא בצירוף
    for (let color = 1; color <= numColors; color++) {
        if (!isInArray(current, color)) {
            current.push(color);      // מוסיפים את הצבע
            buildAllCodes(current);   // בונים את שאר הצירוף
            current.pop();            // מוציאים את הצבע כדי לנסות את הצבע הבא
        }
    }
}


// ----- ניחוש אחד של המחשב (שלבים 2-7) -----

// פועלת כשלוחצים על "הניחוש הבא של המחשב"
function computerNextClicked() {
    computerAttempts = computerAttempts + 1;

    // המחשב מנחש את computerGuess.
    // המשוב מחושב לפי הצירוף של השחקן (כמו שחקן שבודק ניחוש ועונה).
    // המחשב עצמו לא "מציץ" בצירוף - הוא מקבל רק את מספר הבול ומספר הפגיעה.
    let bulls = countBulls(computerGuess, playerCode);
    let hits = countHits(computerGuess, playerCode);

    // מציגים שורה עם הניחוש והמשוב. info = הטקסט של בול ופגיעה בשורה הזו.
    let info = addComputerRow(computerGuess, bulls, hits);

    // שומרים את הניחוש והמשוב בשביל ההיסטוריה
    computerRows.push({ guess: copyArray(computerGuess), bulls: bulls, hits: hits });

    // אם כל המקומות בול - המחשב ניצח
    if (bulls == numSpots) {
        document.getElementById("computerNextButton").style.display = "none";
        let endMessage = document.getElementById("computerEndMessage");
        endMessage.className = "lose";
        endMessage.textContent = "המחשב פיצח את הצירוף שלך! מספר ניסיונות: " + computerAttempts;
        saveGame({ mode: "computer", spots: numSpots, colors: numColors,
                   secret: playerCode, userWon: false, rows: computerRows });
        return;
    }

    // שלב 3: מוחקים מ-S את כל הצירופים שלא מתאימים למשוב
    removeImpossibleCodes(computerGuess, bulls, hits);

    // מוסיפים לטקסט של השורה כמה צירופים נשארו ב-S
    info.textContent = info.textContent + " | נשארו " + possibleCodes.length + " אפשרויות";

    // אם המחשב השתמש בכל הניסיונות (7) ולא הצליח - השחקן ניצח
    if (computerAttempts == maxAttempts) {
        document.getElementById("computerNextButton").style.display = "none";
        let endMessage = document.getElementById("computerEndMessage");
        endMessage.className = "win";
        endMessage.textContent = "ניצחת! המחשב לא הצליח לפצח את הצירוף שלך ב-" + maxAttempts + " ניסיונות.";
        saveGame({ mode: "computer", spots: numSpots, colors: numColors,
                   secret: playerCode, userWon: true, rows: computerRows });
        return;
    }

    // שלבים 4-6: בוחרים את הניחוש הבא
    computerGuess = chooseBestCode();
}

// שלב 3: משאירה ב-S רק צירופים שהיו נותנים את אותו משוב לניחוש.
// לדוגמה: אם הניחוש קיבל 0 בול ו-0 פגיעה, כל צירוף שהיה נותן לניחוש
// הזה בול או פגיעה לא יכול להיות הצירוף הסודי, ולכן הוא נמחק.
function removeImpossibleCodes(guess, bulls, hits) {
    let newList = [];
    for (let i = 0; i < possibleCodes.length; i++) {
        let code = possibleCodes[i];
        // "אם code היה הצירוף הסודי, איזה משוב הניחוש היה מקבל?"
        if (countBulls(guess, code) == bulls && countHits(guess, code) == hits) {
            newList.push(code);   // אותו משוב - הצירוף עדיין אפשרי
        }
    }
    possibleCodes = newList;
}

// שלבים 4, 5 ו-6: בוחרת את הצירוף עם הניקוד הכי גבוה מתוך S
function chooseBestCode() {
    // שלב 4: סופרים כמה פעמים כל צבע מופיע בכל הצירופים שנשארו.
    // colorCount[3] = כמה פעמים צבע מספר 3 מופיע (המקום 0 לא בשימוש).
    let colorCount = [];
    for (let color = 0; color <= numColors; color++) {
        colorCount.push(0);
    }
    for (let i = 0; i < possibleCodes.length; i++) {
        for (let j = 0; j < numSpots; j++) {
            let color = possibleCodes[i][j];
            colorCount[color] = colorCount[color] + 1;
        }
    }

    // שלב 5: הניקוד של צירוף = סכום הספירות של הצבעים שבו.
    // ככה צירוף שבנוי מצבעים נפוצים מקבל ניקוד גבוה יותר.
    // שלב 6: שומרים את הצירוף עם הניקוד הכי גבוה.
    let bestScore = -1;
    let bestCode = possibleCodes[0];
    for (let i = 0; i < possibleCodes.length; i++) {
        let score = 0;
        for (let j = 0; j < numSpots; j++) {
            score = score + colorCount[possibleCodes[i][j]];
        }
        if (score > bestScore) {
            bestScore = score;
            bestCode = possibleCodes[i];
        }
    }
    return bestCode;
}

// מוסיפה ללוח של המחשב שורה עם הניחוש שלו, קוביות המשוב ומספר הבול והפגיעה.
// מחזירה את הטקסט של בול ופגיעה כדי שאפשר יהיה להוסיף לו עוד מידע.
function addComputerRow(guess, bulls, hits) {
    let row = document.createElement("div");
    row.className = "row";

    // הכותרת, למשל "ניחוש 2"
    let label = document.createElement("span");
    label.className = "rowLabel";
    label.textContent = "ניחוש " + computerAttempts;
    row.appendChild(label);

    // הקוביות של הניחוש (מספר הצבע מתורגם לצבע אמיתי ב-paintCube)
    let cubesArea = document.createElement("div");
    cubesArea.className = "cubes";
    for (let i = 0; i < guess.length; i++) {
        let cube = document.createElement("div");
        cube.className = "cube";
        paintCube(cube, guess[i]);
        cubesArea.appendChild(cube);
    }
    row.appendChild(cubesArea);

    // אזור המשוב - קוביות קטנות כמו במשחק הרגיל
    let feedbackArea = document.createElement("div");
    feedbackArea.className = "feedback";
    feedbackArea.textContent = "משוב:";
    for (let i = 0; i < guess.length; i++) {
        let fbCube = document.createElement("div");
        if (guess[i] == playerCode[i]) {
            fbCube.className = "fbCube fb-green";
        } else if (isInArray(playerCode, guess[i])) {
            fbCube.className = "fbCube fb-yellow";
        } else {
            fbCube.className = "fbCube fb-gray";
        }
        feedbackArea.appendChild(fbCube);
    }
    row.appendChild(feedbackArea);

    // הטקסט של בול ופגיעה
    let info = document.createElement("span");
    info.className = "rowInfo";
    info.textContent = "בול: " + bulls + " | פגיעה: " + hits;
    row.appendChild(info);

    document.getElementById("computerBoard").appendChild(row);
    return info;
}


// ----- חיבור הכפתורים של חלק 2 לפונקציות -----
// (הכפתור "שחק נגד מחשב" פותח קודם מסך בחירה - ראו חלק 4. משם "משחק רגיל" מגיע לכאן)
document.getElementById("normalComputerButton").addEventListener("click", computerButtonClicked);
document.getElementById("computerStartButton").addEventListener("click", computerStartClicked);
document.getElementById("computerNextButton").addEventListener("click", computerNextClicked);
document.getElementById("computerNewGameButton").addEventListener("click", newGameClicked);


// =====================================================================
// =====================================================================
// =====================================================================
//
//                  חלק 3: משחק ברשת (שני מחשבים)
//      שני שחקנים מתחברים לשרת פייתון (server.py) דרך WebSocket
//
// =====================================================================
// =====================================================================
// =====================================================================

// איך זה עובד:
// - כל שחקן פותח את האתר במחשב שלו ומתחבר לשרת.
// - השחקן הראשון שמתחבר הוא "יוצר הצירוף" (creator), השני הוא "המנחש" (guesser).
// - יוצר הצירוף בוחר צירוף ושולח אותו לשרת. המנחש לא מקבל את הצירוף!
// - המנחש שולח כל ניחוש לשרת, השרת בודק אותו ושולח את המשוב לשני השחקנים.
// - כל ההודעות הן טקסט בפורמט JSON. JSON.stringify הופך אובייקט לטקסט,
//   ו-JSON.parse הופך טקסט בחזרה לאובייקט.


// ----- משתנים של המשחק ברשת -----

let SERVER_PORT = 8765;     // הפורט של השרת (צריך להיות זהה לזה שבקובץ server.py)
let socket = null;          // החיבור לשרת (WebSocket)
let myRole = "";            // התפקיד שלי: "creator" = יוצר הצירוף, "guesser" = המנחש
let netSecret = [];         // הצירוף שיוצר הצירוף בונה (0 = קובייה ריקה)
let netGuess = [];          // הניחוש הנוכחי של המנחש
let netAttempt = 0;         // מספר הניסיון הנוכחי
let netWaiting = false;     // האם המנחש מחכה לתשובה מהשרת (כדי שלא ישלח פעמיים)
let netGameOver = false;    // האם המשחק ברשת נגמר
let netFeedbackArea;        // אזור המשוב של השורה הנוכחית של המנחש


// ----- פתיחת המסך וחיבור לשרת -----

// פועלת כשלוחצים על "שחק ברשת (2 מחשבים)" במסך ההגדרות
function networkButtonClicked() {
    // קוראים את ההגדרות (ישמשו את יוצר הצירוף)
    numSpots = Number(document.getElementById("spotsSelect").value);
    numColors = Number(document.getElementById("colorsSelect").value);

    if (numColors < numSpots) {
        showMessage("settingsMessage", "מספר הצבעים חייב להיות גדול או שווה למספר המקומות!");
        return;
    }
    showMessage("settingsMessage", "");

    // מאפסים את המסך: רואים רק את החלק של החיבור לשרת
    myRole = "";
    netGameOver = false;
    netWaiting = false;
    document.getElementById("netConnectPart").style.display = "block";
    document.getElementById("netSecretPart").style.display = "none";
    document.getElementById("netGamePart").style.display = "none";
    document.getElementById("netBoard").innerHTML = "";
    document.getElementById("netSecretReveal").innerHTML = "";
    document.getElementById("netEndMessage").textContent = "";
    document.getElementById("netEndMessage").className = "";
    showMessage("netStatus", "");
    showMessage("netMessage", "");

    showScreen("networkScreen");
}

// פועלת כשלוחצים על "התחבר"
function netConnectClicked() {
    let address = document.getElementById("serverAddress").value;

    // מנקים את הכתובת מטעויות נפוצות, כדי שיישאר רק המחשב והפורט (למשל 192.168.1.15:8765):
    address = address.trim();                      // רווחים בהתחלה ובסוף
    address = address.replace("http://", "");      // אם כתבו http:// בהתחלה
    address = address.replace("https://", "");
    address = address.replace("ws://", "");
    address = address.split("/")[0];               // אם יש "/" בסוף
    if (address == "") {
        address = location.host;                   // השרת שממנו הגיע הדף
    }
    if (address.indexOf(":") == -1 && location.port != "") {
        address = address + ":" + SERVER_PORT;     // אם לא כתבו פורט - מוסיפים את הפורט של השרת
    }
    document.getElementById("serverAddress").value = address;

    // אם כבר יש חיבור פתוח מניסיון קודם - סוגרים אותו לפני שמתחברים מחדש
    if (socket != null) {
        socket.close();
    }

    showMessage("netStatus", "מתחבר לשרת " + address + "...");

    // יוצרים חיבור WebSocket לשרת, למשל: ws://192.168.1.15:8765/ws?token=...
    // ה-token אומר לשרת מי המשתמש, כדי שהמשחק יישמר בהיסטוריה של שני השחקנים.
    // אם האתר נפתח בחיבור מאובטח (https) - גם החיבור לשרת צריך להיות מאובטח (wss).
    let protocol = "ws://";
    if (location.protocol == "https:") {
        protocol = "wss://";
    }
    socket = new WebSocket(protocol + address + "/ws?token=" + token);

    // מחברים פונקציות לאירועים של החיבור
    socket.addEventListener("message", netMessageReceived);   // הגיעה הודעה מהשרת
    socket.addEventListener("error", function () {            // החיבור נכשל
        showMessage("netStatus", "לא הצלחתי להתחבר לשרת. בדוק שהשרת פועל ושהכתובת נכונה.");
    });
}

// שולחת הודעה לשרת. message הוא אובייקט, והוא נשלח כטקסט JSON.
function sendToServer(message) {
    socket.send(JSON.stringify(message));
}


// ----- טיפול בהודעות מהשרת -----

// פועלת בכל פעם שמגיעה הודעה מהשרת.
// לכל הודעה יש type שאומר איזה סוג הודעה זו.
function netMessageReceived(event) {
    let message = JSON.parse(event.data);

    if (message.type == "notLoggedIn") {
        // השרת לא מכיר את המשתמש - צריך להתחבר מחדש
        showMessage("netStatus", "צריך להתחבר מחדש כדי לשחק ברשת.");
        socket.close();
    } else if (message.type == "full") {
        // כבר יש שני שחקנים בשרת
        showMessage("netStatus", "כבר יש שני שחקנים מחוברים לשרת. נסה שוב אחר כך.");
        socket.close();
    } else if (message.type == "role") {
        // השרת אומר לי מה התפקיד שלי
        myRole = message.role;
        document.getElementById("netConnectPart").style.display = "none";
        if (myRole == "creator") {
            showMessage("netStatus", "מחובר! אתה יוצר הצירוף. בחר צירוף סודי ושלח אותו.");
            openNetSecret();
        } else {
            showMessage("netStatus", "מחובר! אתה המנחש. ממתין שהשחקן השני יבחר צירוף...");
        }
    } else if (message.type == "partner") {
        // (רק ליוצר הצירוף) השחקן השני התחבר
        showMessage("netMessage", "השחקן השני התחבר: " + message.partner);
    } else if (message.type == "start") {
        // (רק למנחש) הצירוף מוכן - מתחילים לנחש עם ההגדרות של יוצר הצירוף
        numSpots = message.spots;
        numColors = message.colors;
        startNetGuessing();
    } else if (message.type == "feedback") {
        // השרת בדק ניחוש ושלח משוב
        showNetFeedback(message.guess, message.feedback, message.attempt);
    } else if (message.type == "end") {
        // המשחק נגמר (ניצחון או הפסד)
        endNetGame(message.won, message.attempt, message.secret);
    } else if (message.type == "left") {
        // השחקן השני התנתק
        if (!netGameOver) {
            netGameOver = true;
            showMessage("netStatus", "השחקן השני התנתק. המשחק הופסק.");
            document.getElementById("netSecretPart").style.display = "none";
            document.getElementById("netGuessButton").style.display = "none";
        }
        socket.close();
    }
}


// ----- יוצר הצירוף -----

// מכינה את לוח הצבעים והקוביות שבהם יוצר הצירוף בוחר את הצירוף
function openNetSecret() {
    netSecret = createEmptyArray();
    selectedColor = 0;
    buildPalette("netSecretPalette");

    let cubesArea = document.getElementById("netSecretCubes");
    cubesArea.innerHTML = "";
    for (let i = 0; i < numSpots; i++) {
        createNetSecretCube(cubesArea, i);
    }
    document.getElementById("netSecretPart").style.display = "block";
}

// יוצרת קובייה אחת בצירוף של יוצר הצירוף. index = המקום של הקובייה.
function createNetSecretCube(cubesArea, index) {
    let cube = document.createElement("div");
    cube.className = "cube";

    cube.addEventListener("click", function () {
        if (selectedColor == 0) {
            showMessage("netMessage", "קודם בחר צבע מהלוח");
            return;
        }
        // אם הצבע כבר נמצא בקובייה אחרת - קופצת הודעה והצבע לא מוכנס
        if (isColorUsedElsewhere(netSecret, selectedColor, index)) {
            alert("הצבע הזה כבר נמצא בצירוף! אסור להשתמש באותו צבע פעמיים.");
            return;
        }
        netSecret[index] = selectedColor;
        paintCube(cube, selectedColor);
        showMessage("netMessage", "");
    });

    cubesArea.appendChild(cube);
}

// פועלת כשלוחצים על "שלח את הצירוף"
function netSendSecretClicked() {
    if (!isFull(netSecret)) {
        showMessage("netMessage", "יש לצבוע את כל הקוביות");
        return;
    }
    if (hasDuplicates(netSecret)) {
        alert("אסור להשתמש באותו צבע פעמיים");
        return;
    }

    // שולחים לשרת את הצירוף ואת ההגדרות
    sendToServer({ type: "secret", secret: netSecret, spots: numSpots, colors: numColors });

    // מסתירים את בחירת הצירוף ומראים את הלוח (בלי לוח צבעים ובלי כפתור נחש,
    // כי יוצר הצירוף רק צופה בניחושים של השחקן השני)
    document.getElementById("netSecretPart").style.display = "none";
    document.getElementById("netGamePart").style.display = "block";
    document.getElementById("netGuessPalette").innerHTML = "";
    document.getElementById("netGuessButton").style.display = "none";
    showMessage("netStatus", "הצירוף נשלח! כאן תראה את הניחושים של השחקן השני.");
    showMessage("netMessage", "");
}


// ----- המנחש -----

// מתחילה את הניחושים של המנחש
function startNetGuessing() {
    netAttempt = 0;
    selectedColor = 0;
    showMessage("netStatus", "הצירוף מוכן! מספר מקומות: " + numSpots + " | מספר צבעים: " +
        numColors + " | מספר ניסיונות: " + maxAttempts);

    buildPalette("netGuessPalette");
    document.getElementById("netGamePart").style.display = "block";
    document.getElementById("netGuessButton").style.display = "inline-block";
    addNetGuessRow();
}

// מוסיפה שורה חדשה עם קוביות ריקות לניסיון הבא של המנחש
function addNetGuessRow() {
    netAttempt = netAttempt + 1;
    netGuess = createEmptyArray();

    let row = document.createElement("div");
    row.className = "row";

    let label = document.createElement("span");
    label.className = "rowLabel";
    label.textContent = "ניסיון " + netAttempt;
    row.appendChild(label);

    let cubesArea = document.createElement("div");
    cubesArea.className = "cubes";
    for (let i = 0; i < numSpots; i++) {
        createNetGuessCube(cubesArea, i, netAttempt);
    }
    row.appendChild(cubesArea);

    // אזור המשוב - הקוביות הקטנות יתווספו כשהשרת ישלח משוב
    let feedbackArea = document.createElement("div");
    feedbackArea.className = "feedback";
    feedbackArea.textContent = "משוב:";
    row.appendChild(feedbackArea);
    netFeedbackArea = feedbackArea;

    document.getElementById("netBoard").appendChild(row);
}

// יוצרת קובייה אחת בשורת ניחוש של המנחש
function createNetGuessCube(cubesArea, index, rowNumber) {
    let cube = document.createElement("div");
    cube.className = "cube";

    cube.addEventListener("click", function () {
        // אפשר לשנות רק את השורה הנוכחית, ורק כשלא מחכים לשרת
        if (netGameOver || netWaiting || rowNumber != netAttempt) {
            return;
        }
        if (selectedColor == 0) {
            showMessage("netMessage", "קודם בחר צבע מהלוח");
            return;
        }
        if (isColorUsedElsewhere(netGuess, selectedColor, index)) {
            alert("הצבע הזה כבר נמצא בניחוש! אסור להשתמש באותו צבע פעמיים.");
            return;
        }
        netGuess[index] = selectedColor;
        paintCube(cube, selectedColor);
        showMessage("netMessage", "");
    });

    cubesArea.appendChild(cube);
}

// פועלת כשהמנחש לוחץ על "נחש"
function netGuessClicked() {
    if (netGameOver || netWaiting) {
        return;
    }
    if (!isFull(netGuess)) {
        showMessage("netMessage", "יש למלא את כל הקוביות לפני שמנחשים");
        return;
    }
    if (hasDuplicates(netGuess)) {
        alert("אסור להשתמש באותו צבע פעמיים בניחוש");
        return;
    }
    showMessage("netMessage", "");

    // שולחים את הניחוש לשרת ומחכים לתשובה
    netWaiting = true;
    sendToServer({ type: "guess", guess: netGuess });
}


// ----- משוב וסוף משחק (לשני השחקנים) -----

// מציגה את המשוב שהשרת שלח
function showNetFeedback(guess, feedback, attempt) {
    if (myRole == "guesser") {
        // המנחש: מוסיפים את קוביות המשוב לשורה הנוכחית
        addFeedbackCubes(netFeedbackArea, feedback);
        netWaiting = false;

        // סופרים קוביות ירוקות. אם המשחק לא נגמר - מוסיפים שורה חדשה.
        let greenCount = 0;
        for (let i = 0; i < feedback.length; i++) {
            if (feedback[i] == "green") {
                greenCount = greenCount + 1;
            }
        }
        if (greenCount < numSpots && attempt < maxAttempts) {
            addNetGuessRow();
        }
    } else {
        // יוצר הצירוף: בונים שורה שמראה את הניחוש של השחקן השני ואת המשוב
        let row = document.createElement("div");
        row.className = "row";

        let label = document.createElement("span");
        label.className = "rowLabel";
        label.textContent = "ניסיון " + attempt;
        row.appendChild(label);

        let cubesArea = document.createElement("div");
        cubesArea.className = "cubes";
        for (let i = 0; i < guess.length; i++) {
            let cube = document.createElement("div");
            cube.className = "cube";
            paintCube(cube, guess[i]);
            cubesArea.appendChild(cube);
        }
        row.appendChild(cubesArea);

        let feedbackArea = document.createElement("div");
        feedbackArea.className = "feedback";
        feedbackArea.textContent = "משוב:";
        addFeedbackCubes(feedbackArea, feedback);
        row.appendChild(feedbackArea);

        document.getElementById("netBoard").appendChild(row);
    }
}

// מוסיפה קוביות משוב קטנות לאזור משוב (לפי מערך כמו ["green", "gray", "yellow"])
function addFeedbackCubes(feedbackArea, feedback) {
    for (let i = 0; i < feedback.length; i++) {
        let fbCube = document.createElement("div");
        fbCube.className = "fbCube fb-" + feedback[i];
        feedbackArea.appendChild(fbCube);
    }
}

// מסיימת את המשחק ברשת. ההודעה שונה לכל שחקן.
function endNetGame(won, attempt, secretCode) {
    netGameOver = true;
    document.getElementById("netGuessButton").style.display = "none";
    let endMessage = document.getElementById("netEndMessage");

    if (myRole == "guesser") {
        if (won) {
            endMessage.className = "win";
            endMessage.textContent = "כל הכבוד! פיצחת את הצירוף! מספר ניסיונות: " + attempt;
        } else {
            endMessage.className = "lose";
            endMessage.textContent = "לא נורא, נגמרו הניסיונות. זה היה הצירוף הסודי:";
            // רק עכשיו, בסוף המשחק, המנחש מקבל מהשרת את הצירוף הסודי
            let revealArea = document.getElementById("netSecretReveal");
            for (let i = 0; i < secretCode.length; i++) {
                let cube = document.createElement("div");
                cube.className = "cube";
                paintCube(cube, secretCode[i]);
                revealArea.appendChild(cube);
            }
        }
    } else {
        if (won) {
            endMessage.className = "lose";
            endMessage.textContent = "השחקן השני פיצח את הצירוף שלך! מספר ניסיונות: " + attempt;
        } else {
            endMessage.className = "win";
            endMessage.textContent = "ניצחת! השחקן השני לא הצליח לפצח את הצירוף שלך.";
        }
    }

    // המשחק נגמר - סוגרים את החיבור כדי שהשרת יהיה מוכן למשחק הבא
    socket.close();
}

// פועלת כשלוחצים על "משחק חדש" במסך הרשת
function netNewGameClicked() {
    netGameOver = true;
    // אם עדיין מחוברים לשרת - מתנתקים
    if (socket != null) {
        socket.close();
    }
    showScreen("settingsScreen");
}


// ----- חיבור הכפתורים של חלק 3 לפונקציות -----
document.getElementById("networkButton").addEventListener("click", networkButtonClicked);
document.getElementById("netConnectButton").addEventListener("click", netConnectClicked);
document.getElementById("netSendSecretButton").addEventListener("click", netSendSecretClicked);
document.getElementById("netGuessButton").addEventListener("click", netGuessClicked);
document.getElementById("netNewGameButton").addEventListener("click", netNewGameClicked);


// =====================================================================
// =====================================================================
// =====================================================================
//
//          חלק 4: בחירת סוג המשחק נגד המחשב + משחק "צירוף על דף"
//      השחקן רושם צירוף על דף, והמחשב לא יודע אותו בכלל.
//      אחרי כל ניחוש השחקן נותן למחשב משוב, והמחשב ממשיך לנחש לפיו.
//
// =====================================================================
// =====================================================================
// =====================================================================

// למה צריך את המשחק הזה?
// במשחק הרגיל נגד המחשב, השחקן בוחר צירוף על המסך, ולכן הצירוף נמצא בתוך הקוד.
// מישהו יכול לחשוד שהמחשב "מציץ" בו. כאן הצירוף רשום רק על דף,
// והמחשב יודע רק את מה שהשחקן אומר לו במשוב - וכך רואים שהוא באמת מנחש לבד.
//
// המחשב משתמש בדיוק באותה שיטה כמו בחלק 2, ובאותן פונקציות:
// buildAllCodes (בניית S), removeImpossibleCodes (מחיקת צירופים בלתי אפשריים)
// ו-chooseBestCode (בחירת הניחוש לפי הצבעים הנפוצים).


// ----- משתנים של משחק "צירוף על דף" -----
// (possibleCodes, computerGuess ו-computerAttempts הם משתנים מחלק 2, ומשתמשים בהם גם כאן)

let paperBullsSelect;        // רשימת הבחירה של מספר הבול בשורה הנוכחית
let paperHitsSelect;         // רשימת הבחירה של מספר הפגיעה בשורה הנוכחית
let paperGameOver = false;   // האם המשחק נגמר
let paperFixing = false;     // האם השחקן עכשיו מתקן תשובות (אחרי שהתשובות סתרו זו את זו)

// ההיסטוריה של המשחק - כל הניחושים של המחשב והתשובות של השחקן.
// paperGuesses[2] = הניחוש השלישי, paperBullsSelects[2] = רשימת הבול שלו, וכן הלאה.
// שומרים את רשימות הבחירה עצמן (ולא רק את המספרים), כדי שאפשר יהיה לתקן תשובה ישנה.
let paperGuesses = [];
let paperBullsSelects = [];
let paperHitsSelects = [];
let paperInfoText;           // הטקסט של בול/פגיעה בשורה הנוכחית (כדי להוסיף לו "נשארו X אפשרויות")
let paperRightButton;        // הכפתור "המחשב צדק!" של השורה הנוכחית


// ----- מסך בחירת סוג המשחק נגד המחשב -----

// פועלת כשלוחצים על "שחק נגד מחשב" במסך ההגדרות
function openComputerModes() {
    numSpots = Number(document.getElementById("spotsSelect").value);
    numColors = Number(document.getElementById("colorsSelect").value);

    // אותה בדיקה כמו בשאר המשחקים
    if (numColors < numSpots) {
        showMessage("settingsMessage", "מספר הצבעים חייב להיות גדול או שווה למספר המקומות!");
        return;
    }
    showMessage("settingsMessage", "");
    showScreen("computerModeScreen");
}


// ----- פתיחת משחק "צירוף על דף" -----

// פועלת כשלוחצים על "צירוף על דף - אני נותן משוב"
function paperModeClicked() {
    paperGameOver = false;
    paperFixing = false;
    computerAttempts = 0;
    paperGuesses = [];
    paperBullsSelects = [];
    paperHitsSelects = [];
    document.getElementById("paperSendButton").textContent = "שלח משוב";

    // ההסבר לשחקן: כמה צבעים לרשום ומאילו צבעים
    showMessage("paperInfo", "רשום על דף צירוף סודי של " + numSpots +
        " צבעים, מתוך הצבעים האלה, בלי לחזור על אותו צבע פעמיים. אל תראה אותו למחשב! " +
        "שים לב: מקום 1 הוא הימני ביותר (כמו שקוראים בעברית). למחשב יש " + maxAttempts + " ניסיונות.");

    // מציגים את הצבעים שבמשחק (רק להצגה - לא לוחצים עליהם)
    let colorsArea = document.getElementById("paperColors");
    colorsArea.innerHTML = "";
    for (let colorNumber = 1; colorNumber <= numColors; colorNumber++) {
        let item = document.createElement("div");
        item.className = "colorItem";

        let dot = document.createElement("div");
        dot.className = "colorDot";
        dot.style.backgroundColor = colorCodes[colorNumber - 1];
        item.appendChild(dot);

        let name = document.createElement("span");
        name.textContent = colorNames[colorNumber - 1];
        item.appendChild(name);

        colorsArea.appendChild(item);
    }

    // בהתחלה רואים רק את ההסבר ואת כפתור ההתחלה
    document.getElementById("paperIntroPart").style.display = "block";
    document.getElementById("paperHelp").style.display = "none";
    document.getElementById("paperSendButton").style.display = "none";
    document.getElementById("paperBoard").innerHTML = "";
    document.getElementById("paperEndMessage").textContent = "";
    document.getElementById("paperEndMessage").className = "";
    showMessage("paperMessage", "");

    showScreen("paperScreen");
}

// פועלת כשלוחצים על "רשמתי צירוף - שהמחשב יתחיל לנחש"
function paperStartClicked() {
    document.getElementById("paperIntroPart").style.display = "none";
    document.getElementById("paperHelp").style.display = "block";
    document.getElementById("paperSendButton").style.display = "inline-block";

    // שלב 1: בונים את המערך S עם כל הצירופים האפשריים (הפונקציה מחלק 2)
    possibleCodes = [];
    buildAllCodes([]);

    // שלב 2: הניחוש הראשון - הצבעים הראשונים לפי הסדר: 1, 2, 3 ...
    computerGuess = [];
    for (let i = 1; i <= numSpots; i++) {
        computerGuess.push(i);
    }
    showPaperGuess();
}


// ----- הצגת ניחוש של המחשב -----

// מוסיפה שורה עם הניחוש של המחשב ועם שתי רשימות בחירה למשוב: בול ופגיעה
function showPaperGuess() {
    computerAttempts = computerAttempts + 1;

    let row = document.createElement("div");
    row.className = "row";

    let label = document.createElement("span");
    label.className = "rowLabel";
    label.textContent = "ניחוש " + computerAttempts;
    row.appendChild(label);

    // הקוביות של הניחוש של המחשב
    let cubesArea = document.createElement("div");
    cubesArea.className = "cubes";
    for (let i = 0; i < numSpots; i++) {
        let cube = document.createElement("div");
        cube.className = "cube numbered";
        paintCube(cube, computerGuess[i]);
        cube.textContent = i + 1;     // מספר המקום - כדי שיהיה ברור שמקום 1 הוא הימני
        cubesArea.appendChild(cube);
    }
    row.appendChild(cubesArea);

    // אזור המשוב - השחקן בוחר מספרים: כמה בול וכמה פגיעה
    let feedbackArea = document.createElement("div");
    feedbackArea.className = "feedback";

    let bullsLabel = document.createElement("span");
    bullsLabel.textContent = "בול:";
    feedbackArea.appendChild(bullsLabel);
    paperBullsSelect = createNumberSelect(numSpots);
    feedbackArea.appendChild(paperBullsSelect);

    let hitsLabel = document.createElement("span");
    hitsLabel.textContent = "פגיעה:";
    feedbackArea.appendChild(hitsLabel);
    paperHitsSelect = createNumberSelect(numSpots);
    feedbackArea.appendChild(paperHitsSelect);

    // שומרים את הניחוש ואת רשימות הבחירה שלו בהיסטוריה
    paperGuesses.push(computerGuess);
    paperBullsSelects.push(paperBullsSelect);
    paperHitsSelects.push(paperHitsSelect);

    row.appendChild(feedbackArea);

    // מקום לטקסט "נשארו X אפשרויות" (יתמלא אחרי שליחת המשוב)
    paperInfoText = document.createElement("span");
    paperInfoText.className = "rowInfo";
    row.appendChild(paperInfoText);

    // כפתור קטן לאישור שהמחשב ניחש נכון (כדי לא לצבוע את כל הקוביות בירוק אחת אחת)
    paperRightButton = document.createElement("button");
    paperRightButton.className = "rightButton";
    paperRightButton.textContent = "✓ המחשב צדק!";
    paperRightButton.addEventListener("click", paperRightClicked);
    row.appendChild(paperRightButton);

    document.getElementById("paperBoard").appendChild(row);
}

// יוצרת רשימת בחירה (select) עם המספרים מ-0 ועד max
function createNumberSelect(max) {
    let select = document.createElement("select");
    for (let number = 0; number <= max; number++) {
        let option = document.createElement("option");
        option.value = number;
        option.textContent = number;
        select.appendChild(option);
    }
    return select;
}

// פועלת כשלוחצים על "המחשב צדק!" - המחשב ניחש את הצירוף
function paperRightClicked() {
    if (paperGameOver) {
        return;
    }

    // כל המקומות בול: בול = מספר המקומות, פגיעה = 0
    paperBullsSelect.value = numSpots;
    paperHitsSelect.value = 0;
    lockAllAnswers(true);
    paperRightButton.style.display = "none";
    showMessage("paperMessage", "");

    endPaperGame("המחשב ניחש את הצירוף שלך! מספר ניסיונות: " + computerAttempts, "lose");
}


// ----- קבלת המשוב מהשחקן -----

// פועלת כשלוחצים על "שלח משוב" (או "בדוק שוב" - אחרי תיקון תשובות)
function paperSendClicked() {
    if (paperGameOver) {
        return;
    }

    // בדיקה: בכל תשובה, בול + פגיעה לא יכולים להיות יותר ממספר המקומות
    for (let i = 0; i < paperGuesses.length; i++) {
        let bulls = Number(paperBullsSelects[i].value);
        let hits = Number(paperHitsSelects[i].value);
        if (bulls + hits > numSpots) {
            alert("בניחוש " + (i + 1) + ": בול + פגיעה לא יכולים להיות יותר מ-" + numSpots + ". " +
                "כל צבע נספר פעם אחת בלבד: צבע שהוא בול - לא סופרים אותו גם כפגיעה.");
            return;
        }
        // בדיקה: אם כל הצבעים חוץ מאחד הם בול, הצבע האחרון לא יכול להיות פגיעה,
        // כי המקום הפנוי היחיד הוא המקום שלו. (למשל עם 4 מקומות: 3 בול ו-1 פגיעה זה בלתי אפשרי)
        if (bulls == numSpots - 1 && hits == 1) {
            alert("בניחוש " + (i + 1) + ": אי אפשר שיהיו " + bulls + " בול ו-1 פגיעה. " +
                "אם כל הצבעים חוץ מאחד במקום הנכון, הצבע האחרון לא יכול להיות במקום אחר. " +
                "בדוק שלא ספרת צבע שהוא בול גם כפגיעה.");
            return;
        }
    }

    // נועלים את כל התשובות ומסתירים את הכפתור "המחשב צדק!"
    lockAllAnswers(true);
    paperRightButton.style.display = "none";

    // אם בניחוש האחרון כל המקומות בול - המחשב ניחש את הצירוף!
    if (Number(paperBullsSelect.value) == numSpots) {
        showMessage("paperMessage", "");
        endPaperGame("המחשב ניחש את הצירוף שלך! מספר ניסיונות: " + computerAttempts, "lose");
        return;
    }

    // שלב 3: בונים את S מחדש ומוחקים ממנו כל צירוף שלא מתאים לאחת התשובות.
    // (בונים מחדש בכל פעם, כדי שאם השחקן תיקן תשובה ישנה - המחשב ישתמש בתשובה המתוקנת)
    applyAllAnswers(-1);
    paperInfoText.textContent = "נשארו " + possibleCodes.length + " אפשרויות";

    // לא נשאר אף צירוף - התשובות סותרות זו את זו, כלומר יש טעות באחת מהן.
    // לא מסיימים את המשחק: נותנים לשחקן לתקן את התשובות.
    if (possibleCodes.length == 0) {
        startFixing();
        return;
    }

    // הכל תקין - יוצאים ממצב תיקון (אם היינו בו)
    if (paperFixing) {
        paperFixing = false;
        document.getElementById("paperSendButton").textContent = "שלח משוב";
    }
    showMessage("paperMessage", "");

    // אם המחשב השתמש בכל הניסיונות (7) ולא הצליח - השחקן ניצח
    if (computerAttempts == maxAttempts) {
        endPaperGame("ניצחת! המחשב לא הצליח לנחש את הצירוף שלך ב-" + maxAttempts + " ניסיונות.", "win");
        return;
    }

    // שלבים 4-6: בוחרים את הניחוש הבא (הפונקציה מחלק 2) ומציגים אותו
    computerGuess = chooseBestCode();
    showPaperGuess();
}

// בונה את S מחדש, ומוחקת ממנו כל צירוף שלא מתאים לתשובות של השחקן.
// skip = מספר תשובה לדלג עליה (או -1 כדי להשתמש בכל התשובות).
// הדילוג משמש כדי לבדוק איזו תשובה כנראה שגויה.
function applyAllAnswers(skip) {
    possibleCodes = [];
    buildAllCodes([]);
    for (let i = 0; i < paperGuesses.length; i++) {
        if (i != skip) {
            let bulls = Number(paperBullsSelects[i].value);
            let hits = Number(paperHitsSelects[i].value);
            removeImpossibleCodes(paperGuesses[i], bulls, hits);
        }
    }
}

// נועלת (lock = true) או פותחת (lock = false) את כל רשימות הבחירה של התשובות
function lockAllAnswers(lock) {
    for (let i = 0; i < paperGuesses.length; i++) {
        paperBullsSelects[i].disabled = lock;
        paperHitsSelects[i].disabled = lock;
    }
}

// התשובות סותרות זו את זו - פותחים את כל התשובות לתיקון,
// ומחפשים אילו תשובות כנראה שגויות: תשובה שאם מתעלמים ממנה - כן נשאר צירוף אפשרי.
function startFixing() {
    paperFixing = true;

    let suspects = "";
    for (let i = 0; i < paperGuesses.length; i++) {
        applyAllAnswers(i);
        if (possibleCodes.length > 0) {
            if (suspects != "") {
                suspects = suspects + ", ";
            }
            suspects = suspects + (i + 1);
        }
    }

    let text = "אין אף צירוף שמתאים לכל התשובות שנתת, כלומר באחת התשובות יש טעות. " +
        "טעות נפוצה: לספור צבע שהוא בול גם כפגיעה. ";
    if (suspects != "") {
        text = text + "בדוק במיוחד את התשובות לניחושים: " + suspects + ". ";
    }
    text = text + "תקן את התשובה השגויה ולחץ \"בדוק שוב\".";
    showMessage("paperMessage", text);

    lockAllAnswers(false);
    document.getElementById("paperSendButton").textContent = "בדוק שוב";
}

// מסיימת את המשחק ומציגה הודעה. className = "win" או "lose" (קובע את צבע ההודעה)
function endPaperGame(text, className) {
    paperGameOver = true;

    // שומרים את המשחק בהיסטוריה. "win" = השחקן ניצח (המחשב לא הצליח לנחש).
    // את הצירוף המחשב לא יודע (הוא על הדף!) - הוא ידוע רק אם המחשב ניחש אותו, ואז זה הניחוש האחרון.
    let rows = [];
    for (let i = 0; i < paperGuesses.length; i++) {
        rows.push({ guess: paperGuesses[i], bulls: Number(paperBullsSelects[i].value),
                    hits: Number(paperHitsSelects[i].value) });
    }
    let code = null;
    if (className != "win") {
        code = paperGuesses[paperGuesses.length - 1];
    }
    saveGame({ mode: "paper", spots: numSpots, colors: numColors,
               secret: code, userWon: className == "win", rows: rows });

    document.getElementById("paperSendButton").style.display = "none";
    let endMessage = document.getElementById("paperEndMessage");
    endMessage.className = className;
    endMessage.textContent = text;
}


// ----- חיבור הכפתורים של חלק 4 לפונקציות -----
document.getElementById("computerButton").addEventListener("click", openComputerModes);
document.getElementById("paperComputerButton").addEventListener("click", paperModeClicked);
document.getElementById("computerModeBackButton").addEventListener("click", newGameClicked);
document.getElementById("paperStartButton").addEventListener("click", paperStartClicked);
document.getElementById("paperSendButton").addEventListener("click", paperSendClicked);
document.getElementById("paperNewGameButton").addEventListener("click", newGameClicked);


// =====================================================================
// =====================================================================
// =====================================================================
//
//              חלק 5: משתמשים, התחברות והיסטוריית משחקים
//         (מדבר עם השרת server.py, ששומר הכל במסד הנתונים)
//
// =====================================================================
// =====================================================================
// =====================================================================

// איך זה עובד:
// - בכניסה לאתר השחקן מתחבר עם שם משתמש וסיסמה. בפעם הראשונה המשתמש נוצר.
// - השרת מחזיר "כרטיס כניסה" (token). שומרים אותו, ושולחים אותו בכל בקשה לשרת,
//   כדי שהשרת ידע מי המשתמש בלי לשלוח שוב את הסיסמה.
// - בסוף כל משחק שולחים אותו לשרת, והשרת שומר אותו במסד הנתונים (המשחק ברשת נשמר ע"י השרת עצמו).
// - בלשונית "ההיסטוריה שלי" מבקשים מהשרת את כל המשחקים של המשתמש ומציגים אותם.
//
// fetch שולחת בקשה לשרת. התשובה מגיעה אחרי זמן מה, ולכן נותנים לה פונקציה
// שתופעל כשהתשובה מגיעה (בעזרת then).


// ----- משתנים של חלק 5 -----

let token = "";          // "כרטיס הכניסה" שהשרת נתן למשתמש אחרי ההתחברות
let currentUser = "";    // שם המשתמש המחובר


// ----- פונקציות עזר לחלק 5 -----

// שולחת בקשה לשרת. method = "GET" (לקבל מידע) או "POST" (לשלוח מידע).
// url = הכתובת בשרת, למשל "/api/login". body = המידע לשליחה (או null).
// onDone = פונקציה שתקבל את התשובה של השרת (אובייקט).
function apiRequest(method, url, body, onDone) {
    let options = {
        method: method,
        headers: { "Content-Type": "application/json", "Authorization": "Bearer " + token }
    };
    if (body != null) {
        options.body = JSON.stringify(body);
    }
    fetch(url, options)
        .then(function (response) {
            return response.json();          // הופכים את התשובה (טקסט JSON) לאובייקט
        })
        .then(function (data) {
            onDone(data);
        })
        .catch(function () {
            onDone({ ok: false, error: "אין חיבור לשרת. בדוק שהשרת (server.py) פועל." });
        });
}

// שומרת את ה-token בדפדפן, כדי שהמשתמש יישאר מחובר גם אחרי רענון הדף.
// (try ו-catch - כי בחלק מהדפדפנים אסור לשמור, ואז פשוט לא שומרים)
function rememberToken(value) {
    try {
        if (value == "") {
            localStorage.removeItem("bullsToken");
        } else {
            localStorage.setItem("bullsToken", value);
        }
    } catch (error) {
        // לא נורא - המשתמש יצטרך להתחבר שוב אחרי רענון
    }
}

// קוראת את ה-token ששמרנו בדפדפן (או "" אם אין)
function loadToken() {
    try {
        let saved = localStorage.getItem("bullsToken");
        if (saved != null) {
            return saved;
        }
    } catch (error) {
        // אין גישה לזיכרון של הדפדפן
    }
    return "";
}


// ----- התחברות והתנתקות -----

// פועלת כשלוחצים על "כניסה"
function loginClicked() {
    let username = document.getElementById("usernameInput").value.trim();
    let password = document.getElementById("passwordInput").value;

    if (username == "" || password == "") {
        showMessage("loginMessage", "יש להקליד שם משתמש וסיסמה");
        return;
    }
    showMessage("loginMessage", "מתחבר...");

    apiRequest("POST", "/api/login", { username: username, password: password }, function (data) {
        if (!data.ok) {
            showMessage("loginMessage", data.error);
            return;
        }
        token = data.token;
        rememberToken(token);
        document.getElementById("passwordInput").value = "";
        enterGame(data.username, data.isNew);
    });
}

// מציגה את פס המשתמש ואת מסך ההגדרות - אחרי התחברות מוצלחת
function enterGame(username, isNew) {
    currentUser = username;
    document.getElementById("userNameText").textContent = username;
    document.getElementById("userBar").style.display = "flex";
    showMessage("loginMessage", "");
    if (isNew) {
        showMessage("settingsMessage", "המשתמש " + username + " נוצר בהצלחה. ברוך הבא!");
    } else {
        showMessage("settingsMessage", "");
    }
    showScreen("settingsScreen");
}

// אם באמצע משחק ברשת - מתנתקים ממנו (כשעוברים להיסטוריה או מתנתקים)
function leaveNetworkGame() {
    if (socket != null) {
        netGameOver = true;
        socket.close();
    }
}

// פועלת כשלוחצים על "התנתק"
function logoutClicked() {
    leaveNetworkGame();
    apiRequest("POST", "/api/logout", null, function (data) {
        // לא משנה מה השרת ענה - בכל מקרה מתנתקים
    });
    token = "";
    currentUser = "";
    rememberToken("");
    document.getElementById("userBar").style.display = "none";
    showScreen("loginScreen");
}


// ----- שמירת משחק -----

// שולחת לשרת משחק שנגמר. game הוא אובייקט עם: mode (סוג המשחק), against (נגד מי),
// spots, colors, secret (הצירוף), userWon (האם המשתמש ניצח), rows (כל הניחושים).
function saveGame(game) {
    apiRequest("POST", "/api/games", game, function (data) {
        if (!data.ok) {
            console.log("המשחק לא נשמר: " + data.error);
        }
    });
}


// ----- ההיסטוריה -----

// פועלת כשלוחצים על "ההיסטוריה שלי"
function historyClicked() {
    leaveNetworkGame();
    document.getElementById("historyList").innerHTML = "";
    showMessage("historyMessage", "טוען...");
    showScreen("historyScreen");

    apiRequest("GET", "/api/games", null, function (data) {
        if (!data.ok) {
            showMessage("historyMessage", data.error);
            return;
        }
        if (data.games.length == 0) {
            showMessage("historyMessage", "עוד לא שיחקת אף משחק.");
            return;
        }
        showMessage("historyMessage", "");
        for (let i = 0; i < data.games.length; i++) {
            addHistoryItem(data.games[i]);
        }
    });
}

// מוסיפה לרשימה משחק אחד: הצירוף, התאריך והשעה, ומי ניצח
function addHistoryItem(game) {
    let item = document.createElement("div");
    item.className = "historyItem";

    // הצירוף - קוביות קטנות
    item.appendChild(createSmallCubes(game.secret, game.spots));

    // התאריך והשעה
    let date = document.createElement("span");
    date.className = "historyDate";
    date.textContent = formatDate(game.played_at);
    item.appendChild(date);

    // מי ניצח: אם המשתמש ניצח - בירוק עם "(אתה)", אחרת - באדום
    let winner = document.createElement("span");
    if (game.winner == currentUser) {
        winner.className = "historyWinner winnerMe";
        winner.textContent = game.winner + " (אתה)";
    } else {
        winner.className = "historyWinner winnerOther";
        winner.textContent = game.winner;
    }
    item.appendChild(winner);

    // לחיצה על המשחק פותחת אותו על כל המסך
    item.addEventListener("click", function () {
        showGameDetail(game);
    });

    document.getElementById("historyList").appendChild(item);
}

// יוצרת שורה של קוביות קטנות לצירוף. אם הצירוף לא ידוע (צירוף על דף שהמחשב לא ניחש) - סימני שאלה.
function createSmallCubes(code, spots) {
    let area = document.createElement("div");
    area.className = "cubes";
    for (let i = 0; i < spots; i++) {
        let cube = document.createElement("div");
        cube.className = "smallCube";
        if (code == null) {
            cube.textContent = "?";
        } else {
            paintCube(cube, code[i]);
        }
        area.appendChild(cube);
    }
    return area;
}

// הופכת את הזמן ששמור במסד הנתונים לתאריך ושעה בעברית, בשעון של המחשב שלנו
function formatDate(text) {
    let date = new Date(text);
    let time = date.toLocaleTimeString("he-IL", { hour: "2-digit", minute: "2-digit" });
    return date.toLocaleDateString("he-IL") + " " + time;
}

// שם בעברית לכל סוג משחק
function modeName(mode) {
    if (mode == "regular") {
        return "משחק רגיל";
    } else if (mode == "computer") {
        return "משחק נגד המחשב";
    } else if (mode == "paper") {
        return "משחק נגד המחשב - צירוף על דף";
    }
    return "משחק ברשת";
}


// ----- משחק אחד על כל המסך -----

// מציגה את כל הניחושים והמשובים של משחק מההיסטוריה
function showGameDetail(game) {
    // הכותרת: סוג המשחק, ונגד מי (במשחקים נגד המחשב זה כבר כתוב בשם של סוג המשחק)
    let title = modeName(game.mode);
    if (game.mode == "regular" || game.mode == "network") {
        title = title + " נגד " + game.opponent;
    }
    document.getElementById("detailTitle").textContent = title;

    let winnerText = game.winner;
    if (game.winner == currentUser) {
        winnerText = game.winner + " (אתה)";
    }
    showMessage("detailInfo", formatDate(game.played_at) + " | מקומות: " + game.spots +
        " | צבעים: " + game.colors + " | ניצח: " + winnerText);

    let board = document.getElementById("detailBoard");
    board.innerHTML = "";

    // שורה ראשונה: הצירוף הסודי
    let secretRow = document.createElement("div");
    secretRow.className = "row";
    let secretLabel = document.createElement("span");
    secretLabel.className = "rowLabel";
    secretLabel.textContent = "הצירוף";
    secretRow.appendChild(secretLabel);
    secretRow.appendChild(createSmallCubes(game.secret, game.spots));
    board.appendChild(secretRow);

    // שורה לכל ניחוש
    for (let i = 0; i < game.rows.length; i++) {
        board.appendChild(createDetailRow(game.rows[i], i + 1));
    }

    document.getElementById("gameDetail").style.display = "block";
}

// יוצרת שורה אחת: מספר הניחוש, הקוביות, והמשוב.
// במשחק רגיל ובמשחק ברשת המשוב הוא קוביות צבעוניות (feedback),
// ובמשחקים נגד המחשב הוא מספרים (bulls ו-hits).
function createDetailRow(move, number) {
    let row = document.createElement("div");
    row.className = "row";

    let label = document.createElement("span");
    label.className = "rowLabel";
    label.textContent = "ניחוש " + number;
    row.appendChild(label);

    let cubesArea = document.createElement("div");
    cubesArea.className = "cubes";
    for (let i = 0; i < move.guess.length; i++) {
        let cube = document.createElement("div");
        cube.className = "cube";
        paintCube(cube, move.guess[i]);
        cubesArea.appendChild(cube);
    }
    row.appendChild(cubesArea);

    if (move.feedback != null) {
        let feedbackArea = document.createElement("div");
        feedbackArea.className = "feedback";
        feedbackArea.textContent = "משוב:";
        addFeedbackCubes(feedbackArea, move.feedback);
        row.appendChild(feedbackArea);
    } else {
        let info = document.createElement("span");
        info.className = "rowInfo";
        info.textContent = "בול: " + move.bulls + " | פגיעה: " + move.hits;
        row.appendChild(info);
    }
    return row;
}

// סוגרת את החלון של המשחק
function closeGameDetail() {
    document.getElementById("gameDetail").style.display = "none";
}


// ----- כשהדף נטען -----

// אם הדף נפתח כקובץ (לחיצה כפולה) ולא דרך השרת - ההתחברות לא תעבוד, ומסבירים למה.
// אחרת: אם המשתמש כבר התחבר בעבר - בודקים עם השרת שה-token עדיין טוב, ונכנסים ישר.
function startPage() {
    document.getElementById("serverAddress").value = location.host;

    if (location.protocol == "file:") {
        showMessage("loginMessage", "צריך לפתוח את המשחק דרך השרת: הפעל את server.py ופתח בדפדפן את הכתובת http://localhost:8765");
        document.getElementById("loginButton").style.display = "none";
        return;
    }

    token = loadToken();
    if (token == "") {
        return;
    }
    apiRequest("GET", "/api/me", null, function (data) {
        if (data.ok) {
            enterGame(data.username, false);
        } else {
            token = "";
            rememberToken("");
        }
    });
}


// ----- חיבור הכפתורים של חלק 5 לפונקציות -----
document.getElementById("loginButton").addEventListener("click", loginClicked);
document.getElementById("logoutButton").addEventListener("click", logoutClicked);
document.getElementById("historyButton").addEventListener("click", historyClicked);
document.getElementById("historyBackButton").addEventListener("click", newGameClicked);
document.getElementById("detailCloseButton").addEventListener("click", closeGameDetail);

// לחיצה על Enter בתיבת הסיסמה = לחיצה על "כניסה"
document.getElementById("passwordInput").addEventListener("keydown", function (event) {
    if (event.key == "Enter") {
        loginClicked();
    }
});

startPage();
