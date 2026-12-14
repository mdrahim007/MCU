/* MCU Story Tracker: title data.
 *
 * Edit this file to add or update titles, then run `node scripts/check-data.js`.
 * Titles are listed in release order, grouped by phase.
 *
 * Fields
 *   id        Stable key used in saved progress. Never rename an existing id.
 *   title     Display title.
 *   phase     Key of an entry in MCU.phases.
 *   year      Release year (a range string for optional background titles).
 *   released  First release date (yyyy-mm-dd). A future date shows the title as "Coming soon".
 *   kind      "movie", "series" or "special".
 *   tier      "essential", "standard" or "optional" (optional titles sit outside the main list).
 *   buildsOn  Titles this one depends on. It stays locked until they are watched or skipped.
 *   helpful   Titles that help but are not required.
 *   rating    IMDb user rating, one decimal, or null.
 *   runtime   Minutes (series: approximate total) or null when unknown.
 *   episodes  Series only: episode titles in order.
 *   timeline  Position in Marvel's in-universe timeline (lower is earlier).
 *   aliases   Extra search terms.
 *   recap     Spoiler recap. For unreleased titles: what has been announced.
 */
window.MCU = {
  reviewed: "2026-12-15",
  phases: [
    { key: "p1", num: "01", name: "Phase 1", title: "Origins" },
    { key: "p2", num: "02", name: "Phase 2", title: "Growing the universe" },
    { key: "p3", num: "03", name: "Phase 3", title: "Civil War to Endgame" },
    { key: "p4", num: "04", name: "Phase 4", title: "New heroes, new worlds" },
    { key: "p5", num: "05", name: "Phase 5", title: "The multiverse expands" },
    { key: "p6", num: "06", name: "Phase 6", title: "Road to Doomsday" },
    { key: "bg", num: "EX", name: "Optional background", title: "Extra background", optional: true },
  ],
  titles: [
    /* ---------- Phase 1 ---------- */
    { id: "im1", title: "Iron Man", phase: "p1", year: 2008, released: "2008-05-02", kind: "movie", tier: "essential", buildsOn: [], rating: 7.9, runtime: 126, timeline: 30, aliases: ["Iron Man 1", "Tony Stark"],
      recap: "Billionaire Tony Stark is captured, builds the first Iron Man suit to escape, and turns from arms dealer to hero. He ends by announcing he is Iron Man. Introduces S.H.I.E.L.D. and the Avengers Initiative." },
    { id: "hulk", title: "The Incredible Hulk", phase: "p1", year: 2008, released: "2008-06-13", kind: "movie", tier: "standard", buildsOn: [], rating: 6.6, runtime: 112, timeline: 50, aliases: ["Hulk", "Bruce Banner"],
      recap: "Bruce Banner hides from the military after a gamma experiment turns him into the Hulk. General Ross hunts him, and Emil Blonsky becomes the Abomination. Ross returns in later projects." },
    { id: "im2", title: "Iron Man 2", phase: "p1", year: 2010, released: "2010-05-07", kind: "movie", tier: "standard", buildsOn: ["im1"], rating: 6.9, runtime: 124, timeline: 40, aliases: ["War Machine"],
      recap: "Tony’s arc reactor is poisoning him while the government demands his tech. He reconciles with Nick Fury, who brings in Natasha Romanoff (Black Widow). Rhodey becomes War Machine." },
    { id: "thor", title: "Thor", phase: "p1", year: 2011, released: "2011-05-06", kind: "movie", tier: "standard", buildsOn: [], rating: 7.0, runtime: 115, timeline: 60, aliases: ["Thor 1", "Loki", "Asgard"],
      recap: "Arrogant Thor is banished to Earth, learns humility and earns back Mjölnir. His adopted brother Loki betrays him and seems to fall to his death. Introduces Asgard and the Bifrost." },
    { id: "cap1", title: "Captain America: The First Avenger", phase: "p1", year: 2011, released: "2011-07-22", kind: "movie", tier: "essential", buildsOn: [], rating: 6.9, runtime: 124, timeline: 10, aliases: ["Captain America 1", "Cap 1", "First Avenger", "Steve Rogers"],
      recap: "Frail Steve Rogers becomes Captain America in WWII and defeats Hydra’s Red Skull. He crashes a plane into the Arctic and wakes up decades later. The Tesseract (Space Stone) is lost. Peggy Carter and Bucky matter later." },
    { id: "av1", title: "The Avengers", phase: "p1", year: 2012, released: "2012-05-04", kind: "movie", tier: "essential", buildsOn: ["im1", "im2", "thor", "cap1", "hulk"], rating: 8.0, runtime: 143, timeline: 70, aliases: ["Avengers 1", "Avengers Assemble"],
      recap: "Loki steals the Tesseract and invades New York with the Chitauri. Iron Man, Cap, Thor, Hulk, Black Widow and Hawkeye unite as the Avengers and stop him. Thanos is teased in the credits." },

    /* ---------- Phase 2 ---------- */
    { id: "im3", title: "Iron Man 3", phase: "p2", year: 2013, released: "2013-05-03", kind: "movie", tier: "standard", buildsOn: ["av1"], rating: 7.1, runtime: 130, timeline: 80, aliases: ["Mandarin", "Trevor Slattery"],
      recap: "Tony struggles with anxiety after New York while the Mandarin terrorizes the world. He defeats the threat and destroys his suits. Mostly standalone." },
    { id: "tdw", title: "Thor: The Dark World", phase: "p2", year: 2013, released: "2013-11-08", kind: "movie", tier: "standard", buildsOn: ["thor", "av1"], rating: 6.8, runtime: 112, timeline: 90, aliases: ["Thor 2"],
      recap: "Thor stops the Dark Elves, who want the Aether (the Reality Stone). Loki appears to die, then secretly takes Odin’s throne. The Aether is left with the Collector." },
    { id: "tws", title: "Captain America: The Winter Soldier", phase: "p2", year: 2014, released: "2014-04-04", kind: "movie", tier: "essential", buildsOn: ["cap1", "av1"], rating: 7.7, runtime: 136, timeline: 100, aliases: ["Captain America 2", "Cap 2", "Winter Soldier", "Bucky", "Falcon"],
      recap: "Cap and Black Widow discover Hydra has infiltrated S.H.I.E.L.D. and destroy it. Bucky returns as the brainwashed Winter Soldier. Introduces Sam Wilson (Falcon)." },
    { id: "gotg1", title: "Guardians of the Galaxy", phase: "p2", year: 2014, released: "2014-08-01", kind: "movie", tier: "essential", buildsOn: [], rating: 8.0, runtime: 121, timeline: 110, aliases: ["GotG", "Guardians 1", "Star-Lord", "Rocket", "Groot"],
      recap: "Peter Quill and a misfit crew (Gamora, Drax, Rocket, Groot) stop Ronan from using the Power Stone. Thanos is revealed as the power behind the plot, and the Infinity Stones become the central threat." },
    { id: "aou", title: "Avengers: Age of Ultron", phase: "p2", year: 2015, released: "2015-05-01", kind: "movie", tier: "essential", buildsOn: ["av1", "tws"], rating: 7.3, runtime: 141, timeline: 130, aliases: ["Avengers 2", "AoU", "Ultron", "Vision", "Wanda"],
      recap: "Tony’s Ultron program turns on humanity. The Avengers defeat it with help from the newly born Vision. Introduces Wanda and Pietro Maximoff and the Mind Stone." },
    { id: "antman", title: "Ant-Man", phase: "p2", year: 2015, released: "2015-07-17", kind: "movie", tier: "standard", buildsOn: [], rating: 7.2, runtime: 117, timeline: 140, aliases: ["Ant-Man 1", "Scott Lang"],
      recap: "Thief Scott Lang becomes Ant-Man under Hank Pym and stops a rival from selling shrinking tech. Introduces the Quantum Realm, which is crucial in Endgame." },

    /* ---------- Phase 3 ---------- */
    { id: "cw", title: "Captain America: Civil War", phase: "p3", year: 2016, released: "2016-05-06", kind: "movie", tier: "essential", buildsOn: ["aou", "tws", "antman"], rating: 7.8, runtime: 147, timeline: 150, aliases: ["Captain America 3", "Cap 3", "Civil War"],
      recap: "The Sokovia Accords split the Avengers into Team Iron Man and Team Cap. Bucky is framed, and Zemo’s plan ends with Tony and Steve fighting. Introduces Black Panther and Spider-Man. The team is broken." },
    { id: "ds1", title: "Doctor Strange", phase: "p3", year: 2016, released: "2016-11-04", kind: "movie", tier: "essential", buildsOn: [], rating: 7.5, runtime: 115, timeline: 190, aliases: ["Doctor Strange 1", "Dr Strange"],
      recap: "Surgeon Stephen Strange loses use of his hands, learns the mystic arts and becomes a sorcerer. He guards the Time Stone and defeats Dormammu. Introduces magic and the multiverse." },
    { id: "gotg2", title: "Guardians of the Galaxy Vol. 2", phase: "p3", year: 2017, released: "2017-05-05", kind: "movie", tier: "standard", buildsOn: ["gotg1"], rating: 7.6, runtime: 136, timeline: 120, aliases: ["GotG 2", "Guardians 2"],
      recap: "Quill meets his father Ego, a Celestial who wants to remake the universe. The Guardians stop him, Yondu sacrifices himself, and Gamora and Nebula begin to reconcile." },
    { id: "smhc", title: "Spider-Man: Homecoming", phase: "p3", year: 2017, released: "2017-07-07", kind: "movie", tier: "essential", buildsOn: ["av1", "cw"], rating: 7.4, runtime: 133, timeline: 180, aliases: ["Spider-Man 1", "Spidey", "Homecoming", "Peter Parker"],
      recap: "Peter Parker, mentored by Tony, stops the Vulture, who builds weapons from salvaged alien tech. Peter chooses to stay a street-level hero." },
    { id: "rag", title: "Thor: Ragnarok", phase: "p3", year: 2017, released: "2017-11-03", kind: "movie", tier: "essential", buildsOn: ["tdw", "aou"], rating: 7.9, runtime: 130, timeline: 200, aliases: ["Thor 3", "Hela"],
      recap: "Thor escapes Sakaar with Hulk and Loki to stop Hela, who wants Asgard. Asgard is destroyed to defeat her, and the survivors flee on a ship. Thor loses his eye and hammer." },
    { id: "bp", title: "Black Panther", phase: "p3", year: 2018, released: "2018-02-16", kind: "movie", tier: "essential", buildsOn: ["cw"], rating: 7.3, runtime: 134, timeline: 170, aliases: ["Black Panther 1", "Wakanda", "T’Challa"],
      recap: "T’Challa becomes king of Wakanda and defeats Killmonger, who wants to use Wakandan tech to rule the world. Wakanda opens itself to the world." },
    { id: "iw", title: "Avengers: Infinity War", phase: "p3", year: 2018, released: "2018-04-27", kind: "movie", tier: "essential", buildsOn: ["aou", "cw", "ds1", "gotg1", "gotg2", "rag", "bp", "smhc"], rating: 8.4, runtime: 149, timeline: 220, aliases: ["Avengers 3", "IW", "Thanos"],
      recap: "Thanos hunts the Infinity Stones while the Avengers, Guardians and Wakanda fight him. He collects all six and snaps away half of all life." },
    { id: "antman2", title: "Ant-Man and the Wasp", phase: "p3", year: 2018, released: "2018-07-06", kind: "movie", tier: "standard", buildsOn: ["antman", "cw"], rating: 7.0, runtime: 118, timeline: 210, aliases: ["Ant-Man 2", "Wasp"],
      recap: "Scott, under house arrest, helps Hope and Hank reach the Quantum Realm to rescue Janet. At the end he is trapped there, setting up his return in Endgame." },
    { id: "cm", title: "Captain Marvel", phase: "p3", year: 2019, released: "2019-03-08", kind: "movie", tier: "essential", buildsOn: [], rating: 6.8, runtime: 124, timeline: 20, aliases: ["Captain Marvel 1", "Carol Danvers", "Skrulls"],
      recap: "Carol Danvers, a Kree pilot, finds her past, helps the Skrulls and becomes Captain Marvel. Introduces the pager Fury uses at the end of Infinity War." },
    { id: "endgame", title: "Avengers: Endgame", phase: "p3", year: 2019, released: "2019-04-26", kind: "movie", tier: "essential", buildsOn: ["iw", "antman2", "cm"], rating: 8.4, runtime: 181, timeline: 230, aliases: ["Avengers 4", "Endgame"],
      recap: "Five years after the snap, the Avengers use time travel to collect the stones and undo it. Tony sacrifices himself to stop Thanos, and Steve passes the shield to Sam. Closes the Infinity Saga." },
    { id: "smffh", title: "Spider-Man: Far From Home", phase: "p3", year: 2019, released: "2019-07-02", kind: "movie", tier: "essential", buildsOn: ["smhc", "endgame"], rating: 7.4, runtime: 129, timeline: 280, aliases: ["Spider-Man 2", "FFH", "Spidey", "Mysterio"],
      recap: "Peter faces Mysterio, an illusionist who exposes his identity at the end. Sets up No Way Home directly." },

    /* ---------- Phase 4 ---------- */
    { id: "wv", title: "WandaVision", phase: "p4", year: 2021, released: "2021-01-15", kind: "series", tier: "essential", buildsOn: ["aou", "endgame"], rating: 7.9, runtime: 315, timeline: 250, aliases: ["Wanda", "Vision", "Scarlet Witch", "Agatha"],
      episodes: ["Filmed Before a Live Studio Audience", "Don’t Touch That Dial", "Now in Color", "We Interrupt This Program", "On a Very Special Episode...", "All-New Halloween Spooktacular!", "Breaking the Fourth Wall", "Previously On", "The Series Finale"],
      recap: "Grieving Vision, Wanda unknowingly traps the town of Westview in a reality she creates, with Vision alive and two sons. Agatha reveals she is the Scarlet Witch, and Wanda gives up the fake world. She is left alone, reading the Darkhold to get her children back." },
    { id: "fatws", title: "The Falcon and the Winter Soldier", phase: "p4", year: 2021, released: "2021-03-19", kind: "series", tier: "standard", buildsOn: ["endgame", "tws"], rating: 7.1, runtime: 300, timeline: 270, aliases: ["TFATWS", "Falcon", "Bucky", "Sam Wilson"],
      episodes: ["New World Order", "The Star-Spangled Man", "Power Broker", "The Whole World Is Watching", "Truth", "One World, One People"],
      recap: "Sam and Bucky face the Flag Smashers and the new Captain America, John Walker. Sam accepts the shield. Introduces Sharon Carter as a power broker. Leads into Brave New World and Thunderbolts*." },
    { id: "loki1", title: "Loki, Season 1", phase: "p4", year: 2021, released: "2021-06-09", kind: "series", tier: "essential", buildsOn: ["av1", "tdw", "endgame"], rating: 8.2, runtime: 280, timeline: 240, aliases: ["Loki", "TVA", "Sylvie"],
      episodes: ["Glorious Purpose", "The Variant", "Lamentis", "The Nexus Event", "Journey Into Mystery", "For All Time. Always."],
      recap: "A variant Loki is captured by the TVA, which guards a single timeline. He and Sylvie reach He Who Remains, who is killed, and the timeline splits into a multiverse." },
    { id: "bw", title: "Black Widow", phase: "p4", year: 2021, released: "2021-07-09", kind: "movie", tier: "standard", buildsOn: ["cw"], rating: 6.7, runtime: 134, timeline: 160, aliases: ["Natasha", "Yelena"],
      recap: "Set after Civil War. Natasha confronts her Red Room past and rescues her ‘sister’ Yelena. Yelena returns in Hawkeye and Thunderbolts*." },
    { id: "shangchi", title: "Shang-Chi and the Legend of the Ten Rings", phase: "p4", year: 2021, released: "2021-09-03", kind: "movie", tier: "standard", buildsOn: [], rating: 7.4, runtime: 132, timeline: 260, aliases: ["Shang-Chi", "Ten Rings"],
      recap: "Shang-Chi faces his father Wenwu, leader of the Ten Rings, and a threat from another realm. He joins the wider MCU. Cameos from Wong and Abomination." },
    { id: "eternals", title: "Eternals", phase: "p4", year: 2021, released: "2021-11-05", kind: "movie", tier: "standard", buildsOn: ["endgame"], rating: 6.3, runtime: 156, timeline: 290, aliases: ["Celestials"],
      recap: "Immortal Eternals protect Earth from Deviants and discover the Celestials’ plan. They stop Tiamut’s Emergence. Introduces the Celestials." },
    { id: "hawkeye", title: "Hawkeye", phase: "p4", year: 2021, released: "2021-11-24", kind: "series", tier: "standard", buildsOn: ["endgame", "bw"], rating: 7.5, runtime: 270, timeline: 320, aliases: ["Clint Barton", "Kate Bishop", "Kingpin"],
      episodes: ["Never Meet Your Heroes", "Hide and Seek", "Echoes", "Partners, Am I Right?", "Ronin", "So This Is Christmas?"],
      recap: "Clint Barton’s Christmas is disrupted. He teams with Kate Bishop and faces Yelena and Kingpin’s crime ring. Introduces Kate Bishop and Maya Lopez (Echo)." },
    { id: "nwh", title: "Spider-Man: No Way Home", phase: "p4", year: 2021, released: "2021-12-17", kind: "movie", tier: "essential", buildsOn: ["smffh", "ds1"], helpful: ["spcl"], rating: 8.2, runtime: 148, timeline: 300, aliases: ["Spider-Man 3", "NWH", "Spidey"],
      recap: "Peter asks Strange to cast a spell hiding his identity, which breaks the multiverse. Villains from other worlds arrive, and two other Spider-Men help. Everyone forgets Peter, and he starts over alone." },
    { id: "moonknight", title: "Moon Knight", phase: "p4", year: 2022, released: "2022-03-30", kind: "series", tier: "standard", buildsOn: [], rating: 7.3, runtime: 290, timeline: 330, aliases: ["Marc Spector", "Steven Grant", "Khonshu"],
      episodes: ["The Goldfish Problem", "Summon the Suit", "The Friendly Type", "The Tomb", "Asylum", "Gods and Monsters"],
      recap: "London gift-shop worker Steven Grant learns he shares a body with Marc Spector, a mercenary serving the moon god Khonshu, and they race cult leader Arthur Harrow, who wants to free the goddess Ammit. After a trip through the Egyptian afterlife, they defeat Harrow, Layla becomes the Scarlet Scarab, and Marc and Steven walk away from Khonshu. A third identity, Jake Lockley, is still working for him." },
    { id: "mom", title: "Doctor Strange in the Multiverse of Madness", phase: "p4", year: 2022, released: "2022-05-06", kind: "movie", tier: "essential", buildsOn: ["wv", "ds1", "nwh"], rating: 6.9, runtime: 126, timeline: 310, aliases: ["Doctor Strange 2", "MoM", "America Chavez"],
      recap: "Strange protects America Chavez, who can travel the multiverse, from Wanda, corrupted by the Darkhold, who wants her sons back. Strange stops her, and Wanda sacrifices herself." },
    { id: "msm", title: "Ms. Marvel", phase: "p4", year: 2022, released: "2022-06-08", kind: "series", tier: "standard", buildsOn: ["cm"], rating: 6.3, runtime: 240, timeline: 370, aliases: ["Kamala Khan"],
      episodes: ["Generation Why", "Crushed", "Destined", "Seeing Red", "Time and Again", "No Normal"],
      recap: "Teen Kamala Khan, a Captain Marvel fan, gains powers from a bangle and learns her family’s history. Sets up her team-up with Carol and Monica in The Marvels." },
    { id: "lat", title: "Thor: Love and Thunder", phase: "p4", year: 2022, released: "2022-07-08", kind: "movie", tier: "standard", buildsOn: ["rag", "endgame"], rating: 6.1, runtime: 119, timeline: 380, aliases: ["Thor 4", "Gorr", "Mighty Thor", "Jane Foster"],
      recap: "Gorr the God Butcher sets out to kill every god, and Thor teams up with Valkyrie, Korg and Jane Foster, who wields a rebuilt Mjölnir as the Mighty Thor while dying of cancer. Jane convinces Gorr to use his wish to bring back his daughter Love instead of destroying the gods. Jane and Gorr die, Thor raises Love, and Zeus sends his son Hercules after Thor." },
    { id: "shehulk", title: "She-Hulk: Attorney at Law", phase: "p4", year: 2022, released: "2022-08-18", kind: "series", tier: "standard", buildsOn: ["endgame"], rating: 5.2, runtime: 270, timeline: 360, aliases: ["Jennifer Walters", "She Hulk", "Daredevil"],
      episodes: ["A Normal Amount of Rage", "Superhuman Law", "The People vs. Emil Blonsky", "Is This Not Real Magic?", "Mean, Green, and Straight Poured into These Jeans", "Just Jen", "The Retreat", "Ribbit and Rip It", "Whose Show Is This?"],
      recap: "Lawyer Jennifer Walters gets Hulk powers from Bruce Banner’s blood and runs a superhuman law division, taking on Emil Blonsky’s parole and meeting Matt Murdock (Daredevil). An online hate group steals her blood and leaks private footage of her. In the finale she breaks the fourth wall to rewrite her own ending, and Bruce returns with his son Skaar." },
    { id: "wbn", title: "Werewolf by Night", phase: "p4", year: 2022, released: "2022-10-07", kind: "special", tier: "standard", buildsOn: [], rating: 7.1, runtime: 53, timeline: 390, aliases: ["Elsa Bloodstone", "Man-Thing", "Jack Russell"],
      recap: "Monster hunters gather at the Bloodstone manor to compete for the powerful Bloodstone after their leader dies. Jack Russell, secretly a werewolf, came to free his friend Ted (Man-Thing) and teams up with Elsa Bloodstone. Ted destroys Verussa Bloodstone, and Elsa claims the manor and the stone." },
    { id: "wf", title: "Black Panther: Wakanda Forever", phase: "p4", year: 2022, released: "2022-11-11", kind: "movie", tier: "essential", buildsOn: ["bp", "endgame"], rating: 6.6, runtime: 161, timeline: 340, aliases: ["Black Panther 2", "Namor", "Shuri", "Riri Williams"],
      recap: "After T’Challa’s death, Wakanda clashes with Namor of the undersea kingdom Talokan over vibranium and over student Riri Williams, who built a vibranium detector. Queen Ramonda is killed, Shuri becomes the new Black Panther, and she spares Namor, forming an uneasy truce. Mid-credits, Nakia reveals that she and T’Challa had a son." },
    { id: "hs", title: "The Guardians of the Galaxy Holiday Special", phase: "p4", year: 2022, released: "2022-11-25", kind: "special", tier: "standard", buildsOn: ["gotg2", "endgame"], rating: 6.9, runtime: 42, timeline: 400, aliases: ["Holiday Special", "Christmas", "Kevin Bacon"],
      recap: "Based on Knowhere and joined by Cosmo the Spacedog, the Guardians try to cheer up a grieving Peter Quill. Mantis and Drax kidnap his hero Kevin Bacon as a Christmas present. Mantis reveals she is Quill’s half-sister, which carries into Vol. 3." },

    /* ---------- Phase 5 ---------- */
    { id: "quantum", title: "Ant-Man and the Wasp: Quantumania", phase: "p5", year: 2023, released: "2023-02-17", kind: "movie", tier: "standard", buildsOn: ["antman2", "endgame"], rating: 6.0, runtime: 124, timeline: 410, aliases: ["Ant-Man 3", "Kang", "Quantum Realm"],
      recap: "Scott, Hope, Cassie, Hank and Janet are pulled into the Quantum Realm, where the exiled conqueror Kang forces Scott to recover his power core. They push Kang into his own exploding core and escape home. The credits show a council of Kang variants and introduce Victor Timely, who appears in Loki season 2." },
    { id: "gotg3", title: "Guardians of the Galaxy Vol. 3", phase: "p5", year: 2023, released: "2023-05-05", kind: "movie", tier: "essential", buildsOn: ["gotg2", "endgame"], helpful: ["hs"], rating: 7.9, runtime: 150, timeline: 420, aliases: ["GotG 3", "Guardians 3", "High Evolutionary"],
      recap: "Rocket’s origin is revealed as the Guardians confront the High Evolutionary. Rocket survives, the team splits up, and Rocket leads a new crew." },
    { id: "si", title: "Secret Invasion", phase: "p5", year: 2023, released: "2023-06-21", kind: "series", tier: "standard", buildsOn: ["cm", "endgame"], rating: 5.8, runtime: 260, timeline: 430, aliases: ["Nick Fury", "Skrulls", "Talos"],
      episodes: ["Resurrection", "Promises", "Betrayed", "Beloved", "Harvest", "Home"],
      recap: "Nick Fury returns to Earth to stop Gravik, a radical Skrull who infiltrates governments to start a world war; Maria Hill and Talos are killed. Talos’s daughter G’iah takes the Harvest’s heroic powers and kills Gravik, and Fury unmasks the Skrull who had replaced Rhodey. With aliens declared enemies of Earth, Fury leaves for the space station S.A.B.E.R., leading into The Marvels." },
    { id: "loki2", title: "Loki, Season 2", phase: "p5", year: 2023, released: "2023-10-05", kind: "series", tier: "essential", buildsOn: ["loki1"], helpful: ["quantum"], rating: 8.2, runtime: 290, timeline: 450, aliases: ["Loki", "TVA"],
      episodes: ["Ouroboros", "Breaking Brad", "1893", "Heart of the TVA", "Science/Fiction", "Glorious Purpose"],
      recap: "Loki jumps through time to fix the TVA’s broken loom. He chooses to hold every timeline together, protecting the multiverse. Sets up future multiverse threats." },
    { id: "marvels", title: "The Marvels", phase: "p5", year: 2023, released: "2023-11-10", kind: "movie", tier: "standard", buildsOn: ["cm", "msm", "wv"], helpful: ["si"], rating: 5.5, runtime: 105, timeline: 440, aliases: ["Captain Marvel 2", "Monica Rambeau", "Kamala"],
      recap: "Carol, Monica and Kamala swap places when they use their powers and stop the Kree leader Dar-Benn. Kamala’s team forms. Monica ends up in another universe." },
    { id: "echo", title: "Echo", phase: "p5", year: 2024, released: "2024-01-09", kind: "series", tier: "standard", buildsOn: ["hawkeye"], rating: 5.9, runtime: 201, timeline: 350, aliases: ["Maya Lopez", "Kingpin"],
      episodes: ["Chafa", "Lowak", "Tuklo", "Taloa", "Maya"],
      recap: "On the run after Hawkeye, Maya Lopez returns to her Choctaw hometown in Oklahoma, reconnects with her family and awakens an ancestral power. When Wilson Fisk attacks, she shares that power with her family and makes him relive his childhood trauma, and he leaves. Fisk then sees the New York mayoral race on the news, setting up Daredevil: Born Again." },
    { id: "dp3", title: "Deadpool & Wolverine", phase: "p5", year: 2024, released: "2024-07-26", kind: "movie", tier: "essential", buildsOn: ["loki1"], helpful: ["xmen"], rating: 7.5, runtime: 128, timeline: 460, aliases: ["Deadpool 3", "Wolverine", "Logan"],
      recap: "Deadpool is recruited by the TVA to save his timeline and teams with a grumpy Wolverine. They stop Cassandra Nova in the Void. Brings Fox-era characters into the MCU." },
    { id: "agatha", title: "Agatha All Along", phase: "p5", year: 2024, released: "2024-09-18", kind: "series", tier: "standard", buildsOn: ["wv"], rating: 7.2, runtime: 356, timeline: 470, aliases: ["Agatha Harkness", "Billy Maximoff", "Witches’ Road"],
      episodes: ["Seekest Thou the Road", "Circle Sewn with Fate / Unlock Thy Hidden Gate", "Through Many Miles / Of Tricks and Trials", "If I Can’t Reach You / Let My Song Teach You", "Darkest Hour / Wake Thy Power", "Familiar by Thy Side", "Death’s Hand in Mine", "Follow Me My Friend / To Glory at the End", "Maiden Mother Crone"],
      recap: "A powerless Agatha Harkness gathers a coven with a mysterious Teen to walk the Witches’ Road while Rio Vidal hunts them. Teen is Billy Maximoff, Wanda’s son reborn in another boy’s body, and Rio turns out to be Death. Agatha gives her life to save Billy and returns as a ghost who joins him in searching for his twin brother, Tommy." },
    { id: "bnw", title: "Captain America: Brave New World", phase: "p5", year: 2025, released: "2025-02-14", kind: "movie", tier: "standard", buildsOn: ["fatws", "hulk"], helpful: ["eternals"], rating: 5.6, runtime: 118, timeline: 480, aliases: ["Captain America 4", "Cap 4", "Red Hulk", "Sam Wilson"],
      recap: "Sam Wilson, now Captain America, uncovers a plot by Samuel Sterns (the Leader) that pushes President Thaddeus Ross to transform into the Red Hulk. Sam talks Ross down, and Ross resigns and goes to the Raft prison. Sterns warns that other worlds are coming." },
    { id: "dba1", title: "Daredevil: Born Again, Season 1", phase: "p5", year: 2025, released: "2025-03-04", kind: "series", tier: "standard", buildsOn: ["hawkeye"], helpful: ["nfdd", "echo"], rating: 8.1, runtime: 450, timeline: 490, aliases: ["Daredevil", "DD", "Matt Murdock", "Kingpin"],
      episodes: ["Heaven’s Half Hour", "Optics", "The Hollow of His Hand", "Sic Semper Systema", "With Interest", "Excessive Force", "Art for Art’s Sake", "Isle of Joy", "Straight to Hell"],
      recap: "Matt Murdock returns as Daredevil while Wilson Fisk becomes mayor of New York. Fisk’s rule pushes the city toward chaos. Continues the Netflix Daredevil story." },
    { id: "tb", title: "Thunderbolts*", phase: "p5", year: 2025, released: "2025-05-02", kind: "movie", tier: "essential", buildsOn: ["bw", "fatws", "hawkeye"], rating: 7.1, runtime: 126, timeline: 500, aliases: ["Thunderbolts", "New Avengers", "Yelena", "Sentry"],
      recap: "Yelena, John Walker, Ghost, Bucky and Red Guardian are trapped by Valentina and team up to survive. They stop the Sentry (Bob) and are branded the New Avengers. Credits tease the Fantastic Four." },
    { id: "ironheart", title: "Ironheart", phase: "p5", year: 2025, released: "2025-06-24", kind: "series", tier: "standard", buildsOn: ["wf"], rating: 4.5, runtime: 305, timeline: 510, aliases: ["Riri Williams", "The Hood", "Mephisto"],
      episodes: ["Take Me Home", "Will the Real Natalie Please Stand Up?", "We in Danger, Girl", "Bad Magic", "Karma’s a Glitch", "The Past Is the Past"],
      recap: "Expelled from MIT, Riri Williams returns to Chicago and joins Parker Robbins’s heist crew to fund her armor, building an AI based on her late friend Natalie. Parker’s magic cloak turns out to come from the demon Mephisto. Riri defeats Parker, then accepts a deal from Mephisto that brings Natalie back, at a cost that marks her arm." },

    /* ---------- Phase 6 ---------- */
    { id: "f4", title: "The Fantastic Four: First Steps", phase: "p6", year: 2025, released: "2025-07-25", kind: "movie", tier: "essential", buildsOn: [], rating: 6.8, runtime: 115, timeline: 550, aliases: ["Fantastic Four", "F4", "Galactus", "Silver Surfer"],
      recap: "In a retro-futuristic alternate Earth, the Fantastic Four defend the planet from Galactus and the Silver Surfer. Franklin Richards is central. The post-credit scene reveals Doctor Doom. Connects to Doomsday." },
    { id: "wonderman", title: "Wonder Man", phase: "p6", year: 2026, released: "2026-01-27", kind: "series", tier: "standard", buildsOn: ["shangchi"], rating: 7.4, runtime: 235, timeline: 520, aliases: ["Simon Williams", "Trevor Slattery", "Damage Control"],
      episodes: ["Matinee", "Self-Tape", "Pacoima", "Doorman", "Found Footage", "Callback", "Kathy Friedman", "Yucca Valley"],
      recap: "Struggling actor Simon Williams hides his powers, which Hollywood has banned, while auditioning for a Wonder Man remake alongside Trevor Slattery, who is secretly informing on him for Damage Control. When Simon’s powers wreck a soundstage, Trevor takes the blame by reviving his Mandarin act and is jailed. Simon breaks him out and they fly off together." },
    { id: "dba2", title: "Daredevil: Born Again, Season 2", phase: "p6", year: 2026, released: "2026-03-24", kind: "series", tier: "standard", buildsOn: ["dba1"], rating: 8.1, runtime: 389, timeline: 530, aliases: ["Daredevil", "DD", "Matt Murdock", "Kingpin"],
      episodes: ["The Northern Star", "Shoot the Moon", "The Scales & the Sword", "Gloves Off", "The Grand Design", "Requiem", "The Hateful Darkness", "The Southern Cross"],
      recap: "Mayor Fisk’s anti-vigilante task force hunts Matt Murdock and his allies, and Vanessa Fisk’s death sends Fisk spiraling. To save Karen Page at a televised trial, Matt publicly reveals he is Daredevil and exposes Fisk, who gives up the mayoralty and is exiled while Matt goes to jail. Bullseye appears to be recruited by Valentina, and Luke Cage reunites with Jessica Jones." },
    { id: "punisher", title: "The Punisher: One Last Kill", phase: "p6", year: 2026, released: "2026-05-12", kind: "special", tier: "standard", buildsOn: ["dba1"], helpful: ["nfdd"], rating: 7.0, runtime: 48, timeline: 535, aliases: ["Punisher", "Frank Castle"],
      recap: "Having taken revenge on the gang he blamed for his family’s deaths, Frank Castle wants to die at their graves, but a bounty sends a building full of criminals after him. He chooses to protect a shopkeeper’s family instead of chasing the gang’s leader, finds a reason to keep going, and returns to the streets in a new outfit. Leads into his role in Spider-Man: Brand New Day." },
    { id: "bnd", title: "Spider-Man: Brand New Day", phase: "p6", year: 2026, released: "2026-07-31", kind: "movie", tier: "essential", buildsOn: ["nwh"], helpful: ["spcl", "punisher"], rating: 7.8, runtime: 145, timeline: 540, aliases: ["Spider-Man 4", "Spidey", "Punisher", "Jean Grey"],
      recap: "Four years after the world forgot him, Peter works alone as his powers start to change. He clashes with Jean Grey, a body-hopping telepath attacking Damage Control sites to find her kidnapped sister, while the Punisher and Yelena get involved. Peter learns the agency experimented on her sister, is badly hurt protecting Jean, and decides to stop doing everything alone, reconnecting with Ned." },
    { id: "visionquest", title: "VisionQuest", phase: "p6", year: 2026, released: "2026-10-13", kind: "series", tier: "standard", buildsOn: ["wv", "agatha"], helpful: ["mom"], rating: 7.6, runtime: 440, timeline: 545, aliases: ["Vision", "White Vision", "Ultron", "Tommy Maximoff"],
      episodes: ["No Strings", "Theseus", "Reboot", "Malware", "Firewall", "Deadlock", "Immolation", "Forever"],
      recap: "Rebuilt and in hiding, Vision is hunted by the mercenary Paladin while Ultron and other AIs fight for control of his mind. He meets Tommy Maximoff and comes to see him as his son, and the man behind the hunt turns out to want Vision’s body for himself. Vision talks Ultron down at great cost and is revived by Tommy and Billy. In a credits scene, Doctor Doom pulls Wanda from the rubble of Mount Wundagore, setting up Avengers: Doomsday." },
    { id: "doom", title: "Avengers: Doomsday", phase: "p6", year: 2026, released: "2026-12-18", kind: "movie", tier: "essential", buildsOn: ["endgame", "tb", "f4", "dp3", "loki2"], helpful: ["xmen", "visionquest"], rating: null, runtime: 150, timeline: 560, aliases: ["Avengers 5", "Doomsday", "Doctor Doom"],
      recap: "Doctor Doom, played by Robert Downey Jr., threatens the multiverse. The announced cast brings together the Avengers, Wakanda, the Fantastic Four, the Thunderbolts* and Fox’s X-Men. The story connections listed here are based on that cast and will be updated after release." },

    /* ---------- Optional background ---------- */
    { id: "spcl", title: "Spider-Man films (Raimi and Garfield)", phase: "bg", year: "2002–2014", kind: "movie", tier: "optional", buildsOn: [], rating: null, runtime: null, aliases: ["Tobey Maguire", "Andrew Garfield", "Amazing Spider-Man"],
      recap: "Sam Raimi’s trilogy follows Tobey Maguire’s Peter against the Green Goblin, Doc Ock and Sandman. The Amazing Spider-Man films follow Andrew Garfield’s Peter against the Lizard and Electro, and Gwen Stacy dies. Their villains return in No Way Home." },
    { id: "xmen", title: "Fox X-Men and Deadpool films", phase: "bg", year: "2000–2018", kind: "movie", tier: "optional", buildsOn: [], rating: null, runtime: null, aliases: ["X-Men", "Logan", "Professor X", "Magneto"],
      recap: "Mutants led by Professor X and Magneto, Wolverine’s story in Logan, and Deadpool’s origin and found family. Deadpool & Wolverine draws on them heavily, and several of these characters are announced for Avengers: Doomsday." },
    { id: "nfdd", title: "Netflix Daredevil (3 seasons)", phase: "bg", year: "2015–2018", kind: "series", tier: "optional", buildsOn: [], rating: null, runtime: null, aliases: ["Daredevil Netflix", "Punisher", "Defenders"],
      recap: "Matt Murdock’s vigilante start, his rivalry with Kingpin, and The Punisher. Born Again continues these characters and events." },
  ],
};
