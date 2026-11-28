import type { Phrase, ScreenKind, Tone } from "../schema/content";

/**
 * The Studio phrase library.
 *
 * Rules every entry must satisfy (enforced by tests/phrases.test.ts):
 *   - 3 to 5 words, at most 26 characters, so it is Play-safe as well as iOS-safe
 *   - outcome first, never feature-first
 *   - one idea; no comma needed to explain it
 *   - no emoji, no superlatives, no price, no competitor names
 *
 * Subheads are optional, at most 60 characters, and are only used on iOS.
 *
 * Six phrases per (kind, tone) cell: enough that an eight-slot set never repeats,
 * small enough that every phrase was chosen rather than generated.
 */
export const PHRASES: Record<ScreenKind, Record<Tone, Phrase[]>> = {
  // ---------------------------------------------------------------- list
  list: {
    bold: [
      { h: "All done, finally", s: "Clear the whole list in one pass" },
      { h: "Run your whole day" },
      { h: "Nothing slips through", s: "Every task, one place, zero tabs" },
      { h: "Own every task" },
      { h: "Clear the list fast" },
      { h: "Make lists work" },
    ],
    warm: [
      { h: "Everything in one place" },
      { h: "Keep the day close", s: "A quiet list that waits for you" },
      { h: "Small steps, kept" },
      { h: "Your day, sorted" },
      { h: "Never lose a task" },
      { h: "A calmer to-do list", s: "Less noise, more finished" },
    ],
    technical: [
      { h: "Sort, filter, repeat" },
      { h: "Bulk edit anything", s: "Update hundreds of rows at once" },
      { h: "40 fields per item" },
      { h: "Search every list" },
      { h: "Sync across devices" },
      { h: "Automate the boring" },
    ],
    playful: [
      { h: "Tick it, love it" },
      { h: "Lists that spark joy", s: "The to-do list you will actually open" },
      { h: "Bye, sticky notes" },
      { h: "Your chaos, tamed" },
      { h: "Check it off, dance" },
      { h: "Todo, but fun" },
    ],
  },

  // --------------------------------------------------------------- chart
  chart: {
    bold: [
      { h: "See your progress", s: "Every week, at a glance" },
      { h: "Know your numbers", s: "Trends, not guesses" },
      { h: "Proof you improved" },
      { h: "Trends, not guesses" },
      { h: "Track the wins" },
      { h: "Watch it climb" },
    ],
    warm: [
      { h: "Your week, at a glance" },
      { h: "Notice what matters", s: "Gentle trends, honest numbers" },
      { h: "Small gains, visible" },
      { h: "See how far you came" },
      { h: "Progress you can feel" },
      { h: "A kinder scoreboard" },
    ],
    technical: [
      { h: "Track 40+ metrics" },
      { h: "Export any chart", s: "CSV, PNG or a live embed" },
      { h: "Live data, no lag" },
      { h: "Compare any range" },
      { h: "Custom dashboards, ready" },
      { h: "Query without SQL" },
    ],
    playful: [
      { h: "Numbers, but fun" },
      { h: "Watch your streak grow" },
      { h: "Graphs that cheer" },
      { h: "Up and to the right", s: "The only direction that counts" },
      { h: "Stats with a wink" },
      { h: "Plot your comeback" },
    ],
  },

  // ----------------------------------------------------------------- map
  map: {
    bold: [
      { h: "Find what's near" },
      { h: "Go anywhere, fast" },
      { h: "Your city, mapped" },
      { h: "Never get lost" },
      { h: "Route in one tap" },
      { h: "Explore without limits" },
    ],
    warm: [
      { h: "Places worth keeping" },
      { h: "Find your people", s: "See who is nearby, right now" },
      { h: "A map that knows you" },
      { h: "Save the good spots" },
      { h: "Where to next?" },
      { h: "Wander with purpose" },
    ],
    technical: [
      { h: "Offline maps included" },
      { h: "Live traffic data" },
      { h: "Custom map layers" },
      { h: "Bulk geocoding, fast" },
      { h: "200M places indexed" },
      { h: "Route any vehicle" },
    ],
    playful: [
      { h: "Get gloriously lost" },
      { h: "Pin the good stuff" },
      { h: "Your pocket atlas" },
      { h: "Adventure, always queued" },
      { h: "Maps with personality" },
      { h: "Go get wanderful" },
    ],
  },

  // -------------------------------------------------------------- camera
  camera: {
    bold: [
      { h: "Shoot like a pro" },
      { h: "Every shot, sharper" },
      { h: "Capture it all", s: "Photo, video, and everything between" },
      { h: "No shot wasted" },
      { h: "Frame it right" },
      { h: "Take the shot" },
    ],
    warm: [
      { h: "Keep the moment" },
      { h: "Photos that feel real" },
      { h: "Remember this day" },
      { h: "Soft light, captured" },
      { h: "Moments, not retakes" },
      { h: "See it, save it" },
    ],
    technical: [
      { h: "RAW and ProRes" },
      { h: "Manual controls, unlocked" },
      { h: "4K at 60fps" },
      { h: "Zero shutter lag" },
      { h: "Lens correction on" },
      { h: "Export full size" },
    ],
    playful: [
      { h: "Snap, don't stop" },
      { h: "Selfies that slap" },
      { h: "Blur the background" },
      { h: "Filters, but better" },
      { h: "Pose, click, done" },
      { h: "Cute pics, always" },
    ],
  },

  // ---------------------------------------------------------------- form
  form: {
    bold: [
      { h: "Fill it once" },
      { h: "Submit in seconds" },
      { h: "No more paperwork" },
      { h: "Enter, send, done" },
      { h: "Answers in a flash" },
      { h: "One form, no fuss" },
    ],
    warm: [
      { h: "Easy from the start" },
      { h: "Simple by design", s: "Only the fields you actually need" },
      { h: "Questions, all answered" },
      { h: "Fewer fields to fill" },
      { h: "Everybody can do it" },
      { h: "Calm, clear inputs" },
    ],
    technical: [
      { h: "Validate as you type" },
      { h: "Any field, any type" },
      { h: "API-first forms, fast" },
      { h: "Export to CSV" },
      { h: "Webhook on submit" },
      { h: "Conditional logic built" },
    ],
    playful: [
      { h: "Forms without tears" },
      { h: "Tap, type, ta-da" },
      { h: "Boring forms, gone" },
      { h: "So easy it's rude" },
      { h: "Fill it in a flash" },
      { h: "Paperwork, but nice" },
    ],
  },

  // -------------------------------------------------------------- detail
  detail: {
    bold: [
      { h: "Every fact, ready" },
      { h: "The full picture" },
      { h: "Details that matter" },
      { h: "One tap to know", s: "Everything about it, instantly" },
      { h: "Nothing left out" },
      { h: "Read less, know more" },
    ],
    warm: [
      { h: "Everything you need" },
      { h: "Clear, useful detail" },
      { h: "The whole story" },
      { h: "Know it at a glance" },
      { h: "Just enough detail" },
      { h: "All the small things" },
    ],
    technical: [
      { h: "Full metadata view" },
      { h: "Every field, linked" },
      { h: "Audit-ready detail view" },
      { h: "Deep links included" },
      { h: "Structured records, ready" },
      { h: "Search inside detail" },
    ],
    playful: [
      { h: "The juicy details" },
      { h: "Peek behind the scenes" },
      { h: "All the good stuff" },
      { h: "Detail, with delight" },
      { h: "Look closer, see more" },
      { h: "Fine print, made fun" },
    ],
  },

  // ------------------------------------------------------------ settings
  settings: {
    bold: [
      { h: "Make it yours" },
      { h: "Tune every detail" },
      { h: "Control every setting" },
      { h: "Set it once, forget" },
      { h: "Your app, your rules" },
      { h: "Switch it up fast" },
    ],
    warm: [
      { h: "Comfortable by default" },
      { h: "Adjust at your pace" },
      { h: "Settings that make sense" },
      { h: "A calmer interface" },
      { h: "Make it feel like home" },
      { h: "Change what matters" },
    ],
    technical: [
      { h: "Tune every permission" },
      { h: "Overrides per device" },
      { h: "Export your settings" },
      { h: "Advanced by default" },
      { h: "Toggle 200+ options" },
      { h: "Config as code" },
    ],
    playful: [
      { h: "Fiddle all you like" },
      { h: "Make it weird" },
      { h: "Your vibe, dialed" },
      { h: "Tweak until perfect" },
      { h: "Settings, but fun" },
      { h: "Press all the buttons" },
    ],
  },

  // ------------------------------------------------------------- paywall
  paywall: {
    bold: [
      { h: "Go unlimited now" },
      { h: "Unlock the good stuff" },
      { h: "Everything, no limits" },
      { h: "Upgrade in seconds" },
      { h: "More app, less wait" },
      { h: "Take it all" },
    ],
    warm: [
      { h: "A fair simple plan" },
      { h: "Support what you love" },
      { h: "More room to grow" },
      { h: "Keep going further" },
      { h: "All the extras, included" },
      { h: "Choose what fits you" },
    ],
    technical: [
      { h: "Simple usage-based billing" },
      { h: "Cancel in one tap" },
      { h: "Transparent plan tiers" },
      { h: "No hidden fees" },
      { h: "Manage your plan" },
      { h: "Annual or monthly" },
    ],
    playful: [
      { h: "Go on, treat yourself" },
      { h: "Go full version" },
      { h: "Fancy the extras?" },
      { h: "Level up your app" },
      { h: "Little upgrade, big joy" },
      { h: "Unlock the fun" },
    ],
  },

  // ---------------------------------------------------------- onboarding
  onboarding: {
    bold: [
      { h: "Start in seconds" },
      { h: "Three taps to start" },
      { h: "Skip the learning curve" },
      { h: "Start strong today" },
      { h: "Get going now" },
      { h: "Your first win, fast" },
    ],
    warm: [
      { h: "Welcome, take a look" },
      { h: "It starts here" },
      { h: "A gentle first step" },
      { h: "Nice to meet you" },
      { h: "Let's find your way" },
      { h: "Settle in, slowly" },
    ],
    technical: [
      { h: "Setup in 3 steps" },
      { h: "Import your data" },
      { h: "Pick a template" },
      { h: "No config needed" },
      { h: "Connect any account" },
      { h: "Onboard in 60s" },
    ],
    playful: [
      { h: "Hello, new friend" },
      { h: "Let's get weird" },
      { h: "A quick little tour" },
      { h: "Ready, set, tap" },
      { h: "Come on in" },
      { h: "Your adventure starts" },
    ],
  },

  // ------------------------------------------------------------ calendar
  calendar: {
    bold: [
      { h: "Own your week" },
      { h: "Every hour counts" },
      { h: "Plan it, crush it" },
      { h: "See the whole month" },
      { h: "No more overlaps" },
      { h: "Book it now" },
    ],
    warm: [
      { h: "Space for what matters" },
      { h: "A week that breathes" },
      { h: "Gentle reminders, on time" },
      { h: "Make time visible" },
      { h: "Plan without pressure" },
      { h: "Your time, respected" },
    ],
    technical: [
      { h: "Two-way calendar sync" },
      { h: "Recurring events, done" },
      { h: "Timezone aware, always" },
      { h: "8 calendars, one view" },
      { h: "ICS import ready" },
      { h: "CalDAV support built in" },
    ],
    playful: [
      { h: "Adulting, now scheduled" },
      { h: "Time, but fun" },
      { h: "Plan the chaos" },
      { h: "Colorful commitments, kept" },
      { h: "Mondays, finally handled" },
      { h: "Book the good stuff" },
    ],
  },

  // -------------------------------------------------------------- player
  player: {
    bold: [
      { h: "Press play, relax" },
      { h: "Sound that hits" },
      { h: "Binge without limits" },
      { h: "Every episode, ready" },
      { h: "Stream it anywhere" },
      { h: "Hit play, go" },
    ],
    warm: [
      { h: "Your daily listen" },
      { h: "Stories for tonight" },
      { h: "Calm in your ears" },
      { h: "Keep the good ones" },
      { h: "Listen at your pace" },
      { h: "A voice to unwind" },
    ],
    technical: [
      { h: "Background audio, always" },
      { h: "Playback at 3x" },
      { h: "Gapless playback, always" },
      { h: "Offline downloads included" },
      { h: "320kbps audio, anywhere" },
      { h: "Resume any device" },
    ],
    playful: [
      { h: "Ears, truly delighted" },
      { h: "Bops on repeat" },
      { h: "Press play, party" },
      { h: "Your soundtrack awaits" },
      { h: "Shuffle the good stuff" },
      { h: "Volume up, world off" },
    ],
  },

  // ---------------------------------------------------------------- chat
  chat: {
    bold: [
      { h: "Talk without waiting" },
      { h: "Reply in a blink" },
      { h: "Say more, type less" },
      { h: "Get an answer now" },
      { h: "Never miss a reply" },
      { h: "Chat that keeps up" },
    ],
    warm: [
      { h: "Stay close, easily" },
      { h: "Conversations that flow" },
      { h: "Your people, one tap" },
      { h: "A kinder inbox" },
      { h: "Catch up in minutes" },
      { h: "Talk like you would" },
    ],
    technical: [
      { h: "Encrypted end to end" },
      { h: "Threads and search" },
      { h: "Sync in real time" },
      { h: "Webhooks for chat" },
      { h: "Export any thread" },
      { h: "Always-on 99.9% uptime" },
    ],
    playful: [
      { h: "Gossip, but private" },
      { h: "Memes load fast" },
      { h: "Chatty and cheerful" },
      { h: "Emoji, but tasteful" },
      { h: "Talk to your people" },
      { h: "Pure banter, uninterrupted" },
    ],
  },

  // ------------------------------------------------------------- unknown
  unknown: {
    bold: [
      { h: "Made for you" },
      { h: "Built to keep up" },
      { h: "Do more, faster" },
      { h: "Everything made simple" },
      { h: "Tough on busy days" },
      { h: "Ready when you are" },
    ],
    warm: [
      { h: "A place for it all" },
      { h: "Made with care" },
      { h: "Easy to come back to" },
      { h: "Your day, in order" },
      { h: "Thoughtful by default" },
      { h: "Right where you left" },
    ],
    technical: [
      { h: "Fast where it counts" },
      { h: "Built for scale" },
      { h: "No account needed" },
      { h: "Runs fully offline" },
      { h: "Instant load times" },
      { h: "Data stays local" },
    ],
    playful: [
      { h: "Useful, surprisingly so" },
      { h: "Low effort, high joy" },
      { h: "Nicely done, honestly" },
      { h: "Less tapping, more living" },
      { h: "Quietly, reliably good" },
      { h: "Small app, big help" },
    ],
  },
};

export const SCREEN_KINDS: ScreenKind[] = Object.keys(PHRASES) as ScreenKind[];
export const TONES: Tone[] = ["bold", "warm", "technical", "playful"];
