// The word bank: everyday words split into the syllables the player cooks with, each with a
// short clue (the recipe). Every word is 2 or 3 syllables; the tray for a round holds those
// syllables plus decoys drawn from the other words' parts.
export const WORD_BANK = [
  { word: 'RABBIT', parts: ['RAB', 'BIT'], clue: 'small animal with long ears' },
  { word: 'TIGER', parts: ['TI', 'GER'], clue: 'large striped cat' },
  { word: 'LION', parts: ['LI', 'ON'], clue: 'big cat with a mane' },
  { word: 'ZEBRA', parts: ['ZE', 'BRA'], clue: 'striped animal related to horses' },
  { word: 'MONKEY', parts: ['MON', 'KEY'], clue: 'tree climbing animal with grasping hands' },
  { word: 'DONKEY', parts: ['DON', 'KEY'], clue: 'farm animal known for its loud bray' },
  { word: 'TURTLE', parts: ['TUR', 'TLE'], clue: 'slow animal with a hard shell' },
  { word: 'PENGUIN', parts: ['PEN', 'GUIN'], clue: 'black and white bird that swims' },
  { word: 'DOLPHIN', parts: ['DOL', 'PHIN'], clue: 'smart ocean animal that clicks and whistles' },
  { word: 'HAMSTER', parts: ['HAM', 'STER'], clue: 'tiny pet that runs on a wheel' },
  { word: 'SPIDER', parts: ['SPI', 'DER'], clue: 'eight legged creature that spins webs' },
  { word: 'CHICKEN', parts: ['CHICK', 'EN'], clue: 'farm bird that lays eggs' },
  { word: 'APPLE', parts: ['AP', 'PLE'], clue: 'crunchy fruit often baked in pies' },
  { word: 'BANANA', parts: ['BA', 'NA', 'NA'], clue: 'curved yellow fruit you peel' },
  { word: 'TOMATO', parts: ['TO', 'MA', 'TO'], clue: 'juicy red fruit used in pasta sauce' },
  { word: 'POTATO', parts: ['PO', 'TA', 'TO'], clue: 'vegetable mashed or made into fries' },
  { word: 'CARROT', parts: ['CAR', 'ROT'], clue: 'crunchy orange root vegetable' },
  { word: 'COOKIE', parts: ['COOK', 'IE'], clue: 'small sweet baked treat' },
  { word: 'PIZZA', parts: ['PIZ', 'ZA'], clue: 'flat bread topped with sauce and cheese' },
  { word: 'POPCORN', parts: ['POP', 'CORN'], clue: 'puffy snack often eaten at movies' },
  { word: 'PANCAKE', parts: ['PAN', 'CAKE'], clue: 'flat breakfast cake served with syrup' },
  { word: 'YOGURT', parts: ['YO', 'GURT'], clue: 'creamy milk food often mixed with fruit' },
  { word: 'CHERRY', parts: ['CHER', 'RY'], clue: 'small red fruit with a hard pit' },
  { word: 'LEMON', parts: ['LEM', 'ON'], clue: 'sour yellow fruit used in drinks' },
  { word: 'MARKET', parts: ['MAR', 'KET'], clue: 'place where people buy and sell goods' },
  { word: 'AIRPORT', parts: ['AIR', 'PORT'], clue: 'place where airplanes take off and land' },
  { word: 'GARDEN', parts: ['GAR', 'DEN'], clue: 'place where flowers and vegetables grow' },
  { word: 'MUSEUM', parts: ['MU', 'SE', 'UM'], clue: 'place where art and old objects are displayed' },
  { word: 'HOSPITAL', parts: ['HOS', 'PI', 'TAL'], clue: 'place where doctors care for sick people' },
  { word: 'STATION', parts: ['STA', 'TION'], clue: 'place where trains stop for passengers' },
  { word: 'TABLE', parts: ['TA', 'BLE'], clue: 'furniture with a flat top and legs' },
  { word: 'PILLOW', parts: ['PIL', 'LOW'], clue: 'soft cushion for your head in bed' },
  { word: 'WINDOW', parts: ['WIN', 'DOW'], clue: 'glass opening that lets light inside' },
  { word: 'BASKET', parts: ['BAS', 'KET'], clue: 'woven container for carrying things' },
  { word: 'UMBRELLA', parts: ['UM', 'BREL', 'LA'], clue: 'cover held overhead to keep rain away' },
  { word: 'BICYCLE', parts: ['BI', 'CY', 'CLE'], clue: 'two wheeled vehicle powered by pedals' },
];

/** Every syllable in the bank, for drawing decoys: parts that are not this round's own. */
export function decoyPool(exceptParts) {
  const pool = [];
  const seen = new Set(exceptParts);
  for (const entry of WORD_BANK) {
    for (const part of entry.parts) {
      if (!seen.has(part)) {
        seen.add(part);
        pool.push(part);
      }
    }
  }
  return pool;
}
