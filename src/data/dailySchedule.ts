// Explicit 31-day schedule from November 26, 2026 through December 26, 2026.
// Dates may use day-specific snapshots when a voyage is revised.
export const DAILY_SCHEDULE: Record<string, string[]> = {
  "2026-11-26": ["q-arc-zou","arcs","q-luffy-forms","q-revolutionary","q-d-clan","q-animal-fruit","doctors"],
  "2026-11-27": ["q-arc-alabasta","locations","techniques","minks","q-glasses-goggles","q-warlords-former-current","q-emperor-crews"],
  "2026-11-28": ["q28-enies-lobby","q28-east-blue-loc","q28-gorosei","q28-vegapunk-satellites","q28-bounty-under-250m","q28-armament","q28-kuma-destinations"],
  "2026-11-29": ["q-arc-drum-island","q-one-piece-movies","q-ancient-weapons","q-cross-guild","q-marine-family","q-substance-fruits","donquixote-family"],
  "2026-11-30": ["q-arc-wci","q-dressrosa-locations","q-seastone-item","q-blackbeard-pirates","q-admirals","q-paramecia-user","q-tattoos"],
  "2026-12-01": ["q-alabasta-combatants","q-destroyed-loc","q-haki-rokushiki-list","q-cp","q-bounty-500m","q-died","q-pirate-captains"],
  "2026-12-02": ["q-arc-elbaph","q-alabasta-saga-loc","q-sanji-moves","q-fought-commander","q-scarred","q-void-century-alive","q-sibling"],
  "2026-12-03": ["q-arc-thriller-bark","q-visited-islands","q-supreme-blades","q-ancient-zoan-fruit","q-no-bounty","q-fire","q-germa-66"],
  "2026-12-04": ["daily-dec04-marineford","daily-dec04-cover-filler","daily-dec04-strawhat-vehicles","daily-dec04-marines","daily-dec04-mary-geoise-residents","daily-dec04-nonhuman-fruit","daily-dec04-weapons"],
  "2026-12-05": ["daily-dec05-straw-hat-wearers","daily-dec05-under-three-feet","daily-dec05-fruit-succession","daily-dec05-east-blue-victories","daily-dec05-named-captain-crews","daily-dec05-bonney-age","daily-dec05-marine-pirate"],
  "2026-12-06": ["daily-dec06-01","daily-dec06-02","daily-dec06-03","daily-dec06-04","daily-dec06-05","daily-dec06-06","daily-dec06-07"],
  "2026-12-07": ["daily-dec07-01","daily-dec07-02","daily-dec07-03","daily-dec07-04","daily-dec07-05","daily-dec07-06","daily-dec07-07"],
  "2026-12-08": ["daily-dec08-01","daily-dec08-02","daily-dec08-03","daily-dec08-04","daily-dec08-05","daily-dec08-06","daily-dec08-07"],
  "2026-12-09": ["daily-dec09-01","daily-dec09-02","daily-dec09-03","daily-dec09-04","daily-dec09-05","daily-dec09-06","daily-dec09-07"],
  "2026-12-10": ["daily-dec10-01","daily-dec10-02","daily-dec10-03","daily-dec10-04","daily-dec10-05","daily-dec10-06","daily-dec10-07"],
  "2026-12-11": ["daily-dec11-01","daily-dec11-02","daily-dec11-03","daily-dec11-04","daily-dec11-05","daily-dec11-06","daily-dec11-07"],
  "2026-12-12": ["daily-dec12-01","daily-dec12-02","daily-dec12-03","daily-dec12-04","daily-dec12-05","daily-dec12-06","daily-dec12-07"],
  "2026-12-13": ["daily-dec13-01","daily-dec13-02","daily-dec13-03","daily-dec13-04","daily-dec13-05","daily-dec13-06","daily-dec13-07"],
  "2026-12-14": ["daily-dec14-01","daily-dec14-02","daily-dec14-03","daily-dec14-04","daily-dec14-05","daily-dec14-06","daily-dec14-07"],
  "2026-12-15": ["daily-dec15-01","daily-dec15-02","daily-dec15-03","daily-dec15-04","daily-dec15-05","daily-dec15-06","daily-dec15-07"],
  "2026-12-16": ["q-been-wano","daily-dec16-02","q-luffy-moves","daily-dec16-04","daily-dec16-05","q-fly","q-emperors"],
  "2026-12-17": ["daily-dec17-01","daily-dec17-02","daily-dec17-03","daily-dec17-04","daily-dec17-05","daily-dec17-06","daily-dec17-07"],
  "2026-12-18": ["q-oro-jackson","q-fishman-island-locations","q-non-sword-weapon","q-skypiea-shandia","q-galley-franky","q-awakened","q-betrayed"],
  "2026-12-19": ["daily-dec19-01","daily-dec19-02","daily-dec19-03","daily-dec19-04","daily-dec19-06","daily-dec19-05","daily-dec19-07"],
  "2026-12-20": ["q-god-valley","q-skypiea-locations","q-wano-swords","q-vice-admirals","q-masked","q-body","q-first-mates"],
  "2026-12-21": ["daily-dec21-01","daily-dec21-02","daily-dec21-03","daily-dec21-04","daily-dec21-05","daily-dec21-06","daily-dec21-07"],
  "2026-12-22": ["daily-dec22-01","daily-dec22-02","daily-dec22-03","daily-dec22-04","daily-dec22-05","daily-dec22-06","daily-dec22-07"],
  "2026-12-23": ["daily-dec23-01","daily-dec23-02","daily-dec23-03","daily-dec23-04","daily-dec23-05","daily-dec23-06","daily-dec23-07"],
  "2026-12-24": ["daily-dec24-01","daily-dec24-02","daily-dec24-03","daily-dec24-04","daily-dec24-05","daily-dec24-06","daily-dec24-07"],
  "2026-12-25": ["daily-dec25-01","daily-dec25-02","daily-dec25-03","daily-dec25-04","daily-dec25-05","daily-dec25-06","daily-dec25-07"],
  "2026-12-26": ["daily-dec26-01","daily-dec26-02","daily-dec26-03","daily-dec26-04","daily-dec26-05","daily-dec26-06","daily-dec26-07"],
};

// Preserve the original exclusions so these replacements do not change unscheduled days.
export const DAILY_REPLACEMENT_EXCLUSIONS: Record<string, string[]> = {
  "2026-12-22": ["q-arc-jaya","q-new-world","q-emperor-moves","charlotte-family","q-fought-wg","q-met-celestial","q-pre-post-skip"],
  "2026-12-23": ["q-arc-water7","q-totto-land-locations","q-zoro-moves","q-bounty-hunters","q-has-bounty","q-void-century","q-roger-pirates"],
  "2026-12-24": ["q-been-skypiea","q-wano-locations","q-staff","beast-pirates","q-fought-luffy","q-facial-hair","q-baratie-arlong-characters"],
  "2026-12-25": ["q-arc-dressrosa","q-sagas-of-op","q-den-den","q-sword-members","q-commanders","q-flashback-only","q-straw-hat-mentor"],
  "2026-12-26": ["q-arc-egghead","q-thousand-sunny-parts","q-named-attack","q-heart-kid-pirates","q-cover-story","q-non-human","q-mysterious-four"],
};
