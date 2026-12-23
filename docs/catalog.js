// Ready list of common karyana items: name | Urdu | sold by | group | picture | other words people say.
// Used for the "Ready list" screen, to guess a picture, and to understand spoken or typed orders. No prices: those belong to the shop.
const CATALOG = `
Sugar|چینی|kg|grain|#ffffff|cheeni chini shakar
Atta|آٹا|kg|grain|#ecd3a4|aata flour gandum
Fine atta (maida)|میدہ|kg|grain|#fff6e0|maida
Suji|سوجی|kg|grain|#ffe9a8|sooji semolina
Besan|بیسن|kg|grain|#ffd257|gram flour
Basmati rice|باسمتی چاول|kg|grain|rice#fffdf5|chawal chaval
Sella rice|سیلا چاول|kg|grain|rice#f8e3ae|chawal chaval
Broken rice (tota)|ٹوٹا چاول|kg|grain|rice#eeeae0|tota chawal
Daal chana|دال چنا|kg|grain|#ffb01f|dal channa lentil
Daal mash|دال ماش|kg|grain|#f6ecd2|dal maash urad
Daal moong|دال مونگ|kg|grain|#c9d44a|dal mung
Daal masoor|دال مسور|kg|grain|#ff7a3d|dal masur
White chana|سفید چنے|kg|grain|#efd3a0|safed chanay chickpeas kabuli
Black chana|کالے چنے|kg|grain|#7a4a2a|kalay chanay
Red beans (lobia)|لوبیا|kg|grain|#a02c2c|lobia rajma beans
Gur|گڑ|kg|grain|#b5651d|jaggery
Sewaiyan|سویاں|pcs|grain|🍜|vermicelli seviyan
Macaroni|میکرونی|pcs|grain|🍝|pasta spaghetti
Noodles|نوڈلز|pcs|grain|🍜|nodle
Corn flour|کارن فلور|pcs|grain|box,#ffd43b,#0f6e36,Corn|cornflour
Dalia|دلیہ|kg|grain|#d9b26f|porridge oats
Cooking oil 1L|کوکنگ آئل 1 لیٹر|pcs|oil|pouch,#ffd21f,#c2410c,Oil|tel oil
Cooking oil 5L|کوکنگ آئل 5 لیٹر|pcs|oil|tin,#ffd21f,#c2410c,Oil 5L|tel oil can
Loose oil|کھلا تیل|kg|oil|bottle,#ffc21f,#c2410c,Tel|khula tel
Ghee 1kg|گھی 1 کلو|pcs|oil|pouch,#fff0a8,#c2410c,Ghee|banaspati ghi
Desi ghee|دیسی گھی|kg|oil|jar,#ffd76a,#8a4a12,Desi|asli ghi
Mustard oil|سرسوں کا تیل|pcs|oil|bottle,#e0a800,#6b4a00,Sarson|sarson tel
Olive oil|زیتون کا تیل|pcs|oil|bottle,#8a9a2b,#ffffff,Olive|zaitoon tel
Tea pack|چائے پیک|pcs|tea|box,#b5142c,#ffd200,Chai|patti chai chaye
Loose tea|کھلی چائے|kg|tea|#4a2b1a|khuli patti chai
Green tea|سبز چائے|pcs|tea|🍵|qehwa kahwa sabz
Coffee|کافی|pcs|tea|☕|kofi
Milk pack 1L|دودھ پیک 1 لیٹر|pcs|dairy|carton,#ffffff,#2447d8,Milk|doodh dudh
Milk pack small|دودھ پیک چھوٹا|pcs|dairy|carton,#ffffff,#2447d8,Milk|doodh dudh chota
Fresh milk|تازہ دودھ|litre|dairy|🥛|khula doodh dudh
Yogurt|دہی|kg|dairy|🥛|dahi dahee curd
Eggs|انڈے|dozen|dairy|🥚|anda anday ande egg
Butter|مکھن|pcs|dairy|🧈|makhan
Cheese|پنیر|pcs|dairy|🧀|paneer cheez
Cream|کریم|pcs|dairy|🥛|malai balai
Bread|ڈبل روٹی|pcs|dairy|🍞|double roti dabal
Buns|بن|pcs|dairy|🍔|bun
Rusk|رسک|pcs|dairy|🍞|papay papa
Salt|نمک|pcs|spice|🧂|namak
Red chilli powder|لال مرچ|kg|spice|#d81e1e|laal lal mirch mirchi
Whole red chilli|ثابت لال مرچ|kg|spice|🌶️|sabut mirch
Haldi|ہلدی|kg|spice|#ffa800|turmeric
Dhania powder|دھنیا پاؤڈر|kg|spice|#a89a4a|coriander dhaniya
Zeera|زیرہ|kg|spice|#8a6236|cumin jeera
Garam masala|گرم مصالحہ|pcs|spice|box,#8a4a12,#ffd43b,Garam|masalah
Biryani masala|بریانی مصالحہ|pcs|spice|box,#d2001f,#ffd43b,Biryani|masalah
Karahi masala|کڑاہی مصالحہ|pcs|spice|box,#b5142c,#ffffff,Karahi|masalah
Black pepper|کالی مرچ|kg|spice|#3a3535|kali mirch
Cardamom|الائچی|kg|spice|#8fc26a|elaichi ilaichi
Cinnamon|دار چینی|kg|spice|#a65a2a|darchini
Cloves|لونگ|kg|spice|#5a3420|laung long
Baking soda|میٹھا سوڈا|pcs|spice|🧂|meetha soda
Vinegar|سرکہ|pcs|spice|bottle,#e9f0e0,#4a7a2b,Sirka|sirka
Ketchup|کیچپ|pcs|spice|bottle,#d81e1e,#ffffff,Ketchup|kechup sauce
Mayonnaise|مایونیز|pcs|spice|jar,#fff6d8,#1d1238,Mayo|mayo
Pickle|اچار|pcs|spice|jar,#c98a1b,#4a7a2b,Achar|achar achaar
Chaat masala|چاٹ مصالحہ|pcs|spice|box,#f08a00,#ffffff,Chaat|chat masalah
Biscuit half roll|بسکٹ ہاف رول|pcs|snack|bar,#ffb25e,#8a1538,Biscuit|biskut half
Biscuit ticky pack|بسکٹ ٹکی پیک|pcs|snack|bar,#ffd43b,#8a1538,Ticky|biskut tikki
Biscuit family pack|بسکٹ فیملی پیک|pcs|snack|box,#ffb25e,#8a1538,Biscuit|biskut
Chips|چپس|pcs|snack|bag,#ff5a36,#ffd43b,Chips|crisps
Nimko|نمکو|pcs|snack|bag,#ffd43b,#c2410c,Nimko|namkeen nimco
Chocolate|چاکلیٹ|pcs|snack|🍫|choclate
Toffee|ٹافی|pcs|snack|🍬|tofi candy
Bubble gum|ببل گم|pcs|snack|🍬|babal chewing
Lollipop|لالی پاپ|pcs|snack|🍭|lolipop
Cake|کیک|pcs|snack|🍰|cup cake
Peanuts|مونگ پھلی|kg|snack|🥜|moongphali mungfali
Dates|کھجور|kg|snack|🌴|khajoor khajur
Jam|جیم|pcs|snack|jar,#c21a3a,#ffffff,Jam|jaam
Honey|شہد|pcs|snack|🍯|shehad shahad
Supari|سپاری|pcs|snack|🌰|chaliya
Ice cream|آئس کریم|pcs|snack|🍦|icecream kulfi
Cold drink small|کولڈ ڈرنک چھوٹی|pcs|drink|bottle,#6a1a14,#ffffff,Cola|bottle botal cola choti
Cold drink 1.5L|کولڈ ڈرنک 1.5 لیٹر|pcs|drink|bottle,#6a1a14,#ffffff,1.5L|bottle botal cola dedh bari
Juice|جوس|pcs|drink|carton,#ff9a1f,#0a7a3c,Juice|joos
Mineral water|منرل واٹر|pcs|drink|bottle,#cfeaff,#2447d8,Water|pani paani water
Sharbat|شربت|pcs|drink|bottle,#d81e3a,#ffffff,Sharbat|rooh syrup
Drink powder|ڈرنک پاؤڈر|pcs|drink|🍊|tang sachet
Energy drink|انرجی ڈرنک|pcs|drink|can,#c9d3e0,#d2001f,Energy|
Glucose|گلوکوز|pcs|drink|box,#8fd8ff,#2447d8,Glucose|glucos
Potato|آلو|kg|veg|🥔|aloo alu aaloo
Onion|پیاز|kg|veg|🧅|pyaz piaz
Tomato|ٹماٹر|kg|veg|🍅|tamatar timatar
Garlic|لہسن|kg|veg|🧄|lehsan lahsan
Ginger|ادرک|kg|veg|🫚|adrak
Green chilli|ہری مرچ|kg|veg|🌶️|hari mirch sabz
Lemon|لیموں|kg|veg|🍋|leemo nimbu limu
Banana|کیلا|dozen|veg|🍌|kela kelay
Apple|سیب|kg|veg|🍎|saib seb
Orange|مالٹا|dozen|veg|🍊|malta kinnow
Coriander fresh|ہرا دھنیا|pcs|veg|🌿|hara dhania
Bath soap|نہانے کا صابن|pcs|care|bar,#f7b6cf,#a3195b,Soap|sabun saabun nahane
Shampoo sachet|شیمپو ساشے|pcs|care|sachet,#cdb4ff,#5a1f8a,Shampoo|shampu
Shampoo bottle|شیمپو بوتل|pcs|care|bottle,#cdb4ff,#5a1f8a,Shampoo|shampu
Toothpaste|ٹوتھ پیسٹ|pcs|care|tube,#ffffff,#d2001f,Paste|tooth paste
Toothbrush|ٹوتھ برش|pcs|care|🦷|tooth brush
Hair oil|بالوں کا تیل|pcs|care|bottle,#8fc26a,#2f5d1a,Hair oil|baalon tel
Face cream|فیس کریم|pcs|care|🧴|cream
Razor|ریزر|pcs|care|🪒|blade
Sanitary pads|سینیٹری پیڈ|pcs|care|🌸|pads
Tissue|ٹشو|pcs|care|🧻|tishu
Baby diaper|پیمپر|pcs|care|👶|pamper
Baby milk|بچوں کا دودھ|pcs|care|🍼|formula
Hand wash|ہینڈ واش|pcs|care|bottle,#8fd8ff,#2447d8,Wash|handwash
Perfume|پرفیوم|pcs|care|🌸|itar body spray
Washing powder|کپڑے دھونے کا پاؤڈر|pcs|home|bag,#2447d8,#ffffff,Surf|surf detergent
Washing powder small|سرف چھوٹا|pcs|home|sachet,#2447d8,#ffffff,Surf|surf detergent sachet
Laundry soap|کپڑے دھونے کا صابن|pcs|home|bar,#7fb8ff,#14349c,Sabun|kapray sabun
Dish soap|برتن دھونے کا صابن|pcs|home|bar,#c9e23a,#0a7a3c,Bartan|bartan sabun
Dish wash liquid|برتن دھونے کا لیکویڈ|pcs|home|bottle,#d6e94a,#0a7a3c,Bartan|bartan liquid
Scrubber|جونا|pcs|home|🧽|joona sponge
Bleach|بلیچ|pcs|home|bottle,#ffffff,#2447d8,Bleach|rang kaat
Toilet cleaner|ٹوائلٹ کلینر|pcs|home|bottle,#1b4fbf,#ffffff,Toilet|tezab
Phenyl|فینائل|pcs|home|bottle,#f4f4f4,#444444,Phenyl|finail
Broom|جھاڑو|pcs|home|🧹|jharoo jhadu
Matches|ماچس|pcs|home|🔥|machis
Candle|موم بتی|pcs|home|🕯️|mombatti
Mosquito coil|مچھر کوائل|pcs|home|🦟|machar coil
Insect spray|مچھر مار اسپرے|pcs|home|can,#d2001f,#ffffff,Spray|machar spray
Bulb|بلب|pcs|home|💡|led
Battery cell|سیل|pcs|home|🔋|sell
Shopping bags|شاپر|kg|home|🛍️|shopper thaili
Pen|قلم|pcs|other|🖊️|ballpoint qalam
Pencil|پنسل|pcs|other|✏️|pensil
Copy (notebook)|کاپی|pcs|other|📓|notebook register
Eraser|ربڑ|pcs|other|📏|rubber sharpener
Glue|گلو|pcs|other|🧴|gond elfy
Mobile card|موبائل کارڈ|pcs|other|card,#6a24c9,#ffd43b,Load|load easyload balance
Toy|کھلونا|pcs|other|🧸|khilona
Agarbatti|اگربتی|pcs|other|🪔|incense
`.trim().split('\n').map(l => { const [name, ur, unit, cat, pic, alt] = l.split('|'); return { name, ur, unit, cat, pic, alt }; });
// Pictures. "#colour" is an open sack of loose goods, "shape,packet,label,text" a packet, anything else an emoji.
const PACK = {
  pouch: ['M11 5h26l-1 6 2 30q0 4-4 4H14q-4 0-4-4l2-30z', 21, 'M11 5h26v3H11z'], carton: ['M12 14l4-9h16l4 9v31H12z', 23, 'M12 14l4-9h16l4 9z'], tin: ['M9 9h30v35H9z', 20, 'M7 7h34v5H7zM7 41h34v4H7z'],
  bottle: ['M20 8h8v5q7 3 7 11v18q0 4-4 4H17q-4 0-4-4V24q0-8 7-11z', 25, 'M19 2h10v7H19z'], jar: ['M11 13h26q3 3 3 7v20q0 5-5 5H13q-5 0-5-5V20q0-4 3-7z', 23, 'M11 4h26v9H11z'], box: ['M7 7h34v38H7z', 19, 'M7 7h34v5H7z'],
  bag: ['M9 4h30l-2 4q3 16 0 32l2 4H9l2-4q-3-16 0-32z', 18, 'M9 4h30l-1 3H10zM9 44h30l-1-3H10z'], bar: ['M3 17q0-4 4-4h34q4 0 4 4v15q0 4-4 4H7q-4 0-4-4z', 18, 'M3 17q0-4 4-4h1v23H7q-4 0-4-4zM45 17q0-4-4-4h-1v23h1q4 0 4-4z'],
  tube: ['M3 14h33l8 5v12l-8 5H3z', 19, 'M42 17h4v16h-4zM3 14h3v22H3z'], sachet: ['M11 4h26v41H11z', 18, 'M11 4h26v4H11zM11 41h26v4H11z'], can: ['M13 7l2-3h18l2 3v35l-2 3H15l-2-3z', 20, 'M15 4h18v3H15zM15 42h18v3H15z'], card: ['M3 12q0-3 3-3h36q3 0 3 3v24q0 3-3 3H6q-3 0-3-3z', 18, 'M8 32h12v3H8z'], sack: ['M10 9q14 5 28 0l3 32q-17 7-34 0z', 20, 'M12 5h24l2 5q-14 5-28 0z'],
};
const lumi = c => parseInt(c.slice(1, 3), 16) * .3 + parseInt(c.slice(3, 5), 16) * .59 + parseInt(c.slice(5, 7), 16) * .11;
function picHtml(v) {
  const k = /^(\w+),(#[0-9a-f]{6}),(#[0-9a-f]{6}),([^<>"]+)$/.exec(v);
  if (k && PACK[k[1]]) {
    const [d, y, trim] = PACK[k[1]], wide = 'bar box tin jar tube card sack bag'.includes(k[1]), w = wide ? 34 : 26, words = k[4].replace(/&/g, '&amp;').split(' '), long = Math.max(...words.map(x => x.length)), two = words.length > 1, fs = Math.min(two ? 8.5 : 12, w / long * 1.62).toFixed(1), h = two ? 18 : 14, x = 24 - w / 2 - 1;
    return `<svg class="sack pack" viewBox="0 0 48 48"><path d="${d}" fill="${k[2]}" stroke="#1d123840"/><path d="${trim}" fill="#0002"/><rect x="${x}" y="${y}" width="${w + 2}" height="${h}" rx="2" fill="${k[3]}"/><path d="M${wide ? 11 : 16} ${k[1] === 'bar' || k[1] === 'tube' ? 15 : 14}v${k[1] === 'bar' || k[1] === 'tube' ? 19 : 27}" stroke="#fff6" stroke-width="2.500"/><g fill="${lumi(k[3]) > 150 ? '#1d1238' : '#fff'}" font-size="${fs}" font-family="Baloo,sans-serif" font-weight="700" text-anchor="middle">${words.slice(0, 2).map((s, i) => `<text x="24" y="${y + (two ? 7.5 + i * 8 : h / 2 + fs * .34)}">${s}</text>`).join('')}</g></svg>`;
  }
  const m = /^(rice)?(#[0-9a-f]{6})$/.exec(v); if (!m) return v;
  const dot = m[2] === '#3a3535' || m[2] === '#4a2b1a' ? '#fff5' : '#0003', at = [[15, 15], [21, 11], [27, 15], [33, 14], [24, 18], [18, 19], [31, 19]];
  return `<svg class="sack" viewBox="0 0 48 48"><path d="M8 21c-2 9-3 16-1 21 1 3 4 4 8 4h18c4 0 7-1 8-4 2-5 1-12-1-21z" fill="#c98d4b"/><path d="M8 21c-2 9-3 16-1 21 1 3 4 4 8 4h4c-5-6-6-15-4-25z" fill="#b27636"/><path d="M7 22C9 11 17 5 24 5s15 6 17 17z" fill="${m[2]}" stroke="#1d123833" stroke-width="1"/>${at.map(([x, y], i) => m[1] ? `<path d="M${x} ${y}l${i % 2 ? 4 : 3} ${i % 2 ? -1 : 2}" stroke="#0004" stroke-width="1.6"/>` : `<circle cx="${x}" cy="${y}" r="1.3" fill="${dot}"/>`).join('')}<rect x="4" y="19" width="40" height="7" rx="3.500" fill="#e6b06c"/></svg>`;
}
const CATS = ['grain', 'oil', 'dairy', 'tea', 'spice', 'snack', 'drink', 'veg', 'care', 'home', 'other'];
const CATPIC = { all: '🛒', grain: '🌾', oil: '🛢️', dairy: '🥛', tea: '🍵', spice: '🌶️', snack: '🍪', drink: '🥤', veg: '🥔', care: '🧼', home: '🧺', other: '📦' };
if (typeof module !== 'undefined') globalThis.CATALOG = CATALOG, require('./brands.js');
if (typeof module !== 'undefined') module.exports = { CATALOG, CATS, CATPIC, picHtml };
