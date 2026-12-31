// לדים לשני צדי המשחק: micro:bit V2 + שני פסי WS2812B
// פס של פורטל 1 (ימין) על P1, פס של פורטל 2 (שמאל) על P2
// MakeCode: Extensions -> neopixel, ואז להדביק בלשונית JavaScript
//
// המשחק שולח בכל שינוי שורה עם אות לכל צד (פורטל 1 ואז פורטל 2), למשל "YH":
//   Y = אין יד: צהוב רץ
//   H = יד נכנסה: ירוק מהבהב, ואחרי שנייה וחצי כחול שעולה ויורד לאט
//   R = הפסד: אדום מהבהב
//   W = ניצחון: קשת מסתובבת
// בדיקה בלי המשחק: כפתור A מחליף מצב בצד של פורטל 1, כפתור B בצד של פורטל 2

const LEDS = 30          // מספר הלדים בכל פס, לשנות לפי הפס
const BRIGHT = 120       // בהירות מקסימלית 0..255
const BLUE_MIN = 25      // הכי חלש שהכחול יורד אליו, באחוזים (להעלות אם המצלמה מפספסת את היד)

let strips: neopixel.Strip[] = [
    neopixel.create(DigitalPin.P1, LEDS, NeoPixelMode.RGB),
    neopixel.create(DigitalPin.P2, LEDS, NeoPixelMode.RGB)
]
strips[0].setBrightness(BRIGHT)
strips[1].setBrightness(BRIGHT)

const CODES = "YHRW"
let mode = [0, 0]                 // אינדקס ב-CODES
let since = [0, 0]

function setMode(side: number, m: number) {
    if (m < 0 || m == mode[side]) return
    mode[side] = m
    since[side] = input.runningTime()
    if (m == 3) strips[side].showRainbow(1, 300)
}

function rgb(r: number, g: number, b: number, level: number) {
    return neopixel.rgb(Math.idiv(r * level, 100), Math.idiv(g * level, 100), Math.idiv(b * level, 100))
}

function draw(side: number) {
    let s = strips[side]
    let t = input.runningTime() - since[side]
    let m = mode[side]
    if (m == 0) {
        // צהוב רץ: "ראש" בהיר עם זנב, על רקע צהוב חלש
        let head = Math.idiv(t, 45) % LEDS
        for (let i = 0; i < LEDS; i++) {
            let d = (head - i + LEDS) % LEDS
            let level = d < 6 ? 100 - d * 15 : 8
            s.setPixelColor(i, rgb(255, 170, 0, level))
        }
        s.show()
    } else if (m == 1) {
        if (t < 1500) {
            // ירוק מהבהב כשהיד נכנסת
            s.showColor(Math.idiv(t, 180) % 2 == 0 ? neopixel.rgb(0, 255, 60) : neopixel.rgb(0, 0, 0))
        } else {
            // כחול שעולה ויורד לאט, בערך 4 שניות לנשימה
            let level = BLUE_MIN + Math.round((100 - BLUE_MIN) * (1 - Math.cos((t - 1500) / 640)) / 2)
            s.showColor(rgb(0, 90, 255, level))
        }
    } else if (m == 2) {
        s.showColor(Math.idiv(t, 220) % 2 == 0 ? neopixel.rgb(255, 0, 0) : neopixel.rgb(0, 0, 0))
    } else {
        s.rotate(1)
        s.show()
    }
}

input.onButtonPressed(Button.A, function () { setMode(0, (mode[0] + 1) % 4) })
input.onButtonPressed(Button.B, function () { setMode(1, (mode[1] + 1) % 4) })

serial.setBaudRate(BaudRate.BaudRate115200)
serial.onDataReceived(serial.delimiters(Delimiters.NewLine), function () {
    let line = serial.readUntil(serial.delimiters(Delimiters.NewLine)).trim()
    if (line.length >= 2) {
        setMode(0, CODES.indexOf(line.charAt(0)))
        setMode(1, CODES.indexOf(line.charAt(1)))
        led.toggle(2, 4)          // נקודה מהבהבת בתחתית המסך = מגיעות פקודות מהמשחק
    }
})

basic.showIcon(IconNames.Heart, 0)
since = [input.runningTime(), input.runningTime()]

basic.forever(function () {
    draw(0)
    draw(1)
    basic.pause(20)
})
