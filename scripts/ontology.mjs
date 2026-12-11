// Hand-curated layer of the GītāVerse knowledge graph.
//
// Everything here is editorial and must be reviewed by devotees who know Bhagavad-gītā As It Is.
// `anchors` are verses where the idea is taught directly (strong links). `terms` are English words
// matched in Śrīla Prabhupāda's translations, and `sanskrit` are words matched in the word-for-word
// synonyms (weak, automatic links, shown as "mentions").
//
// Verse ids use As It Is numbering; an id inside a joined verse (e.g. 6.13) resolves to its entry (6.13-14).

/** The three groups of six chapters, as Śrīla Prabhupāda explains them. */
export const SECTIONS = [
  { id: "karma", label: "Karma-yoga", subtitle: "Chapters 1–6: action and the self", chapters: [1, 2, 3, 4, 5, 6] },
  { id: "bhakti", label: "Bhakti-yoga", subtitle: "Chapters 7–12: devotional service", chapters: [7, 8, 9, 10, 11, 12] },
  { id: "jnana", label: "Jñāna-yoga", subtitle: "Chapters 13–18: knowledge and its culmination", chapters: [13, 14, 15, 16, 17, 18] },
];

/** The five subjects named in the Introduction to Bhagavad-gītā As It Is. */
export const TRUTHS = [
  {
    id: "isvara",
    label: "Īśvara",
    gloss: "the Supreme Controller",
    terms: ["Supreme Personality of Godhead", "Supreme Lord", "the Supreme", "controller", "Lord of all"],
    sanskrit: ["īśvara", "īśvaraḥ", "bhagavān", "parameśvara", "maheśvara"],
    anchors: ["7.7", "9.10", "10.8", "15.15", "18.61"],
  },
  {
    id: "jiva",
    label: "Jīva",
    gloss: "the living entity, the soul",
    terms: ["living entity", "living entities", "soul", "embodied"],
    sanskrit: ["jīva", "jīva-bhūtaḥ", "dehī", "dehinaḥ", "ātmā"],
    anchors: ["2.13", "2.17", "2.20", "7.5", "15.7"],
  },
  {
    id: "prakrti",
    label: "Prakṛti",
    gloss: "material nature",
    terms: ["material nature", "material energy", "nature"],
    sanskrit: ["prakṛti", "prakṛtiḥ", "prakṛteḥ", "prakṛtim", "māyā"],
    anchors: ["7.4", "9.10", "13.20", "14.3", "14.5"],
  },
  {
    id: "kala",
    label: "Kāla",
    gloss: "eternal time",
    terms: ["time", "annihilation", "day of Brahmā", "destroyer of the worlds"],
    sanskrit: ["kāla", "kālaḥ", "kālena"],
    anchors: ["8.17", "8.18", "10.30", "10.33", "11.32"],
  },
  {
    id: "karma",
    label: "Karma",
    gloss: "activity and its reactions",
    terms: ["work", "activities", "action", "fruitive", "reactions", "duty"],
    sanskrit: ["karma", "karmaṇi", "karmāṇi", "karmaṇaḥ", "kriyā"],
    anchors: ["2.47", "3.9", "4.17", "4.18", "5.10"],
  },
];

/** Core teachings of the Gītā as As It Is presents them. */
export const CONCEPTS = [
  { id: "krsna-supreme", label: "Kṛṣṇa, the Supreme Personality of Godhead", category: "Kṛṣṇa", terms: ["Supreme Personality of Godhead", "source of all"], sanskrit: ["bhagavān", "puruṣottama"], anchors: ["7.7", "10.8", "10.12", "15.18", "11.54"] },
  { id: "avatara", label: "Kṛṣṇa's appearance (avatāra)", category: "Kṛṣṇa", terms: ["advent", "I appear", "I descend", "transcendental nature of My appearance"], sanskrit: ["sambhavāmi", "janma"], anchors: ["4.6", "4.7", "4.8", "4.9"] },
  { id: "universal-form", label: "The universal form (viśva-rūpa)", category: "Kṛṣṇa", terms: ["universal form", "thousand-armed"], sanskrit: ["viśva-rūpa", "rūpam aiśvaram"], anchors: ["11.3", "11.9", "11.16", "11.47"] },
  { id: "opulences", label: "Kṛṣṇa's opulences (vibhūti)", category: "Kṛṣṇa", terms: ["opulence", "opulences"], sanskrit: ["vibhūti", "vibhūtayaḥ"], anchors: ["10.19", "10.20", "10.40", "10.41", "10.42"] },
  { id: "soul", label: "The eternal soul (ātmā)", category: "Self", terms: ["soul", "eternal", "never dies", "embodied"], sanskrit: ["ātmā", "dehī", "dehinaḥ", "śarīriṇaḥ"], anchors: ["2.13", "2.17", "2.20", "2.23", "2.24"] },
  { id: "supersoul", label: "The Supersoul (Paramātmā)", category: "Kṛṣṇa", terms: ["Supersoul", "in everyone's heart", "situated in the heart"], sanskrit: ["paramātmā", "hṛd-deśe", "hṛdi"], anchors: ["13.23", "15.15", "18.61", "6.29", "13.18"] },
  { id: "brahman", label: "Brahman, the impersonal feature", category: "Kṛṣṇa", terms: ["Brahman", "impersonal", "unmanifested"], sanskrit: ["brahma", "brahman", "avyakta"], anchors: ["12.3", "12.5", "14.27", "13.13"] },
  { id: "transmigration", label: "Transmigration and rebirth", category: "Self", terms: ["another body", "new body", "rebirth", "birth and death", "transmigrat"], sanskrit: ["dehāntara", "punar janma"], anchors: ["2.13", "2.22", "8.6", "15.8", "4.5"] },
  { id: "remembrance-at-death", label: "Remembering Kṛṣṇa at death", category: "Self", terms: ["at the time of death", "end of life", "quitting the body", "remembering Me"], sanskrit: ["anta-kāle", "smaran"], anchors: ["8.5", "8.6", "8.7", "8.13", "8.14"] },
  { id: "bhakti", label: "Devotional service (bhakti)", category: "Path", terms: ["devotional service", "devotion", "devotee", "devotees"], sanskrit: ["bhakti", "bhaktyā", "bhaktaḥ", "bhaktāḥ", "mad-bhaktaḥ"], anchors: ["9.14", "9.26", "9.34", "11.54", "18.55"] },
  { id: "surrender", label: "Surrender to Kṛṣṇa (śaraṇāgati)", category: "Path", terms: ["surrender", "surrenders", "take shelter", "taking shelter"], sanskrit: ["prapadyante", "prapadyate", "śaraṇam", "vraja"], anchors: ["7.14", "7.19", "4.11", "15.4", "18.66"] },
  { id: "karma-yoga", label: "Karma-yoga: work without attachment", category: "Path", terms: ["without attachment", "fruits of", "fruitive results", "for the satisfaction of", "work as a sacrifice"], sanskrit: ["phala", "asaktaḥ", "saṅgam tyaktvā"], anchors: ["2.47", "2.48", "3.9", "3.19", "5.10"] },
  { id: "jnana", label: "Transcendental knowledge (jñāna)", category: "Path", terms: ["knowledge", "wisdom", "knower"], sanskrit: ["jñāna", "jñānam", "jñānena", "jñānī"], anchors: ["4.34", "4.36", "4.38", "4.39", "7.19"] },
  { id: "dhyana", label: "Meditation and aṣṭāṅga-yoga", category: "Path", terms: ["meditation", "meditate", "yogī", "yoga practice"], sanskrit: ["yogī", "dhyāna", "yuñjīta"], anchors: ["6.10", "6.13", "6.15", "6.47"] },
  { id: "renunciation", label: "Renunciation (sannyāsa and tyāga)", category: "Path", terms: ["renunciation", "renounced", "renounces"], sanskrit: ["sannyāsa", "sannyāsī", "tyāga", "tyāgī"], anchors: ["5.2", "5.3", "6.1", "18.2", "18.11"] },
  { id: "sacrifice", label: "Sacrifice (yajña)", category: "Path", terms: ["sacrifice", "sacrifices"], sanskrit: ["yajña", "yajñaḥ", "yajñārthāt"], anchors: ["3.9", "3.10", "3.14", "4.25", "4.33"] },
  { id: "dharma", label: "Duty and occupation (svadharma)", category: "Path", terms: ["prescribed duties", "duty", "occupational", "religious principles"], sanskrit: ["dharma", "sva-dharma", "sva-karma"], anchors: ["2.31", "3.35", "18.45", "18.47"] },
  { id: "faith", label: "Faith (śraddhā)", category: "Path", terms: ["faith", "faithful"], sanskrit: ["śraddhā", "śraddhayā", "śraddhāvān"], anchors: ["4.39", "6.47", "17.2", "17.3"] },
  { id: "guru", label: "Approaching a spiritual master", category: "Path", terms: ["spiritual master", "self-realized souls", "disciplic succession"], sanskrit: ["guru", "ācārya", "paramparā"], anchors: ["4.2", "4.34", "13.8"] },
  { id: "modes", label: "The three modes of nature (guṇas)", category: "Nature", terms: ["mode of goodness", "mode of passion", "mode of ignorance", "modes of material nature", "three modes"], sanskrit: ["guṇa", "guṇaiḥ", "sattva", "rajas", "tamas"], anchors: ["3.27", "7.13", "14.5", "14.6", "14.19"] },
  { id: "maya", label: "Illusion (māyā)", category: "Nature", terms: ["illusion", "illusory", "bewildered", "deluded"], sanskrit: ["māyā", "māyayā", "moha", "mohita"], anchors: ["7.14", "7.15", "7.25", "18.61"] },
  { id: "lust", label: "Lust, the all-devouring enemy (kāma)", category: "Nature", terms: ["lust", "desire", "sense gratification"], sanskrit: ["kāma", "kāmaḥ", "kāmāt"], anchors: ["2.62", "3.37", "3.39", "3.41", "16.21"] },
  { id: "anger", label: "Anger (krodha)", category: "Nature", terms: ["anger", "wrath"], sanskrit: ["krodha", "krodhaḥ", "krodhāt"], anchors: ["2.63", "3.37", "16.21", "5.26"] },
  { id: "mind", label: "Controlling the mind", category: "Self", terms: ["the mind", "control of the mind", "restless", "senses"], sanskrit: ["manaḥ", "manas", "indriya", "indriyāṇi"], anchors: ["6.5", "6.6", "6.26", "6.34", "6.35"] },
  { id: "equanimity", label: "Equanimity and the steady mind", category: "Self", terms: ["equipoised", "equal", "steady", "fixed in", "happiness and distress"], sanskrit: ["sama", "samatvam", "sthita-prajña", "sthita-dhīḥ"], anchors: ["2.14", "2.38", "2.48", "2.55", "2.56"] },
  { id: "divine-demoniac", label: "Divine and demoniac natures", category: "Nature", terms: ["demoniac", "demons", "divine nature", "godly"], sanskrit: ["āsura", "āsurīm", "daivī"], anchors: ["16.1", "16.4", "16.5", "16.19", "9.13"] },
  { id: "spiritual-world", label: "The spiritual world, Kṛṣṇa's abode", category: "Goal", terms: ["My abode", "supreme abode", "spiritual sky", "never returns", "eternal abode"], sanskrit: ["dhāma", "param dhāma", "mad-dhāma"], anchors: ["8.15", "8.16", "8.21", "15.6", "18.62"] },
  { id: "liberation", label: "Liberation and the supreme goal", category: "Goal", terms: ["liberation", "liberated", "freed from", "perfection"], sanskrit: ["mokṣa", "mukta", "saṁsiddhim", "siddhim"], anchors: ["4.9", "8.15", "14.20", "14.26", "18.55"] },
  { id: "austerity-charity", label: "Austerity, charity and food in the modes", category: "Nature", terms: ["austerity", "austerities", "charity", "foods", "food"], sanskrit: ["tapaḥ", "tapas", "dāna", "āhāra"], anchors: ["17.7", "17.8", "17.14", "17.20"] },
];

/** Everyday situations people bring to the Gītā, for Ask and the cosmos. */
export const SITUATIONS = [
  { id: "grief", label: "Grief and loss", words: ["grief", "grieving", "lost", "loss", "died", "death of", "passed away", "mourning", "miss my", "bereave", "sad"], anchors: ["2.11", "2.13", "2.20", "2.25", "2.27"] },
  { id: "fear", label: "Fear and anxiety", words: ["fear", "afraid", "anxiety", "anxious", "worried", "worry", "nervous", "panic", "scared", "uncertain"], anchors: ["18.66", "2.40", "9.22", "4.10", "6.14"] },
  { id: "anger", label: "Anger", words: ["anger", "angry", "rage", "irritated", "furious", "frustrated", "resent"], anchors: ["2.62", "2.63", "16.21", "5.23", "5.26"] },
  { id: "desire", label: "Temptation and desire", words: ["lust", "temptation", "tempted", "craving", "addiction", "addicted", "desire", "porn", "greed"], anchors: ["3.37", "3.39", "3.41", "3.43", "2.59"] },
  { id: "duty", label: "Confused about what to do", words: ["confused", "confusion", "duty", "decision", "dilemma", "what should i do", "career", "choose", "right thing"], anchors: ["2.7", "3.35", "18.47", "2.31", "18.63"] },
  { id: "restless-mind", label: "A restless mind", words: ["mind", "restless", "distracted", "focus", "concentrate", "overthinking", "thoughts", "mind wanders", "meditation"], anchors: ["6.5", "6.6", "6.26", "6.34", "6.35"] },
  { id: "results", label: "Pressure about results", words: ["result", "results", "exam", "success", "failure", "fail", "pressure", "stress", "work", "job", "expectations", "outcome"], anchors: ["2.47", "2.48", "5.10", "3.30", "18.57"] },
  { id: "death", label: "Facing death", words: ["death", "dying", "die", "afterlife", "mortality", "old age", "illness"], anchors: ["2.20", "2.22", "2.27", "8.5", "8.6"] },
  { id: "purpose", label: "Searching for purpose", words: ["purpose", "meaning", "why am i", "who am i", "goal of life", "point of life", "empty"], anchors: ["7.19", "8.15", "9.34", "15.7", "18.55"] },
  { id: "despondency", label: "Despondency and giving up", words: ["depressed", "hopeless", "give up", "giving up", "weak", "despair", "no energy", "lazy", "tired of"], anchors: ["2.2", "2.3", "18.58", "6.5", "18.78"] },
  { id: "pride", label: "Pride and ego", words: ["pride", "proud", "ego", "arrogant", "arrogance", "superior", "credit"], anchors: ["3.27", "13.8", "16.4", "16.18", "18.17"] },
  { id: "envy", label: "Envy and hatred", words: ["envy", "envious", "jealous", "jealousy", "hate", "hatred", "enemy"], anchors: ["12.13", "16.19", "5.18", "6.9", "9.29"] },
  { id: "alone", label: "Feeling alone or unprotected", words: ["alone", "lonely", "loneliness", "unprotected", "nobody", "abandoned", "unloved"], anchors: ["9.22", "9.29", "9.31", "18.65", "5.29"] },
  { id: "peace", label: "Longing for peace", words: ["peace", "peaceful", "calm", "happiness", "happy", "content", "satisfied"], anchors: ["2.66", "2.70", "2.71", "5.29", "5.12"] },
  { id: "sin", label: "Guilt and past mistakes", words: ["guilt", "guilty", "sin", "sinful", "mistake", "mistakes", "regret", "forgive", "shame"], anchors: ["4.36", "9.30", "9.31", "18.66", "5.17"] },
];

/** The heart of the book: shown at the centre of the cosmos. */
export const CORE_VERSES = ["10.8", "10.9", "10.10", "10.11", "18.65", "18.66"];

export const SPEAKERS = [
  { id: "krsna", label: "Śrī Kṛṣṇa", match: ["śrī-bhagavān"] },
  { id: "arjuna", label: "Arjuna", match: ["arjuna"] },
  { id: "sanjaya", label: "Sañjaya", match: ["sañjaya"] },
  { id: "dhrtarastra", label: "Dhṛtarāṣṭra", match: ["dhṛtarāṣṭra"] },
  { id: "duryodhana", label: "Duryodhana", match: [] },
];

/** Verses spoken by someone other than the last "uvāca" heading. */
export const SPEAKER_OVERRIDES = {
  "1.3": "duryodhana", "1.4": "duryodhana", "1.5": "duryodhana", "1.6": "duryodhana", "1.7": "duryodhana",
  "1.8": "duryodhana", "1.9": "duryodhana", "1.10": "duryodhana", "1.11": "duryodhana",
};

/**
 * The 19 philosophical domains (tattvas and themes) of the master brief. The first five are the
 * five truths above and keep their anchors and terms. Each other domain is reached only through the
 * teachings and situations placed in it below; a domain with nothing placed in it yet stays in this
 * list but is left out of the graph, rather than being linked to verses just to fill it.
 */
export const DOMAINS = [
  { id: "isvara", label: "Īśvara-tattva", gloss: "the Supreme Controller", truth: "isvara" },
  { id: "jiva", label: "Jīva-tattva", gloss: "the living entity, the soul", truth: "jiva" },
  { id: "prakrti", label: "Prakṛti-tattva", gloss: "material nature", truth: "prakrti" },
  { id: "karma", label: "Karma-tattva", gloss: "activity and its reactions", truth: "karma" },
  { id: "kala", label: "Kāla-tattva", gloss: "eternal time", truth: "kala" },
  { id: "dharma", label: "Dharma-tattva", gloss: "duty and religious principles" },
  { id: "yoga", label: "Yoga-tattva", gloss: "the yoga systems" },
  { id: "bhakti", label: "Bhakti-tattva", gloss: "devotional service" },
  { id: "moksa", label: "Mokṣa-tattva", gloss: "liberation and the supreme destination" },
  { id: "jnana", label: "Jñāna-tattva", gloss: "transcendental knowledge" },
  { id: "mind", label: "Mind and intelligence", gloss: "manas and buddhi" },
  { id: "ego", label: "Ego and identity", gloss: "false ego and the real self" },
  { id: "modes", label: "Three modes of material nature", gloss: "sattva, rajas, tamas" },
  { id: "emotions", label: "Human emotions", gloss: "lust, anger, grief, fear" },
  { id: "character", label: "Character and virtues", gloss: "divine and demoniac qualities" },
  { id: "discipline", label: "Habits and discipline", gloss: "regulation and renunciation" },
  { id: "relationships", label: "Relationships", gloss: "family, friends and others" },
  { id: "society", label: "Social responsibility", gloss: "duty toward society" },
  { id: "growth", label: "Spiritual development", gloss: "progress on the path" },
];

/** Where each teaching and life situation sits in the domains. Editorial: for devotee review. */
export const PLACEMENT = {
  "concept:krsna-supreme": "isvara",
  "concept:avatara": "isvara",
  "concept:universal-form": "isvara",
  "concept:opulences": "isvara",
  "concept:supersoul": "isvara",
  "concept:brahman": "isvara",
  "concept:soul": "jiva",
  "concept:transmigration": "jiva",
  "concept:maya": "prakrti",
  "concept:sacrifice": "karma",
  "concept:dharma": "dharma",
  "concept:karma-yoga": "yoga",
  "concept:dhyana": "yoga",
  "concept:bhakti": "bhakti",
  "concept:surrender": "bhakti",
  "concept:remembrance-at-death": "bhakti",
  "concept:liberation": "moksa",
  "concept:spiritual-world": "moksa",
  "concept:jnana": "jnana",
  "concept:guru": "jnana",
  "concept:mind": "mind",
  "concept:equanimity": "mind",
  "concept:modes": "modes",
  "concept:austerity-charity": "modes",
  "concept:lust": "emotions",
  "concept:anger": "emotions",
  "concept:divine-demoniac": "character",
  "concept:faith": "character",
  "concept:renunciation": "discipline",
  "situation:grief": "emotions",
  "situation:fear": "emotions",
  "situation:anger": "emotions",
  "situation:despondency": "emotions",
  "situation:envy": "emotions",
  "situation:alone": "emotions",
  "situation:desire": "discipline",
  "situation:restless-mind": "mind",
  "situation:pride": "ego",
  "situation:duty": "dharma",
  "situation:results": "karma",
  "situation:death": "kala",
  "situation:purpose": "growth",
  "situation:peace": "growth",
  "situation:sin": "growth",
};
