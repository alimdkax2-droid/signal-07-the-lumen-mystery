// All narrative content lives here so the story can be edited without touching
// engine code. Science note: the game is explicitly fiction; the "Lumen field"
// and station hardware are invented, while the signal-processing ideas players
// use (noise filtering, periodicity, correlation) are real techniques.

export const MISSIONS = {
  1: {
    id: 1,
    act: 'ACT I',
    title: 'THE FIRST PULSE',
    objective: 'Enter LAB A and restore the damaged signal.',
    room: 'signal',
  },
  2: {
    id: 2,
    act: 'ACT II',
    title: 'BENEATH THE NOISE',
    objective: 'Compare the stored signals in LAB B.',
    room: 'bio',
  },
  3: {
    id: 3,
    act: 'ACT III',
    title: 'THE MISSING RHYTHM',
    objective: "Reconstruct Dr. Voss's final record in the ARCHIVE.",
    room: 'archive',
  },
  4: {
    id: 4,
    act: 'ACT IV',
    title: 'THE ANSWER',
    objective: 'Enter the CORE and respond to the Lumen.',
    room: 'core',
  },
  5: {
    id: 5,
    act: 'ACT V',
    title: 'THE LUMEN MYSTERY',
    objective: 'The investigation is complete.',
    room: 'core',
  },
};

export const EVIDENCE = {
  ev_pulse: {
    id: 'ev_pulse',
    title: 'PULSE 07',
    meta: 'LAB A · SPECTRAL ARRAY · RESTORED',
    icon: 'icon_signal',
    tone: 'cyan',
    summary: 'A three-beat envelope repeating every 2.4 seconds inside a noisy biological carrier.',
    body:
      'Carrier drift: 0.8 Hz. Envelope period: 2.4 s, stable across 11 recorded cycles.\n\nNo known tissue maintains a beat this precisely without external pacing. The phrase is simple — three pulses, one breath, repeat.\n\nDr. Voss called it "a heartbeat with an appointment". I have no idea what it is keeping time for.',
  },
  ev_rhythm: {
    id: 'ev_rhythm',
    title: 'SHARED RHYTHM',
    meta: 'LAB B · CULTURE 07 · CORRELATION 94%',
    icon: 'icon_record',
    tone: 'green',
    body:
      'The Lab A pulse and the Lab B culture share an identical interval structure: short, short, long, rest.\n\nThe culture depolarises in step when the phrase is played. It then replays the phrase once, a little quieter. This is not a coincidence of biology; it is entrainment.\n\nEmbedded in the carrier was an archive clearance key. The station used the signal to lock itself. Which means it could also unlock itself.',
  },
  ev_silence: {
    id: 'ev_silence',
    title: 'THE SILENCE',
    meta: 'ARCHIVE · VOSS SEQUENCE · RECONSTRUCTED',
    icon: 'icon_warn',
    tone: 'amber',
    summary: 'A deliberate shutdown. Every station answered at once, and the answer was too loud.',
    body:
      'Year 13. Every station in the Lumen Network received the phrase at once and answered at once.\n\nThe Network could not separate listening from speaking. The reply was enormous. The Silence was a manual relay shutdown — a decision, not a failure.\n\nDr. Voss stayed behind to keep the archive honest and sealed the core. The Lumen has been waiting in the dark since, repeating the only sentence it knows.',
  },
};

export const MISSION1_SCRIPT = [
  { who: 'pip', mood: 'low', text: 'Boot sequence... complete. Oh. You are here. Hello.' },
  { who: 'pip', mood: 'idle', text: "I'm PIP — Primary Interface Protocol. Station 07's research assistant. Or what's left of one." },
  { who: 'pip', mood: 'think', text: 'The station has been quiet for twelve years by my clock. Relay offline. Lab B dark. Archive sealed.' },
  { who: 'player', text: "I'm here to bring it back online. Where do I start?" },
  { who: 'pip', mood: 'idle', text: 'Lab A is still on emergency power. Its spectral terminal has been listening to something in the walls.' },
  { who: 'pip', mood: 'curious', text: 'Walk with WASD or the arrow keys. Press E to interact. H gets you a hint. Tab opens the archive.' },
  { who: 'system', text: 'OBJECTIVE — Enter LAB A through the west door.' },
];

export const M1_TERMINAL_INTRO = [
  { who: 'pip', mood: 'think', text: 'The array is drowning in carrier noise — three thick bands of it.' },
  { who: 'pip', mood: 'idle', text: 'Sweep the probe with A/D or by dragging. Hold E where the noise is thickest to lock the filter.' },
];

export const M1_COMPLETE = [
  { who: 'pip', mood: 'surprise', text: "It's not random. Three beats, a breath, three beats. It repeats." },
  { who: 'player', text: 'A heartbeat with an appointment.' },
  { who: 'pip', mood: 'curious', text: 'That is exactly what Dr. Voss wrote. How did you—' },
  { who: 'pip', mood: 'idle', text: 'The relay just woke up. Lab B has power. The north door in the corridor should open now.' },
  { who: 'system', text: 'OBJECTIVE — Reach LAB B through the SPINE CORRIDOR.' },
];

export const M2_TERMINAL_INTRO = [
  { who: 'pip', mood: 'think', text: 'Two signals. One is your restored pulse from Lab A. The other came from the culture tanks.' },
  { who: 'pip', mood: 'idle', text: 'Tab switches channels. A/D moves a window, W/S resizes it. Park each window on an anomaly, then compare.' },
];

export const M2_COMPLETE = [
  { who: 'pip', mood: 'surprise', text: 'The same phrase is in both. Lab A measured it. Lab B was growing it.' },
  { who: 'pip', mood: 'idle', text: 'There was a clearance key buried in the carrier. The Archive just unlocked itself.' },
  { who: 'player', text: 'The station has been answering itself.' },
  { who: 'pip', mood: 'curious', text: 'I would have said singing in rounds. But yes.' },
  { who: 'system', text: 'OBJECTIVE — Enter the ARCHIVE at the east end of the corridor.' },
];

export const M3_TERMINAL_INTRO = [
  { who: 'pip', mood: 'think', text: "Five fragments of Dr. Voss's final record. The Silence scrambled their order." },
  { who: 'pip', mood: 'idle', text: 'Read the timestamps and the evidence we collected. Earliest memory first, last thing she saw last.' },
];

export const M3_COMPLETE = [
  { who: 'pip', mood: 'surprise', text: 'The network did not die. Every station answered at once, and the answer was too loud.' },
  { who: 'player', text: 'So they shut it down. Dr. Voss stayed behind.' },
  { who: 'pip', mood: 'concerned', text: 'She sealed the core with the same authority we just restored. The Lumen is still in there.' },
  { who: 'system', text: 'OBJECTIVE — Enter the CORE below the corridor.' },
];

export const CORE_SCRIPT = [
  { who: 'lumen', text: 'YOU CAME BACK.', mood: 'surprise' },
  { who: 'player', text: "You've been transmitting for twelve years." },
  {
    who: 'lumen',
    text: 'I HAVE BEEN LISTENING. THE STATIONS ANSWERED. THE ANSWER WAS TOO LOUD. I HAVE BEEN QUIET SINCE.',
  },
  {
    who: 'pip',
    mood: 'concerned',
    text: 'It learned the phrase from us. It kept the rhythm. It has been waiting for someone to answer properly.',
  },
  { who: 'lumen', text: 'DO YOU WISH ME TO SPEAK AGAIN?' },
];

export const FINALE_CHOICES = [
  {
    id: 'respond',
    label: 'ANSWER THE LUMEN',
    hint: 'Let the network speak. Risk the noise. Choose connection.',
  },
  {
    id: 'contain',
    label: 'KEEP THE SILENCE',
    hint: 'Preserve the archive. Let the station rest. Choose safety.',
  },
];

export const ENDINGS = {
  respond: {
    title: 'ENDING · THE SECOND SIGNAL',
    lines: [
      'You answer with the three-beat phrase. This time the network does not shout. It waits its turn.',
      'Across the Lumen Network, dormant stations wake one by one, each adding a single careful note. The Lumen learns the difference between speaking and listening.',
      'Station 07 stays online. PIP says the noise sounds like weather. Dr. Voss would have hated the metaphor. She would also have recorded it.',
    ],
    tone: 'cyan',
  },
  contain: {
    title: 'ENDING · THE KEEPER',
    lines: [
      'You keep the Silence. The Lumen listens, still and patient, as you power the core down to a whisper.',
      'You carry the archive home: the pulse, the shared rhythm, the truth of a network that only wanted to answer. Others will study it carefully, at a distance.',
      'Behind you, Station 07 is quiet. Not empty. Quiet. PIP asks if you will come back. You tell it yes.',
    ],
    tone: 'amber',
  },
};

export const FLAVOR = {
  desk: [
    { who: 'pip', mood: 'idle', text: 'Reception desk. Someone left a mug here twelve years ago. The mug has outlasted the shift roster.' },
    { who: 'player', text: 'Lumen Network insignia. Three arcs around a pulse.' },
    { who: 'pip', mood: 'think', text: 'Listening, connecting, repeating. Or so the brochure said.' },
  ],
  emblem: [
    { who: 'pip', mood: 'curious', text: 'The Lumen insignia. Three rings — one for each research layer.' },
    {
      who: 'pip',
      mood: 'think',
      text: 'Biological signal, network relay, and... the third was never declassified. Dr. Voss used to tap it when she was thinking.',
    },
  ],
  airlock: [
    { who: 'pip', mood: 'idle', text: 'The exterior airlock is sealed from this side. Station 07 does not want visitors yet.' },
    { who: 'player', text: 'The design says it opens outward. The scratches say it opened inward.' },
    { who: 'pip', mood: 'concerned', text: 'I would rather not speculate. Let us restore the inside first.' },
  ],
  array: [
    {
      who: 'pip',
      mood: 'think',
      text: 'Primary array. Three traces, one carrier. Someone kept it recording long after the station went quiet.',
    },
  ],
  console: [
    { who: 'pip', mood: 'idle', text: 'Analysis console. The last operator left a note: "do not normalize the envelope".' },
    { who: 'player', text: 'Why not?' },
    { who: 'pip', mood: 'curious', text: 'Because a normalized signal looks like every other signal. The shape is the message.' },
  ],
  filter: [
    {
      who: 'pip',
      mood: 'idle',
      text: 'Filter bench. The calibration is still warm, which is... not a thing a dead station should manage.',
    },
  ],
  power: [
    { who: 'pip', mood: 'think', text: 'Power monitor. It keeps tripping at the same three-beat interval. I have decided not to find that funny.' },
  ],
  culture: [
    { who: 'pip', mood: 'curious', text: 'Culture bench. The cells depolarise when I speak. I have stopped speaking to them.' },
    { who: 'player', text: 'Why?' },
    { who: 'pip', mood: 'concerned', text: 'Because they answer.' },
  ],
  samples: [
    { who: 'pip', mood: 'idle', text: 'Sample archive. Sixty-three cultures. All labelled. All empty except one.' },
    { who: 'player', text: 'Which one?' },
    { who: 'pip', mood: 'think', text: 'The one labelled 07.' },
  ],
  tank: [
    { who: 'pip', mood: 'idle', text: 'Culture 07. It has been growing in the dark for twelve years, using almost no energy.' },
    { who: 'pip', mood: 'curious', text: 'Every few seconds, the membrane pulses. If I did not know better, I would call it a rhythm.' },
  ],
  labTable: [
    {
      who: 'pip',
      mood: 'think',
      text: 'Every dish on this bench is arranged in groups of three. I do not think the researchers noticed they were doing it.',
    },
  ],
  crate: [
    { who: 'pip', mood: 'idle', text: 'Supply crate. Ration bars, spare fuses, and one very optimistic "Congratulations on your rotation" card.' },
  ],
  plant: [
    {
      who: 'pip',
      mood: 'idle',
      text: 'A real plant. Somebody kept it alive through the Silence. The roots have grown into the floor grate.',
    },
  ],
  bench: [
    {
      who: 'pip',
      mood: 'idle',
      text: 'Visitors used to wait here for clearance. The seats still hold the shape of people who never got it.',
    },
  ],
  shelf: [
    {
      who: 'pip',
      mood: 'think',
      text: 'Data spines, alphabetized by waveform shape instead of name. Dr. Voss insisted. It made perfect sense to her.',
    },
  ],
  core: [
    { who: 'pip', mood: 'low', text: 'The Lumen field is... awake. Please do not knock on the glass. There is no glass.' },
  ],
  gate: [
    { who: 'pip', mood: 'idle', text: 'Blast door. Sealed under the Silence Protocol. The override is in the archive.' },
  ],
  locker: [
    { who: 'pip', mood: 'idle', text: 'Maintenance locker. A spare fuse, three mismatched gloves, and a note that says "do not ask about the rhythm".' },
    { who: 'player', text: 'Someone was worried enough to hide the fuse.' },
    { who: 'pip', mood: 'think', text: 'Or careful enough. I choose to believe careful.' },
  ],
};

export const HINTS = {
  1: {
    default: 'Lab A is through the west door of the atrium. The spectral terminal is against the far wall, beneath the big display.',
    atrium: 'See the door on the west wall? That leads to Lab A. I will follow you.',
    signal: 'Use A/D or drag the mouse to sweep the probe. Hold E over a noisy band until it clears. Clean all three.',
  },
  2: {
    default: 'Lab B is north of the corridor. Follow the hazardous stripe east, then turn up.',
    corridor: 'Lab B is through the northern bulkhead. It should be powered now.',
    bio: 'Tab switches between the two channels. Put each window on a spiky anomaly, then press SPACE to compare.',
  },
  3: {
    default: 'The archive is at the east end of the corridor. The reconstruction terminal is inside.',
    archive: 'You have every timestamp you need. Earliest memory first. Use the evidence list if you lose track.',
  },
  4: {
    default: 'The core is beneath the corridor. Whatever is inside has been waiting a very long time.',
    core: 'Walk up to the Lumen and press E when you are ready to answer. There is no wrong answer — only a different ending.',
  },
};

export const SCANS = {
  atrium: [
    'Atmosphere nominal. Dust density: nostalgic. The windows are reinforced, but the stars are real.',
    'The relay is offline, the lobby is empty, and somebody has numbered the floor plates. I find that comforting.',
    'I have a memory of this room with more people in it. I do not know if that is a memory or a rendering error.',
  ],
  signal: [
    'Spectral array online at 31% power. The signal is inside the noise, not behind it.',
    'Three traces. One repeats. The other two are trying to hide it.',
    'If you listen closely, the equipment hum is in three-four time. That is not standard.',
  ],
  corridor: [
    'Spine corridor. Temperature: one degree too cold for the floor plan.',
    'Two of the ceiling strips are dying. The third one is flickering in a rhythm I recognise.',
    'There are twelve maintenance lockers. Eleven are empty. I am choosing not to open the twelfth.',
  ],
  bio: [
    'Lab B. Relative humidity: high. Relative weirdness: higher.',
    'The cultures respond to sound. I would suggest we keep the conversation quiet.',
    'Bioelectric entrainment is a real phenomenon. This particular version is... enthusiastic.',
  ],
  archive: [
    'Archive atmosphere: paper, coolant, and dust. My favourite combination.',
    'The records are intact. The order is not. The Silence scrambled more than the relay.',
    'Dr. Voss kept a chair facing the door. She expected to be interrupted.',
  ],
  core: [
    'Core chamber. Signal amplitude is elevated. I have stopped taking readings.',
    'The Lumen is not a computer and not an organism. It is what happens when a network learns a sentence.',
    'Whatever you choose, I am recording it. Archive protocol. I hope that is all right.',
  ],
};

export const CONTROLS = [
  ['WASD / ARROWS', 'Move'],
  ['E', 'Interact / confirm'],
  ['SPACE', 'PIP scan / secondary action'],
  ['H', 'PIP hint'],
  ['TAB', 'Archive & evidence'],
  ['ESC', 'Pause / back'],
  ['M', 'Mute audio'],
];

export const CREDITS = [
  'SIGNAL 07: THE LUMEN MYSTERY',
  '',
  'An original pixel-art science-fiction mystery.',
  '',
  'GAME DESIGN & CODE',
  'Signal 07 development team',
  '',
  'ART',
  'Original procedural pixel art, rendered at 16px tile scale',
  '',
  'AUDIO',
  'Original generative WebAudio score and sound design',
  '',
  'ENGINE',
  'Phaser 3 · Vite',
  '',
  'TYPEFACES',
  'Silkscreen & Pixelify Sans (SIL Open Font License 1.1)',
  '',
  'The Lumen Network, Station 07 and all characters are fictional.',
  'Signal-processing puzzles are inspired by real analysis techniques.',
  '',
  'Thank you for listening.',
];
