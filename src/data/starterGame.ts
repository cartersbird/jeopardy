import type { Category, Clue, JeopardyGame, RoundBoard } from '../types/game';

function svgDataUrl(svg: string): string {
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg.trim())}`;
}

const TWO_STICKS_SVG = svgDataUrl(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 340">
  <defs>
    <linearGradient id="bg" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#07124a"/>
      <stop offset="100%" stop-color="#02051b"/>
    </linearGradient>
    <linearGradient id="wood1" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#8b5a2b"/>
      <stop offset="50%" stop-color="#c68b4d"/>
      <stop offset="100%" stop-color="#7c4e24"/>
    </linearGradient>
  </defs>
  <rect width="640" height="340" fill="url(#bg)"/>
  <rect x="20" y="20" width="600" height="300" rx="14" fill="none" stroke="#ffcc00" stroke-width="2.5" opacity="0.45"/>
  <g transform="translate(80 90)">
    <rect x="0" y="0" width="195" height="58" rx="10" fill="url(#wood1)" stroke="#f6d38b" stroke-width="2"/>
    <text x="97.5" y="36" fill="#fff8e1" font-family="serif" font-size="20" font-weight="bold" text-anchor="middle">JUDAH</text>
  </g>
  <g transform="translate(365 90)">
    <rect x="0" y="0" width="195" height="58" rx="10" fill="url(#wood1)" stroke="#f6d38b" stroke-width="2"/>
    <text x="97.5" y="36" fill="#fff8e1" font-family="serif" font-size="18" font-weight="bold" text-anchor="middle">JOSEPH (EPHRAIM)</text>
  </g>
  <path d="M295 119 L345 119" stroke="#ffcc00" stroke-width="4" stroke-dasharray="6 5"/>
  <path d="M320 158 L320 195" stroke="#ffcc00" stroke-width="4"/>
  <polygon points="312,189 328,189 320,204" fill="#ffcc00"/>
  <g transform="translate(135 215)">
    <rect x="0" y="0" width="370" height="64" rx="12" fill="url(#wood1)" stroke="#ffcc00" stroke-width="3"/>
    <text x="185" y="40" fill="#ffffff" font-family="serif" font-size="22" font-weight="bold" text-anchor="middle">ONE IN THINE HAND</text>
  </g>
</svg>
`);

const STATUE_STONE_SVG = svgDataUrl(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 340">
  <defs>
    <linearGradient id="sky" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#09134d"/>
      <stop offset="100%" stop-color="#03071e"/>
    </linearGradient>
    <linearGradient id="mtn" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#2b3e7e"/>
      <stop offset="100%" stop-color="#141e44"/>
    </linearGradient>
  </defs>
  <rect width="640" height="340" fill="url(#sky)"/>
  <path d="M20 310 L135 90 L255 310 Z" fill="url(#mtn)" stroke="#4c64b5" stroke-width="2"/>
  <circle cx="225" cy="145" r="24" fill="#ffe066" stroke="#ffffff" stroke-width="2.5"/>
  <path d="M255 162 L355 212" stroke="#ffcc00" stroke-width="4" stroke-dasharray="7 5"/>
  <polygon points="348,217 362,202 368,219" fill="#ffcc00"/>
  <g transform="translate(410 42)">
    <rect x="28" y="0" width="76" height="42" rx="8" fill="#f5c542" stroke="#000" stroke-width="2"/>
    <text x="66" y="27" fill="#1a1200" font-family="sans-serif" font-size="14" font-weight="bold" text-anchor="middle">GOLD</text>
    <rect x="18" y="46" width="96" height="46" rx="6" fill="#cbd5e1" stroke="#000" stroke-width="2"/>
    <text x="66" y="75" fill="#0f172a" font-family="sans-serif" font-size="14" font-weight="bold" text-anchor="middle">SILVER</text>
    <rect x="22" y="96" width="88" height="48" rx="6" fill="#d97706" stroke="#000" stroke-width="2"/>
    <text x="66" y="126" fill="#fffbeb" font-family="sans-serif" font-size="14" font-weight="bold" text-anchor="middle">BRASS</text>
    <rect x="26" y="148" width="80" height="58" rx="6" fill="#64748b" stroke="#000" stroke-width="2"/>
    <text x="66" y="182" fill="#ffffff" font-family="sans-serif" font-size="14" font-weight="bold" text-anchor="middle">IRON</text>
    <rect x="16" y="210" width="100" height="44" rx="6" fill="#9a5b3c" stroke="#000" stroke-width="2"/>
    <text x="66" y="237" fill="#fff7ed" font-family="sans-serif" font-size="13" font-weight="bold" text-anchor="middle">IRON &amp; CLAY</text>
  </g>
</svg>
`);

const WINDOWS_HEAVEN_SVG = svgDataUrl(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 340">
  <defs>
    <linearGradient id="heavensky" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#0b1a6e"/>
      <stop offset="100%" stop-color="#040928"/>
    </linearGradient>
    <linearGradient id="rays" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#ffe47a" stop-opacity="0.72"/>
      <stop offset="100%" stop-color="#ffcc00" stop-opacity="0.06"/>
    </linearGradient>
  </defs>
  <rect width="640" height="340" fill="url(#heavensky)"/>
  <polygon points="245,105 395,105 510,275 130,275" fill="url(#rays)"/>
  <rect x="245" y="34" width="150" height="86" rx="10" fill="#172b96" stroke="#ffcc00" stroke-width="4"/>
  <line x1="320" y1="34" x2="320" y2="120" stroke="#ffcc00" stroke-width="4"/>
  <line x1="245" y1="77" x2="395" y2="77" stroke="#ffcc00" stroke-width="4"/>
  <rect x="195" y="246" width="250" height="62" rx="8" fill="#101c5e" stroke="#ffcc00" stroke-width="3"/>
  <polygon points="182,248 320,210 458,248" fill="#1e318f" stroke="#ffcc00" stroke-width="3"/>
  <text x="320" y="284" fill="#ffcc00" font-family="sans-serif" font-size="20" font-weight="bold" text-anchor="middle">THE STOREHOUSE</text>
</svg>
`);

function makeClue(
  id: string,
  value: number,
  clue: string,
  answer: string,
  extra?: Partial<Clue>
): Clue {
  return {
    id,
    value,
    clue,
    answer,
    dailyDouble: false,
    ...extra,
  };
}

export function createStarterGame(): JeopardyGame {
  return {
    id: 'ot-doctrinal-mastery-v1',
    title: 'Old Testament Doctrinal Mastery',
    description:
      '2-round, 60-clue Seminary trivia covering the full text of all 24 Old Testament Doctrinal Mastery passages (Moses 1:39 through Malachi 4:5–6).',
    updatedAt: '2026-12-07T00:00:00.000Z',
    defaultTeams: ['Team 1', 'Team 2', 'Team 3'],
    round1: {
      title: 'Jeopardy!',
      categories: [
        {
          id: 'r1-c1',
          title: 'CREATION & PREMORTAL LIFE',
          clues: [
            makeClue(
              'r1-c1-1',
              200,
              'In Moses 1:39, God declares His work and His glory is "to bring to pass" these two grand outcomes for man.',
              'What are immortality and eternal life? (Moses 1:39)'
            ),
            makeClue(
              'r1-c1-2',
              400,
              'In Genesis 1:26–27, beyond creating humanity in His own image and likeness, God gave man dominion over the fish of the sea, fowl of the air, cattle, all the earth, and every one of these creatures.',
              'What is "every creeping thing that creepeth upon the earth"? (Genesis 1:26)'
            ),
            makeClue(
              'r1-c1-3',
              600,
              'Before a man cleaves unto his wife so that they become "one flesh," Genesis 2:24 teaches he shall first leave these two people.',
              'Who are his father and his mother? (Genesis 2:24)'
            ),
            makeClue(
              'r1-c1-4',
              800,
              'Standing among the premortal "noble and great ones" in Abraham 3:22–23, God said "These I will make my ____," and told Abraham he was chosen before this event.',
              'What are "my rulers" and before he was born? (Abraham 3:22–23)'
            ),
            makeClue(
              'r1-c1-5',
              1000,
              'In Jeremiah 1:4–5, before Jeremiah came forth out of the womb, the Lord performed these three distinct actions toward him: He ____ him, ____ him, and ____ him a prophet unto the nations.',
              'What are knew, sanctified, and ordained? (Jeremiah 1:5)'
            ),
          ],
        },
        {
          id: 'r1-c2',
          title: 'COVENANTS & COMMANDMENTS',
          clues: [
            makeClue(
              'r1-c2-1',
              200,
              'In Exodus 20:12, honoring your father and your mother carries this specific covenant promise.',
              'What is "that thy days may be long upon the land which the Lord thy God giveth thee"? (Exodus 20:12)'
            ),
            makeClue(
              'r1-c2-2',
              400,
              'In Moses 7:18, besides being "of one heart and one mind," the people of Zion dwelt in righteousness and had none of this among them.',
              'What is "no poor among them"? (Moses 7:18)'
            ),
            makeClue(
              'r1-c2-3',
              600,
              'Before asking "how then can I do this great wickedness, and sin against God?" in Genesis 39:9, Joseph reminded Potiphar’s wife that her husband kept back nothing from him except her—for this reason.',
              'What is "because thou art his wife"? (Genesis 39:9)'
            ),
            makeClue(
              'r1-c2-4',
              800,
              'In Joshua 24:15, Joshua challenges Israel to choose between serving the Lord, the gods their fathers served on the other side of the flood, or the gods of this people in whose land they dwelt.',
              'Who are the Amorites? (Joshua 24:15)'
            ),
            makeClue(
              'r1-c2-5',
              1000,
              'At the close of Abraham 2:11, the Lord promises that all families of the earth shall be blessed with the blessings of the Gospel—explicitly defined as these two blessings.',
              'What are "the blessings of salvation, even of life eternal"? (Abraham 2:11)'
            ),
          ],
        },
        {
          id: 'r1-c3',
          title: "ISAIAH'S PROMISES & WARNINGS",
          clues: [
            makeClue(
              'r1-c3-1',
              200,
              'Isaiah 1:18 opens with the Lord’s invitation, "Come now, and let us ____ together," and pairs scarlet/snow with crimson and this soft white material.',
              'What are "reason" and "wool"? (Isaiah 1:18)'
            ),
            makeClue(
              'r1-c3-2',
              400,
              'Immediately after pronouncing woe on those "that call evil good, and good evil," Isaiah 5:20 names these two other pairs of opposites that the wicked reverse.',
              'What are darkness/light and bitter/sweet? (Isaiah 5:20)'
            ),
            makeClue(
              'r1-c3-3',
              600,
              'Isaiah 53:5 testifies that the Messiah was wounded for our transgressions and bruised for our iniquities, and declares "with ____ we are healed."',
              'What are "his stripes"? (Isaiah 53:5)'
            ),
            makeClue(
              'r1-c3-4',
              800,
              'Beyond feeding the hungry and clothing the naked, Isaiah 58:6 defines the Lord’s chosen fast as loosing the bands of wickedness, undoing heavy burdens, letting the oppressed go free, and breaking every one of these.',
              'What is "every yoke"? (Isaiah 58:6)'
            ),
            makeClue(
              'r1-c3-5',
              1000,
              'Because the people removed their heart far from God and taught fear of Him "by the precept of men," Isaiah 29:14 warns these two things will happen to the wisdom of their wise men and understanding of their prudent men.',
              'What are "perish" and "be hid"? (Isaiah 29:14)'
            ),
          ],
        },
        {
          id: 'r1-c4',
          title: 'PROPHETS & RESTORATION',
          clues: [
            makeClue(
              'r1-c4-1',
              200,
              'Before promising that the Lord God "revealeth his secret unto his servants the prophets," Amos 3:7 begins with this absolute declaration.',
              'What is "Surely the Lord God will do nothing"? (Amos 3:7)'
            ),
            makeClue(
              'r1-c4-2',
              400,
              'At the end of seven days in Ezekiel 3:16–17, the Lord appointed Ezekiel a "watchman unto the house of Israel" and gave him this two-part duty.',
              'What is "hear the word at my mouth, and give them warning from me"? (Ezekiel 3:17)'
            ),
            makeClue(
              'r1-c4-3',
              600,
              'In Ezekiel 37:15–17, the Lord commanded Ezekiel to write on one stick for Judah and on a second stick for Joseph—specifically called the stick of this tribe—before joining them into one.',
              'What is the stick of Ephraim? (Ezekiel 37:16–17)'
            ),
            makeClue(
              'r1-c4-4',
              800,
              'In Daniel 2:45, the stone cut out of the mountain without hands broke in pieces all five materials of Nebuchadnezzar’s dream statue—name all five.',
              'What are iron, brass, clay, silver, and gold? (Daniel 2:45)'
            ),
            makeClue(
              'r1-c4-5',
              1000,
              'In Malachi 4:5–6, Elijah returns before "the great and dreadful day of the Lord" to turn the hearts of fathers and children—otherwise, verse 6 warns God would do this to the earth.',
              'What is "smite the earth with a curse"? (Malachi 4:5–6)'
            ),
          ],
        },
        {
          id: 'r1-c5',
          title: 'SACRED WORSHIP & TRUST',
          clues: [
            makeClue(
              'r1-c5-1',
              200,
              'Alongside trusting in the Lord with all thine heart, Proverbs 3:5 counsels us to "lean not" unto this.',
              'What is "thine own understanding"? (Proverbs 3:5–6)'
            ),
            makeClue(
              'r1-c5-2',
              400,
              'Before asking "or who shall stand in his holy place?", Psalm 24:3 opens with this parallel question.',
              'What is "Who shall ascend into the hill of the Lord?" (Psalm 24:3)'
            ),
            makeClue(
              'r1-c5-3',
              600,
              'In Malachi 3:10, the Lord invites Israel to "prove me now herewith" by bringing all the tithes into this place "that there may be meat in mine house."',
              'What is "the storehouse"? (Malachi 3:10)'
            ),
            makeClue(
              'r1-c5-4',
              800,
              'If we call the Sabbath a delight—not doing our own ways, finding our own pleasure, or speaking our own words—Isaiah 58:14 promises we will ride upon the high places of the earth and be fed with this heritage.',
              'What is "the heritage of Jacob thy father"? (Isaiah 58:14)'
            ),
            makeClue(
              'r1-c5-5',
              1000,
              'Exodus 20:10 extends Sabbath rest not only to you, your son, and your daughter, but also names these four additional household or community members.',
              'Who/what are your manservant, maidservant, cattle, and the stranger within thy gates? (Exodus 20:10)'
            ),
          ],
        },
        {
          id: 'r1-c6',
          title: 'NAME THAT REFERENCE',
          clues: [
            makeClue(
              'r1-c6-1',
              200,
              'Identify this Old Testament Doctrinal Mastery reference.',
              'What is Psalm 24:3–4?',
              {
                quote:
                  '“Who shall ascend into the hill of the Lord? ... who hath not lifted up his soul unto vanity, nor sworn deceitfully.”',
              }
            ),
            makeClue(
              'r1-c6-2',
              400,
              'Identify the exact Doctrinal Mastery reference depicting these two inscribed sticks becoming one in the prophet’s hand.',
              'What is Ezekiel 37:15–17?',
              {
                media: {
                  type: 'image',
                  url: TWO_STICKS_SVG,
                  alt: 'Diagram of two sticks labeled Judah and Joseph (Ephraim) becoming one in thine hand',
                },
              }
            ),
            makeClue(
              'r1-c6-3',
              600,
              'Identify this Old Testament Doctrinal Mastery reference.',
              'What is Genesis 39:9?',
              {
                quote:
                  '“There is none greater in this house than I; neither hath he kept back any thing from me but thee...”',
              }
            ),
            makeClue(
              'r1-c6-4',
              800,
              'Identify the exact Doctrinal Mastery reference interpreting this dream of a stone cut without hands shattering a five-metal statue.',
              'What is Daniel 2:44–45?',
              {
                media: {
                  type: 'image',
                  url: STATUE_STONE_SVG,
                  alt: 'Illustration of a stone cut out of a mountain striking a statue of gold, silver, brass, iron, and clay',
                },
              }
            ),
            makeClue(
              'r1-c6-5',
              1000,
              'Identify this Pearl of Great Price Doctrinal Mastery reference.',
              'What is Abraham 2:9–11?',
              {
                quote:
                  '“And I will bless them that bless thee, and curse them that curse thee; and in thee (that is, in thy Priesthood) and in thy seed...”',
              }
            ),
          ],
        },
      ],
    },
    round2: {
      title: 'Double Jeopardy!',
      categories: [
        {
          id: 'r2-c1',
          title: 'THE TEN COMMANDMENTS',
          clues: [
            makeClue(
              'r2-c1-1',
              400,
              'In Exodus 20:7, the Lord warns He "will not hold him guiltless" who breaks this commandment.',
              'What is taking the name of the Lord thy God in vain? (Exodus 20:7)'
            ),
            makeClue(
              'r2-c1-2',
              800,
              'Exodus 20:4 forbids making any graven image or likeness of anything located in these three realms.',
              'What are heaven above, the earth beneath, and the water under the earth? (Exodus 20:4)'
            ),
            makeClue(
              'r2-c1-3',
              1200,
              'While iniquity is visited unto the third and fourth generation of those who hate God, Exodus 20:6 promises mercy unto this many of those who love Him and keep His commandments.',
              'What is "thousands"? (Exodus 20:6)'
            ),
            makeClue(
              'r2-c1-4',
              1600,
              'Exodus 20:11 grounds the Sabbath commandment in what the Lord made in six days ("heaven and earth, the ____, and all that in them is") before doing this on the seventh day.',
              'What are "the sea" and "rested the seventh day" (hallowing it)? (Exodus 20:11)'
            ),
            makeClue(
              'r2-c1-5',
              2000,
              'Exodus 20:17 lists six specific things of a neighbor we must not covet before "nor any thing that is thy neighbour’s"—name at least four.',
              'What are his house, wife, manservant, maidservant, ox, and ass? (Exodus 20:17)'
            ),
          ],
        },
        {
          id: 'r2-c2',
          title: 'BEYOND THE KEY PHRASE',
          clues: [
            makeClue(
              'r2-c2-1',
              400,
              'After "He that hath clean hands, and a pure heart," Psalm 24:4 lists two things that righteous person has NOT done—name both.',
              'What are "not lifted up his soul unto vanity" and "nor sworn deceitfully"? (Psalm 24:4)'
            ),
            makeClue(
              'r2-c2-2',
              800,
              'Before verse 4 says "Surely he hath borne our griefs," Isaiah 53:3 calls the Messiah "a man of sorrows, and acquainted with grief" and says men did this from Him.',
              'What is "hid as it were our faces from him" (and despised / esteemed him not)? (Isaiah 53:3)'
            ),
            makeClue(
              'r2-c2-3',
              1200,
              'Beyond dealing bread to the hungry and covering the naked, Isaiah 58:7 asks if a proper fast brings "the poor that are cast out" to thy house and says not to hide thyself from this.',
              'What is "thine own flesh"? (Isaiah 58:7)'
            ),
            makeClue(
              'r2-c2-4',
              1600,
              'Before promising the windows of heaven in verse 10, Malachi 3:8 asks "Will a man rob God?" and answers that the nation robbed Him in tithes and these.',
              'What are "offerings" ("In tithes and offerings")? (Malachi 3:8)'
            ),
            makeClue(
              'r2-c2-5',
              2000,
              'Isaiah 53:4 notes "yet we did esteem him stricken, smitten of God, and afflicted," while verse 5 declares "the ____ of our peace was upon him."',
              'What is "chastisement"? (Isaiah 53:5)'
            ),
          ],
        },
        {
          id: 'r2-c3',
          title: 'WHO SAID IT & TO WHOM?',
          clues: [
            makeClue(
              'r2-c3-1',
              400,
              'Speaking to all the tribes of Israel in Joshua 24:15, this leader declared, "but as for me and my house, we will serve the Lord."',
              'Who is Joshua (speaking to Israel)? (Joshua 24:15)'
            ),
            makeClue(
              'r2-c3-2',
              800,
              'In Genesis 39:9, this Hebrew servant in Egypt asked "how then can I do this great wickedness, and sin against God?" when speaking to this woman.',
              'Who is Joseph, speaking to Potiphar’s wife? (Genesis 39:9)'
            ),
            makeClue(
              'r2-c3-3',
              1200,
              'Standing among premortal spirits in Abraham 3:23, God directly told this patriarch, "thou art one of them; thou wast chosen before thou wast born."',
              'Who is Abraham? (Abraham 3:23)'
            ),
            makeClue(
              'r2-c3-4',
              1600,
              'In Daniel 2:45, Daniel assured this Babylonian monarch that "the dream is certain, and the interpretation thereof sure."',
              'Who is King Nebuchadnezzar? (Daniel 2:45)'
            ),
            makeClue(
              'r2-c3-5',
              2000,
              'When appointing Ezekiel as a watchman unto the house of Israel in Ezekiel 3:17, the Lord addressed him by this two-word title.',
              'What is "Son of man"? (Ezekiel 3:17)'
            ),
          ],
        },
        {
          id: 'r2-c4',
          title: 'MISSING VERBATIM WORDS',
          clues: [
            makeClue(
              'r2-c4-1',
              400,
              'Fill in the missing verb from Proverbs 3:6: "In all thy ways ____ him, and he shall direct thy paths."',
              'What is "acknowledge"? (Proverbs 3:6)'
            ),
            makeClue(
              'r2-c4-2',
              800,
              'Fill in the missing noun from Isaiah 29:13: "Forasmuch as this people draw near me with their mouth, and with their lips do honour me, but have removed their ____ far from me..."',
              'What is "heart"? (Isaiah 29:13)'
            ),
            makeClue(
              'r2-c4-3',
              1200,
              'Fill in the missing pair from Genesis 1:27: "So God created man in his own image, in the image of God created he him; ____ and ____ created he them."',
              'What are "male and female"? (Genesis 1:27)'
            ),
            makeClue(
              'r2-c4-4',
              1600,
              'Fill in the missing two words from Isaiah 58:13: "...and call the sabbath a delight, the ____ of the Lord, ____..."',
              'What are "holy" and "honourable"? (Isaiah 58:13)'
            ),
            makeClue(
              'r2-c4-5',
              2000,
              'Fill in the missing two verbs from Daniel 2:44: "...and the kingdom shall not be left to other people, but it shall ____ in pieces and ____ all these kingdoms, and it shall stand for ever."',
              'What are "break" and "consume"? (Daniel 2:44)'
            ),
          ],
        },
        {
          id: 'r2-c5',
          title: 'SYMBOLS & IMAGERY',
          clues: [
            makeClue(
              'r2-c5-1',
              400,
              'Name all four color or material images in Isaiah 1:18—two representing sin and two representing cleansing.',
              'What are scarlet & crimson (sin), and snow & wool (cleansed)? (Isaiah 1:18)'
            ),
            makeClue(
              'r2-c5-2',
              800,
              'Shown here, this vivid architectural metaphor in Malachi 3:10 describes how the Lord pours out blessings so abundant "there shall not be room enough to receive it."',
              'What are "the windows of heaven"? (Malachi 3:10)',
              {
                media: {
                  type: 'image',
                  url: WINDOWS_HEAVEN_SVG,
                  alt: 'Illustration of golden windows in the sky pouring light over a storehouse',
                },
              }
            ),
            makeClue(
              'r2-c5-3',
              1200,
              'In Ezekiel 3:17, this ancient city-wall sentry symbolizes a prophet’s duty to hear the word at God’s mouth and warn Israel.',
              'What is a "watchman"? (Ezekiel 3:17)'
            ),
            makeClue(
              'r2-c5-4',
              1600,
              'Alongside "the bands of wickedness" and "heavy burdens," Isaiah 58:6 says a proper fast breaks every one of these wooden harnesses.',
              'What is a "yoke"? (Isaiah 58:6)'
            ),
            makeClue(
              'r2-c5-5',
              2000,
              'In Daniel 2:45, the stone representing God’s eternal kingdom is cut out of the mountain in this miraculous way.',
              'What is "without hands"? (Daniel 2:45)'
            ),
          ],
        },
        {
          id: 'r2-c6',
          title: 'DOCTRINAL CONNECTIONS',
          clues: [
            makeClue(
              'r2-c6-1',
              400,
              'Which Doctrinal Mastery passage defines Zion with four marks: one heart, one mind, dwelling in righteousness, and no poor among them?',
              'What is Moses 7:18?'
            ),
            makeClue(
              'r2-c6-2',
              800,
              'Which two Pearl of Great Price Doctrinal Mastery passages teach about our premortal spirit organization AND God’s overarching work and glory?',
              'What are Abraham 3:22–23 and Moses 1:39?'
            ),
            makeClue(
              'r2-c6-3',
              1200,
              'Which Doctrinal Mastery passage teaches both that all who receive the Gospel are accounted Abraham’s seed and that all families of the earth will be blessed through his Priesthood?',
              'What is Abraham 2:9–11?'
            ),
            makeClue(
              'r2-c6-4',
              1600,
              'Which two Doctrinal Mastery passages from Isaiah chapter 58 teach respectively about a proper fast and honoring the Sabbath day?',
              'What are Isaiah 58:6–7 and Isaiah 58:13–14?'
            ),
            makeClue(
              'r2-c6-5',
              2000,
              'Which closing two verses of the Old Testament foretell Elijah returning to turn the hearts of fathers and children before the great and dreadful day of the Lord?',
              'What is Malachi 4:5–6?'
            ),
          ],
        },
      ],
    },
    finalJeopardy: {
      enabled: false,
      category: 'THE PLAN OF SALVATION',
      clue: 'Combining Moses 1:39 and Abraham 3:22–23, God revealed His work and glory ("to bring to pass the immortality and eternal life of man") and stood among these premortal spirits—whom He saw were good—declaring "These I will make my rulers."',
      answer: 'Who are "the noble and great ones" (intelligences/spirits)?',
    },
  };
}

export function createBlankRound(
  title: string,
  baseValue: number,
  categoryCount = 5,
  rowCount = 5,
  prefix = 'r1'
): RoundBoard {
  const categories: Category[] = Array.from({ length: categoryCount }, (_, cIdx) => ({
    id: `${prefix}-c${cIdx + 1}-${crypto.randomUUID().slice(0, 6)}`,
    title: `CATEGORY ${cIdx + 1}`,
    clues: Array.from({ length: rowCount }, (__, rIdx) => ({
      id: `${prefix}-c${cIdx + 1}-r${rIdx + 1}-${crypto.randomUUID().slice(0, 6)}`,
      value: baseValue * (rIdx + 1),
      clue: '',
      answer: '',
      dailyDouble: false,
    })),
  }));
  return { title, categories };
}

export function createBlankGame(title = 'New Jeopardy Game'): JeopardyGame {
  return {
    id: `game-${crypto.randomUUID()}`,
    title,
    description: 'Custom Jeopardy board',
    updatedAt: new Date().toISOString(),
    defaultTeams: ['Team 1', 'Team 2', 'Team 3'],
    round1: createBlankRound('Jeopardy!', 200, 5, 5, 'r1'),
    round2: createBlankRound('Double Jeopardy!', 400, 5, 5, 'r2'),
    finalJeopardy: {
      enabled: false,
      category: 'FINAL CATEGORY',
      clue: '',
      answer: '',
    },
  };
}
