// שני פסי לדים שמגיבים למשחק, פס לכל פורטל: micro:bit V2 + פסי WS2812B
//   פורטל 1 (הפתח הימני)   -> P0
//   פורטל 2 (הפתח השמאלי)  -> P1
// MakeCode: Extensions -> neopixel, ואז להדביק בלשונית JavaScript
//
// המשחק שולח שורה בכל שינוי ופעם בשנייה. שתי הספרות הראשונות: יד בפורטל 1, יד בפורטל 2 (1 = יש, 0 = אין).
// M = עכשיו משחק המבוך: כשיד בפנים, כל פס בצבע של הטבעת שלו (פורטל 1 אדום, פורטל 2 כחול).
// אחריהן לפעמים אירועים, כל אחד עם מספר הפורטל שלו:
//   C = פעולה נכונה, B = פעולה שגויה, Z = התחשמלות במבוך. למשל "10C1" או "11MZ2".
// שורה מהגרסה הישנה של המשחק (ספרה אחת, אות בלי מספר) מפעילה את שני הפסים יחד.
//
//   המתנה (אין יד)        אדום קבוע
//   יד נכנסת              ירוק מהבהב, ואז ירוק קבוע כל עוד היד בפנים
//   יד יוצאת              כתום מהבהב 10 שניות, ואז חזרה לאדום
//   פעולה נכונה           כחול מהבהב (שנייה)
//   פעולה שגויה           צהוב מהבהב (שנייה)
//   נגיעה בחוט החשמלי     אדום מהבהב (2 שניות)
//
// בדיקה בלי המשחק: A = יד נכנסת/יוצאת בפורטל 1, B = אותו דבר בפורטל 2,
// A+B = האירוע הבא בתור: נכון 1, נכון 2, שגוי 1, שגוי 2, התחשמלות 1, התחשמלות 2

const LEDS1 = 30         // מספר הלדים בפס של פורטל 1
const LEDS2 = 30         // מספר הלדים בפס של פורטל 2
const BRIGHT = 120       // בהירות מקסימלית 0..255

const RED = neopixel.rgb(255, 0, 0)
const GREEN = neopixel.rgb(0, 255, 40)
const ORANGE = neopixel.rgb(255, 90, 0)
const BLUE = neopixel.rgb(0, 60, 255)
const YELLOW = neopixel.rgb(255, 190, 0)
const OFF = neopixel.rgb(0, 0, 0)

let maze = false         // עכשיו משחק המבוך

class Portal {
    strip: neopixel.Strip
    ring: number         // צבע הטבעת במבוך
    mode: number         // 0 המתנה, 1 יד נכנסה, 2 יד בפנים, 3 יד יצאה
    since: number
    flash: number        // 0 בלי, 1 כחול (נכון), 2 צהוב (שגוי), 3 אדום (התחשמלות)
    flashSince: number

    constructor(pin: DigitalPin, leds: number, ring: number) {
        this.ring = ring
        this.strip = neopixel.create(pin, leds, NeoPixelMode.RGB)
        this.strip.setBrightness(BRIGHT)
        this.mode = 0
        this.since = 0
        this.flash = 0
        this.flashSince = 0
    }
    setMode(m: number) {
        this.mode = m
        this.since = input.runningTime()
    }
    hand(inside: boolean) {
        if (inside && (this.mode == 0 || this.mode == 3)) this.setMode(1)
        if (!inside && (this.mode == 1 || this.mode == 2)) this.setMode(3)
    }
    toggle() { this.hand(this.mode == 0 || this.mode == 3) }
    doFlash(f: number) {
        this.flash = f
        this.flashSince = input.runningTime()
    }
    blink(color: number, t: number, ms: number) {
        this.strip.showColor(Math.idiv(t, ms) % 2 == 0 ? color : OFF)
    }
    step() {
        let now = input.runningTime()
        let t = now - this.since
        let ft = now - this.flashSince
        if (this.flash > 0 && ft < (this.flash == 3 ? 2000 : 1000)) {
            this.blink(this.flash == 1 ? BLUE : this.flash == 2 ? YELLOW : RED, ft, 125)
            return
        }
        this.flash = 0
        if (this.mode == 0) {
            this.strip.showColor(RED)
        } else if (this.mode == 1) {
            this.blink(GREEN, t, 180)
            if (t > 1500) this.setMode(2)
        } else if (this.mode == 2) {
            this.strip.showColor(maze ? this.ring : GREEN)
        } else {
            this.blink(ORANGE, t, 300)
            if (t > 10000) this.setMode(0)
        }
    }
}

let portals = [new Portal(DigitalPin.P0, LEDS1, RED), new Portal(DigitalPin.P1, LEDS2, BLUE)]

// מפעיל אירוע בפורטל שהמספר שלו כתוב אחרי האות, ובלי מספר בשניהם
function flashFrom(c: string, n: string) {
    let f = c == "C" ? 1 : c == "B" ? 2 : c == "Z" ? 3 : 0
    if (f == 0) return
    if (n != "2") portals[0].doFlash(f)
    if (n != "1") portals[1].doFlash(f)
}

function readLine(line: string) {
    let a = line.charAt(0)
    let b = line.charAt(1)
    if (a != "0" && a != "1") return
    if (b != "0" && b != "1") b = a       // הגרסה הישנה של המשחק
    maze = line.indexOf("M") >= 0
    portals[0].hand(a == "1")
    portals[1].hand(b == "1")
    for (let i = 1; i < line.length; i++) flashFrom(line.charAt(i), line.charAt(i + 1))
}

let lastLine = 0          // מתי הגיעה השורה האחרונה מהמשחק (0 = עוד לא הגיעה)
const SILENCE = 5000      // אחרי 5 שניות בלי שורה (הדף נסגר או רוענן) הידיים נחשבות בחוץ

let test = 0
input.onButtonPressed(Button.A, function () { portals[0].toggle() })
input.onButtonPressed(Button.B, function () { portals[1].toggle() })
input.onButtonPressed(Button.AB, function () {
    portals[test % 2].doFlash(Math.idiv(test, 2) + 1)
    test = (test + 1) % 6
})

serial.setBaudRate(BaudRate.BaudRate115200)
serial.onDataReceived(serial.delimiters(Delimiters.NewLine), function () {
    let line = serial.readUntil(serial.delimiters(Delimiters.NewLine)).trim()
    if (line.length == 0) return
    readLine(line)
    lastLine = input.runningTime()
    led.toggle(2, 4)      // נקודה מהבהבת בתחתית המסך = מגיעות פקודות מהמשחק
})

basic.showIcon(IconNames.Heart, 0)

basic.forever(function () {
    if (lastLine > 0 && input.runningTime() - lastLine > SILENCE) {
        lastLine = 0
        maze = false
        portals[0].hand(false)
        portals[1].hand(false)
    }
    portals[0].step()
    portals[1].step()
    basic.pause(20)
})
