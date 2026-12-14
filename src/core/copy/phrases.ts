import type { Phrase, ScreenKind, Tone } from "../schema/content";

/**
 * The Studio phrase library.
 *
 * Rules every entry must satisfy (enforced by tests/copy.test.ts):
 *   - 3 to 5 words, at most 26 characters, so it is Play-safe as well as iOS-safe
 *   - plain, neutral words; no hype, slang, or invented proof or statistics
 *   - one idea; no comma needed to explain it
 *   - no emoji, no superlatives, no price, no competitor names
 *
 * Subheads are optional, at most 60 characters, and are only used on iOS.
 *
 * Six phrases per (kind, tone) cell: enough that an eight-slot set never repeats.
 */
export const PHRASES: Record<ScreenKind, Record<Tone, Phrase[]>> = {
  // ---------------------------------------------------------------- list
  // Retuned for the sample flow (Round 2 backlog 1): a list screen now speaks
  // about money moving in and out, not about ticking habits. Plain structure
  // words carry over to any list screen; the user can always retype a line.
  list: {
    bold: [
      { h: "See activity clearly today" },
      { h: "Money moving in and out" },
      { h: "Your money in and out" },
      { h: "Spending listed by day" },
      { h: "Activity listed by day" },
      { h: "Today's money in one list" },
    ],
    warm: [
      { h: "A calm list of spending" },
      { h: "Money notes, kept simple" },
      { h: "Money, day by day" },
      { h: "Small amounts listed daily" },
      { h: "A list that waits quietly" },
      { h: "Today spending, in order" },
    ],
    technical: [
      { h: "Transactions grouped daily" },
      { h: "Export statements as CSV" },
      { h: "Search past money entries" },
      { h: "Sync across your devices" },
      { h: "Sort spending by category" },
      { h: "Amounts kept in date order" },
    ],
    playful: [
      { h: "Money in, money done" },
      { h: "One more coffee logged" },
      { h: "A list worth opening" },
      { h: "Little amounts add up" },
      { h: "Spend a little, see it" },
      { h: "Cents and dollars counted" },
    ],
  },

  // --------------------------------------------------------------- chart
  chart: {
    bold: [
      { h: "See spending by category", s: "Bars for each spending category" },
      { h: "Track spending over months" },
      { h: "Your spending this month" },
      { h: "Compare month by month" },
      { h: "Savings, month by month" },
      { h: "See the trend clearly" },
    ],
    warm: [
      { h: "Your month at a glance" },
      { h: "See spending building up" },
      { h: "Small savings, easy to see" },
      { h: "Progress shown gently" },
      { h: "How the money was spent" },
      { h: "Months charted by spending" },
    ],
    technical: [
      { h: "Chart spending by category" },
      { h: "Counts by day and month" },
      { h: "Export chart data anytime" },
      { h: "Compare ranges you choose" },
      { h: "Totals grouped by month" },
      { h: "Totals for each category" },
    ],
    playful: [
      { h: "Bars that show spending" },
      { h: "Your months, drawn simply" },
      { h: "Savings as rising bars" },
      { h: "Months going up steadily" },
      { h: "Spending, counted by month" },
      { h: "Charts without the fuss" },
    ],
  },

  // ----------------------------------------------------------------- map
  map: {
    bold: [
      { h: "Places near you today" },
      { h: "Find places close by" },
      { h: "Saved places on one map" },
      { h: "Routes to saved places" },
      { h: "See nearby places clearly" },
      { h: "Your saved spots, mapped" },
    ],
    warm: [
      { h: "Places you want to keep" },
      { h: "Good spots, saved simply" },
      { h: "Walks around saved places" },
      { h: "Find a quiet spot nearby" },
      { h: "Places worth returning to" },
      { h: "A map of saved places" },
    ],
    technical: [
      { h: "Saved places, listed too" },
      { h: "Map layers you can toggle" },
      { h: "Offline saved place lists" },
      { h: "Search places by name" },
      { h: "Routes drawn to places" },
      { h: "Map pins with coordinates" },
    ],
    playful: [
      { h: "Pin a place to try" },
      { h: "Save the nice spots" },
      { h: "Little pins for places" },
      { h: "Walks to saved spots" },
      { h: "Places to try this week" },
      { h: "Mark spots for later" },
    ],
  },

  // -------------------------------------------------------------- camera
  camera: {
    bold: [
      { h: "Take a photo in app" },
      { h: "Save photos as you go" },
      { h: "Photos tied to habits" },
      { h: "Capture the day simply" },
      { h: "Keep daily photo records" },
      { h: "One photo per habit" },
    ],
    warm: [
      { h: "Keep a moment from today" },
      { h: "Photos from real days" },
      { h: "A photo diary of days" },
      { h: "Small moments, saved daily" },
      { h: "See today in a photo" },
      { h: "Days kept as photos" },
    ],
    technical: [
      { h: "Photos saved at full size" },
      { h: "Photo files export cleanly" },
      { h: "Camera access asked once" },
      { h: "Photos stored on device" },
      { h: "Image dates kept correct" },
      { h: "Small previews of photos" },
    ],
    playful: [
      { h: "Snap today's moment simply" },
      { h: "A photo a day" },
      { h: "Cameras ready when needed" },
      { h: "Say cheese, save it" },
      { h: "Photos worth keeping" },
      { h: "Point, tap, saved" },
    ],
  },

  // ---------------------------------------------------------------- form
  form: {
    bold: [
      { h: "Fill in habits quickly" },
      { h: "Add habit details now" },
      { h: "One short form per habit" },
      { h: "Save details as you type" },
      { h: "Enter times and reminders" },
      { h: "Submit the habit details" },
    ],
    warm: [
      { h: "A short form to begin", s: "Only the fields you need" },
      { h: "Only fields you need" },
      { h: "Type at your own pace" },
      { h: "Simple, plain inputs" },
      { h: "Start with name and time" },
      { h: "Questions asked one by one" },
    ],
    technical: [
      { h: "Fields checked as you type" },
      { h: "Habit data saves as typed" },
      { h: "Form values export as CSV" },
      { h: "Fields marked as required" },
      { h: "Values kept on device" },
      { h: "Edit details any time" },
    ],
    playful: [
      { h: "Type, tap, habit saved" },
      { h: "Forms without the fuss" },
      { h: "Fill one habit at once" },
      { h: "Tap through the questions" },
      { h: "Short forms, done daily" },
      { h: "Write it, save it, tick" },
    ],
  },

  // -------------------------------------------------------------- detail
  detail: {
    bold: [
      { h: "One habit, shown in full" },
      { h: "All details for this habit" },
      { h: "History for a single habit" },
      { h: "Stats for one habit" },
      { h: "Days done for this habit" },
      { h: "Streak length, this habit" },
    ],
    warm: [
      { h: "One habit, in clear view" },
      { h: "Details, easy to read" },
      { h: "The story of this habit" },
      { h: "One habit at a glance" },
      { h: "Just the details you need" },
      { h: "All about this one habit" },
    ],
    technical: [
      { h: "Fields linked to one habit" },
      { h: "Full history for one habit" },
      { h: "Raw counts for this habit" },
      { h: "Data for one habit only" },
      { h: "Edit fields on this screen" },
      { h: "Search in habit history" },
    ],
    playful: [
      { h: "Peek at one habit closely" },
      { h: "Look closer at this habit" },
      { h: "Small facts, one habit" },
      { h: "One habit, up close" },
      { h: "Facts for a single habit" },
      { h: "Zoom in on one habit" },
    ],
  },

  // ------------------------------------------------------------ settings
  settings: {
    bold: [
      { h: "Cards and alerts together" },
      { h: "Your account, set your way" },
      { h: "Turn alerts on or off" },
      { h: "Settings saved on device" },
      { h: "Choose theme and alerts" },
      { h: "Account details, one place" },
    ],
    warm: [
      { h: "Adjust settings when ready" },
      { h: "A calm settings screen" },
      { h: "A familiar account screen" },
      { h: "Tune alerts to suit you" },
      { h: "Defaults you can change" },
      { h: "Settings in plain words" },
    ],
    technical: [
      { h: "Card details on device" },
      { h: "Settings export as a file" },
      { h: "Units and theme per device" },
      { h: "Toggles for each setting" },
      { h: "Export account data as CSV" },
      { h: "See app permissions here" },
    ],
    playful: [
      { h: "Fiddle with alerts a bit" },
      { h: "Tweak times until they fit" },
      { h: "Press a toggle or two" },
      { h: "Settings that feel playful" },
      { h: "Change a thing or two" },
      { h: "Pick alerts that suit you" },
    ],
  },

  // ------------------------------------------------------------- paywall
  // The analyzer files a balance-plus-activity home screen here (a call to
  // action over a few rows), so this cell also carries plain money-overview
  // lines that read sensibly over a home screen, not only over a plan screen.
  paywall: {
    bold: [
      { h: "Balance first, then plans" },
      { h: "Money first, plans second" },
      { h: "Plans spending and savings" },
      { h: "See plan options plainly" },
      { h: "Monthly or yearly plans" },
      { h: "Choose a plan to continue" },
    ],
    warm: [
      { h: "Choose what fits you" },
      { h: "A plan you can compare" },
      { h: "Pay monthly or yearly" },
      { h: "Money goals, kept simple" },
      { h: "Plans in plain words" },
      { h: "Plans shown side by side" },
    ],
    technical: [
      { h: "Plan tiers listed plainly" },
      { h: "See billing details first" },
      { h: "Budgets kept with the plan" },
      { h: "Change plans any time" },
      { h: "Monthly budgets and plans" },
      { h: "Receipts kept in account" },
    ],
    playful: [
      { h: "Extras, if you want them" },
      { h: "See the extras offered" },
      { h: "Try paid extras simply" },
      { h: "Money room, one plan" },
      { h: "Budgets with fancy extras" },
      { h: "Fancy a paid plan" },
    ],
  },

  // ---------------------------------------------------------- onboarding
  onboarding: {
    bold: [
      { h: "Pick your first habit" },
      { h: "Set a daily reminder time" },
      { h: "Add habits for this week" },
      { h: "Begin with a short list" },
      { h: "Choose habits to track" },
      { h: "First habit, added today" },
    ],
    warm: [
      { h: "Welcome, have a look" },
      { h: "Start slowly today" },
      { h: "A gentle way to begin" },
      { h: "Find habits that suit days" },
      { h: "Take a short tour first" },
      { h: "Begin where you are today" },
    ],
    technical: [
      { h: "Setup takes a few steps" },
      { h: "Import habits from a file" },
      { h: "Pick habits from a list" },
      { h: "Times set during setup" },
      { h: "No account needed to start" },
      { h: "Habit list starts empty" },
    ],
    playful: [
      { h: "Hello, pick a first habit" },
      { h: "Ready to tick today" },
      { h: "A quick look around" },
      { h: "Start with a tiny habit" },
      { h: "First tick, today" },
      { h: "Come in, look around" },
    ],
  },

  // ------------------------------------------------------------ calendar
  calendar: {
    bold: [
      { h: "Your week in one calendar" },
      { h: "Habits scheduled by day" },
      { h: "See this month clearly" },
      { h: "Days with habits marked" },
      { h: "Plan habits for the week" },
      { h: "One calendar, all habits" },
    ],
    warm: [
      { h: "A calm week view" },
      { h: "Habits across your week" },
      { h: "Quiet days and busy days" },
      { h: "Make time for small habits" },
      { h: "See the month clearly" },
      { h: "Rest days, marked plainly" },
    ],
    technical: [
      { h: "Two calendars in one view" },
      { h: "Sync events across devices" },
      { h: "Recurring habits each week" },
      { h: "Time zones shown per event" },
      { h: "ICS events import simply" },
      { h: "All calendars, one list" },
    ],
    playful: [
      { h: "Plan Mondays a bit ahead" },
      { h: "Color the days you tick" },
      { h: "Book ticks into your week" },
      { h: "Plan ticks in busy weeks" },
      { h: "Weekends counted too" },
      { h: "Rest days, planned in too" },
    ],
  },

  // -------------------------------------------------------------- player
  player: {
    bold: [
      { h: "Press play and listen" },
      { h: "Audio guides for habits" },
      { h: "Listen while you walk" },
      { h: "Daily audio, ready to play" },
      { h: "Play lessons in order" },
      { h: "One audio a day" },
    ],
    warm: [
      { h: "Stories for quiet evenings" },
      { h: "A calm voice to follow" },
      { h: "Listen at a gentle pace" },
      { h: "Sounds for winding down" },
      { h: "Daily listens, kept simple" },
      { h: "Audio for slow mornings" },
    ],
    technical: [
      { h: "Save audio for offline" },
      { h: "Playback speed controls" },
      { h: "Resume paused audio easily" },
      { h: "Export audio as files" },
      { h: "Play on phone or tablet" },
      { h: "Progress saved per lesson" },
    ],
    playful: [
      { h: "Press play, unwind a bit" },
      { h: "A listen for tonight" },
      { h: "Songs and stories mixed in" },
      { h: "Queue a listen for later" },
      { h: "Play it on the walk" },
      { h: "Stories before bedtime" },
    ],
  },

  // ---------------------------------------------------------------- chat
  chat: {
    bold: [
      { h: "Messages in thread order" },
      { h: "Reply to a message today" },
      { h: "Talk with your group" },
      { h: "One thread per habit group" },
      { h: "Read messages in order" },
      { h: "Send a short daily note" },
    ],
    warm: [
      { h: "Keep in touch daily" },
      { h: "Notes from people you know" },
      { h: "A friendly thread to read" },
      { h: "Catch up over coffee" },
      { h: "Find past messages easily" },
      { h: "Write notes like you talk" },
    ],
    technical: [
      { h: "Threads sync on devices" },
      { h: "Export a thread as text" },
      { h: "Messages saved on device" },
      { h: "Search threads by keyword" },
      { h: "Attachments in each thread" },
      { h: "Time shown per message" },
    ],
    playful: [
      { h: "Say hello to your group" },
      { h: "Little notes for friends" },
      { h: "Share a tick with friends" },
      { h: "Chatty notes, kept tidy" },
      { h: "Send a small hello today" },
      { h: "Read threads each day" },
    ],
  },

  // ------------------------------------------------------------- unknown
  // Fallback before the analyzer lands (and for screens it cannot name):
  // balance-first home lines that fit the sample's Today screen.
  unknown: {
    bold: [
      { h: "Your balance at a glance", s: "Balance and recent activity" },
      { h: "Balance and spending first" },
      { h: "Money, in one clear place" },
      { h: "See today money clearly" },
      { h: "Open, check balance, done" },
      { h: "Money across one screen" },
    ],
    warm: [
      { h: "A simple home for money" },
      { h: "Made to open each morning" },
      { h: "Money laid out plainly" },
      { h: "Come back to your balance" },
      { h: "Quiet screen, clear money" },
      { h: "Balance where you left it" },
    ],
    technical: [
      { h: "Balance stored on device" },
      { h: "Works without an account" },
      { h: "Money sync across devices" },
      { h: "Export balance as file" },
      { h: "Works offline at home" },
      { h: "Local money, no sign in" },
    ],
    playful: [
      { h: "A little app for money" },
      { h: "Small screen, daily money" },
      { h: "Open it, check balance" },
      { h: "Money, in one small place" },
      { h: "Tiny app, money job done" },
      { h: "Quiet spending each week" },
    ],
  },
};

export const SCREEN_KINDS: ScreenKind[] = Object.keys(PHRASES) as ScreenKind[];
export const TONES: Tone[] = ["bold", "warm", "technical", "playful"];
