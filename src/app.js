var Q=function(s){return encodeURIComponent(s)};
var MAP=function(q){return 'https://www.google.com/maps/search/?api=1&query='+Q(q)};
var PH=function(q){return 'https://www.google.com/search?tbm=isch&q='+Q(q)};
var YT=function(q){return 'https://www.youtube.com/results?search_query='+Q(q)};
var BK=function(q){return 'https://www.booking.com/searchresults.html?ss='+Q(q)};
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
function btns(o){var h='';if(o.q){h+='<a class="btn" href="'+MAP(o.q)+'">📍 Map</a><a class="btn" href="'+PH(o.q)+'">📸 Photos</a>'}if(o.v){h+='<a class="btn" href="'+YT(o.v)+'">▶️ Video</a>'}if(o.link){h+='<a class="btn solid" href="'+o.link[1]+'">🔗 '+o.link[0]+'</a>'}return h?'<div class="btns">'+h+'</div>':''}
function chips(a){return a&&a.length?'<div class="chips">'+a.map(function(c){return '<span class="chip">'+c+'</span>'}).join('')+'</div>':''}
function slug(s){return String(s).toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,60)}

var HOTELS=[
 {area:'🛬 Cebu / Mactan · Wed 12 · 1 night · 🌊 beachfront',note:'Mactan is an island with real beach resorts 15–30 min from the airport. Even for one night, wake up by the sea.',list:[
  {tier:'💵 BUDGET · 🏖️ on the beach',n:'Costabella Tropical Beach Hotel',p:'~AED 265–440/night · 8.6 ⭐ (1,000+ reviews) · beach + 3 pools',q:'Costabella Tropical Beach Hotel Mactan',bk:'Costabella Tropical Beach Hotel'},
  {tier:'💵 BUDGET · 🏖️ private beach',n:'Be Resorts Mactan',p:'~AED 320–360/night · beach + pool',q:'Be Resorts Mactan',bk:'Be Resorts Mactan'},
  {tier:'✨ MID · 🏖️ beach club',n:'Mövenpick Hotel Mactan Island',p:'~AED 475–500/night · 8.6 ⭐',q:'Movenpick Hotel Mactan Island Cebu',bk:'Movenpick Hotel Mactan Island Cebu'},
  {tier:'⭐ PICK · 🏖️ big beach',n:'Shangri-La Mactan',p:'~AED 780–900/night · 9.2 ⭐ (1,000+ reviews)',q:'Shangri-La Mactan Cebu',bk:'Shangri-La Mactan Cebu',pick:1},
  {tier:'💎 SPLURGE · 🌴 lagoon village',n:'Plantation Bay Resort',p:'~AED 875–1,160/night · rooms open onto a huge private lagoon',q:'Plantation Bay Resort and Spa Cebu',bk:'Plantation Bay Resort and Spa'},
  {tier:'💎 SPLURGE · 🏝️ villas',n:'Crimson Resort & Spa Mactan',p:'~AED 750–1,610/night · private beach, villas',q:'Crimson Resort and Spa Mactan',bk:'Crimson Resort and Spa Mactan'}]},
 {area:'🏝️ El Nido · Thu 13 – Mon 17 · 4 nights · 🌊 on the water',note:'✅ Plan: all 4 nights at Laya El Nido (Corong Corong / Marimegmeg). Island tours pick up from Corong Corong hotels, and many boats leave from Corong Corong beach. The others below are backups if Laya is full.',list:[
  {tier:'⭐⭐ YOUR PICK · 🏖️ beachfront boutique',n:'Laya El Nido',p:'~AED 435–615/night · 9.2–9.4 ⭐ (new, few reviews) · only 8 suites · pool + beach bar · free cooked breakfast · between Corong Corong and Marimegmeg',q:'Laya El Nido Corong Corong',bk:'Laya El Nido',pick:1},
  {tier:'💵 BUDGET · 🏖️ beachfront bungalows',n:'Corong Beach Resort',p:'9.3 ⭐ (860+ reviews) · beachfront bungalows on Corong Corong, all-inclusive option · check price',q:'Corong Beach Resort El Nido',bk:'Corong Beach Resort El Nido'},
  {tier:'💵 BUDGET · 🔞 adults only',n:'Last Frontier Beach Resort',p:'~AED 390/night · 9.4 ⭐ · beachfront B&B with pool, Corong Corong',q:'Last Frontier Beach Resort El Nido',bk:'Last Frontier Beach Resort Adults Only'},
  {tier:'⭐ PICK · 🔞 adults only',n:'Buko Beach Resort',p:'~AED 545/night · 9.8 ⭐ · beachfront pool on Corong Corong',q:'Buko Beach Resort El Nido',bk:'Buko Beach Resort Adults Only',pick:1},
  {tier:'✨ MID · 🔞 adults only',n:'Frangipani El Nido',p:'~AED 640/night · minimalist suites, garden pool over a private beach',q:'Frangipani El Nido',bk:'Frangipani El Nido'},
  {tier:'⭐ PICK · 🏖️ white sand',n:'Mua Tala Hotel',p:'~AED 745–1,000/night · 9.4 ⭐ · right on Marimegmeg beach',q:'Mua Tala Hotel El Nido',bk:'Mua Tala Hotel El Nido',pick:1},
  {tier:'✨ MID · 🌴 wild beach',n:'ANGKLA Beach Club (Nacpan)',p:'8.8 ⭐ · beachfront on Nacpan · check price · 45 min from town',q:'Angkla Beach Club Nacpan',bk:'ANGKLA Beach Club Boutique Resort'},
  {tier:'💎 PRIVATE ISLAND',n:'Lagen Island · Cauayan · Pangulasian',p:'~AED 3,300–4,000/night · one-night "wow"',q:'Lagen Island Resort El Nido',bk:'Lagen Island Resort'}]},
 {area:'🏄 Siargao · Mon 17 – Sat 22 · 5 nights',note:'Stay in General Luna, where all the food, surf and nightlife are',list:[
  {tier:'💵 BUDGET',n:'Siesta Siargao',p:'~AED 160–200/night · 9.1 ⭐',q:'Siesta Siargao General Luna',bk:'Siesta Siargao'},
  {tier:'⭐ OUR PICK',n:'The Ohm Siargao Resort',p:'~AED 340/night · 9.3+ ⭐ · pool + café',q:'The Ohm Siargao Resort',bk:'The Ohm Siargao Resort',pick:1},
  {tier:'✨ MID',n:'Araw Boutique',p:'~AED 325/night',q:'Araw Boutique Siargao',bk:'Araw Boutique General Luna'},
  {tier:'💎 SPLURGE',n:'Kalinaw Resort (near Cloud 9)',p:'check price',q:'Kalinaw Resort Siargao',bk:'Kalinaw Resort Siargao'}]}
];

var DAYS=[
 {d:'Wed 12 May',t:'Arrive in Cebu',s:'🛬 ➜ 🐷 ➜ 🏖️ ➜ 😴',stops:[
  {i:'🛬',t:'~16:00',n:'Land at Mactan-Cebu airport',d:'Show your eTravel QR code. Buy a local SIM/eSIM at arrivals. Grab to your Mactan beach hotel (15–30 min).',c:['📱 Globe / Smart SIM']},
  {i:'🐷',t:'Dinner',n:'Cebu lechon',d:'Cebu is THE place for lechon (crispy roast pig). Try it on night one.',c:['💰 ~₱400 pp'],q:"Rico's Lechon Mactan",v:'Cebu lechon'}]},
 {d:'Thu 13 May',t:'Outdoor shooting 🔫 ➜ fly to El Nido 🏖️',tag:'🔫 adrenaline start',s:'🚐 ➜ 🔫 ➜ 🛫 ➜ 🏖️ ➜ 🌅',stops:[
  {i:'🚐',t:'~09:30',n:'Range pickup at your Mactan hotel',d:'Pickup time is confirmed after booking. Check out first and bring your bags; ask the operator to hold them or drop you at the airport after.',c:['🪪 bring passports']},
  {i:'🔫',t:'10:00–11:30',n:'Outdoor live-fire range by the beach',d:'An instructor briefs you, then 30 handgun rounds. Go for the machine gun and shotgun add-ons. Ear and eye protection provided.',c:['💰 ~US$66 base','➕ machine gun +₱1,000','➕ shotgun +₱2,000','⏱ ~30 min shooting'],v:'Cebu outdoor shooting range live fire',link:['Book (Waug)','https://www.waug.com/en/activities/123189']},
  {i:'🛫',t:'Afternoon',n:'Cebu → El Nido',d:'Book the afternoon flight so the range fits in the morning. ~1h45 on a small propeller plane.',c:['🛺 ~₱300']},
  {i:'🏖️',t:'~17:00',n:'Check in at Laya El Nido',d:'Beachfront, pool, beach bar. Ask the front desk to book your island tours now. Sunset drink at the beach bar.',q:'Laya El Nido Corong Corong'},
  {i:'🍛',t:'Dinner',n:'Kusina ni Maya',d:'Proper Filipino food: sisig, crispy pata, halo-halo for dessert.',c:['💰 ~₱500 pp'],q:'Kusina ni Maya El Nido'}]},
 {d:'Fri 14 May',t:'Tour A: the famous lagoons 🛶',tag:'✅ weekday, before the Eid crowds',s:'🚐 ➜ 🚤 ➜ 🛶 ➜ 🐠 ➜ 🍕',stops:[
  {i:'🚐',t:'~08:00',n:'Pickup at Laya',d:'Tours collect you from Corong Corong hotels, and many boats leave from Corong Corong beach. This is a weekday before Eid, so a regular group boat is fine. Book at Laya the night before.',c:['💵 bring cash for fees']},
  {i:'🚤',t:'08:30–16:30',n:'Island hopping Tour A',d:'Big Lagoon (rent a kayak 🛶), Small Lagoon swim-through, Secret Lagoon, Shimizu, Seven Commando beach. Lunch on the boat 🍱.',c:['💰 ₱1,200–1,800 pp','🎟️ +₱400 eco fee (once)','🎟️ +₱200 lagoon fee'],q:'Big Lagoon El Nido',v:'El Nido Tour A big lagoon',link:['Klook tours','https://www.klook.com/activity/105262-tour-el-nido-palawan/']},
  {i:'🍕',t:'Dinner',n:'Trattoria Altrove',d:"El Nido's classic Italian. Wood-fired pizza and seafood pasta.",q:'Trattoria Altrove El Nido'}]},
 {d:'Sat 15 May · Arafat Day',t:'Tour C: secret beaches 🐢',tag:'🕌 Eid holiday',s:'🚐 ➜ 🚤 ➜ 🕳️ ➜ 🐢 ➜ 🪂 ➜ 🌅',stops:[
  {i:'🐢',t:'08:30–16:30',n:'Island hopping Tour C',d:'Hidden Beach, Secret Beach (you swim through a hole in the rock 🕳️), Matinloc Shrine, Helicopter Island. The best snorkelling, with a good chance of turtles. Book at Laya the night before.',c:['💰 ₱1,400–1,800 pp','🚐 pickup at Laya'],q:'Secret Beach Matinloc El Nido',v:'El Nido Tour C secret beach'},
  {i:'🪂',t:'~17:00',n:'Las Cabanas zipline + sunset',d:'Minutes from Laya. Zip from the beach out to the islet if it is still running, then stay for one of the best sunsets in El Nido.',c:['💰 ~AED 40–60 pp'],q:'Las Cabanas Beach El Nido',v:'Las Cabanas zipline El Nido'},
  {i:'🍹',t:'Dinner',n:'Happiness Beach Bar',d:'Mediterranean food with your toes in the sand.',q:'Happiness Beach Bar El Nido'}]},
 {d:'Sun 16 May · Eid',t:'ATV, waterfalls & wild beaches 🏍️',tag:'🕌 Eid holiday',s:'🏍️ ➜ 💦 ➜ 🥥 ➜ 🏖️ ➜ 🌅',stops:[
  {i:'🏍️',t:'08:00',n:'Scooter or ATV/jeepney adventure tour',d:'The road north is bumpy and wild. That is the fun part.',c:['🛵 scooter ~₱500/day','🚙 tour ~USD 32 pp'],v:'El Nido ATV adventure Nacpan'},
  {i:'💦',t:'09:00',n:'Nagkalit-kalit Falls',d:'Jungle trek with river crossings, then swim under the falls.',c:['🎟️ ~₱250 pp + guide'],q:'Nagkalit-kalit Falls El Nido',v:'Nagkalit-kalit falls'},
  {i:'🥥',t:'12:30',n:'Lunch in Bucana village + coconut time',d:'Buy a coconut, crack it, drink it, scoop it 🥄.'},
  {i:'🏖️',t:'14:00',n:'Nacpan twin beach',d:'4 km of golden sand and palms. FREE entry, whatever drivers tell you.',q:'Nacpan Beach El Nido',v:'Nacpan beach drone'},
  {i:'🍝',t:'Dinner',n:'Bella Vita (walk from Laya)',d:'Italian right on Corong Corong beach. Then pack for tomorrow.',q:'Bella Vita El Nido Corong Corong'}]},
 {d:'Mon 17 May · Eid',t:'Fly to Siargao 🏄',tag:'🕌 Eid holiday',s:'🛫 ➜ 🛫 ➜ 🌴 ➜ 🍕',stops:[
  {i:'🛫',t:'Morning',n:'El Nido → Cebu → Siargao',d:'Land by mid-afternoon. Shuttle to General Luna.',c:['🚐 ~₱400 pp']},
  {i:'🌅',t:'Sunset',n:'Cloud 9 boardwalk',d:'The famous surf tower. Watch the locals rip.',q:'Cloud 9 Boardwalk Siargao',v:'Cloud 9 Siargao surf'},
  {i:'🍕',t:'Dinner',n:'Kermit',d:"The island's favourite wood-fired pizza. RESERVE ahead.",q:'Kermit Siargao'}]},
 {d:'Tue 18 May · Eid',t:'Surf + coconut road + rope swing 🌴',tag:'🕌 Eid holiday',s:'🏄 ➜ 🥣 ➜ 🛵 ➜ 🌴 ➜ 🌮',stops:[
  {i:'🏄',t:'06:30',n:'Surf lesson #1 (2h)',d:"Ask for a beginner spot (e.g. Jacking Horse). May has small, friendly waves. She'll move up faster since she's surfed before. Add drone shots 📸 for the pics.",c:['💰 ~₱1,100 private 2h'],q:'Jacking Horse surf spot Siargao',v:'Siargao surf lesson beginner'},
  {i:'🥣',t:'Breakfast',n:'Shaka',d:'Smoothie bowls facing Cloud 9.',q:'Shaka Siargao'},
  {i:'🛵',t:'14:00',n:'Motorbike the coconut road',d:'Endless palms. Stop at the Coconut Mountain View deck.',c:['🛵 ~₱400–600/day','🪪 bring licence + helmet'],q:'Maasin Coconut Road Siargao',v:'Siargao coconut road motorbike'},
  {i:'🌴',t:'16:00',n:'Maasin River rope swing',d:'Swing off the bent coconut tree into the river 💥.',q:'Maasin River Siargao',v:'Maasin river rope swing Siargao'},
  {i:'🌮',t:'Dinner',n:"Miguel's Taqueria",d:'Cheap, excellent tacos. The after-surf hangout.',q:"Miguel's Taqueria General Luna"}]},
 {d:'Wed 19 May',t:'Island hopping + boodle fight 🍌',s:'🚤 ➜ 🏝️ ➜ 🍌 ➜ 🎉',stops:[
  {i:'🏝️',t:'08:00–15:00',n:'Naked, Daku and Guyam islands',d:'Naked = a sandbar with nothing on it. Daku = BOODLE FIGHT lunch, food on banana leaves eaten by hand 🤲. Guyam = the postcard palm islet.',c:['💰 ~₱1,500 pp with lunch'],q:'Guyam Island Siargao',v:'Siargao island hopping Naked Daku Guyam'},
  {i:'🎉',t:'Night',n:'La Carinderia ➜ General Luna nightlife',d:'Night out in General Luna.',q:'La Carinderia Siargao'}]},
 {d:'Thu 20 May',t:'Lagoon jumps + rock pools 🪨',s:'🛶 ➜ 🤸 ➜ 🪨 ➜ 🥘',stops:[
  {i:'🛶',t:'07:30',n:'Sugba Lagoon',d:'Emerald lagoon in the mangroves. Diving-board jumps 🤸, paddleboard, kayak.',c:['💰 day tour ~USD 49–76 pp'],q:'Sugba Lagoon Siargao',v:'Sugba Lagoon Siargao'},
  {i:'🪨',t:'Low tide ⚠️',n:'Magpupungko rock pools',d:'Natural pools that ONLY appear at low tide, with cliff-jump ledges. Check the tide table the night before.',q:'Magpupungko Rock Pools',v:'Magpupungko rock pools cliff jump'},
  {i:'🥘',t:'Sunset',n:'Bravo: paella on the beach',d:'Date-night dinner of the trip 💛.',q:'Bravo Siargao',link:['Bravo','http://www.bravosiargao.com/restaurant/bravo-restaurant.html']}]},
 {d:'Fri 21 May',t:'Surf #2 + free day 😌',s:'🏄 ➜ 💆 ➜ 🥥 ➜ 🐟',stops:[
  {i:'🏄',t:'06:30',n:'Surf lesson #2',d:'Or rent boards and go on your own if lesson 1 went well.'},
  {i:'💆',t:'Afternoon',n:'Massage, café hopping, last coconuts',d:'Leave it open. Repeat whatever you loved most.'},
  {i:'🐟',t:'Farewell dinner',n:'CEV',d:'Kinilaw (Filipino ceviche). Order the sampler.',q:'CEV Siargao'}]},
 {d:'Sat 22 May',t:'Fly home 🏠',s:'🛫 ➜ 🛫 ➜ 🇦🇪',stops:[
  {i:'🛫',t:'Morning',n:'Siargao → Cebu (earliest flight)',d:'Leave 5–6h of buffer before the international flight.'},
  {i:'🇦🇪',t:'~17:30',n:'Cebu → Dubai (Emirates)',d:'Land ~01:15 Sun 23. Do the departure eTravel first. Sunday = recovery day 😴.'}]}
];

var FOOD=[
 {e:'🐷',n:"Rico's Lechon (Mactan Promenade)",a:'Cebu',day:1,vibe:'The famous Cebu roast pig, on the airport road in Mactan. The originator of spicy lechon.',order:['Spicy lechon (the signature), and a plate of regular to compare','Lechon sisig, splashed with their spicy vinegar','Rice + a cold drink'],p:'~₱495 per 250g lechon',q:"Rico's Lechon Mactan Promenade"},
 {e:'🍛',n:'Kusina ni Maya',a:'El Nido',day:2,vibe:'Filipino home cooking, out by the airport. Good first proper Filipino dinner.',order:['Sisig (sizzling chopped pork)','Adobo with garlic rice','Halo-halo for dessert'],p:'~₱500 pp',q:'Kusina ni Maya El Nido'},
 {e:'🍕',n:'Trattoria Altrove',a:'El Nido',day:3,vibe:'Upstairs brick-oven pizzeria on Calle Hama, often called the best pizza in El Nido. Expect a queue.',order:['Pancetta con Tartufo pizza','Any seafood pasta (imported pasta, made to order)'],p:'Pizza ~₱650',q:'Trattoria Altrove El Nido'},
 {e:'🥙',n:'Happiness Beach Bar',a:'El Nido',day:4,vibe:'Israeli-Mediterranean on the beach, with swings at the bar.',order:['Mezze plate with hummus + falafel','Chicken schnitzel (~₱400)','Kahlua banana shake'],p:'~₱400–600 pp',q:'Happiness Beach Bar El Nido'},
 {e:'🍝',n:'Bella Vita',a:'El Nido',day:5,vibe:'Italian right on Corong Corong beach, walking distance from Laya. Easy dinner after the ATV day.',order:['Wood-fired pizza or fresh pasta','Sunset cocktail'],p:'~₱600 pp',q:'Bella Vita El Nido Corong Corong'},
 {e:'🌶️',n:'Big Bad Thai',a:'El Nido',vibe:'Thai on the beach in town, and they do not hold back on spice.',order:['Pad Thai, red curry or Tom Yum','Spicy Laab Gai','Cocktails: Vanilla Gorilla or Lola Cola'],p:'~₱500 pp',q:'Big Bad Thai El Nido'},
 {e:'🌅',n:'Republica Sunset Bar',a:'El Nido',vibe:'Bamboo bar on Corong Corong for sunset tapas.',order:['Patatas bravas','Tomato salted bread','Paella'],p:'~₱600 pp',q:'Republica Sunset Bar El Nido'},
 {e:'🍕',n:'Kermit',a:'Siargao',day:6,vibe:'The island institution since 2010. Wood-fired pizza and fresh pasta. Reserve.',order:['Wood-fired pizza','Fresh pasta (their best-seller)'],p:'~₱500–800 pp',q:'Kermit Siargao',res:1},
 {e:'🥣',n:'Shaka',a:'Siargao',vibe:'Breakfast facing the Cloud 9 surf tower.',order:['Smoothie bowl','Iced coffee after the morning surf'],p:'~₱350 pp',q:'Shaka Siargao'},
 {e:'🌮',n:"Miguel's Taqueria",a:'Siargao',day:7,vibe:'Cheap, fast after-surf tacos on Tourism Road.',order:['Fish tacos','Fresh tuna with the spicy sauce','Cold beer'],p:'~₱150–300 pp',q:"Miguel's Taqueria General Luna"},
 {e:'🍳',n:'La Carinderia',a:'Siargao',day:8,vibe:'Busy local-style spot before a night out.',order:['Whatever is fresh in the pots','Grilled liempo (pork belly)'],p:'~₱200–350 pp',q:'La Carinderia Siargao'},
 {e:'🥘',n:'Bravo',a:'Siargao',day:9,vibe:'Beachfront Spanish at sunset. Your date-night dinner.',order:['Paella Marinera','Sangria'],p:'~₱800–1,200 pp',q:'Bravo Siargao',link:['Bravo','http://www.bravosiargao.com/restaurant/bravo-restaurant.html']},
 {e:'🐟',n:'CEV (Ceviche & Kinilaw)',a:'Siargao',day:10,vibe:'Filipino-Peruvian kinilaw shack. Tatler-listed. Reserve or expect a queue.',order:['Pacifico (tuna, coconut leche de tigre, sweet potato, corn)','General Luna or Santa Monica','Grilled fish belly'],p:'~₱600–900 pp',q:'CEV Ceviche Kinilaw Siargao',res:1},
 {e:'🍢',n:'Harana',a:'Siargao',vibe:'Filipino food facing Tuason Point surf break. A local favourite.',order:['Sizzling sisig','Crispy kangkong'],p:'~₱400 pp',q:'Harana Surf Resort Siargao'},
 {e:'🥥',n:'Warung',a:'Siargao',vibe:'Proper Indonesian, open 7am to 10pm.',order:['Karedok (peanut sauce salad)','Beef rendang','Pandan sugar balls'],p:'~₱400 pp',q:'Warung Siargao'},
 {e:'🍜',n:'NĀGA',a:'Siargao',vibe:'Best date-night spot if you want one more fancy dinner.',order:['Naga pork adobo','Seafood laksa','A craft cocktail'],p:'~₱900+ pp',q:'Naga Siargao'},
 {e:'🍦',n:'Halika',a:'Siargao',vibe:'The best gelato on the island. Afternoon fix.',order:['Two scoops, local flavours'],p:'~₱150',q:'Halika Siargao gelato'}
];

var ACTS=[
 {id:'gun',e:'🔫',n:'Outdoor shooting range',a:'Cebu',day:2,d:'Outdoor live-fire range by the beach in Mactan. 30 handgun rounds; add the machine gun and shotgun.',c:['💰 ~US$66 base','➕ MG ₱1,000','➕ shotgun ₱2,000','⏱ ~30 min'],v:'Cebu outdoor shooting range',link:['Book (Waug)','https://www.waug.com/en/activities/123189']},
 {id:'tourA',e:'🛶',n:'Island hopping Tour A: the lagoons',a:'El Nido',day:3,d:'Big Lagoon kayak, Small Lagoon swim-through, Secret Lagoon, Shimizu, Seven Commando beach. Pickup at Laya.',c:['💰 ₱1,200–1,800','🎟️ +₱400 eco fee','🎟️ +₱200 lagoon fee'],q:'Big Lagoon El Nido',v:'El Nido Tour A big lagoon',link:['Klook','https://www.klook.com/activity/105262-tour-el-nido-palawan/']},
 {id:'tourC',e:'🐢',n:'Island hopping Tour C: secret beaches',a:'El Nido',day:4,d:'Hidden Beach, Secret Beach swim-through, Matinloc Shrine, Helicopter Island. Best snorkelling, turtles likely.',c:['💰 ₱1,400–1,800'],q:'Secret Beach Matinloc El Nido',v:'El Nido Tour C secret beach'},
 {id:'zip',e:'🪂',n:'Las Cabanas zipline + sunset',a:'El Nido',day:4,d:'Zip from the beach out to the islet, then one of El Nido\u2019s best sunsets. Minutes from Laya.',c:['💰 ~AED 40–60'],q:'Las Cabanas Beach El Nido',v:'Las Cabanas zipline El Nido'},
 {id:'atv',e:'🏍️',n:'ATV / scooter adventure north',a:'El Nido',day:5,d:'Rough roads north to the falls and Nacpan. Scooter yourselves or take a jeepney/ATV tour.',c:['🛵 ~₱500/day','🚙 tour ~US$32'],v:'El Nido ATV adventure Nacpan'},
 {id:'falls',e:'💦',n:'Nagkalit-kalit Falls',a:'El Nido',day:5,d:'Jungle trek with river crossings, swim under the falls.',c:['🎟️ ~₱250 + guide'],q:'Nagkalit-kalit Falls El Nido',v:'Nagkalit-kalit falls'},
 {id:'nacpan',e:'🏖️',n:'Nacpan twin beach + coconut',a:'El Nido',day:5,d:'4 km of golden sand and palms. Free entry. Crack a coconut in Bucana village.',q:'Nacpan Beach El Nido',v:'Nacpan beach drone'},
 {id:'cloud9',e:'🌅',n:'Cloud 9 boardwalk sunset',a:'Siargao',day:6,d:'The famous surf tower. Watch the pros.',q:'Cloud 9 Boardwalk Siargao',v:'Cloud 9 Siargao surf'},
 {id:'surf1',e:'🏄',n:'Surf lesson #1',a:'Siargao',day:7,d:'2h private lesson on a beginner break. Add drone shots for the photos.',c:['💰 ~₱1,100 private 2h'],q:'Jacking Horse surf spot Siargao',v:'Siargao surf lesson beginner'},
 {id:'coco',e:'🛵',n:'Coconut road by motorbike',a:'Siargao',day:7,d:'Endless palms and the Coconut Mountain View deck.',c:['🛵 ~₱400–600/day'],q:'Maasin Coconut Road Siargao',v:'Siargao coconut road motorbike'},
 {id:'swing',e:'🌴',n:'Maasin River rope swing',a:'Siargao',day:7,d:'Swing off the bent coconut tree into the river.',q:'Maasin River Siargao',v:'Maasin river rope swing Siargao'},
 {id:'hop',e:'🍌',n:'Island hopping + boodle fight',a:'Siargao',day:8,d:'Naked sandbar, Daku (boodle fight lunch eaten by hand), Guyam palm islet.',c:['💰 ~₱1,500 with lunch'],q:'Guyam Island Siargao',v:'Siargao island hopping Naked Daku Guyam'},
 {id:'sugba',e:'🤸',n:'Sugba Lagoon diving board',a:'Siargao',day:9,d:'Emerald lagoon in the mangroves: jumps, paddleboard, kayak.',c:['💰 day tour ~US$49–76'],q:'Sugba Lagoon Siargao',v:'Sugba Lagoon Siargao'},
 {id:'pools',e:'🪨',n:'Magpupungko rock pools',a:'Siargao',day:9,d:'Only at LOW TIDE. Natural pools with cliff-jump ledges. Check the tide table the night before.',q:'Magpupungko Rock Pools',v:'Magpupungko rock pools cliff jump'},
 {id:'surf2',e:'🏄',n:'Surf lesson #2 (or rent boards)',a:'Siargao',day:10,d:'Go on your own if lesson 1 went well.'},
 {id:'massage',e:'💆',n:'Massage + café hop',a:'Siargao',day:10,d:'Free afternoon. Repeat whatever you loved most.'}
];



// ---------- local prefs (this phone only) ----------
// ---------- this phone's prefs ----------
var KEY='isla_v1';
var TICK='<label class="tick" aria-hidden="true"><input type="checkbox" switch tabindex="-1" onclick="event.stopPropagation()"></label>';      // see haptic()
var LS={};try{LS=JSON.parse(localStorage.getItem(KEY+'_prefs')||'{}')||{}}catch(e){LS={}}
function lsSave(){try{localStorage.setItem(KEY+'_prefs',JSON.stringify(LS))}catch(e){}}
var me=LS.me==='b'||(!LS.me&&/[?&]me=b\b/.test(location.search))?'b':'a';      // her gift link opens as her

// ---------- shared trip data (synced through the private GitHub repo) ----------
// DATA = {v, ticks:{id:item}, check:{id:item}, custom:{id:item}, names:{a,b,t}, words:{tabs,a,b,cd,t}, del:{'col/id':time}}
// words = the couple's own labels and lines; they live only in the private synced data, never in this public code
// every item carries t (last change time); the newer copy of each item wins when two phones merge
var COLS=['ticks','check','custom'];
function isObj(x){return x&&typeof x==='object'&&!Array.isArray(x)}
function lines(a,n,len){return Array.isArray(a)?a.filter(function(x){return typeof x==='string'}).map(function(x){return x.trim().slice(0,len)}).filter(Boolean).slice(0,n):[]}
function cleanWords(w){var o={tabs:['','','','',''],a:[],b:[],cd:[],t:0};if(!isObj(w))return o;
 if(Array.isArray(w.tabs))for(var i=0;i<5;i++)o.tabs[i]=typeof w.tabs[i]==='string'?w.tabs[i].trim().slice(0,14):'';
 o.a=lines(w.a,60,140);o.b=lines(w.b,60,140);o.cd=lines(w.cd,80,140);if(typeof w.t==='number'&&isFinite(w.t))o.t=w.t;return o}
function clean(raw){var d={v:1,ticks:{},check:{},custom:{},names:{a:'',b:'',t:0},words:cleanWords(null),del:{}};if(!isObj(raw))return d;
 COLS.forEach(function(c){if(isObj(raw[c]))Object.keys(raw[c]).forEach(function(k){var it=raw[c][k];if(isObj(it)&&k.length<90){
   var o={};Object.keys(it).forEach(function(f){var v=it[f];if(typeof v==='string')o[f]=v.slice(0,200);else if(typeof v==='number'&&isFinite(v))o[f]=v;else if(typeof v==='boolean')o[f]=v});d[c][k]=o}})});
 if(isObj(raw.names)){['a','b'].forEach(function(k){if(typeof raw.names[k]==='string')d.names[k]=raw.names[k].slice(0,24)});if(typeof raw.names.t==='number')d.names.t=raw.names.t}
 d.words=cleanWords(raw.words);
 if(isObj(raw.del))Object.keys(raw.del).forEach(function(k){if(typeof raw.del[k]==='number')d.del[k]=raw.del[k]});
 return d}
var DATA=clean(null);try{DATA=clean(JSON.parse(localStorage.getItem(KEY)||'null'))}catch(e){}
function dataSave(){try{localStorage.setItem(KEY,JSON.stringify(DATA))}catch(e){}}
var S={};function bind(){S.ticks=DATA.ticks;S.check=DATA.check;S.custom=DATA.custom;S.names=DATA.names;S.words=DATA.words}bind();
function merge(x,y){x=clean(x);y=clean(y);var o=clean(null);
 Object.keys(x.del).concat(Object.keys(y.del)).forEach(function(k){o.del[k]=Math.max(x.del[k]||0,y.del[k]||0)});
 COLS.forEach(function(c){var keys={};Object.keys(x[c]).concat(Object.keys(y[c])).forEach(function(k){keys[k]=1});
  Object.keys(keys).forEach(function(k){var p=x[c][k],q=y[c][k],w=!p?q:!q?p:((q.t||0)>(p.t||0)?q:p);if(w&&(w.t||0)>=(o.del[c+'/'+k]||0))o[c][k]=w})});
 o.names=(y.names.t||0)>(x.names.t||0)?y.names:x.names;o.words=(y.words.t||0)>(x.words.t||0)?y.words:x.words;return o}
// profile icons: the two animals from the opening film
var PET={a:'<svg class="pet" viewBox="0 0 64 64" aria-hidden="true"><g stroke="#1b2a3f" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"><circle cx="13" cy="15" r="9" fill="#4d82bd"/><circle cx="51" cy="15" r="9" fill="#4d82bd"/><path fill="#5b93cf" d="M32 9C47 9 55 19 57 33C59 49 47 60 32 60S5 49 7 33C9 19 17 9 32 9z"/></g><circle cx="13" cy="15" r="4.600" fill="#c3d3e4"/><circle cx="51" cy="15" r="4.600" fill="#c3d3e4"/><path fill="#f3e3d0" d="M9 41Q17 35 25 37Q29 33 32 33T39 37Q47 35 55 41Q52 58 32 58T9 41z"/><path fill="#33241d" d="M18 45Q19 40 26 41Q32 43 38 41Q45 40 46 45Q46 56 32 60Q18 56 18 45z"/><path fill="#fff" d="M23 45.500Q32 48 41 45.500Q40 53 32 53T23 45.500z"/><path fill="#ff8f9d" d="M27 51Q32 48.500 37 51Q35 53 32 53T27 51z"/><path fill="#2a1710" d="M26.500 36.500Q32 33 37.500 36.500Q36 41.500 32 41.500T26.500 36.500z"/><circle cx="20" cy="33" r="4" fill="#1d1a22"/><circle cx="44" cy="33" r="4" fill="#1d1a22"/><circle cx="21.400" cy="31.500" r="1.500" fill="#fff"/><circle cx="45.400" cy="31.500" r="1.500" fill="#fff"/><g stroke="#33201a" stroke-width="2.200" stroke-linejoin="round"><path fill="#6b4231" d="M8 25Q9 19 13 18Q32 11 51 18Q55 19 56 25Q32 17 8 25z"/><rect x="14" y="14" width="16" height="11.500" rx="5.500" fill="#e9a94a"/><rect x="34" y="14" width="16" height="11.500" rx="5.500" fill="#e9a94a"/></g><path stroke="#fff3cf" stroke-width="2" stroke-linecap="round" d="M18.500 20.500l3-3M38.500 20.500l3-3"/></svg>',
 b:'<svg class="pet" viewBox="0 0 64 64" aria-hidden="true"><g stroke="#3b2417" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"><circle cx="13" cy="17" r="6.500" fill="#9a6538"/><circle cx="51" cy="17" r="6.500" fill="#9a6538"/><path fill="#cf9560" d="M32 9C46 9 54 17 55.500 31C57 47 49 60 32 60S7 47 8.500 31C10 17 18 9 32 9z"/><path fill="#a86f40" d="M32 30C42 30 47 35 47 43S41 57 32 57S17 51 17 43S22 30 32 30z"/><path fill="none" d="M32 43v4"/><path fill="#7a2f33" d="M25 47Q32 49.500 39 47Q38 54 32 54T25 47z"/></g><path fill="#fff" d="M28.800 48.200h6.400v2.600h-6.400z"/><path fill="#ff8f9d" d="M28.500 52.500Q32 50.800 35.500 52.500Q34 53.600 32 53.600T28.500 52.500z"/><ellipse cx="27" cy="38.500" rx="2" ry="2.800" fill="#3b2417"/><ellipse cx="37" cy="38.500" rx="2" ry="2.800" fill="#3b2417"/><circle cx="18" cy="28" r="4" fill="#1f130d"/><circle cx="46" cy="28" r="4" fill="#1f130d"/><circle cx="19.400" cy="26.500" r="1.500" fill="#fff"/><circle cx="47.400" cy="26.500" r="1.500" fill="#fff"/><ellipse cx="12.500" cy="37" rx="3.500" ry="2.300" fill="#ff8f8f" opacity=".7"/><ellipse cx="51.500" cy="37" rx="3.500" ry="2.300" fill="#ff8f8f" opacity=".7"/><g fill="#ff6fa3" stroke="#a02c5b" stroke-width="1.600"><circle cx="44" cy="6.500" r="5"/><circle cx="51" cy="11.500" r="5"/><circle cx="48.300" cy="19" r="5"/><circle cx="39.700" cy="19" r="5"/><circle cx="37" cy="11.500" r="5"/></g><circle cx="44" cy="13" r="3.800" fill="#ffd45e" stroke="#c98a1f" stroke-width="1.200"/></svg>'};
function withPet(el,k,t){el.innerHTML=PET[k];el.appendChild(document.createTextNode(' '+t))}
function nm(k){var n=S.names&&S.names[k];return n&&n!=='Him'&&n!=='Her'?n:k==='a'?'Youssef':'Carla'}      // Him/Her: the old defaults, which a rename used to store
var toastUndo=null;
function toast(t,undo,pet){var el=document.getElementById('toast');if(pet)withPet(el,pet,t);else el.textContent=t;toastUndo=undo||null;
 if(undo){var b=document.createElement('button');b.textContent='Undo';b.className='undo';el.appendChild(b)}
 el.classList.add('on');clearTimeout(toast.t);toast.t=setTimeout(function(){el.classList.remove('on');toastUndo=null},undo?5000:1400)}
document.getElementById('toast').addEventListener('click',function(e){if(e.target.closest('.undo')&&toastUndo){var f=toastUndo;toastUndo=null;f();document.getElementById('toast').classList.remove('on')}});
function setBanner(t){var b=document.getElementById('banner');if(!b)return;b.textContent=t||'';b.classList.toggle('on',!!t)}
function writeDoc(col,id,data){var now=Date.now();
  if(data===null){delete S[col][id];DATA.del[col+'/'+id]=now}else{data=Object.assign({},data,{t:now});S[col][id]=data}
  dataSave();rerender(col);if(window.Sync)Sync.changed();}
function writeNames(){S.names.t=Date.now();DATA.names=S.names;dataSave();if(window.Sync)Sync.changed();}
function rerender(col){if(col==='ticks'){renderFood();renderActs();if(Home)Home.refresh()}else{renderChecklist()}}
function setSync(){var el=document.getElementById('sync');if(el)el.textContent=window.Sync?Sync.label():'📱 Saved on this phone'}

// ---------- trip clock + header ----------
var START=new Date(2027,4,12);
function dayIndexToday(){var now=new Date();var t=new Date(now.getFullYear(),now.getMonth(),now.getDate());return Math.round((t-START)/864e5)}
var todayIdx=dayIndexToday();
// the header line and countdown change each time the app is opened (or brought back to the front)
var PICK={a:0,b:0,cd:0};
function repick(){var last=isObj(LS.last)?LS.last:{};['a','b','cd'].forEach(function(k){var n=S.words[k].length,i=Math.floor(Math.random()*Math.max(n,1));if(n>1&&i===last[k])i=(i+1)%n;PICK[k]=i});LS.last={a:PICK.a,b:PICK.b,cd:PICK.cd};lsSave()}
function line(k){var L=S.words[k];return L.length?L[PICK[k]%L.length]:''}
repick();
document.addEventListener('visibilitychange',function(){if(!document.hidden){todayIdx=dayIndexToday();repick();renderHeader();if(Home)Home.refresh()}});
// the big line: the countdown, today, or the goodbye. The map shows it on the sign in Dubai
function headline(){
 if(todayIdx<0){var n=-todayIdx,cd=line('cd');return cd?n+(n===1?' day':' days')+' till we '+cd:(me==='b'?'🏝️ ':'⏳ ')+n+(n===1?' day':' days')+' to go'}
 return todayIdx<DAYS.length?'Day '+(todayIdx+1)+' · '+DAYS[todayIdx].t:'Trip done 🤙 Salamat!'}
function renderHeader(){var hi=document.getElementById('hi'),big=document.getElementById('big');
 var own=line(me);if(own)hi.textContent=own;else withPet(hi,me,'Hey '+nm(me));
 big.textContent=headline();
 withPet(document.getElementById('who-a'),'a',nm('a'));withPet(document.getElementById('who-b'),'b',nm('b'));
 document.getElementById('who-a').classList.toggle('on',me==='a');document.getElementById('who-b').classList.toggle('on',me==='b');
 document.body.classList.toggle('her',me==='b');
 var tabsE=me==='b'?{plan:'🗓️',map:'🗺️',food:'🍓',acts:'🏄',check:'🌸',info:'🏔️'}:{plan:'📅',map:'🗺️',food:'🍽️',acts:'🏄',check:'✅',info:'🎒'};
 document.querySelectorAll('.tab').forEach(function(t){t.querySelector('.e').textContent=tabsE[t.dataset.v];t.querySelector('.l').textContent=tabName(t.dataset.v)});
 var mc=document.querySelector('meta[name=theme-color]');if(mc)mc.setAttribute('content',me==='b'?'#f59bc2':'#0e7c6b');}
document.getElementById('who-a').addEventListener('click',function(){me='a';LS.me='a';lsSave();renderAll();toast('Hey '+nm('a')+'!',null,'a')});
document.getElementById('who-b').addEventListener('click',function(){me='b';LS.me='b';lsSave();renderAll();toast('Hey '+nm('b')+'!',null,'b')});
document.getElementById('who-edit').addEventListener('click',function(){var r=document.getElementById('renamer');r.classList.toggle('on');var i=document.getElementById('rename-in');i.value=nm(me);if(r.classList.contains('on'))i.focus()});
document.getElementById('rename-save').addEventListener('click',function(){var v=document.getElementById('rename-in').value.trim().slice(0,24);if(!v)return;S.names={a:nm('a'),b:nm('b')};S.names[me]=v;writeNames();document.getElementById('renamer').classList.remove('on');renderAll()});

var cur=(todayIdx>=0&&todayIdx<DAYS.length)?todayIdx:0;

// ---------- plan ----------
function renderChips(){document.getElementById('daychips').innerHTML=DAYS.map(function(x,i){return '<button data-i="'+i+'" class="'+(i===cur?'on':'')+'">'+(i===todayIdx?'<span class="today">TODAY</span>':'')+'Day '+(i+1)+' · '+x.d.split(' ').slice(0,2).join(' ')+'</button>'}).join('')}
function renderDay(){var x=DAYS[cur];
 document.getElementById('dayview').innerHTML='<div class="dayhead"><div style="display:flex;justify-content:space-between;gap:8px;align-items:baseline"><span class="num">Day '+(cur+1)+'</span><span class="date">'+x.d+'</span></div><div class="t">'+x.t+'</div><div class="strip" aria-hidden="true">'+x.s+'</div>'+'<div class="dayrow">'+(x.tag?'<span class="tag">'+x.tag+'</span>':'<span></span>')+'<button class="btn solid" id="tomap">🗺️ See it on the map</button></div></div>'+
 stopsHTML(cur);
 renderChips();var b=document.querySelector('#daychips button.on');if(b)b.scrollIntoView({block:'nearest',inline:'center'})}
// the stops of a day with the travel time to each: for the list and for the card on the map
function stopsHTML(d){return DAYS[d].stops.map(function(s,i){return leg(DAYGO[d][i])+'<div class="stop"><div class="ic" aria-hidden="true">'+s.i+'</div><div><div class="tm">'+s.t+'</div><div class="n">'+s.n+'</div><div class="d">'+s.d+'</div>'+chips(s.c)+btns(s)+'</div></div>'}).join('')}
document.getElementById('daychips').addEventListener('click',function(e){var b=e.target.closest('button');if(!b)return;cur=+b.dataset.i;renderDay();window.scrollTo(0,0)});
document.getElementById('prevday').addEventListener('click',function(){if(cur>0){cur--;renderDay();window.scrollTo(0,0)}});
document.getElementById('nextday').addEventListener('click',function(){if(cur<DAYS.length-1){cur++;renderDay();window.scrollTo(0,0)}});

// ---------- ticks (food + activities, shared) ----------
function tickMeta(t){if(!t||!t.done)return '';return '<div class="sub">✓ '+esc(nm(t.by))+'</div>'}
function dayLabel(n){return n?'📅 Day '+n+' · '+DAYS[n-1].d.split(' · ')[0]:'⭐ Extra pick'}
var fFilter='All';
function renderFood(){var areas=['All','Cebu','El Nido','Siargao'];
 document.getElementById('foodfilter').innerHTML=areas.map(function(a){return '<button data-a="'+a+'" class="'+(a===fFilter?'on':'')+'">'+({All:'🍽️ All',Cebu:'🛬 Cebu','El Nido':'🏖️ El Nido',Siargao:'🏄 Siargao'})[a]+'</button>'}).join('');
 var list=FOOD.filter(function(f){return fFilter==='All'||f.a===fFilter});
 document.getElementById('foodlist').innerHTML=list.map(foodCard).join('')}
function foodCard(f){var k='f-'+slug(f.n),t=S.ticks[k],on=!!(t&&t.done);
  return '<div class="fc'+(on?' ticked':'')+'"><div class="row"><div class="e" aria-hidden="true">'+f.e+'</div><div style="flex:1"><div class="n">'+f.n+'</div><div class="sub">'+f.a+' · '+dayLabel(f.day)+(f.res?' · 📞 reserve':'')+'</div>'+tickMeta(t)+'</div><label class="done"><input type="checkbox" data-tick="'+k+'"'+(on?' checked':'')+'>Ate'+TICK+'</label></div>'+
  '<div class="d" style="margin-top:6px;font-size:14.5px">'+f.vibe+'</div><div class="order"><b>🍴 What to order</b><ul>'+f.order.map(function(o){return '<li>'+o+'</li>'}).join('')+'</ul></div>'+chips([FOODGO[f.n],'💰 '+f.p])+btns(f)+'</div>'}
document.getElementById('foodfilter').addEventListener('click',function(e){var b=e.target.closest('button');if(!b)return;fFilter=b.dataset.a;renderFood()});
function renderActs(){var done=ACTS.filter(function(a){var t=S.ticks['a-'+a.id];return t&&t.done}).length;
 document.getElementById('actcount').textContent='✅ '+done+' of '+ACTS.length+' done together';document.getElementById('actbar').style.width=(done/ACTS.length*100)+'%';
 var groups=[['Cebu','🛬'],['El Nido','🏖️'],['Siargao','🏄']];
 document.getElementById('actlist').innerHTML=groups.map(function(g){return '<h3>'+g[1]+' '+g[0]+'</h3>'+ACTS.filter(function(a){return a.a===g[0]}).map(function(a){var k='a-'+a.id,t=S.ticks[k],on=!!(t&&t.done);
  return '<div class="fc'+(on?' ticked':'')+'"><div class="row"><div class="e" aria-hidden="true">'+a.e+'</div><div style="flex:1"><div class="n">'+a.n+'</div><div class="sub">'+dayLabel(a.day)+'</div>'+tickMeta(t)+'</div><label class="done"><input type="checkbox" data-tick="'+k+'"'+(on?' checked':'')+'>Done'+TICK+'</label></div><div class="d" style="margin-top:6px;font-size:14.5px">'+a.d+'</div>'+chips((ACTGO[a.id]||[]).concat(a.c||[]))+btns(a)+'</div>'}).join('')}).join('')}

// ---------- checklist (shared) ----------
var CHK=[
 {k:'book',c:'✈️ Bookings',items:[
  ['leave','🧑‍💼','Leave approved by HR (12–14 + 19–21 May)','Do now'],
  ['intl','✈️','Dubai ⇄ Cebu flights (or Cebu Pacific via Manila)','By 31 Jan'],
  ['f-eni','🛫','Cebu → El Nido, Thu 13 afternoon','By end Feb'],
  ['f-iao','🛫','El Nido → Cebu → Siargao, Mon 17','By end Feb'],
  ['f-ceb','🛫','Siargao → Cebu, Sat 22 (earliest flight)','By end Feb'],
  ['bags','🧳','Checked bags added on domestic flights','With flights'],
  ['h-cebu','🏖️','Mactan beach hotel, Wed 12','By end Feb'],
  ['h-laya','🏖️','Laya El Nido, 4 nights (13–17 May)','By 31 Jan'],
  ['h-siargao','🏄','Siargao hotel, 5 nights (17–22 May)','By end Feb'],
  ['gun','🔫','Outdoor shooting range, Thu 13 10:00','After flights'],
  ['ins','🛡️','Travel insurance (motorbikes, ATVs, cliff jumps)','With flights'],
  ['resto','🍽️','Reserve Kermit, CEV and Bravo','A few days before']]},
 {k:'docs',c:'🛂 Documents',items:[
  ['pp-a','🛂','{a}: passport valid 6+ months after trip','Check now'],
  ['pp-b','🛂','{b}: passport valid 6+ months after trip','Check now'],
  ['visa-b','📄','{b}: confirm entry rules for her passport','Check now'],
  ['et-a','📲','{a}: eTravel done (etravel.gov.ph)','9–11 May'],
  ['et-b','📲','{b}: eTravel done (etravel.gov.ph)','9–11 May'],
  ['lic','🪪','Driving licence for scooters','Before you fly'],
  ['copies','🗂️','Screenshots of tickets, hotels, insurance','Before you fly']]},
 {k:'money',c:'💵 Dinero',old:'💵 Money',items:[
  ['bank','🏦','Banks told about the trip','Week before'],
  ['card','💳','Card with no foreign-transaction fees','Week before'],
  ['cash','💵','Pesos cash for islands (draw in Cebu)','Day 1'],
  ['backup','🆘','Backup card kept in a different bag','Packing']]},
 {k:'phone',c:'📱 Phone',items:[
  ['esim','📶','eSIM / local SIM sorted','Before you fly'],
  ['maps','🗺️','Google Maps offline: Mactan, El Nido, Siargao','Week before'],
  ['home','📲','This app on the Home Screen (both phones)','Now'],
  ['grab','🚕','Grab app installed','Before you fly'],
  ['tide','🌊','Tide app (for Magpupungko rock pools)','Before Siargao']]},
 {k:'pack',c:'🎒 Packing',items:[
  ['reef','🩴','Reef shoes','Packing'],['rash','👕','Rash guards','Packing'],['sun','🧴','Reef-safe sunscreen','Packing'],
  ['dry','🎒','Dry bag','Packing'],['pouch','📱','Waterproof phone pouch','Packing'],['rain','🧥','Light rain jacket','Packing'],
  ['adapt','🔌','Universal adapter (220V, type A/B/C)','Packing'],['sick','💊','Seasickness tablets','Packing'],
  ['mozzie','🦟','Mosquito repellent','Packing'],['swim','👙','Swimwear ×3','Packing'],['hat','🧢','Hat + sunglasses','Packing'],
  ['power','🔋','Power bank','Packing'],['cam','📷','GoPro / action cam (optional)','Packing'],['aid','🩹','Basic first-aid kit','Packing']]}
];
function inCat(cat,g){return cat===g.k||cat===g.c||(!!g.old&&cat===g.old)}
function txt(s){return esc(s).replace('{a}',esc(nm('a'))).replace('{b}',esc(nm('b')))}
function fmtDate(t){try{return new Date(t).toLocaleDateString(undefined,{day:'numeric',month:'short'})}catch(e){return ''}}
function itemRow(id,emo,text,due,custom){var st=S.check[id]||{},on=!!st.done;
 return '<label class="ci'+(on?' isdone':'')+'"><input type="checkbox" data-chk="'+id+'"'+(on?' checked':'')+' aria-label="done"><div class="tx">'+emo+' <b>'+text+'</b>'+
  (due?'<div class="due">⏰ '+esc(due)+'</div>':'')+(on?'<div class="meta">✓ '+esc(nm(st.by))+(st.at?' · '+fmtDate(st.at):'')+'</div>':'')+'</div>'+
  (custom?'<button class="del" data-delc="'+id+'" aria-label="remove">✕</button>':'')+TICK+'</label>'}
var chkOpen='';                                       // the one group that is open; every start begins with all of them closed
function renderChecklist(){
 var all=[];CHK.forEach(function(g){g.items.forEach(function(it){all.push(it[0])})});Object.keys(S.custom).forEach(function(k){all.push(k)});
 var done=all.filter(function(k){return S.check[k]&&S.check[k].done});
 var byA=done.filter(function(k){return S.check[k].by==='a'}).length,byB=done.length-byA;
 document.getElementById('chkcount').textContent='✅ '+done.length+' of '+all.length+' sorted';
 document.getElementById('chkbar').style.width=(all.length?done.length/all.length*100:0)+'%';
 document.getElementById('chkscore').innerHTML='<span>'+PET.a+' '+esc(nm('a'))+' · '+byA+'</span><span>'+PET.b+' '+esc(nm('b'))+' · '+byB+'</span>';
 var cust=Object.keys(S.custom).map(function(k){return [k,S.custom[k]]}).sort(function(x,y){return (x[1].created||0)-(y[1].created||0)});
 document.getElementById('chklist').innerHTML=CHK.map(function(g){
  var rows=g.items.map(function(it){return itemRow(it[0],it[1],txt(it[2]),it[3],false)}).join('');
  rows+=cust.filter(function(c){return inCat(c[1].cat,g)}).map(function(c){return itemRow(c[0],'⭐',esc(c[1].text),'',true)}).join('');
  var n=g.items.length+cust.filter(function(c){return inCat(c[1].cat,g)}).length;
  var d=g.items.filter(function(it){return S.check[it[0]]&&S.check[it[0]].done}).length+cust.filter(function(c){return inCat(c[1].cat,g)&&S.check[c[0]]&&S.check[c[0]].done}).length;
  var sp=g.c.indexOf(' '),op=chkOpen===g.k,full=n>0&&d===n;
  return '<div class="cg'+(op?' open':'')+(full?' full':'')+'" data-g="'+g.k+'"><button class="cg-h" aria-expanded="'+op+'" aria-controls="cg-'+g.k+'"><span class="cg-e" aria-hidden="true">'+g.c.slice(0,sp)+'</span>'+
   '<span class="cg-t"><b>'+g.c.slice(sp+1)+'</b><small>'+(full?'All done 🎉':d+' of '+n+' done')+'</small><span class="cg-p" aria-hidden="true"><i style="width:'+(n?d/n*100:0)+'%"></i></span></span>'+
   '<span class="cg-v" aria-hidden="true"></span>'+TICK+'</button><div class="cg-b" id="cg-'+g.k+'"'+(op?'':' hidden')+'>'+rows+'</div></div>'}).join('');
 var sel=document.getElementById('addcat');if(!sel.options.length)sel.innerHTML=CHK.map(function(g){return '<option value="'+g.k+'">'+g.c+'</option>'}).join('');}
// tap a group and its list opens, the other one closes; the group stays under the finger
function openGroup(k){chkOpen=k;document.querySelectorAll('.cg').forEach(function(g){var on=g.dataset.g===k;g.classList.toggle('open',on);g.firstChild.setAttribute('aria-expanded',on);g.lastChild.hidden=!on})}
document.getElementById('chklist').addEventListener('click',function(e){
 var h=e.target.closest('.cg-h');if(h){var g=h.parentNode.dataset.g,y=h.getBoundingClientRect().top;haptic();openGroup(chkOpen===g?'':g);window.scrollBy(0,h.getBoundingClientRect().top-y);return}
 var d=e.target.closest('[data-delc]');if(d){e.preventDefault();var id2=d.dataset.delc,keepC=S.custom[id2],keepK=S.check[id2];writeDoc('custom',id2,null);if(keepK)writeDoc('check',id2,null);
  toast('🗑️ Removed',function(){if(keepC)writeDoc('custom',id2,keepC);if(keepK)writeDoc('check',id2,keepK)})}});
document.getElementById('addbtn').addEventListener('click',function(){var i=document.getElementById('addtext'),v=i.value.trim().slice(0,80);if(!v)return;
 var id='c-'+Date.now().toString(36)+Math.random().toString(36).slice(2,6);chkOpen=document.getElementById('addcat').value;writeDoc('custom',id,{text:v,cat:document.getElementById('addcat').value,by:me,created:Date.now()});i.value='';toast(me==='b'?'🌸 Added!':'➕ Added')});
document.getElementById('addtext').addEventListener('keydown',function(e){if(e.key==='Enter')document.getElementById('addbtn').click()});

// haptic tap. Android really vibrates. An iPhone only gives its one light system tick (a web app cannot make it stronger), and since iOS 26.5
// only when a finger itself flips a switch, no longer when code does. So TICK, a clear label, lies over a button or a row and hands the finger's own tap to a hidden switch.
var hapEl=null,ticked=0;
document.addEventListener('click',function(e){if(e.isTrusted&&e.target.closest('.tick'))ticked=Date.now()},true);
function haptic(){try{if(navigator.vibrate&&navigator.vibrate(18))return;
 if(Date.now()-ticked<400)return;                    // the finger did it already: never two
 if(!hapEl){hapEl=document.createElement('label');hapEl.setAttribute('aria-hidden','true');hapEl.style.cssText='position:fixed;left:-9999px;top:0;width:1px;height:1px;overflow:hidden';
  var i=document.createElement('input');i.type='checkbox';i.setAttribute('switch','');i.tabIndex=-1;hapEl.appendChild(i);document.body.appendChild(hapEl)}
 hapEl.click()}catch(e){}}
// shared change handler for all tick boxes. A tap on a row lands on TICK: its real box follows a moment later, because the list is drawn anew and an iPhone needs the switch to stay until it has ticked
document.addEventListener('change',function(e){var i=e.target,w=i.closest('.tick');if(w){var x=w.parentNode.querySelector('[data-chk],[data-tick]');if(x)setTimeout(function(){x.click()},0);return}
 if(i.dataset.tick||i.dataset.chk)haptic();
 if(i.dataset.tick){var k=i.dataset.tick;writeDoc('ticks',k,i.checked?{done:true,by:me,at:Date.now()}:{done:false,by:me,at:Date.now()});if(i.checked)toast(me==='b'?'🐬 Yay!':'🤙 Nice');}
 else if(i.dataset.chk){var id=i.dataset.chk,st=Object.assign({},S.check[id]||{});st.done=i.checked;st.by=me;st.at=Date.now();writeDoc('check',id,st);if(i.checked)toast(me==='b'?'🌸 Sorted!':'✅ Sorted')}});

// ---------- info ----------
var pFilter='flights';
var PREP=[['flights','✈️ Flights'],['stay','🏨 Hotels'],['budget','💰 Dinero'],['tips','🤙 Tips']];
function renderPrep(){document.getElementById('prepfilter').innerHTML=PREP.map(function(p){return '<button data-p="'+p[0]+'" class="'+(p[0]===pFilter?'on':'')+'">'+p[1]+'</button>'}).join('');
 document.querySelectorAll('.pp').forEach(function(el){el.style.display=el.id==='prep-'+pFilter?'block':'none'})}
document.getElementById('prepfilter').addEventListener('click',function(e){var b=e.target.closest('button');if(!b)return;pFilter=b.dataset.p;renderPrep()});
document.getElementById('hotels').innerHTML=HOTELS.map(function(a){
 return '<div class="card"><b>'+a.area+'</b><div class="legend">'+a.note+'</div></div><div class="grid2">'+a.list.map(function(h){
  return '<div class="card hotel'+(h.pick?' pick':'')+'"><div class="tier">'+h.tier+'</div><div class="n">'+h.n+'</div><div class="legend">'+h.p+'</div>'+chips([HOTELGO[h.n]])+btns({q:h.q,link:['Booking.com',BK(h.bk)]})+'</div>'}).join('')+'</div>'}).join('');

document.querySelectorAll('[data-fly]').forEach(function(e){e.innerHTML=chips(FLYGO[e.dataset.fly])});

// ---------- tabs + hash ----------
var VIEWS=['plan','map','food','acts','check','info'],WTABS=['plan','food','acts','check','info'];      // WTABS: the five tabs they can rename, in the order of the synced words
var TABN={plan:'Plan',map:'Map',food:'Food',acts:'Adventure',check:'Checklist',info:'Info'};
function tabName(v){return S.words.tabs[WTABS.indexOf(v)]||TABN[v]}

// ---------- our words (private, synced) ----------
var WHEAD={tabs:'# tabs, in order: plan, food, do, checklist, info',a:'# his lines (header on his phone)',b:'# her lines (header on her phone)',cd:'# countdown (each line follows "X days till we")'};
function wordsText(){var w=S.words;return [WHEAD.tabs].concat(WTABS.map(tabName),['',WHEAD.a],w.a,['',WHEAD.b],w.b,['',WHEAD.cd],w.cd).join('\n')}
function parseWords(txt){var o={tabs:[],a:[],b:[],cd:[]},sec=null;
 String(txt).split(/\r?\n/).forEach(function(l){l=l.trim();if(!l)return;
  if(l.charAt(0)==='#'){var h=l.toLowerCase();sec=/tab/.test(h)?'tabs':/count/.test(h)?'cd':/\bher\b/.test(h)?'b':/\bhis\b/.test(h)?'a':null;return}
  if(sec==='cd')l=l.replace(/^(\d+|x)?\s*days?\s+till\s+we\s+/i,'');
  if(sec&&l)o[sec].push(l)});
 return o}
function writeWords(w){S.words=cleanWords(Object.assign({},w,{t:Date.now()}));DATA.words=S.words;dataSave();repick();renderAll();if(window.Sync)Sync.changed()}
document.getElementById('wordscard').addEventListener('toggle',function(){if(this.open)document.getElementById('wordsin').value=wordsText()});
document.getElementById('wordssave').addEventListener('click',function(){var before=S.words;writeWords(parseWords(document.getElementById('wordsin').value));
 document.getElementById('wordsin').value=wordsText();toast('✍️ Words saved',function(){writeWords(before);document.getElementById('wordsin').value=wordsText()})});
// #plan is the day plan, #map the map; day = open that day there
function show(v,day){if(v==='list'||VIEWS.indexOf(v)<0)v='plan';document.body.classList.toggle('onmap',v==='map');VIEWS.forEach(function(x){document.getElementById('v-'+x).classList.toggle('on',x===v)});
 document.querySelectorAll('.tab').forEach(function(t){var on=t.dataset.v===v;t.classList.toggle('on',on);t.setAttribute('aria-selected',on)});if(v==='plan')renderDay();
 if(location.hash!=='#'+v){try{history.replaceState(null,'','#'+v)}catch(e){location.hash=v}}window.scrollTo(0,0);if(Home)Home.on(v==='map'&&!Intro.open(),day)}
document.getElementById('dayview').addEventListener('click',function(e){if(e.target.closest('#tomap')){haptic();show('map',cur)}});
document.querySelectorAll('.tab').forEach(function(t){t.addEventListener('click',function(){show(t.dataset.v)})});
window.addEventListener('hashchange',function(){show(location.hash.slice(1))});

function renderAll(){renderHeader();renderDay();renderFood();renderActs();renderChecklist();renderPrep();if(Home)Home.refresh()}
var bareOpen=!location.hash||navigator.standalone===true;                             // show() writes the tab into the hash, so note this first (the intro needs it)
renderAll();setSync();show(location.hash.slice(1)||'plan');

