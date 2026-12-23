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
Corn flour|کارن فلور|pcs|grain|🌽|cornflour
Dalia|دلیہ|kg|grain|#d9b26f|porridge oats
Cooking oil 1L|کوکنگ آئل 1 لیٹر|pcs|oil|🛢️|tel oil
Cooking oil 5L|کوکنگ آئل 5 لیٹر|pcs|oil|🛢️|tel oil can
Loose oil|کھلا تیل|kg|oil|🛢️|khula tel
Ghee 1kg|گھی 1 کلو|pcs|oil|🧈|banaspati ghi dalda
Desi ghee|دیسی گھی|kg|oil|🧈|asli ghi
Mustard oil|سرسوں کا تیل|pcs|oil|🫒|sarson tel
Olive oil|زیتون کا تیل|pcs|oil|🫒|zaitoon tel
Tea pack|چائے پیک|pcs|tea|🍵|patti chai chaye tapal lipton
Loose tea|کھلی چائے|kg|tea|#4a2b1a|khuli patti chai
Green tea|سبز چائے|pcs|tea|🍵|qehwa kahwa sabz
Coffee|کافی|pcs|tea|☕|kofi
Milk pack 1L|دودھ پیک 1 لیٹر|pcs|dairy|🥛|doodh dudh
Milk pack small|دودھ پیک چھوٹا|pcs|dairy|🥛|doodh dudh chota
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
Garam masala|گرم مصالحہ|pcs|spice|🍛|masalah
Biryani masala|بریانی مصالحہ|pcs|spice|🍛|masalah
Karahi masala|کڑاہی مصالحہ|pcs|spice|🍛|masalah
Black pepper|کالی مرچ|kg|spice|#3a3535|kali mirch
Cardamom|الائچی|kg|spice|#8fc26a|elaichi ilaichi
Cinnamon|دار چینی|kg|spice|#a65a2a|darchini
Cloves|لونگ|kg|spice|#5a3420|laung long
Baking soda|میٹھا سوڈا|pcs|spice|🧂|meetha soda
Vinegar|سرکہ|pcs|spice|🍶|sirka
Ketchup|کیچپ|pcs|spice|🍅|kechup sauce
Mayonnaise|مایونیز|pcs|spice|🥚|mayo
Pickle|اچار|pcs|spice|🥒|achar achaar
Chaat masala|چاٹ مصالحہ|pcs|spice|🍛|chat masalah
Biscuit half roll|بسکٹ ہاف رول|pcs|snack|🍪|biskut half
Biscuit ticky pack|بسکٹ ٹکی پیک|pcs|snack|🍪|biskut tikki
Biscuit family pack|بسکٹ فیملی پیک|pcs|snack|🍪|biskut
Chips|چپس|pcs|snack|🍟|crisps lays kurkure
Nimko|نمکو|pcs|snack|🥨|namkeen nimco
Chocolate|چاکلیٹ|pcs|snack|🍫|choclate
Toffee|ٹافی|pcs|snack|🍬|tofi candy
Bubble gum|ببل گم|pcs|snack|🍬|babal chewing
Lollipop|لالی پاپ|pcs|snack|🍭|lolipop
Cake|کیک|pcs|snack|🍰|cup cake
Peanuts|مونگ پھلی|kg|snack|🥜|moongphali mungfali
Dates|کھجور|kg|snack|🌴|khajoor khajur
Jam|جیم|pcs|snack|🍓|jaam
Honey|شہد|pcs|snack|🍯|shehad shahad
Supari|سپاری|pcs|snack|🌰|chaliya
Ice cream|آئس کریم|pcs|snack|🍦|icecream kulfi
Cold drink small|کولڈ ڈرنک چھوٹی|pcs|drink|🥤|bottle botal cola choti pepsi coke sprite fanta
Cold drink 1.5L|کولڈ ڈرنک 1.5 لیٹر|pcs|drink|🥤|bottle botal cola dedh bari
Juice|جوس|pcs|drink|🧃|joos
Mineral water|منرل واٹر|pcs|drink|💧|pani paani water
Sharbat|شربت|pcs|drink|🍹|rooh syrup
Drink powder|ڈرنک پاؤڈر|pcs|drink|🍊|tang sachet
Energy drink|انرجی ڈرنک|pcs|drink|⚡|sting
Glucose|گلوکوز|pcs|drink|🥛|glucos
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
Bath soap|نہانے کا صابن|pcs|care|🧼|sabun saabun nahane lux lifebuoy safeguard dettol
Shampoo sachet|شیمپو ساشے|pcs|care|🧴|shampu
Shampoo bottle|شیمپو بوتل|pcs|care|🧴|shampu
Toothpaste|ٹوتھ پیسٹ|pcs|care|🦷|tooth paste colgate
Toothbrush|ٹوتھ برش|pcs|care|🦷|tooth brush
Hair oil|بالوں کا تیل|pcs|care|🧴|baalon tel
Face cream|فیس کریم|pcs|care|🧴|cream
Razor|ریزر|pcs|care|🪒|blade
Sanitary pads|سینیٹری پیڈ|pcs|care|🌸|pads
Tissue|ٹشو|pcs|care|🧻|tishu
Baby diaper|پیمپر|pcs|care|👶|pamper pampers
Baby milk|بچوں کا دودھ|pcs|care|🍼|formula
Hand wash|ہینڈ واش|pcs|care|🧼|handwash
Perfume|پرفیوم|pcs|care|🌸|itar body spray
Washing powder|کپڑے دھونے کا پاؤڈر|pcs|home|🧺|surf detergent
Washing powder small|سرف چھوٹا|pcs|home|🧺|surf detergent sachet
Laundry soap|کپڑے دھونے کا صابن|pcs|home|🧼|kapray sabun
Dish soap|برتن دھونے کا صابن|pcs|home|🧽|bartan sabun
Dish wash liquid|برتن دھونے کا لیکویڈ|pcs|home|🧽|bartan liquid
Scrubber|جونا|pcs|home|🧽|joona sponge
Bleach|بلیچ|pcs|home|🧴|rang kaat
Toilet cleaner|ٹوائلٹ کلینر|pcs|home|🚽|harpic tezab
Phenyl|فینائل|pcs|home|🧴|finail
Broom|جھاڑو|pcs|home|🧹|jharoo jhadu
Matches|ماچس|pcs|home|🔥|machis
Candle|موم بتی|pcs|home|🕯️|mombatti
Mosquito coil|مچھر کوائل|pcs|home|🦟|machar coil
Insect spray|مچھر مار اسپرے|pcs|home|🦟|machar spray
Bulb|بلب|pcs|home|💡|led
Battery cell|سیل|pcs|home|🔋|sell
Shopping bags|شاپر|kg|home|🛍️|shopper thaili
Pen|قلم|pcs|other|🖊️|ballpoint qalam
Pencil|پنسل|pcs|other|✏️|pensil
Copy (notebook)|کاپی|pcs|other|📓|notebook register
Eraser|ربڑ|pcs|other|📏|rubber sharpener
Glue|گلو|pcs|other|🧴|gond elfy
Mobile card|موبائل کارڈ|pcs|other|📱|load easyload balance
Toy|کھلونا|pcs|other|🧸|khilona
Agarbatti|اگربتی|pcs|other|🪔|incense
`.trim().split('\n').map(l => { const [name, ur, unit, cat, pic, alt] = l.split('|'); return { name, ur, unit, cat, pic, alt }; });
// Loose goods are drawn as an open sack filled with their real colour; everything else is an emoji picture.
const picHtml = v => { const m = /^(rice)?(#[0-9a-f]{6})$/.exec(v); if (!m) return v; const dot = m[2] === '#3a3535' || m[2] === '#4a2b1a' ? '#fff5' : '#0003', at = [[15, 15], [21, 11], [27, 15], [33, 14], [24, 18], [18, 19], [31, 19]];
  return `<svg class="sack" viewBox="0 0 48 48"><path d="M8 21c-2 9-3 16-1 21 1 3 4 4 8 4h18c4 0 7-1 8-4 2-5 1-12-1-21z" fill="#c98d4b"/><path d="M8 21c-2 9-3 16-1 21 1 3 4 4 8 4h4c-5-6-6-15-4-25z" fill="#b27636"/><path d="M7 22C9 11 17 5 24 5s15 6 17 17z" fill="${m[2]}" stroke="#1d123833" stroke-width="1"/>${at.map(([x, y], i) => m[1] ? `<path d="M${x} ${y}l${i % 2 ? 4 : 3} ${i % 2 ? -1 : 2}" stroke="#0004" stroke-width="1.6"/>` : `<circle cx="${x}" cy="${y}" r="1.3" fill="${dot}"/>`).join('')}<rect x="4" y="19" width="40" height="7" rx="3.500" fill="#e6b06c"/><path d="M19 33h10M19 38h10" stroke="#8d5a24" stroke-width="2"/></svg>`; };
const CATS = ['grain', 'oil', 'dairy', 'tea', 'spice', 'snack', 'drink', 'veg', 'care', 'home', 'other'];
const CATPIC = { all: '🛒', grain: '🌾', oil: '🛢️', dairy: '🥛', tea: '🍵', spice: '🌶️', snack: '🍪', drink: '🥤', veg: '🥔', care: '🧼', home: '🧺', other: '📦' };
if (typeof module !== 'undefined') module.exports = { CATALOG, CATS, CATPIC, picHtml };
