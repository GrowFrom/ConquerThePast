const HOUR_NAMES = ["deep night", "dawn", "morning", "midday", "afternoon", "dusk", "night"];

export const DIFFICULTY = {
  Story: { drain: 0.72, danger: 0.7, social: 1.18, foothold: 1.15 },
  Standard: { drain: 1, danger: 1, social: 1, foothold: 1 },
  Hard: { drain: 1.22, danger: 1.25, social: 0.88, foothold: 0.86 },
  Brutal: { drain: 1.5, danger: 1.55, social: 0.72, foothold: 0.7 },
};

const SPAWNS = [
  {
    key: "gaul",
    name: "Northern Gaul, near a damaged Roman road",
    climate: "cool",
    terrain: "broken farmland and alder marsh",
    polity: "local landowners under fading imperial habits",
    language: "late Latin and local Frankish speech",
    water: 54,
    food: 38,
    shelter: 36,
    contact: 46,
    threat: "hungry dogs near abandoned farmsteads",
  },
  {
    key: "danube",
    name: "Lower Danube frontier grassland",
    climate: "windy",
    terrain: "open steppe, river reeds, and watch fires",
    polity: "contested frontier between imperial and tribal power",
    language: "Gothic, Hunnic camp speech, and some Latin",
    water: 42,
    food: 30,
    shelter: 26,
    contact: 34,
    threat: "mounted scouts who treat strangers as useful or dangerous",
  },
  {
    key: "egypt",
    name: "Nile village edge, south of Alexandria",
    climate: "hot",
    terrain: "irrigated fields, mud brick walls, and date palms",
    polity: "Eastern Roman taxation and village patronage",
    language: "Coptic and Greek",
    water: 72,
    food: 46,
    shelter: 34,
    contact: 58,
    threat: "official suspicion and the heat after noon",
  },
  {
    key: "anatolia",
    name: "Anatolian highland track",
    climate: "dry",
    terrain: "oak scrub, sheep paths, and cold ridges",
    polity: "imperial estates and monastery routes",
    language: "Greek with local rural dialects",
    water: 34,
    food: 34,
    shelter: 44,
    contact: 38,
    threat: "exposure after sunset",
  },
  {
    key: "hispania",
    name: "Hispanian coastal road outside a walled town",
    climate: "mild",
    terrain: "salt grass, orchards, and stone lanes",
    polity: "Roman towns under Visigothic pressure",
    language: "late Latin and Gothic",
    water: 48,
    food: 42,
    shelter: 40,
    contact: 52,
    threat: "guards looking for vagrants and deserters",
  },
  {
    key: "syria",
    name: "Syrian steppe fringe near a caravan halt",
    climate: "arid",
    terrain: "dust flats, thorn scrub, and a distant road",
    polity: "imperial frontier administration and caravan families",
    language: "Aramaic, Greek, and Arabic dialects",
    water: 26,
    food: 24,
    shelter: 30,
    contact: 44,
    threat: "dehydration before anyone trusts you",
  },
];

const STARTING_INVENTORY = [
  "t-shirt",
  "jeans",
  "underwear",
  "socks",
  "sneakers",
];

export const ACTIONS = {
  orient: {
    label: "Orient",
    detail: "Spend time reading terrain, roads, smoke, sun, and immediate danger.",
    hours: 1,
  },
  searchWater: {
    label: "Find Water",
    detail: "Look for streams, wells, reeds, dew, or people carrying water.",
    hours: 2,
  },
  forage: {
    label: "Forage",
    detail: "Search for edible plants, dropped grain, shellfish, or scraps.",
    hours: 3,
  },
  shelter: {
    label: "Make Shelter",
    detail: "Use terrain and scavenged material to reduce exposure tonight.",
    hours: 3,
  },
  observePeople: {
    label: "Observe People",
    detail: "Watch local movement before approaching anyone.",
    hours: 2,
  },
  approach: {
    label: "Approach Locals",
    detail: "Try to seem harmless and ask for help despite language barriers.",
    hours: 1,
  },
  labor: {
    label: "Offer Labor",
    detail: "Trade simple work for food, shelter, or a patron's tolerance.",
    hours: 5,
  },
  learn: {
    label: "Learn Words",
    detail: "Practice local words from gestures, repetition, and mistakes.",
    hours: 2,
  },
  travel: {
    label: "Move On",
    detail: "Leave the immediate area and search for better conditions.",
    hours: 4,
  },
  rest: {
    label: "Rest",
    detail: "Stop moving to recover fatigue, if the place is safe enough.",
    hours: 6,
  },
};

export function createLife({ difficulty = "Standard", locale = "en", seed = "" } = {}) {
  const lifeSeed = seed.trim() || makeSeed();
  const rng = createRng(hashString(lifeSeed));
  const spawn = pick(SPAWNS, rng);
  const hour = 6 + Math.floor(rng() * 6);
  const state = {
    gameVersion: "0.1.0",
    rulesetVersion: "opening-survival-1",
    lifeId: shortId(lifeSeed),
    seed: lifeSeed,
    rngState: rng.state(),
    rngCount: 0,
    difficulty,
    locale,
    mixedDifficulty: false,
    alive: true,
    deathCause: null,
    year: 450,
    day: 1,
    hour,
    ageDays: 15 * 365,
    spawn,
    locationName: spawn.name,
    locationDetail: spawn.terrain,
    weather: initialWeather(spawn, rng),
    inventory: [...STARTING_INVENTORY],
    knownFacts: [
      "You arrived with only modern clothes.",
      `Nearby speech sounds like ${spawn.language}.`,
    ],
    beliefs: [
      "Water, shelter, and a non-threatening social role matter before ambition.",
    ],
    contacts: [],
    metrics: {
      hydration: 58 + Math.floor(rng() * 10),
      hunger: 54 + Math.floor(rng() * 10),
      warmth: spawn.climate === "hot" || spawn.climate === "arid" ? 70 : 52,
      fatigue: 24 + Math.floor(rng() * 12),
      wounds: 0,
      trust: 2,
      language: 0,
      foothold: 0,
      knowledge: 8,
    },
    flags: {
      oriented: false,
      waterLocated: false,
      shelterMade: false,
      peopleObserved: false,
      firstContact: false,
      patronHint: false,
    },
    chronicle: [],
    eventLog: [],
    lastResolution: null,
    endedAt: null,
  };

  commitEvent(state, "LIFE_STARTED", {
    location: state.locationName,
    difficulty,
    seed: lifeSeed,
  });

  state.lastResolution = {
    title: "A body from the future wakes in 450 CE",
    paragraphs: [
      `You are fifteen years old, dressed in a t-shirt, jeans, socks, underwear, and sneakers. Nothing in your pockets will buy food, prove your name, or explain where you came from.`,
      `You stand near ${spawn.terrain}. The air is ${state.weather.description}. ${spawn.threat.charAt(0).toUpperCase() + spawn.threat.slice(1)} is the first practical problem, not destiny.`,
    ],
    mechanical: ["Life started from a fresh seed.", "No hidden state has been shown to the player."],
  };

  return clonePublicState(state);
}

export function restoreLife(raw) {
  return clonePublicState(raw);
}

export function changeDifficulty(state, nextDifficulty) {
  if (!DIFFICULTY[nextDifficulty]) return state;
  const next = clonePublicState(state);
  if (next.difficulty !== nextDifficulty) {
    next.difficulty = nextDifficulty;
    next.mixedDifficulty = true;
    commitEvent(next, "DIFFICULTY_CHANGED", { difficulty: nextDifficulty });
  }
  return next;
}

export function resolveAction(inputState, actionKey, freeform = "") {
  const state = clonePublicState(inputState);
  if (!state.alive) {
    state.lastResolution = {
      title: "This Life has ended",
      paragraphs: ["Death is permanent for this Life. Begin a new Life to enter a different 450 CE opening."],
      mechanical: ["No state changed."],
    };
    return state;
  }

  const interpreted = interpretAction(actionKey, freeform);
  const action = ACTIONS[interpreted.key] || ACTIONS.orient;
  const before = snapshotMetrics(state.metrics);
  const rng = createRng(state.rngState);
  let chronicleText = "";
  let title = action.label;
  const mechanical = [];
  const paragraphs = [];

  advanceTime(state, action.hours);
  applySurvivalDrain(state, action.hours);
  state.weather = updateWeather(state, rng);

  switch (interpreted.key) {
    case "orient":
      state.flags.oriented = true;
      improve(state.metrics, "knowledge", roll(rng, 7, 13));
      paragraphs.push(`You slow down and let the place become evidence: road ruts, smoke, animal tracks, tree shade, water-loving plants, and the way the wind carries voices.`);
      if (chance(rng, 0.34)) {
        state.knownFacts.push(`The nearest reliable movement seems tied to ${state.spawn.polity}.`);
      }
      chronicleText = "Oriented to the local terrain and immediate risks.";
      break;
    case "searchWater":
      resolveWater(state, rng, paragraphs, mechanical);
      chronicleText = state.flags.waterLocated ? "Found a usable water source." : "Searched for water and lost precious time.";
      break;
    case "forage":
      resolveForage(state, rng, paragraphs, mechanical);
      chronicleText = "Foraged for food under local uncertainty.";
      break;
    case "shelter":
      resolveShelter(state, rng, paragraphs, mechanical);
      chronicleText = state.flags.shelterMade ? "Improved shelter for the coming night." : "Tried to make shelter with limited material.";
      break;
    case "observePeople":
      resolveObservation(state, rng, paragraphs);
      chronicleText = "Observed local people before risking contact.";
      break;
    case "approach":
      resolveApproach(state, rng, paragraphs, mechanical);
      chronicleText = state.flags.firstContact ? "Made first social contact." : "Attempted first contact and failed to gain trust.";
      break;
    case "labor":
      resolveLabor(state, rng, paragraphs, mechanical);
      chronicleText = "Tried to convert usefulness into basic security.";
      break;
    case "learn":
      resolveLearn(state, rng, paragraphs);
      chronicleText = "Practiced local words and gestures.";
      break;
    case "travel":
      resolveTravel(state, rng, paragraphs, mechanical);
      chronicleText = "Moved away from the original arrival site.";
      break;
    case "rest":
      resolveRest(state, rng, paragraphs, mechanical);
      chronicleText = "Rested and let the world move without waiting.";
      break;
    default:
      paragraphs.push("You hesitate, then choose the smallest concrete version of your idea that your body can actually attempt.");
      chronicleText = "Converted an ambiguous idea into a cautious action.";
      break;
  }

  applyNightExposure(state, action.hours, rng, mechanical);
  applyRandomThreat(state, interpreted.key, rng, paragraphs, mechanical);
  clampMetrics(state.metrics);
  checkDeath(state, paragraphs);
  checkFoothold(state, paragraphs, mechanical);

  state.rngState = rng.state();
  state.rngCount += rng.count();
  const after = snapshotMetrics(state.metrics);
  const deltas = metricDeltas(before, after);
  if (deltas.length) mechanical.push(...deltas);

  commitEvent(state, state.alive ? "PLAYER_ACTION_COMMITTED" : "PLAYER_DIED", {
    action: interpreted.key,
    freeform: freeform.trim(),
    hours: action.hours,
    metrics: snapshotMetrics(state.metrics),
    deathCause: state.deathCause,
  });

  if (chronicleText) {
    state.chronicle.unshift({
      day: state.day,
      hour: state.hour,
      text: chronicleText,
    });
  }

  state.lastResolution = {
    title,
    paragraphs: paragraphs.length ? paragraphs : ["The attempt resolves without obvious change, but the clock still advances."],
    mechanical,
  };

  return clonePublicState(state);
}

export function getPlayerProjection(state) {
  const visibleThreat = state.flags.oriented || state.flags.peopleObserved
    ? state.spawn.threat
    : "unclear local danger";

  return {
    lifeId: state.lifeId,
    alive: state.alive,
    deathCause: state.deathCause,
    mixedDifficulty: state.mixedDifficulty,
    difficulty: state.difficulty,
    locale: state.locale,
    locationName: state.locationName,
    locationDetail: state.locationDetail,
    dateLabel: `450 CE, day ${state.day}, ${hourName(state.hour)}`,
    weatherLabel: state.weather.description,
    inventory: [...state.inventory],
    metrics: { ...state.metrics },
    facts: {
      terrain: state.locationDetail,
      language: state.spawn.language,
      polity: state.flags.oriented ? state.spawn.polity : "uncertain",
      threat: visibleThreat,
    },
    knownFacts: [...unique(state.knownFacts)].slice(-6),
    beliefs: [...unique(state.beliefs)].slice(-5),
    contacts: [...state.contacts],
    chronicle: [...state.chronicle],
    eventLog: state.eventLog.map((event) => ({ ...event })),
    lastResolution: state.lastResolution,
    availableActions: buildAvailableActions(state),
  };
}

export function assess(state) {
  if (!state.alive) {
    return [
      ["Life status", `Dead: ${state.deathCause}. This Life cannot continue.`],
      ["Next step", "Begin a new Life with a fresh seed."],
    ];
  }

  const items = [];
  const m = state.metrics;
  const worstNeed = [
    ["Hydration", m.hydration],
    ["Hunger", m.hunger],
    ["Warmth", m.warmth],
  ].sort((a, b) => a[1] - b[1])[0];

  items.push(["Immediate risk", `${worstNeed[0]} is your weakest survival margin.`]);

  if (!state.flags.oriented) {
    items.push(["Judgment", "You do not yet know enough about the local terrain to make ambitious plans safely."]);
  } else if (!state.flags.firstContact) {
    items.push(["Judgment", "You have a rough read on the place. Social contact is still the main gateway to food, language, and protection."]);
  } else if (m.foothold < 50) {
    items.push(["Judgment", "You are known but not secure. Repeated useful work may become a basic role."]);
  } else {
    items.push(["Judgment", "You have the beginning of a foothold. Scale will now require patrons, language, and reputation."]);
  }

  items.push(["Known threat", state.flags.oriented || state.flags.peopleObserved ? state.spawn.threat : "You have not studied the area enough to name it."]);
  items.push(["Limits", "Modern knowledge is not implementation ability; every plan still needs tools, labor, trust, and time."]);
  return items;
}

function interpretAction(actionKey, freeform) {
  if (actionKey && ACTIONS[actionKey]) return { key: actionKey };
  const text = freeform.toLowerCase();
  const checks = [
    ["searchWater", ["water", "drink", "well", "river", "stream"]],
    ["forage", ["food", "eat", "berries", "grain", "fish", "hunt"]],
    ["shelter", ["shelter", "sleep", "hut", "fire", "cover"]],
    ["observePeople", ["watch", "observe", "hide", "scout", "study"]],
    ["approach", ["talk", "approach", "ask", "signal", "gesture"]],
    ["labor", ["work", "labor", "help", "carry", "farm", "serve"]],
    ["learn", ["learn", "word", "language", "listen", "repeat"]],
    ["travel", ["leave", "walk", "travel", "road", "town"]],
    ["rest", ["rest", "wait", "recover"]],
  ];
  const match = checks.find(([, words]) => words.some((word) => text.includes(word)));
  return { key: match ? match[0] : "orient" };
}

function resolveWater(state, rng, paragraphs, mechanical) {
  const base = state.spawn.water + state.metrics.knowledge * 0.35 + (state.flags.oriented ? 16 : 0);
  const success = contest(rng, base, 54);
  if (success) {
    state.flags.waterLocated = true;
    improve(state.metrics, "hydration", roll(rng, 24, 40));
    improve(state.metrics, "knowledge", 4);
    paragraphs.push("You follow low ground and plant life until the signs stop being guesses. The water is not clean by modern standards, but thirst is a more immediate judge.");
    mechanical.push("Water source added to player-known facts.");
    state.knownFacts.push("A usable local water source is reachable from your current position.");
  } else {
    harm(state.metrics, "hydration", roll(rng, 8, 15));
    improve(state.metrics, "fatigue", roll(rng, 6, 12));
    paragraphs.push("You search gullies, hoof prints, and shade, but every promising sign turns into dry ground or private property. The attempt costs daylight and sweat.");
  }
}

function resolveForage(state, rng, paragraphs, mechanical) {
  const base = state.spawn.food + state.metrics.knowledge * 0.24 + (state.flags.oriented ? 8 : 0);
  const success = contest(rng, base, 58);
  if (success) {
    improve(state.metrics, "hunger", roll(rng, 12, 24));
    improve(state.metrics, "knowledge", 3);
    const find = pick(["bitter greens", "fallen grain", "small shellfish", "bruised fruit", "edible roots"], rng);
    paragraphs.push(`You find ${find}. It is not a meal from home, but it is calories your body can use.`);
    mechanical.push("Food need reduced by foraging.");
  } else {
    harm(state.metrics, "hunger", roll(rng, 8, 13));
    improve(state.metrics, "fatigue", roll(rng, 5, 11));
    paragraphs.push("Your modern instincts are noisy here. Several plants look familiar enough to tempt you and strange enough to leave alone.");
  }
}

function resolveShelter(state, rng, paragraphs, mechanical) {
  const base = state.spawn.shelter + (state.flags.oriented ? 14 : 0) + state.metrics.fatigue * -0.12;
  const success = contest(rng, base, 50);
  if (success) {
    state.flags.shelterMade = true;
    improve(state.metrics, "warmth", roll(rng, 16, 28));
    improve(state.metrics, "foothold", 2);
    paragraphs.push("You choose a spot with windbreak, drainage, and an exit. The result is ugly, temporary, and much better than being exposed.");
    mechanical.push("Night exposure risk reduced.");
  } else {
    improve(state.metrics, "fatigue", roll(rng, 8, 14));
    paragraphs.push("You gather material and learn mostly what will not work. The shelter sags, and the sky remains very interested in you.");
  }
}

function resolveObservation(state, rng, paragraphs) {
  state.flags.peopleObserved = true;
  improve(state.metrics, "knowledge", roll(rng, 8, 16));
  improve(state.metrics, "language", roll(rng, 2, 5));
  const detail = pick([
    "who gives orders and who avoids eye contact",
    "which path belongs to workers rather than armed men",
    "how children and elders react to strangers",
    "when water and food move through the settlement",
  ], rng);
  paragraphs.push(`You stay back and watch ${detail}. The social map is still foggy, but it is less empty than before.`);
  state.knownFacts.push(`Local social rhythm observed: ${detail}.`);
}

function resolveApproach(state, rng, paragraphs, mechanical) {
  const base = state.spawn.contact + state.metrics.language * 1.4 + (state.flags.peopleObserved ? 18 : 0) - state.metrics.wounds * 2;
  const success = contest(rng, base * DIFFICULTY[state.difficulty].social, 62);
  if (success) {
    state.flags.firstContact = true;
    improve(state.metrics, "trust", roll(rng, 10, 22));
    improve(state.metrics, "language", roll(rng, 4, 8));
    improve(state.metrics, "foothold", roll(rng, 4, 9));
    const contact = state.contacts.length ? state.contacts[0] : makeContact(state, rng);
    if (!state.contacts.length) state.contacts.push(contact);
    paragraphs.push(`${contact.name}, ${contact.role}, does not understand your story. But your empty hands, youth, and careful posture matter. You are treated as a problem, not yet an enemy.`);
    mechanical.push("First contact established.");
  } else {
    harm(state.metrics, "trust", roll(rng, 1, 4));
    improve(state.metrics, "fatigue", roll(rng, 2, 6));
    paragraphs.push("The encounter fails in the space between gesture and fear. Someone points you away. Someone else watches to see whether you obey.");
  }
}

function resolveLabor(state, rng, paragraphs, mechanical) {
  if (!state.flags.firstContact) {
    harm(state.metrics, "fatigue", roll(rng, 8, 16));
    paragraphs.push("You try to make usefulness visible, but without a trusted witness your work reads as intrusion. Labor is social before it is economic.");
    return;
  }

  const base = 42 + state.metrics.trust * 0.8 + state.metrics.language * 0.6 - state.metrics.fatigue * 0.2;
  const success = contest(rng, base * DIFFICULTY[state.difficulty].foothold, 54);
  if (success) {
    improve(state.metrics, "hunger", roll(rng, 14, 24));
    improve(state.metrics, "trust", roll(rng, 5, 12));
    improve(state.metrics, "foothold", roll(rng, 10, 20));
    improve(state.metrics, "fatigue", roll(rng, 10, 18));
    state.flags.patronHint = state.metrics.foothold >= 35;
    paragraphs.push("The work is simple, heavy, and legible: carry, sort, sweep, lift, wait. By sunset you have made a small argument that keeping you alive might be useful.");
    mechanical.push("Foothold progress increased through repeated usefulness.");
  } else {
    improve(state.metrics, "fatigue", roll(rng, 14, 22));
    harm(state.metrics, "hunger", roll(rng, 4, 9));
    paragraphs.push("You work badly by local standards. The tools are unfamiliar, the rhythm is wrong, and your body pays before anyone is impressed.");
  }
}

function resolveLearn(state, rng, paragraphs) {
  const bonus = state.flags.firstContact || state.flags.peopleObserved ? 1 : 0.55;
  improve(state.metrics, "language", Math.round(roll(rng, 4, 10) * bonus));
  improve(state.metrics, "knowledge", Math.round(roll(rng, 2, 5) * bonus));
  paragraphs.push("You collect words the way a cold person collects twigs: names for water, bread, stop, yes, no, work, boy, stranger. Pronunciation punishes pride.");
  state.knownFacts.push("A few local words are becoming recognizable through repetition and gesture.");
}

function resolveTravel(state, rng, paragraphs, mechanical) {
  const danger = state.spawn.climate === "arid" ? 0.4 : 0.25;
  improve(state.metrics, "fatigue", roll(rng, 14, 24));
  harm(state.metrics, "hydration", roll(rng, 7, 15));
  harm(state.metrics, "hunger", roll(rng, 5, 12));
  if (chance(rng, danger * DIFFICULTY[state.difficulty].danger)) {
    harm(state.metrics, "wounds", -roll(rng, 5, 12));
    paragraphs.push("The road gives distance and trouble together. Loose stone, thorn, or a shove in a tense crowd leaves you hurt.");
    mechanical.push("Travel injury received.");
  } else {
    improve(state.metrics, "knowledge", roll(rng, 4, 10));
    paragraphs.push("You put distance behind you. The new ground is not safer by promise, only different by evidence.");
  }
  state.locationDetail = pick([
    state.spawn.terrain,
    "a roadside ditch with distant smoke",
    "field edges beyond shouted ownership",
    "a track where animals have passed recently",
  ], rng);
}

function resolveRest(state, rng, paragraphs, mechanical) {
  const safety = (state.flags.shelterMade ? 0.18 : 0.34) * DIFFICULTY[state.difficulty].danger;
  improve(state.metrics, "fatigue", -roll(rng, 18, 34));
  harm(state.metrics, "hunger", roll(rng, 5, 11));
  harm(state.metrics, "hydration", roll(rng, 4, 10));
  if (chance(rng, safety)) {
    harm(state.metrics, "trust", roll(rng, 1, 4));
    paragraphs.push("Rest comes in scraps. A sound in the dark or a passing stranger forces you awake before your body is finished repairing itself.");
    mechanical.push("Rest was interrupted.");
  } else {
    paragraphs.push("You sleep lightly, wake often, and still recover enough to think more clearly.");
  }
}

function applySurvivalDrain(state, hours) {
  const drain = DIFFICULTY[state.difficulty].drain;
  const hot = state.spawn.climate === "hot" || state.spawn.climate === "arid" ? 1.35 : 1;
  harm(state.metrics, "hydration", Math.round(hours * 1.8 * drain * hot));
  harm(state.metrics, "hunger", Math.round(hours * 1.25 * drain));
  improve(state.metrics, "fatigue", Math.round(hours * 1.1 * drain));
}

function applyNightExposure(state, hours, rng, mechanical) {
  const crossedNight = state.hour < hours || state.hour >= 20 || state.hour <= 5;
  if (!crossedNight) return;
  const shelter = state.flags.shelterMade ? 0.45 : 1;
  const climate = state.spawn.climate === "cool" || state.spawn.climate === "windy" ? 1.35 : 0.8;
  const loss = Math.round(roll(rng, 4, 11) * shelter * climate * DIFFICULTY[state.difficulty].drain);
  harm(state.metrics, "warmth", loss);
  if (loss > 4) mechanical.push("Night exposure reduced warmth.");
}

function applyRandomThreat(state, actionKey, rng, paragraphs, mechanical) {
  const base = actionKey === "travel" || actionKey === "approach" ? 0.1 : 0.045;
  const modifier = DIFFICULTY[state.difficulty].danger * (state.flags.oriented ? 0.75 : 1);
  if (!chance(rng, base * modifier)) return;
  const threat = pick(["suspicion", "weather", "bad footing", "animals", "contaminated water"], rng);
  if (threat === "suspicion") {
    harm(state.metrics, "trust", roll(rng, 3, 8));
    paragraphs.push("A small misunderstanding spreads faster than your ability to explain yourself.");
    mechanical.push("Local trust reduced by suspicion.");
  } else if (threat === "weather") {
    harm(state.metrics, "warmth", roll(rng, 5, 13));
    paragraphs.push("The weather shifts against you, turning poor preparation into a bodily problem.");
    mechanical.push("Weather caused exposure damage.");
  } else if (threat === "bad footing") {
    harm(state.metrics, "wounds", -roll(rng, 3, 8));
    paragraphs.push("A small injury becomes large because you have no clean bandage, no rest house, and no one obligated to help.");
    mechanical.push("Minor wound received.");
  } else if (threat === "animals") {
    harm(state.metrics, "wounds", -roll(rng, 4, 10));
    paragraphs.push("Animals at the edge of human settlement understand weakness well enough.");
    mechanical.push("Animal encounter caused injury.");
  } else {
    harm(state.metrics, "hydration", roll(rng, 8, 14));
    harm(state.metrics, "wounds", -roll(rng, 1, 4));
    paragraphs.push("Water helps, then punishes. Your body cannot negotiate with what lived in it.");
    mechanical.push("Unsafe water caused illness pressure.");
  }
}

function checkDeath(state, paragraphs) {
  const m = state.metrics;
  let cause = null;
  if (m.hydration <= 0) cause = "dehydration";
  else if (m.hunger <= 0) cause = "starvation and weakness";
  else if (m.warmth <= 0) cause = "exposure";
  else if (m.wounds >= 100) cause = "untreated injury";
  else if (m.fatigue >= 100 && (m.hydration < 18 || m.hunger < 18)) cause = "collapse";

  if (!cause) return;
  state.alive = false;
  state.deathCause = cause;
  state.endedAt = { day: state.day, hour: state.hour };
  paragraphs.push(`This Life ends from ${cause}. The event log remains; the next Life will not repeat this opening unless the seed does.`);
}

function checkFoothold(state, paragraphs, mechanical) {
  if (state.alive && state.metrics.foothold >= 100) {
    state.metrics.foothold = 100;
    if (!state.flags.footholdReached) {
      state.flags.footholdReached = true;
      paragraphs.push("For the first time, the next day is not only a question of thirst. You have a tolerated place, a few words, and someone with a reason to notice if you vanish.");
      mechanical.push("Opening survival slice complete: basic foothold established.");
      commitEvent(state, "FOOTHOLD_ESTABLISHED", { day: state.day, hour: state.hour });
    }
  }
}

function buildAvailableActions(state) {
  if (!state.alive) return [];
  const keys = ["orient", "searchWater", "forage", "shelter", "observePeople", "approach", "learn", "travel", "rest"];
  if (state.flags.firstContact) keys.splice(6, 0, "labor");
  return keys.map((key) => ({ key, ...ACTIONS[key] }));
}

function advanceTime(state, hours) {
  state.hour += hours;
  state.ageDays += hours / 24;
  while (state.hour >= 24) {
    state.hour -= 24;
    state.day += 1;
  }
}

function updateWeather(state, rng) {
  if (!chance(rng, 0.28)) return state.weather;
  return initialWeather(state.spawn, rng);
}

function initialWeather(spawn, rng) {
  const table = {
    cool: ["cold and damp", "gray with a hard wind", "thinly sunny"],
    windy: ["clear and cutting", "dusty under a hard wind", "restless with cloud shadows"],
    hot: ["bright and punishing", "humid along the fields", "still and heavy"],
    dry: ["clear and dry", "cold in the shade", "wind-scoured"],
    mild: ["mild but exposed", "salt-bright", "clouded and changeable"],
    arid: ["dry enough to crack lips", "bright with heat shimmer", "cool only in shadow"],
  };
  return { description: pick(table[spawn.climate] || table.mild, rng) };
}

function makeContact(state, rng) {
  const names = {
    gaul: [["Marcellus", "a tenant farmer"], ["Ragnachar", "a wary herdsman"], ["Aelia", "a mill worker"]],
    danube: [["Widar", "a young guard"], ["Sura", "a camp servant"], ["Valens", "a frontier interpreter"]],
    egypt: [["Thekla", "a village widow"], ["Psenosiris", "an irrigation worker"], ["Doros", "a scribe's assistant"]],
    anatolia: [["Eirenaios", "a mule driver"], ["Martha", "a monastery worker"], ["Akindynos", "a shepherd"]],
    hispania: [["Lucia", "an orchard keeper"], ["Sunieric", "a gate guard"], ["Paulus", "a road laborer"]],
    syria: [["Mara", "a caravan cook"], ["Yuhanon", "a road watcher"], ["Zayd", "a camel handler"]],
  };
  const [name, role] = pick(names[state.spawn.key], rng);
  return { name, role, belief: "The stranger is helpless but possibly useful." };
}

function commitEvent(state, type, data) {
  state.eventLog.unshift({
    id: `${state.eventLog.length + 1}`.padStart(4, "0"),
    type,
    day: state.day,
    hour: state.hour,
    data,
  });
}

function snapshotMetrics(metrics) {
  return Object.fromEntries(Object.entries(metrics).map(([key, value]) => [key, Math.round(value)]));
}

function metricDeltas(before, after) {
  return Object.keys(after)
    .map((key) => [key, after[key] - before[key]])
    .filter(([, delta]) => delta !== 0)
    .map(([key, delta]) => `${titleCase(key)} ${delta > 0 ? "+" : ""}${delta}`);
}

function improve(metrics, key, amount) {
  metrics[key] += amount;
}

function harm(metrics, key, amount) {
  metrics[key] -= amount;
}

function clampMetrics(metrics) {
  for (const key of ["hydration", "hunger", "warmth", "trust", "language", "foothold", "knowledge"]) {
    metrics[key] = clamp(metrics[key], 0, 100);
  }
  metrics.fatigue = clamp(metrics.fatigue, 0, 100);
  metrics.wounds = clamp(metrics.wounds, 0, 100);
}

function contest(rng, score, target) {
  return score + roll(rng, 1, 40) >= target;
}

function chance(rng, probability) {
  return rng() < clamp(probability, 0, 1);
}

function roll(rng, min, max) {
  return Math.floor(rng() * (max - min + 1)) + min;
}

function pick(list, rng) {
  return list[Math.floor(rng() * list.length)];
}

function hourName(hour) {
  if (hour < 4) return HOUR_NAMES[0];
  if (hour < 7) return HOUR_NAMES[1];
  if (hour < 11) return HOUR_NAMES[2];
  if (hour < 14) return HOUR_NAMES[3];
  if (hour < 18) return HOUR_NAMES[4];
  if (hour < 21) return HOUR_NAMES[5];
  return HOUR_NAMES[6];
}

function makeSeed() {
  return `life-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

function shortId(seed) {
  return hashString(seed).toString(36).toUpperCase().slice(0, 6).padStart(6, "0");
}

function hashString(input) {
  let h = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function createRng(seed) {
  let state = seed >>> 0 || 1;
  let count = 0;
  const rng = () => {
    state += 0x6D2B79F5;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    count += 1;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  rng.state = () => state >>> 0;
  rng.count = () => count;
  return rng;
}

function clonePublicState(state) {
  return JSON.parse(JSON.stringify(state));
}

function unique(values) {
  return [...new Set(values)];
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function titleCase(value) {
  return value.replace(/[A-Z]/g, (letter) => ` ${letter}`).replace(/^./, (letter) => letter.toUpperCase());
}
