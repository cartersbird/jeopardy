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
    id: 'ot-doctrinal-mastery-v2',
    title: 'Old Testament Doctrinal Mastery',
    description:
      '2-round, 60-clue Seminary trivia covering the full text of all 24 Old Testament Doctrinal Mastery passages (Moses 1:39 through Malachi 4:5–6).',
    updatedAt: '2026-12-09T00:00:00.000Z',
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
              'Complete Moses 1:39: "For behold, this is my work and my glory—to bring to pass the ____ and ____ of man."',
              'immortality; eternal life (Moses 1:39)'
            ),
            makeClue(
              'r1-c1-2',
              400,
              'Complete Genesis 1:26: "...let them have dominion over the fish of the sea, and over the fowl of the air, and over the cattle, and over all the earth, and over every ____ that creepeth upon the earth."',
              'creeping thing (Genesis 1:26)'
            ),
            makeClue(
              'r1-c1-3',
              600,
              'Complete Genesis 2:24: "Therefore shall a man leave ____ and ____, and shall cleave unto his wife: and they shall be one flesh."',
              'his father; his mother (Genesis 2:24)'
            ),
            makeClue(
              'r1-c1-4',
              800,
              'Complete Abraham 3:23: "These I will make my ____ ... Abraham, thou art one of them; thou wast chosen before ____."',
              'rulers; thou wast born (Abraham 3:23)'
            ),
            makeClue(
              'r1-c1-5',
              1000,
              'Complete Jeremiah 1:5: "Before I formed thee in the belly I ____ thee; and before thou camest forth out of the womb I ____ thee, and I ____ thee a prophet unto the nations."',
              'knew; sanctified; ordained (Jeremiah 1:5)'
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
              'Complete Exodus 20:12: "Honour thy father and thy mother: that ____ upon the land which the Lord thy God giveth thee."',
              'thy days may be long (Exodus 20:12)'
            ),
            makeClue(
              'r1-c2-2',
              400,
              'Complete Moses 7:18: "And the Lord called his people Zion, because they were of one heart and one mind, and dwelt in ____; and there was ____ among them."',
              'righteousness; no poor (Moses 7:18)'
            ),
            makeClue(
              'r1-c2-3',
              600,
              'Complete Genesis 39:9: "...neither hath he kept back any thing from me but thee, because ____: how then can I do this great wickedness, and sin against God?"',
              'thou art his wife (Genesis 39:9)'
            ),
            makeClue(
              'r1-c2-4',
              800,
              'Complete Joshua 24:15: "...whether the gods which your fathers served that were on the other side of the flood, or the gods of the ____, in whose land ye dwell..."',
              'Amorites (Joshua 24:15)'
            ),
            makeClue(
              'r1-c2-5',
              1000,
              'Complete Abraham 2:11: "...shall all the families of the earth be blessed, even with the blessings of the Gospel, which are the blessings of ____, even of ____."',
              'salvation; life eternal (Abraham 2:11)'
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
              'Complete Isaiah 1:18: "Come now, and let us ____ together, saith the Lord: though your sins be as scarlet, they shall be as white as snow; though they be red like crimson, they shall be as ____."',
              'reason; wool (Isaiah 1:18)'
            ),
            makeClue(
              'r1-c3-2',
              400,
              'Complete Isaiah 5:20: "Woe unto them that call evil good, and good evil; that put ____ for ____, and light for darkness; that put ____ for ____, and sweet for bitter!"',
              'darkness / light; bitter / sweet (Isaiah 5:20)'
            ),
            makeClue(
              'r1-c3-3',
              600,
              'Complete Isaiah 53:5: "But he was wounded for our transgressions, he was bruised for our iniquities: the chastisement of our peace was upon him; and with ____ we are healed."',
              'his stripes (Isaiah 53:5)'
            ),
            makeClue(
              'r1-c3-4',
              800,
              'Complete Isaiah 58:6: "Is not this the fast that I have chosen? to loose the bands of wickedness, to undo the heavy burdens, and to let the oppressed go free, and that ye break ____?"',
              'every yoke (Isaiah 58:6)'
            ),
            makeClue(
              'r1-c3-5',
              1000,
              'Complete Isaiah 29:14: "...even a marvellous work and a wonder: for the wisdom of their wise men shall ____, and the understanding of their prudent men shall be ____."',
              'perish; hid (Isaiah 29:14)'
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
              'Complete Amos 3:7: "Surely the Lord God ____, but he revealeth his secret unto his servants the prophets."',
              'will do nothing (Amos 3:7)'
            ),
            makeClue(
              'r1-c4-2',
              400,
              'Complete Ezekiel 3:17: "Son of man, I have made thee a watchman unto the house of Israel: therefore ____ at my mouth, and ____ from me."',
              'hear the word; give them warning (Ezekiel 3:17)'
            ),
            makeClue(
              'r1-c4-3',
              600,
              'Complete Ezekiel 37:16: "...take thee one stick, and write upon it, For Judah... then take another stick, and write upon it, For Joseph, the stick of ____..."',
              'Ephraim (Ezekiel 37:16)'
            ),
            makeClue(
              'r1-c4-4',
              800,
              'Complete Daniel 2:45 by naming all five materials: "...the stone was cut out of the mountain without hands, and that it brake in pieces the ____, the ____, the ____, the ____, and the ____"',
              'iron, brass, clay, silver, and gold (Daniel 2:45)'
            ),
            makeClue(
              'r1-c4-5',
              1000,
              'Complete Malachi 4:6: "And he shall turn the heart of the fathers to the children, and the heart of the children to their fathers, lest I come and ____."',
              'smite the earth with a curse (Malachi 4:6)'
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
              'Complete Proverbs 3:5: "Trust in the Lord with all thine heart; and lean not unto ____."',
              'thine own understanding (Proverbs 3:5)'
            ),
            makeClue(
              'r1-c5-2',
              400,
              'Complete Psalm 24:3: "Who shall ascend into ____? or who shall stand in his holy place?"',
              'the hill of the Lord (Psalm 24:3)'
            ),
            makeClue(
              'r1-c5-3',
              600,
              'Complete Malachi 3:10: "Bring ye all the tithes into ____, that there may be meat in mine house, and prove me now herewith, saith the Lord of hosts..."',
              'the storehouse (Malachi 3:10)'
            ),
            makeClue(
              'r1-c5-4',
              800,
              'Complete Isaiah 58:14: "Then shalt thou delight thyself in the Lord; and I will cause thee to ride upon the high places of the earth, and feed thee with ____..."',
              'the heritage of Jacob thy father (Isaiah 58:14)'
            ),
            makeClue(
              'r1-c5-5',
              1000,
              'Complete Exodus 20:10: "...in it thou shalt not do any work, thou, nor thy son, nor thy daughter, thy ____, nor thy ____, nor thy ____, nor thy ____ that is within thy gates:"',
              'manservant, maidservant, cattle, stranger (Exodus 20:10)'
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
              'Which Old Testament Doctrinal Mastery reference is quoted above?',
              'Psalm 24:3–4',
              {
                quote:
                  '“Who shall ascend into the hill of the Lord? ... who hath not lifted up his soul unto vanity, nor sworn deceitfully.”',
              }
            ),
            makeClue(
              'r1-c6-2',
              400,
              'Which Old Testament Doctrinal Mastery reference describes the stick of Judah and the stick of Joseph (Ephraim) becoming "one in thine hand"?',
              'Ezekiel 37:15–17',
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
              'Which Old Testament Doctrinal Mastery reference is quoted above?',
              'Genesis 39:9',
              {
                quote:
                  '“There is none greater in this house than I; neither hath he kept back any thing from me but thee, because thou art his wife...”',
              }
            ),
            makeClue(
              'r1-c6-4',
              800,
              'Which Old Testament Doctrinal Mastery reference describes a stone cut out of the mountain without hands breaking in pieces the iron, brass, clay, silver, and gold?',
              'Daniel 2:44–45',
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
              'Which Pearl of Great Price Doctrinal Mastery reference is quoted above?',
              'Abraham 2:9–11',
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
              'Complete Exodus 20:7: "Thou shalt not ____; for the Lord will not hold him guiltless that taketh his name in vain."',
              'take the name of the Lord thy God in vain (Exodus 20:7)'
            ),
            makeClue(
              'r2-c1-2',
              800,
              'Complete Exodus 20:4: "Thou shalt not make unto thee any graven image, or any likeness of any thing that is in ____, or that is in ____, or that is in ____:"',
              'heaven above; the earth beneath; the water under the earth (Exodus 20:4)'
            ),
            makeClue(
              'r2-c1-3',
              1200,
              'Complete Exodus 20:5–6: "...visiting the iniquity of the fathers upon the children unto the third and fourth generation of them that hate me; And shewing mercy unto ____ of them that love me, and keep my commandments."',
              'thousands (Exodus 20:6)'
            ),
            makeClue(
              'r2-c1-4',
              1600,
              'Complete Exodus 20:11: "For in six days the Lord made heaven and earth, the ____, and all that in them is, and ____ the seventh day: wherefore the Lord blessed the sabbath day, and ____ it."',
              'sea; rested; hallowed (Exodus 20:11)'
            ),
            makeClue(
              'r2-c1-5',
              2000,
              'Complete Exodus 20:17 (name at least 4 of the 6 blanks): "Thou shalt not covet thy neighbour’s ____, thou shalt not covet thy neighbour’s ____, nor his ____, nor his ____, nor his ____, nor his ____, nor any thing that is thy neighbour’s."',
              'house, wife, manservant, maidservant, ox, ass (Exodus 20:17)'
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
              'Complete Psalm 24:4: "He that hath clean hands, and a pure heart; who hath not ____, nor ____."',
              'lifted up his soul unto vanity; sworn deceitfully (Psalm 24:4)'
            ),
            makeClue(
              'r2-c2-2',
              800,
              'Complete Isaiah 53:3: "He is despised and rejected of men; a man of sorrows, and acquainted with grief: and we ____ from him; he was despised, and we ____ him not."',
              'hid as it were our faces; esteemed (Isaiah 53:3)'
            ),
            makeClue(
              'r2-c2-3',
              1200,
              'Complete Isaiah 58:7: "Is it not to deal thy bread to the hungry, and that thou bring the poor that are cast out to thy house? when thou seest the naked, that thou cover him; and that thou hide not thyself from ____?"',
              'thine own flesh (Isaiah 58:7)'
            ),
            makeClue(
              'r2-c2-4',
              1600,
              'Complete Malachi 3:8: "Will a man rob God? Yet ye have robbed me. But ye say, Wherein have we robbed thee? In ____ and ____."',
              'tithes; offerings (Malachi 3:8)'
            ),
            makeClue(
              'r2-c2-5',
              2000,
              'Complete Isaiah 53:4–5: "...yet we did esteem him stricken, smitten of God, and afflicted. But he was wounded for our transgressions, he was bruised for our iniquities: the ____ of our peace was upon him..."',
              'chastisement (Isaiah 53:5)'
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
              'In Joshua 24:15, who declared "but as for me and my house, we will serve the Lord," and to whom was he speaking?',
              'Joshua, speaking to the tribes of Israel (Joshua 24:15)'
            ),
            makeClue(
              'r2-c3-2',
              800,
              'In Genesis 39:9, who asked "how then can I do this great wickedness, and sin against God?"—and to whom was he speaking?',
              'Joseph, speaking to Potiphar’s wife (Genesis 39:9)'
            ),
            makeClue(
              'r2-c3-3',
              1200,
              'Complete Abraham 3:23 by naming the patriarch God addressed: "____, thou art one of them; thou wast chosen before thou wast born."',
              'Abraham (Abraham 3:23)'
            ),
            makeClue(
              'r2-c3-4',
              1600,
              'In Daniel 2:45, Daniel tells "the king" that "the dream is certain, and the interpretation thereof sure." Which Babylonian king was Daniel speaking to?',
              'King Nebuchadnezzar (Daniel 2:45)'
            ),
            makeClue(
              'r2-c3-5',
              2000,
              'Complete the title the Lord uses for Ezekiel in Ezekiel 3:17: "____ of ____, I have made thee a watchman unto the house of Israel..."',
              'Son of man (Ezekiel 3:17)'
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
              'Complete Proverbs 3:6: "In all thy ways ____ him, and he shall direct thy paths."',
              'acknowledge (Proverbs 3:6)'
            ),
            makeClue(
              'r2-c4-2',
              800,
              'Complete Isaiah 29:13: "Forasmuch as this people draw near me with their mouth, and with their lips do honour me, but have removed their ____ far from me, and their fear toward me is taught by the ____ of men:"',
              'heart; precept (Isaiah 29:13)'
            ),
            makeClue(
              'r2-c4-3',
              1200,
              'Complete Genesis 1:27: "So God created man in his own image, in the image of God created he him; ____ and ____ created he them."',
              'male; female (Genesis 1:27)'
            ),
            makeClue(
              'r2-c4-4',
              1600,
              'Complete Isaiah 58:13: "...and call the sabbath a delight, the ____ of the Lord, ____; and shalt honour him..."',
              'holy; honourable (Isaiah 58:13)'
            ),
            makeClue(
              'r2-c4-5',
              2000,
              'Complete Daniel 2:44: "...and the kingdom shall not be left to other people, but it shall ____ in pieces and ____ all these kingdoms, and it shall stand for ever."',
              'break; consume (Daniel 2:44)'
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
              'Complete all four blanks in Isaiah 1:18: "...though your sins be as ____, they shall be as white as ____; though they be red like ____, they shall be as ____."',
              'scarlet, snow, crimson, wool (Isaiah 1:18)'
            ),
            makeClue(
              'r2-c5-2',
              800,
              'Complete Malachi 3:10: "...if I will not open you ____, and pour you out a blessing, that there shall not be room enough to receive it."',
              'the windows of heaven (Malachi 3:10)',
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
              'Complete Ezekiel 3:17: "Son of man, I have made thee a ____ unto the house of Israel: therefore hear the word at my mouth, and give them warning from me."',
              'watchman (Ezekiel 3:17)'
            ),
            makeClue(
              'r2-c5-4',
              1600,
              'Complete Isaiah 58:13: "If thou turn away thy ____ from the sabbath, from doing thy pleasure on my holy day..."',
              'foot (Isaiah 58:13)'
            ),
            makeClue(
              'r2-c5-5',
              2000,
              'Complete Daniel 2:45: "Forasmuch as thou sawest that the stone was cut out of the mountain ____..."',
              'without hands (Daniel 2:45)'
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
              'Which Doctrinal Mastery reference teaches that the Lord called His people Zion because they were "of one heart and one mind, and dwelt in righteousness; and there was no poor among them"?',
              'Moses 7:18'
            ),
            makeClue(
              'r2-c6-2',
              800,
              'Which two Pearl of Great Price Doctrinal Mastery references teach that intelligences "were organized before the world was" AND that God’s work and glory is "to bring to pass the immortality and eternal life of man"?',
              'Abraham 3:22–23 and Moses 1:39'
            ),
            makeClue(
              'r2-c6-3',
              1200,
              'Which Doctrinal Mastery reference promises that as many as receive the Gospel "shall be accounted thy seed" and that through Abraham’s Priesthood "shall all the families of the earth be blessed"?',
              'Abraham 2:9–11'
            ),
            makeClue(
              'r2-c6-4',
              1600,
              'Which two Doctrinal Mastery references in Isaiah chapter 58 teach respectively about the Lord’s chosen fast and calling "the sabbath a delight"?',
              'Isaiah 58:6–7 and Isaiah 58:13–14'
            ),
            makeClue(
              'r2-c6-5',
              2000,
              'Which Doctrinal Mastery reference promises that God will send "Elijah the prophet before the coming of the great and dreadful day of the Lord" to turn the heart of the fathers to the children, and the heart of the children to their fathers?',
              'Malachi 4:5–6'
            ),
          ],
        },
      ],
    },
    finalJeopardy: {
      enabled: false,
      category: 'THE PLAN OF SALVATION',
      clue: 'Complete Abraham 3:22: "Now the Lord had shown unto me, Abraham, the intelligences that were organized before the world was; and among all these there were many of the ____ and ____ ones;"',
      answer: 'noble and great (Abraham 3:22)',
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
