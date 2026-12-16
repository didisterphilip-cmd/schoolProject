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
let gameRows = [];         // כל הניחושים והמשובים של המשחק - נשמרים במסד הנתונים בסוף המשחק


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
    document.getElementById("homeScreen").style.display = "none";
    document.getElementById("gameDetailScreen").style.display = "none";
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
        secret = createRandomSecret();
        startGame();
    } else {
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

    // זוכרים את הניחוש והמשוב, כדי לשמור אותם במסד הנתונים בסוף המשחק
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
    saveGame("regular", secret, gameRows, won);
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
    showHomeScreen();     // חוזרים למסך הבית (הפונקציה נמצאת בחלק 5)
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
let computerRows = [];        // כל הניחושים של המחשב והמשובים - נשמרים במסד הנתונים בסוף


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

    // זוכרים את הניחוש והמשוב, כדי לשמור אותם במסד הנתונים בסוף המשחק
    computerRows.push({ guess: copyArray(computerGuess), bulls: bulls, hits: hits });

    // אם כל המקומות בול - המחשב ניצח
    if (bulls == numSpots) {
        document.getElementById("computerNextButton").style.display = "none";
        let endMessage = document.getElementById("computerEndMessage");
        endMessage.className = "lose";
        endMessage.textContent = "המחשב פיצח את הצירוף שלך! מספר ניסיונות: " + computerAttempts;
        saveGame("computer", playerCode, computerRows, false);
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
        saveGame("computer", playerCode, computerRows, true);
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
//                  חלק 3: משחק ברשת (שני מחשבים, מכל מקום בעולם)
//      שני השחקנים נפגשים ב"חדר" של Supabase Realtime, לפי קוד של 4 ספרות
//
// =====================================================================
// =====================================================================
// =====================================================================

// איך זה עובד:
// - שחקן אחד הוא "יוצר הצירוף" (creator): הוא בוחר צירוף, ומקבל קוד חדר של 4 ספרות.
// - השחקן השני הוא "המנחש" (guesser): הוא מקליד את הקוד ומצטרף לחדר.
// - חדר הוא "ערוץ" ב-Supabase Realtime: כל הודעה שאחד השחקנים שולח לחדר - מגיעה לשחקן השני.
// - הצירוף נשאר רק במחשב של יוצר הצירוף! המנחש שולח ניחוש, והמחשב של יוצר הצירוף
//   בודק אותו ושולח בחזרה רק את המשוב. את הצירוף המנחש מקבל רק בסוף, אם הוא הפסיד.
// - לכל הודעה יש type שאומר מה היא: join, start, guess, feedback, end, left, full.


// ----- משתנים של המשחק ברשת -----

let room = null;            // החדר (הערוץ) ב-Supabase שבו שני השחקנים מדברים
let roomCode = "";          // קוד החדר - 4 ספרות
let partnerName = "";       // שם המשתמש של השחקן השני
let joinTimer = null;       // טיימר: אם אף אחד לא עונה כשמצטרפים לחדר - כנראה שהקוד לא נכון
let myRole = "";            // התפקיד שלי: "creator" = יוצר הצירוף, "guesser" = המנחש
let netSecret = [];         // הצירוף שיוצר הצירוף בונה (0 = קובייה ריקה)
let netGuess = [];          // הניחוש הנוכחי של המנחש
let netAttempt = 0;         // מספר הניסיון הנוכחי
let netWaiting = false;     // האם המנחש מחכה לתשובה מהשרת (כדי שלא ישלח פעמיים)
let netGameOver = false;    // האם המשחק ברשת נגמר
let netFeedbackArea;        // אזור המשוב של השורה הנוכחית של המנחש
let netRows = [];           // כל הניחושים והמשובים - נשמרים במסד הנתונים בסוף המשחק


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
    partnerName = "";
    netRows = [];
    netAttempt = 0;
    netGameOver = false;
    netWaiting = false;
    document.getElementById("roomCodeInput").value = "";
    document.getElementById("netChoosePart").style.display = "block";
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

// פועלת כשלוחצים על "צור משחק חדש" - אני יוצר הצירוף
function netCreateClicked() {
    myRole = "creator";
    document.getElementById("netChoosePart").style.display = "none";
    showMessage("netStatus", "בחר צירוף סודי. אחרי שתשלח אותו, תקבל קוד חדר לתת לשחקן השני.");
    openNetSecret();
}

// פועלת כשלוחצים על "הצטרף" - אני המנחש
function netJoinClicked() {
    let code = document.getElementById("roomCodeInput").value.trim();
    if (code.length != 4) {
        showMessage("netMessage", "קוד החדר הוא 4 ספרות");
        return;
    }
    myRole = "guesser";
    roomCode = code;
    document.getElementById("netChoosePart").style.display = "none";
    showMessage("netMessage", "");
    showMessage("netStatus", "מצטרף לחדר " + code + "...");

    openRoom(code, function () {
        // נכנסנו לחדר - אומרים ליוצר הצירוף שהצטרפנו
        sendToRoom({ type: "join", name: currentUser });

        // אם תוך 6 שניות לא הגיעה תשובה - אין חדר עם הקוד הזה
        joinTimer = setTimeout(function () {
            showMessage("netStatus", "לא נמצא משחק עם הקוד " + code + ". בדוק את הקוד ונסה שוב.");
            leaveRoom();
            document.getElementById("netChoosePart").style.display = "block";
        }, 6000);
    });
}

// נכנסת לחדר: מתחברת לערוץ ב-Supabase, ומפעילה את onReady כשהחיבור מוכן.
// כל הודעה שתגיע לחדר תעבור לפונקציה roomMessageReceived.
function openRoom(code, onReady) {
    room = db.channel("bul-pgia-room-" + code);

    // כשמגיעה הודעה מסוג "message" - מעבירים את התוכן שלה לטיפול
    room.on("broadcast", { event: "message" }, function (received) {
        roomMessageReceived(received.payload);
    });

    // מתחברים לחדר. status אומר מה קרה: "SUBSCRIBED" = החיבור הצליח
    room.subscribe(function (status) {
        if (status == "SUBSCRIBED") {
            onReady();
        } else if (status == "CHANNEL_ERROR" || status == "TIMED_OUT") {
            showMessage("netStatus", "לא הצלחתי להתחבר. בדוק את החיבור לאינטרנט ונסה שוב.");
        }
    });
}

// שולחת הודעה לשחקן השני בחדר. message הוא אובייקט, למשל { type: "guess", guess: [1, 2, 3, 4] }
function sendToRoom(message) {
    room.send({ type: "broadcast", event: "message", payload: message });
}

// יוצאת מהחדר
function leaveRoom() {
    if (room != null) {
        db.removeChannel(room);
        room = null;
    }
}

// מחשבת משוב לניחוש של המנחש (רק אצל יוצר הצירוף - רק אצלו נמצא הצירוף)
function getNetFeedback(guess) {
    let feedback = [];
    for (let i = 0; i < guess.length; i++) {
        if (guess[i] == netSecret[i]) {
            feedback.push("green");
        } else if (isInArray(netSecret, guess[i])) {
            feedback.push("yellow");
        } else {
            feedback.push("gray");
        }
    }
    return feedback;
}


// ----- טיפול בהודעות שמגיעות מהחדר -----

// פועלת בכל פעם שהשחקן השני שולח הודעה לחדר. לכל הודעה יש type שאומר מה היא.
function roomMessageReceived(message) {
    if (message.type == "join" && myRole == "creator") {
        // (אצל יוצר הצירוף) מישהו הצטרף
        if (partnerName != "") {
            sendToRoom({ type: "full", name: message.name });   // כבר יש מנחש בחדר
            return;
        }
        partnerName = message.name;
        showMessage("netStatus", partnerName + " הצטרף! כאן תראה את הניחושים שלו.");
        // שולחים למנחש את ההגדרות של המשחק (אבל לא את הצירוף!)
        sendToRoom({ type: "start", spots: numSpots, colors: numColors, name: currentUser });

    } else if (message.type == "start" && myRole == "guesser") {
        // (אצל המנחש) יוצר הצירוף ענה - מתחילים לנחש
        clearTimeout(joinTimer);
        partnerName = message.name;
        numSpots = message.spots;
        numColors = message.colors;
        startNetGuessing();

    } else if (message.type == "full" && message.name == currentUser) {
        // (אצל המנחש) בחדר כבר יש שני שחקנים
        clearTimeout(joinTimer);
        showMessage("netStatus", "בחדר הזה כבר משחקים שני שחקנים.");
        leaveRoom();

    } else if (message.type == "guess" && myRole == "creator" && !netGameOver) {
        // (אצל יוצר הצירוף) המנחש שלח ניחוש: בודקים אותו ושולחים בחזרה רק את המשוב
        netAttempt = netAttempt + 1;
        let feedback = getNetFeedback(message.guess);
        sendToRoom({ type: "feedback", guess: message.guess, feedback: feedback, attempt: netAttempt });
        showNetFeedback(message.guess, feedback, netAttempt);

        // בודקים אם המשחק נגמר: כל המשוב ירוק, או שנגמרו הניסיונות
        let greenCount = 0;
        for (let i = 0; i < feedback.length; i++) {
            if (feedback[i] == "green") {
                greenCount = greenCount + 1;
            }
        }
        if (greenCount == numSpots) {
            sendToRoom({ type: "end", won: true, attempt: netAttempt, secret: netSecret });
            endNetGame(true, netAttempt, netSecret);
        } else if (netAttempt == maxAttempts) {
            sendToRoom({ type: "end", won: false, attempt: netAttempt, secret: netSecret });
            endNetGame(false, netAttempt, netSecret);
        }

    } else if (message.type == "feedback" && myRole == "guesser") {
        // (אצל המנחש) הגיע משוב לניחוש
        showNetFeedback(message.guess, message.feedback, message.attempt);

    } else if (message.type == "end" && myRole == "guesser") {
        // (אצל המנחש) המשחק נגמר
        endNetGame(message.won, message.attempt, message.secret);

    } else if (message.type == "left") {
        // השחקן השני יצא מהמשחק
        if (!netGameOver) {
            netGameOver = true;
            showMessage("netStatus", "השחקן השני יצא. המשחק הופסק.");
            document.getElementById("netGuessButton").style.display = "none";
        }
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

    // מגרילים קוד חדר של 4 ספרות (בין 1000 ל-9999), ופותחים את החדר.
    // הצירוף לא נשלח לשום מקום - הוא נשאר רק כאן, במשתנה netSecret.
    roomCode = String(Math.floor(Math.random() * 9000) + 1000);
    openRoom(roomCode, function () {
        showMessage("netStatus", "החדר נפתח! קוד החדר: " + roomCode +
            ". תן את הקוד לשחקן השני, וחכה שהוא יצטרף.");
    });

    // מסתירים את בחירת הצירוף ומראים את הלוח (בלי לוח צבעים ובלי כפתור נחש,
    // כי יוצר הצירוף רק צופה בניחושים של השחקן השני)
    document.getElementById("netSecretPart").style.display = "none";
    document.getElementById("netGamePart").style.display = "block";
    document.getElementById("netGuessPalette").innerHTML = "";
    document.getElementById("netGuessButton").style.display = "none";
    showMessage("netStatus", "פותח חדר...");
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

    // שולחים את הניחוש ליוצר הצירוף ומחכים למשוב
    netWaiting = true;
    sendToRoom({ type: "guess", guess: netGuess });
}


// ----- משוב וסוף משחק (לשני השחקנים) -----

// מציגה את המשוב שהשרת שלח
function showNetFeedback(guess, feedback, attempt) {
    // זוכרים את הניחוש והמשוב, כדי לשמור אותם במסד הנתונים בסוף המשחק
    netRows.push({ guess: guess, feedback: feedback });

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

    // won = האם המנחש פיצח את הצירוף. אני ניצחתי אם אני המנחש והוא פיצח,
    // או אם אני יוצר הצירוף והמנחש לא הצליח.
    let iWon = (myRole == "guesser" && won) || (myRole == "creator" && !won);
    saveGame("network", secretCode, netRows, iWon);
    document.getElementById("netGuessButton").style.display = "none";
    let endMessage = document.getElementById("netEndMessage");

    if (myRole == "guesser") {
        if (won) {
            endMessage.className = "win";
            endMessage.textContent = "כל הכבוד! פיצחת את הצירוף! מספר ניסיונות: " + attempt;
        } else {
            endMessage.className = "lose";
            endMessage.textContent = "לא נורא, נגמרו הניסיונות. זה היה הצירוף הסודי:";
            // רק עכשיו, בסוף המשחק, המנחש מקבל את הצירוף הסודי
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
}

// פועלת כשלוחצים על "משחק חדש" במסך הרשת
function netNewGameClicked() {
    clearTimeout(joinTimer);
    // אם המשחק עוד לא נגמר - מודיעים לשחקן השני שיצאנו
    if (room != null && !netGameOver) {
        sendToRoom({ type: "left" });
    }
    netGameOver = true;
    leaveRoom();
    showHomeScreen();
}


// ----- חיבור הכפתורים של חלק 3 לפונקציות -----
document.getElementById("networkButton").addEventListener("click", networkButtonClicked);
document.getElementById("netCreateButton").addEventListener("click", netCreateClicked);
document.getElementById("netJoinButton").addEventListener("click", netJoinClicked);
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

    // שומרים את המשחק במסד הנתונים. className == "win" אומר שהשחקן ניצח.
    // את הצירוף המחשב לא יודע (הוא על הדף!) - הוא ידוע רק אם המחשב ניחש אותו (הניחוש האחרון).
    let rows = [];
    for (let i = 0; i < paperGuesses.length; i++) {
        rows.push({ guess: paperGuesses[i], bulls: Number(paperBullsSelects[i].value),
                    hits: Number(paperHitsSelects[i].value) });
    }
    let code = null;
    if (className != "win") {
        code = paperGuesses[paperGuesses.length - 1];
    }
    saveGame("paper", code, rows, className == "win");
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
//         חלק 5: התחברות, מסך הבית, שמירת משחקים ועיצוב
//      (מדבר עם מסד הנתונים ב-Supabase - הקוד שלו בקובץ supabase_setup.sql)
//
// =====================================================================
// =====================================================================
// =====================================================================

// איך האתר מדבר עם מסד הנתונים?
// מסד הנתונים נמצא ב-Supabase. בתוכו כתבנו פונקציות (בקובץ supabase_setup.sql):
//   register    - יוצרת חשבון חדש
//   login       - בודקת שם משתמש וסיסמה, ומחזירה "כרטיס כניסה" (token)
//   check_token - אומרת למי שייך כרטיס כניסה
//   logout      - מוחקת כרטיס כניסה
//   save_game   - שומרת משחק
//   get_games   - מחזירה את כל המשחקים של המשתמש
// מהאתר מפעילים אותן עם db.rpc("שם הפונקציה", { הפרמטרים }).
// התשובה מגיעה אחרי זמן מה, ולכן נותנים פונקציה שתרוץ כשהיא מגיעה (בעזרת then).
// התשובה היא אובייקט עם data (מה שהפונקציה החזירה) ו-error (אם הייתה תקלה).


// ----- משתנים של חלק 5 -----

let db = null;              // החיבור ל-Supabase (נוצר בפונקציה startPage)
let token = "";             // "כרטיס הכניסה" שקיבלנו כשהתחברנו
let currentUser = "";       // שם המשתמש המחובר
let colorTheme = "";        // ערכת הצבעים: "" (לבנדר), "sky", "sea", "forest" או "sand"
let darkMode = false;       // האם המצב הכהה פועל


// ----- הפעלת פונקציה במסד הנתונים -----

// מפעילה פונקציה במסד הנתונים, ומפעילה את onDone עם מה שהפונקציה החזירה.
// אם הייתה תקלה (למשל אין אינטרנט) - מציגה הודעה במסך ההתחברות.
// למשל: callDatabase("login", { the_username: "dana", the_password: "1234" }, function (result) { ... })
function callDatabase(functionName, parameters, onDone) {
    db.rpc(functionName, parameters).then(function (answer) {
        if (answer.error) {
            showMessage("loginMessage", "תקלה בחיבור למסד הנתונים: " + answer.error.message);
            return;
        }
        onDone(answer.data);
    });
}

// שומרת את כרטיס הכניסה בדפדפן, כדי להישאר מחובר גם אחרי רענון הדף
// (try ו-catch - כי בחלק מהדפדפנים אסור לשמור, ואז פשוט לא שומרים)
function rememberToken(value) {
    try {
        localStorage.setItem("token", value);
    } catch (error) {
    }
}


// ----- התחברות ויצירת חשבון -----

// פועלת כשלוחצים על "צור חשבון חדש"
function registerClicked() {
    let username = document.getElementById("usernameInput").value.trim();
    let password = document.getElementById("passwordInput").value;

    callDatabase("register", { new_username: username, new_password: password }, function (result) {
        if (result == "ok") {
            showMessage("loginMessage", "החשבון נוצר! עכשיו אפשר להתחבר.");
        } else if (result == "taken") {
            showMessage("loginMessage", "שם המשתמש הזה כבר תפוס. בחר שם אחר.");
        } else {
            showMessage("loginMessage", "שם משתמש: לפחות 2 תווים. סיסמה: לפחות 4 תווים.");
        }
    });
}

// פועלת כשלוחצים על "התחבר"
function loginClicked() {
    let username = document.getElementById("usernameInput").value.trim();
    let password = document.getElementById("passwordInput").value;

    callDatabase("login", { the_username: username, the_password: password }, function (result) {
        // result = כרטיס הכניסה, או null אם שם המשתמש או הסיסמה לא נכונים
        if (result == null) {
            showMessage("loginMessage", "שם משתמש או סיסמה לא נכונים.");
            return;
        }
        token = result;
        rememberToken(token);
        currentUser = username;
        document.getElementById("passwordInput").value = "";
        showMessage("loginMessage", "");
        showHomeScreen();
    });
}

// פועלת כשלוחצים על "התנתק"
function logoutClicked() {
    callDatabase("logout", { user_token: token }, function () {
        // לא צריך לעשות כלום עם התשובה
    });
    token = "";
    currentUser = "";
    rememberToken("");
    showScreen("loginScreen");
    moveSliders();       // עכשיו המסך מוצג - ממקמים את החלקים שמחליקים
}


// ----- מסך הבית -----

// מציגה את מסך הבית: "שלום" עם השם, הסטטיסטיקה, והמשחקים האחרונים מתוך מסד הנתונים
function showHomeScreen() {
    showWelcome(currentUser);
    showScreen("homeScreen");

    // מבקשים ממסד הנתונים את כל המשחקים של המשתמש (מהחדש לישן)
    callDatabase("get_games", { user_token: token }, function (games) {

        // סופרים ניצחונות
        let wins = 0;
        for (let i = 0; i < games.length; i++) {
            if (games[i].won) {
                wins = wins + 1;
            }
        }
        document.getElementById("statGames").textContent = games.length;
        document.getElementById("statWins").textContent = wins;
        document.getElementById("statLosses").textContent = games.length - wins;

        // מציגים את 5 המשחקים האחרונים
        let list = document.getElementById("recentGames");
        list.innerHTML = "";
        if (games.length == 0) {
            list.textContent = "עוד לא שיחקת. בוא נתחיל!";
        }
        for (let i = 0; i < games.length && i < 5; i++) {
            list.appendChild(createRecentGame(games[i]));
        }
    });
}

// כותבת "שלום, השם!" - כל אות בתוך span משלה, כדי שכל אות תקפוץ בנפרד (ב-CSS).
// הטקסט בנוי משלושה חלקים: "שלום, " + השם + "!".
// השם בחלק נפרד עם dir="auto" (כיוון הכתיבה לפי השם עצמו), כדי ששם באנגלית לא יופיע הפוך.
let letterNumber = 0;     // סופר את האותיות, כדי שכל אות תקפוץ קצת אחרי הקודמת

function showWelcome(name) {
    let title = document.getElementById("welcomeTitle");
    title.innerHTML = "";
    letterNumber = 0;
    title.appendChild(createAnimatedText("שלום, "));

    let namePart = createAnimatedText(name);
    namePart.setAttribute("dir", "auto");
    title.appendChild(namePart);

    title.appendChild(createAnimatedText("!"));
}

// יוצרת span שבתוכו כל אות של הטקסט נמצאת ב-span משלה, עם השהייה קצת יותר ארוכה מהאות הקודמת
function createAnimatedText(text) {
    let part = document.createElement("span");
    for (let i = 0; i < text.length; i++) {
        let letter = document.createElement("span");
        if (text[i] == " ") {
            letter.innerHTML = "&nbsp;";            // רווח שלא נעלם
        } else {
            letter.textContent = text[i];
        }
        letter.style.animationDelay = (letterNumber * 0.07) + "s";
        letterNumber = letterNumber + 1;
        part.appendChild(letter);
    }
    return part;
}

// יוצרת שורה של משחק אחד: סוג המשחק, הצירוף, התאריך, וניצחון/הפסד
function createRecentGame(game) {
    let row = document.createElement("div");
    row.className = "recentGame";

    let mode = document.createElement("span");
    mode.className = "recentMode";
    mode.textContent = modeName(game.mode);
    row.appendChild(mode);

    // הצירוף: קוביות קטנות. אם הצירוף לא ידוע (null) - סימני שאלה
    let cubes = document.createElement("div");
    cubes.className = "cubes recentCubes";
    for (let i = 0; i < game.guesses[0].guess.length; i++) {
        let cube = document.createElement("div");
        cube.className = "smallCube";
        if (game.secret == null) {
            cube.textContent = "?";
        } else {
            paintCube(cube, game.secret[i]);
        }
        cubes.appendChild(cube);
    }
    row.appendChild(cubes);

    let date = document.createElement("span");
    date.className = "legend recentDate";
    date.textContent = formatDate(game.played_at);
    row.appendChild(date);

    let result = document.createElement("span");
    if (game.won) {
        result.className = "recentResult win";
        result.textContent = "ניצחת";
    } else {
        result.className = "recentResult lose";
        result.textContent = "הפסדת";
    }
    row.appendChild(result);
    // לחיצה על המשחק פותחת אותו במסך משלו
    row.addEventListener("click", function () {
        showGameDetail(game);
    });
    return row;
}

// ----- מסך של משחק אחד -----

// מציגה משחק אחד מההיסטוריה: הצירוף הסודי, ואז כל ניחוש עם המשוב שלו
function showGameDetail(game) {
    document.getElementById("detailTitle").textContent = modeName(game.mode);

    let result = "הפסדת";
    if (game.won) {
        result = "ניצחת";
    }
    showMessage("detailInfo", formatDate(game.played_at) + " | " + result +
        " | מספר ניסיונות: " + game.guesses.length);

    let board = document.getElementById("detailBoard");
    board.innerHTML = "";

    // שורה ראשונה: הצירוף הסודי (אם הוא לא ידוע - סימני שאלה)
    let spots = game.guesses[0].guess.length;
    let secretRow = document.createElement("div");
    secretRow.className = "row";
    let secretLabel = document.createElement("span");
    secretLabel.className = "rowLabel";
    secretLabel.textContent = "הצירוף";
    secretRow.appendChild(secretLabel);
    let secretCubes = document.createElement("div");
    secretCubes.className = "cubes";
    for (let i = 0; i < spots; i++) {
        let cube = document.createElement("div");
        cube.className = "cube showCube";
        if (game.secret == null) {
            cube.textContent = "?";
        } else {
            paintCube(cube, game.secret[i]);
        }
        secretCubes.appendChild(cube);
    }
    secretRow.appendChild(secretCubes);
    board.appendChild(secretRow);

    // שורה לכל ניחוש
    for (let i = 0; i < game.guesses.length; i++) {
        board.appendChild(createDetailRow(game.guesses[i], i + 1));
    }

    showScreen("gameDetailScreen");
}

// יוצרת שורה של ניחוש אחד: המספר שלו, הקוביות, והמשוב.
// במשחק רגיל ובמשחק ברשת המשוב הוא קוביות צבעוניות (feedback),
// ובמשחקים נגד המחשב הוא מספרים (bulls ו-hits).
function createDetailRow(move, number) {
    let row = document.createElement("div");
    row.className = "row";

    let label = document.createElement("span");
    label.className = "rowLabel";
    label.textContent = "ניחוש " + number;
    row.appendChild(label);

    let cubes = document.createElement("div");
    cubes.className = "cubes";
    for (let i = 0; i < move.guess.length; i++) {
        let cube = document.createElement("div");
        cube.className = "cube showCube";
        paintCube(cube, move.guess[i]);
        cubes.appendChild(cube);
    }
    row.appendChild(cubes);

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

// הופכת את הזמן ששמור במסד הנתונים לתאריך ושעה, בשעון של המחשב של המשתמש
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
        return "נגד המחשב";
    } else if (mode == "paper") {
        return "צירוף על דף";
    }
    return "משחק ברשת";
}


// ----- שמירת משחק -----

// שולחת לשרת משחק שנגמר, והשרת שומר אותו במסד הנתונים.
// mode = סוג המשחק, secretCode = הצירוף, rows = כל הניחושים, won = האם המשתמש ניצח
function saveGame(mode, secretCode, rows, won) {
    if (currentUser == "" || rows.length == 0) {
        return;
    }
    let game = { user_token: token, game_mode: mode, game_secret: secretCode,
                 game_guesses: rows, game_won: won };
    callDatabase("save_game", game, function () {
        // אין צורך לעשות כלום - המשחק נשמר
    });
}


// ----- עיצוב: ערכת צבעים ומצב כהה -----

// מחילה את העיצוב על הדף: ה-class של ה-body הוא ערכת הצבעים, ועוד "dark" במצב כהה
function applyTheme() {
    let classes = colorTheme;
    if (darkMode) {
        classes = classes + " dark";
    }
    document.body.className = classes;

    // מסמנים את הכפתורים שנבחרו
    markChosen("lightButton", !darkMode);
    markChosen("darkButton", darkMode);
    markChosen("themeLavender", colorTheme == "");
    markChosen("themeSky", colorTheme == "sky");
    markChosen("themeSea", colorTheme == "sea");
    markChosen("themeForest", colorTheme == "forest");
    markChosen("themeSand", colorTheme == "sand");

    // מזיזים את החלקים שמחליקים אל הכפתורים שנבחרו
    moveSliders();

    // זוכרים את הבחירה בדפדפן, כדי שהיא תישאר גם בפעם הבאה
    // (try ו-catch - כי בחלק מהדפדפנים אסור לשמור, ואז פשוט לא שומרים)
    try {
        localStorage.setItem("colorTheme", colorTheme);
        localStorage.setItem("darkMode", darkMode);
    } catch (error) {
    }
}

// מזיזה את שני החלקים שמחליקים אל הכפתורים שנבחרו:
// הגלולה הלבנה במתג בהיר/כהה, והטבעת סביב ערכת הצבעים.
// offsetLeft = כמה פיקסלים מהצד השמאלי של השורה הכפתור מתחיל.
// offsetWidth = הרוחב של הכפתור.
// רק משנים את המיקום - ה-transition ב-CSS כבר דואג שהשינוי ייראה כמו החלקה.
function moveSliders() {
    // המתג בהיר/כהה: הגלולה מקבלת את המיקום והרוחב של הכפתור שנבחר
    let modeButton = document.getElementById("lightButton");
    if (darkMode) {
        modeButton = document.getElementById("darkButton");
    }
    // אם מסך ההתחברות מוסתר עכשיו, אי אפשר למדוד את הכפתורים (הרוחב שלהם 0) - לא מזיזים כלום
    if (modeButton.offsetWidth == 0) {
        return;
    }
    let modeSlider = document.getElementById("modeSlider");
    modeSlider.style.left = modeButton.offsetLeft + "px";
    modeSlider.style.width = modeButton.offsetWidth + "px";

    // ערכות הצבעים: איזה כפתור נבחר?
    let themeId = "themeLavender";
    if (colorTheme == "sky") {
        themeId = "themeSky";
    } else if (colorTheme == "sea") {
        themeId = "themeSea";
    } else if (colorTheme == "forest") {
        themeId = "themeForest";
    } else if (colorTheme == "sand") {
        themeId = "themeSand";
    }
    // הטבעת (ברוחב 56) ממורכזת מעל האמצע של הכפתור שנבחר
    let themeButton = document.getElementById(themeId);
    let center = themeButton.offsetLeft + themeButton.offsetWidth / 2;
    document.getElementById("themeSlider").style.left = (center - 28) + "px";
}

// מוסיפה או מורידה את הסימון "נבחר" מכפתור
function markChosen(buttonId, isChosen) {
    if (isChosen) {
        document.getElementById(buttonId).classList.add("chosen");
    } else {
        document.getElementById(buttonId).classList.remove("chosen");
    }
}

// מחברת כפתור של ערכת צבעים: לחיצה עליו בוחרת את הערכה
function connectThemeButton(buttonId, themeName) {
    document.getElementById(buttonId).addEventListener("click", function () {
        colorTheme = themeName;
        applyTheme();
    });
}


// ----- כשהדף נטען -----

function startPage() {
    // טוענים את העיצוב ששמרנו בפעם הקודמת
    try {
        let savedTheme = localStorage.getItem("colorTheme");
        if (savedTheme == "sky" || savedTheme == "sea" || savedTheme == "forest" || savedTheme == "sand") {
            colorTheme = savedTheme;
        }
        darkMode = localStorage.getItem("darkMode") == "true";
    } catch (error) {
    }
    applyTheme();

    // בודקים שהספרייה של Supabase נטענה (צריך אינטרנט) ושההגדרות ב-config.js מולאו
    if (typeof supabase == "undefined") {
        showMessage("loginMessage", "אין חיבור לאינטרנט - ההתחברות לא תעבוד.");
        return;
    }
    if (SUPABASE_URL.indexOf("http") != 0) {
        showMessage("loginMessage", "צריך למלא את הכתובת והמפתח של Supabase בקובץ config.js.");
        return;
    }

    // יוצרים את החיבור למסד הנתונים
    db = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

    // אם המשתמש כבר התחבר בעבר - בודקים שכרטיס הכניסה עדיין טוב, ונכנסים ישר למסך הבית
    try {
        let savedToken = localStorage.getItem("token");
        if (savedToken != null && savedToken != "") {
            callDatabase("check_token", { user_token: savedToken }, function (username) {
                if (username != null) {
                    token = savedToken;
                    currentUser = username;
                    showHomeScreen();
                }
            });
        }
    } catch (error) {
    }
}


// ----- חיבור הכפתורים של חלק 5 לפונקציות -----
document.getElementById("loginButton").addEventListener("click", loginClicked);
document.getElementById("registerButton").addEventListener("click", registerClicked);
document.getElementById("logoutButton").addEventListener("click", logoutClicked);
document.getElementById("detailBackButton").addEventListener("click", function () {
    showScreen("homeScreen");
});
document.getElementById("playButton").addEventListener("click", function () {
    showScreen("settingsScreen");
});
document.getElementById("lightButton").addEventListener("click", function () {
    darkMode = false;
    applyTheme();
});
document.getElementById("darkButton").addEventListener("click", function () {
    darkMode = true;
    applyTheme();
});
connectThemeButton("themeLavender", "");
connectThemeButton("themeSky", "sky");
connectThemeButton("themeSea", "sea");
connectThemeButton("themeForest", "forest");
connectThemeButton("themeSand", "sand");

startPage();

// הגופן נטען רגע אחרי הדף ומשנה את הרוחב של הכפתורים - אז ממקמים שוב את החלקים שמחליקים.
// וגם כשמשנים את גודל החלון.
document.fonts.ready.then(moveSliders);
window.addEventListener("resize", moveSliders);
