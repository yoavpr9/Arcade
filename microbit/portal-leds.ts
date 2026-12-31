// פס לדים שמגיב למשחק הכבלים: micro:bit V2 + פס WS2812B על P0
// פס שני (לא חובה) על P1 מראה אותו דבר, חוץ מהמבוך: שם P0 (הפתח הימני) אדום ו־P1 (השמאלי) כחול
// MakeCode: Extensions -> neopixel, ואז להדביק בלשונית JavaScript
//
// המשחק שולח שורה בכל שינוי ופעם בשנייה: 1 = יש יד בפנים, 0 = אין יד,
// ואחריה לפעמים אות של אירוע: C = פעולה נכונה, B = פעולה שגויה, BZ = התחשמלות במבוך, M = עכשיו משחק המבוך. למשל "1C".
//
//   המתנה (אין יד)        אדום קבוע
//   יד נכנסת              ירוק מהבהב, ואז ירוק קבוע כל עוד היד בפנים
//   יד יוצאת              כתום מהבהב 10 שניות, ואז חזרה לאדום
//   פעולה נכונה           כחול מהבהב (שנייה)
//   פעולה שגויה           צהוב מהבהב (שנייה)
//   נגיעה בחוט החשמלי     אדום מהבהב (2 שניות)
//
// בדיקה בלי המשחק: A = יד נכנסת/יוצאת, B = פעולה נכונה, A+B = פעולה שגויה

const LEDS = 30          // מספר הלדים בפס, לשנות לפי הפס
const BRIGHT = 120       // בהירות מקסימלית 0..255

let strip = neopixel.create(DigitalPin.P0, LEDS, NeoPixelMode.RGB)
let strip2 = neopixel.create(DigitalPin.P1, LEDS, NeoPixelMode.RGB)
strip.setBrightness(BRIGHT)
strip2.setBrightness(BRIGHT)
function show(color: number) {
    strip.showColor(color)
    strip2.showColor(color)
}

// מצבים: 0 המתנה, 1 יד נכנסה, 2 יד בפנים, 3 יד יצאה
let mode = 0
let since = 0
let maze = false         // במבוך: כל פס בצבע של הטבעת שלו
let flash = 0            // 0 בלי, 1 כחול (נכון), 2 צהוב (שגוי), 3 אדום (התחשמלות)
let flashSince = 0

const RED = neopixel.rgb(255, 0, 0)
const GREEN = neopixel.rgb(0, 255, 40)
const ORANGE = neopixel.rgb(255, 90, 0)
const BLUE = neopixel.rgb(0, 60, 255)
const YELLOW = neopixel.rgb(255, 190, 0)
const OFF = neopixel.rgb(0, 0, 0)

function setMode(m: number) {
    mode = m
    since = input.runningTime()
}
function handIn() { if (mode == 0 || mode == 3) setMode(1) }
function handOut() { if (mode == 1 || mode == 2) setMode(3) }
function doFlash(f: number) {
    flash = f
    flashSince = input.runningTime()
}
function blink(color: number, t: number, ms: number) {
    show(Math.idiv(t, ms) % 2 == 0 ? color : OFF)
}

input.onButtonPressed(Button.A, function () {
    if (mode == 1 || mode == 2) handOut()
    else handIn()
})
input.onButtonPressed(Button.B, function () { doFlash(1) })
input.onButtonPressed(Button.AB, function () { doFlash(2) })

serial.setBaudRate(BaudRate.BaudRate115200)
serial.onDataReceived(serial.delimiters(Delimiters.NewLine), function () {
    let line = serial.readUntil(serial.delimiters(Delimiters.NewLine)).trim()
    if (line.length == 0) return
    if (line.charAt(0) == "1") handIn()
    if (line.charAt(0) == "0") handOut()
    maze = line.indexOf("M") >= 0
    if (line.indexOf("C") >= 0) doFlash(1)
    if (line.indexOf("B") >= 0) doFlash(2)
    if (line.indexOf("Z") >= 0) doFlash(3)
    led.toggle(2, 4)      // נקודה מהבהבת בתחתית המסך = מגיעות פקודות מהמשחק
})

basic.showIcon(IconNames.Heart, 0)
setMode(0)

basic.forever(function () {
    let now = input.runningTime()
    let t = now - since
    let ft = now - flashSince
    if (flash > 0 && ft < (flash == 3 ? 2000 : 1000)) {
        blink(flash == 1 ? BLUE : flash == 2 ? YELLOW : RED, ft, 125)
    } else {
        flash = 0
        if (mode == 0) {
            show(RED)
        } else if (mode == 1) {
            blink(GREEN, t, 180)
            if (t > 1500) setMode(2)
        } else if (mode == 2) {
            if (maze) {
                strip.showColor(RED)      // P0 = הפתח הימני, הטבעת האדומה
                strip2.showColor(BLUE)    // P1 = הפתח השמאלי, הטבעת הכחולה
            } else {
                show(GREEN)
            }
        } else {
            blink(ORANGE, t, 300)
            if (t > 10000) setMode(0)
        }
    }
    basic.pause(20)
})
