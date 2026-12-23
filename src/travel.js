// ---------- travel times ----------
// The three places every time starts from. When a hotel is booked, change the name here,
// then check the minutes in the block with the same key (cebu / elnido / siargao) below: they belong to that spot.
var BASE={
 cebu:'Mactan beach',        // hotel not booked yet
 elnido:'Laya',              // Laya El Nido, Corong Corong
 siargao:'General Luna'      // town centre; hotel not booked yet
};
// Every number was looked up in Dec 2026: published times first; "map" = road distance on OpenStreetMap x 1.4, because
// that is how much longer the published times on these islands are. Rounded to 5 min. No reliable time = left out (NOTIME).
function go(i,m,b){return i+' ~'+m+' min from '+BASE[b]}

// chips on the food cards, from the base of that area
var FOODGO={
 "Rico's Lechon (Mactan Promenade)":go('🚗','15–20','cebu'),  // map, 7–10 km
 'Kusina ni Maya':go('🛺','15','elnido'),                     // next to the airport; map, 8 km
 'Trattoria Altrove':go('🛺','10','elnido'),                  // Corong Corong to town: published 5–15
 'Happiness Beach Bar':go('🛺','10','elnido'),
 'Big Bad Thai':go('🛺','10','elnido'),
 'Bella Vita':go('🚶','10–15','elnido'),                      // map, on foot
 'Republica Sunset Bar':go('🚶','5–10','elnido'),             // map, on foot
 'Kermit':go('🛵','5','siargao'),
 'Shaka':go('🛵','10','siargao'),
 "Miguel's Taqueria":go('🛵','5','siargao'),
 'La Carinderia':go('🛵','5','siargao'),
 'Bravo':go('🛵','5','siargao'),
 'CEV (Ceviche & Kinilaw)':go('🛵','10','siargao'),
 'Harana':go('🛵','10','siargao'),
 'Warung':go('🛵','5','siargao'),
 'NĀGA':go('🛵','5','siargao'),
 'Halika':go('🚶','5','siargao')
};
// chips on the activity cards (by id); boat tours and the falls have two parts
var ACTGO={
 tourA:['🚐 ~5 min '+BASE.elnido+' → boat','🚤 ~20–30 min to first stop'],
 tourC:['🚐 ~5 min '+BASE.elnido+' → boat','🚤 ~45 min to first stop'],
 zip:[go('🛺','5–10','elnido')],
 atv:['🛵 ~25–30 min '+BASE.elnido+' → falls'],
 falls:[go('🛵','25–30','elnido'),'🥾 ~30–45 min jungle walk each way'],
 nacpan:[go('🛵','50','elnido')],
 cloud9:[go('🛵','10','siargao')],
 surf1:[go('🛵','10','siargao')],
 coco:[go('🛵','25','siargao')],
 swing:[go('🛵','25','siargao')],
 hop:['⚓ Boat leaves from '+BASE.siargao,'🚤 ~10–15 min to Guyam'],
 sugba:['🚐 ~45–60 min '+BASE.siargao+' → boat','🚤 ~20–30 min to the lagoon'],
 pools:[go('🛵','45–60','siargao')],
 surf2:[go('🛵','10','siargao')],
 massage:['📍 In '+BASE.siargao]
};
// chips on the hotel cards, from the nearest airport
var AIR=' from the airport';
var HOTELGO={
 'Costabella Tropical Beach Hotel':'🚗 ~20–30 min'+AIR,
 'Be Resorts Mactan':'🚗 ~15–20 min'+AIR,
 'Mövenpick Hotel Mactan Island':'🚗 ~15–20 min'+AIR,
 'Shangri-La Mactan':'🚗 ~15–20 min'+AIR,
 'Plantation Bay Resort':'🚗 ~20–30 min'+AIR,
 'Crimson Resort & Spa Mactan':'🚗 ~15–20 min'+AIR,
 'Laya El Nido':'🛺 ~15–20 min'+AIR,
 'Corong Beach Resort':'🛺 ~20 min'+AIR,
 'Last Frontier Beach Resort':'🛺 ~15–20 min'+AIR,
 'Buko Beach Resort':'🛺 ~20 min'+AIR,
 'Frangipani El Nido':'🛺 ~20 min'+AIR,
 'Mua Tala Hotel':'🛺 ~20–25 min'+AIR,
 'ANGKLA Beach Club (Nacpan)':'🚐 ~30–45 min'+AIR,
 'Lagen Island · Cauayan · Pangulasian':'🚤 ~50 min to Lagen'+AIR,
 'Siesta Siargao':'🚐 ~45 min'+AIR,
 'The Ohm Siargao Resort':'🚐 ~45 min'+AIR,
 'Araw Boutique':'🚐 ~40 min'+AIR,
 'Kalinaw Resort (near Cloud 9)':'🚐 ~45 min'+AIR
};
// the small line above each stop of a day, in the order of DAYS in app.js ('' = no reliable time)
var DAYGO=[
 ['✈️ ~8 h 45 from Dubai','🚗 ~15–20 min from your Mactan hotel'],
 ['📍 Starts at your Mactan hotel','','✈️ ~1 h 45 flight','🛺 ~15–20 min from El Nido airport',go('🛺','15','elnido')],
 ['📍 Starts at '+BASE.elnido,'🚐 ~5 min to boat · 🚤 ~20–30 min to first stop',go('🛺','10','elnido')],
 ['🚐 ~5 min to boat · 🚤 ~45 min to first stop','🛺 ~10 min from Corong Corong beach','🛺 ~15 min from Las Cabanas'],
 ['📍 Starts at '+BASE.elnido,'🛵 ~25–30 min · 🥾 ~30–45 min walk each way','🛵 ~25–30 min from the falls car park','🛵 ~30–35 min from Bucana','🛵 ~50 min from Nacpan'],
 ['🛺 ~15–20 min to airport · ✈️ ~1 h 45 + ~1 h','🚐 ~45–60 min to '+BASE.siargao+' · 🛺 ~10 min','🛺 ~10 min from Cloud 9'],
 [go('🛵','10','siargao'),'🚶 ~5 min from Cloud 9',go('🛵','25','siargao'),'🛵 ~5 min from the viewpoint','🛵 ~25 min from Maasin River'],
 ['⚓ From '+BASE.siargao+' · 🚤 ~10–15 min to Guyam',go('🛵','5','siargao')],
 ['🚐 ~45–60 min to boat · 🚤 ~20–30 min','🚤 ~20–30 min back · 🚐 ~45 min','🚐 ~45–60 min from the rock pools'],
 [go('🛵','10','siargao'),'📍 In '+BASE.siargao,go('🛵','10','siargao')],
 ['🚐 ~45–60 min to airport · ✈️ ~1 h','🚶 ~10–15 min T1 → T2 · ✈️ ~12 h, stops in Clark']
];
// flight times (time in the air and on the ground in between, not clock times: Dubai is 4 hours behind)
var FLYGO={
 ek:['✈️ Out ~8 h 45 nonstop','✈️ Back ~12 h, stops in Clark'],
 cebpac:['✈️ Dubai → Manila ~9–9.5 h','✈️ Manila → Dubai ~9–10 h','✈️ Manila ⇄ Cebu ~1 h 35 each way'],
 thu:['✈️ ~1 h 45'],mon:['✈️ ~1 h 45','✈️ ~1 h'],sat:['✈️ ~1 h']
};
// looked for, but no reliable time found: the tests allow only these to have none
var NOTIME={acts:['gun'],stops:['Outdoor live-fire range by the beach']};
function leg(t){return t?'<div class="hopline">'+t+'</div>':''}
