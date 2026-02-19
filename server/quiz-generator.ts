// Quiz Question Generator - Creates trivia questions from lore entries
import { destinyLore, LoreEntry, loreCategories } from "./lore-data";

export type QuestionType = "multiple_choice" | "true_false" | "fill_blank";
export type Difficulty = "acolyte" | "knight" | "wizard";

export interface QuizQuestion {
  id: string;
  loreEntryId: string;
  category: string;
  type: QuestionType;
  difficulty: Difficulty;
  question: string;
  correctAnswer: string;
  options?: string[]; // For multiple choice
  hint?: string;
  points: number;
}

// Question templates for generating questions from lore
const questionTemplates = {
  // Who/What questions
  identity: [
    "Who is {subject}?",
    "What is {subject}?",
    "What role does {subject} play in Destiny lore?",
  ],
  // Association questions
  association: [
    "Which faction is {subject} associated with?",
    "{subject} is connected to which group?",
    "What species/race is {subject}?",
  ],
  // Event questions
  event: [
    "What happened during {event}?",
    "When did {event} occur?",
    "What caused {event}?",
  ],
  // Location questions
  location: [
    "Where is {location} located?",
    "What is significant about {location}?",
    "Which faction controls {location}?",
  ],
  // True/False templates
  trueFalse: [
    "{statement}",
  ],
  // Fill in the blank
  fillBlank: [
    "Complete the sentence: {sentence_with_blank}",
  ],
};

// Extract key facts from lore content for question generation
function extractKeyFacts(entry: LoreEntry): string[] {
  const content = entry.content;
  const sentences = content.split(/[.!?]+/).filter(s => s.trim().length > 20);
  return sentences.slice(0, 5); // Take first 5 meaningful sentences
}

// Generate wrong answers based on category
function generateWrongAnswers(correctAnswer: string, category: string, count: number = 3): string[] {
  const wrongAnswers: string[] = [];
  
  // Category-specific wrong answer pools
  const answerPools: Record<string, string[]> = {
    "Guardians": ["Titan", "Hunter", "Warlock", "Ghost", "Lightbearer", "Risen"],
    "The Hive": ["Thrall", "Acolyte", "Knight", "Wizard", "Ogre", "Oryx", "Savathûn", "Xivu Arath", "Crota"],
    "The Fallen": ["Dreg", "Vandal", "Captain", "Kell", "Archon", "Servitor", "Eramis", "Mithrax", "Variks"],
    "The Vex": ["Goblin", "Hobgoblin", "Minotaur", "Hydra", "Cyclops", "Wyvern", "Atheon", "Panoptes"],
    "The Cabal": ["Legionary", "Phalanx", "Centurion", "Colossus", "Psion", "Ghaul", "Calus", "Caiatl"],
    "The Darkness": ["The Witness", "Pyramid", "Disciple", "Rhulk", "Nezarec", "The Veil"],
    "The Traveler": ["Light", "Ghost", "Gardener", "Sphere", "Great Machine"],
    "Weapons": ["Gjallarhorn", "Thorn", "Last Word", "Ace of Spades", "Whisper", "Outbreak", "Xenophage"],
    "Raids": ["Vault of Glass", "King's Fall", "Last Wish", "Deep Stone Crypt", "Vow of the Disciple"],
    "Locations": ["Tower", "Last City", "EDZ", "Nessus", "Europa", "Dreaming City", "Moon", "Neomuna"],
    "Characters": ["Zavala", "Ikora", "Cayde-6", "Saint-14", "Eris Morn", "The Drifter", "Mara Sov"],
  };

  // Get pool for this category or use generic
  const pool = answerPools[category] || [
    "The Traveler", "The Darkness", "Guardians", "The Hive", "The Fallen",
    "The Vex", "The Cabal", "Golden Age", "The Collapse", "The Last City"
  ];

  // Filter out the correct answer and pick random wrong ones
  const filteredPool = pool.filter(a => 
    a.toLowerCase() !== correctAnswer.toLowerCase() &&
    !correctAnswer.toLowerCase().includes(a.toLowerCase())
  );

  while (wrongAnswers.length < count && filteredPool.length > 0) {
    const idx = Math.floor(Math.random() * filteredPool.length);
    const answer = filteredPool.splice(idx, 1)[0];
    if (!wrongAnswers.includes(answer)) {
      wrongAnswers.push(answer);
    }
  }

  // If we don't have enough, add generic wrong answers
  const genericWrong = ["Unknown", "None of the above", "All of the above", "The Nine", "SIVA"];
  while (wrongAnswers.length < count) {
    const generic = genericWrong[wrongAnswers.length % genericWrong.length];
    if (!wrongAnswers.includes(generic) && generic !== correctAnswer) {
      wrongAnswers.push(generic);
    } else {
      break;
    }
  }

  return wrongAnswers;
}

// Shuffle array
function shuffleArray<T>(array: T[]): T[] {
  const shuffled = [...array];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

// Generate a multiple choice question from a lore entry
function generateMultipleChoice(entry: LoreEntry, difficulty: Difficulty): QuizQuestion {
  const facts = extractKeyFacts(entry);
  const fact = facts[Math.floor(Math.random() * facts.length)] || entry.content.slice(0, 200);
  
  // Create question based on entry type
  let question: string;
  let correctAnswer: string;
  
  // Different question styles based on category
  if (entry.category === "Characters" || entry.tags.some(t => ["zavala", "ikora", "cayde", "saint-14", "eris"].includes(t))) {
    question = `What is ${entry.title} known for in Destiny lore?`;
    correctAnswer = fact.trim();
  } else if (entry.category === "Weapons" || entry.tags.includes("exotic")) {
    question = `What is special about the exotic weapon ${entry.title}?`;
    correctAnswer = fact.trim();
  } else if (entry.category === "Raids" || entry.category === "Dungeons") {
    question = `In the ${entry.category.toLowerCase()} "${entry.title}", what is the main threat?`;
    correctAnswer = fact.trim();
  } else if (entry.category.includes("Hive") || entry.category.includes("Fallen") || entry.category.includes("Vex") || entry.category.includes("Cabal")) {
    question = `What is true about ${entry.title}?`;
    correctAnswer = fact.trim();
  } else {
    question = `According to Destiny lore, what is ${entry.title}?`;
    correctAnswer = fact.trim();
  }

  // Truncate long answers
  if (correctAnswer.length > 150) {
    correctAnswer = correctAnswer.slice(0, 147) + "...";
  }

  // Generate wrong answers
  const wrongAnswers = generateWrongAnswers(entry.title, entry.category);
  
  // For harder difficulties, make wrong answers more plausible
  const options = shuffleArray([correctAnswer, ...wrongAnswers]);

  const points = difficulty === "acolyte" ? 10 : difficulty === "knight" ? 20 : 30;

  return {
    id: `mc-${entry.id}-${Date.now()}`,
    loreEntryId: entry.id,
    category: entry.category,
    type: "multiple_choice",
    difficulty,
    question,
    correctAnswer,
    options,
    hint: entry.tags.slice(0, 3).join(", "),
    points,
  };
}

// Generate a true/false question
function generateTrueFalse(entry: LoreEntry, difficulty: Difficulty): QuizQuestion {
  const facts = extractKeyFacts(entry);
  const fact = facts[Math.floor(Math.random() * facts.length)] || entry.content.slice(0, 150);
  
  // 50% chance to make it false
  const isTrue = Math.random() > 0.5;
  let statement: string;
  
  if (isTrue) {
    statement = fact.trim();
    if (statement.length > 150) {
      statement = statement.slice(0, 147) + "...";
    }
  } else {
    // Create a false statement by swapping key terms
    const falseSwaps: Record<string, string> = {
      "Light": "Darkness",
      "Darkness": "Light",
      "Traveler": "Witness",
      "Witness": "Traveler",
      "Guardian": "Lightless",
      "Hive": "Fallen",
      "Fallen": "Cabal",
      "Cabal": "Vex",
      "Vex": "Hive",
      "Solar": "Void",
      "Arc": "Stasis",
      "Void": "Strand",
    };
    
    statement = fact.trim();
    for (const [original, replacement] of Object.entries(falseSwaps)) {
      if (statement.includes(original)) {
        statement = statement.replace(original, replacement);
        break;
      }
    }
    if (statement.length > 150) {
      statement = statement.slice(0, 147) + "...";
    }
  }

  const points = difficulty === "acolyte" ? 5 : difficulty === "knight" ? 10 : 15;

  return {
    id: `tf-${entry.id}-${Date.now()}`,
    loreEntryId: entry.id,
    category: entry.category,
    type: "true_false",
    difficulty,
    question: `True or False: ${statement}`,
    correctAnswer: isTrue ? "True" : "False",
    options: ["True", "False"],
    hint: `This is about ${entry.title}`,
    points,
  };
}

// Generate a fill-in-the-blank question
function generateFillBlank(entry: LoreEntry, difficulty: Difficulty): QuizQuestion {
  // Use the title as the blank
  const content = entry.content;
  const titleLower = entry.title.toLowerCase();
  
  // Find a sentence containing the title
  const sentences = content.split(/[.!?]+/);
  let targetSentence = sentences.find(s => s.toLowerCase().includes(titleLower));
  
  if (!targetSentence) {
    targetSentence = sentences[0];
  }
  
  // Replace the title with a blank
  const blankSentence = targetSentence
    .replace(new RegExp(entry.title, "gi"), "_____")
    .trim();

  const points = difficulty === "acolyte" ? 15 : difficulty === "knight" ? 25 : 40;

  return {
    id: `fb-${entry.id}-${Date.now()}`,
    loreEntryId: entry.id,
    category: entry.category,
    type: "fill_blank",
    difficulty,
    question: `Fill in the blank: "${blankSentence}"`,
    correctAnswer: entry.title,
    hint: `Category: ${entry.category}`,
    points,
  };
}

// Main function to generate a quiz
export function generateQuiz(
  questionCount: number = 10,
  difficulty: Difficulty = "acolyte",
  categories?: string[]
): QuizQuestion[] {
  const questions: QuizQuestion[] = [];
  
  // Filter lore entries by category if specified
  let availableLore = [...destinyLore];
  if (categories && categories.length > 0) {
    availableLore = availableLore.filter(e => categories.includes(e.category));
  }
  
  // Shuffle available lore
  availableLore = shuffleArray(availableLore);
  
  // Generate questions
  for (let i = 0; i < questionCount && availableLore.length > 0; i++) {
    const entry = availableLore.pop()!;
    
    // Determine question type based on difficulty
    let questionType: QuestionType;
    const rand = Math.random();
    
    if (difficulty === "acolyte") {
      // Easier: more true/false, some multiple choice
      questionType = rand < 0.4 ? "true_false" : "multiple_choice";
    } else if (difficulty === "knight") {
      // Medium: mix of all types
      questionType = rand < 0.3 ? "true_false" : rand < 0.7 ? "multiple_choice" : "fill_blank";
    } else {
      // Hard: more fill-in-blank and multiple choice
      questionType = rand < 0.2 ? "true_false" : rand < 0.5 ? "fill_blank" : "multiple_choice";
    }
    
    let question: QuizQuestion;
    switch (questionType) {
      case "true_false":
        question = generateTrueFalse(entry, difficulty);
        break;
      case "fill_blank":
        question = generateFillBlank(entry, difficulty);
        break;
      default:
        question = generateMultipleChoice(entry, difficulty);
    }
    
    questions.push(question);
  }
  
  return questions;
}

// Get a single random question
export function getRandomQuestion(difficulty: Difficulty = "acolyte", category?: string): QuizQuestion {
  const quiz = generateQuiz(1, difficulty, category ? [category] : undefined);
  return quiz[0];
}

// Get available categories for quiz
export function getQuizCategories(): { id: string; name: string; count: number }[] {
  const categoryCounts: Record<string, number> = {};
  
  destinyLore.forEach(entry => {
    categoryCounts[entry.category] = (categoryCounts[entry.category] || 0) + 1;
  });
  
  return Object.entries(categoryCounts)
    .map(([category, count]) => ({
      id: category.toLowerCase().replace(/\s+/g, "-"),
      name: category,
      count,
    }))
    .sort((a, b) => b.count - a.count);
}

// Calculate rank based on total score
export function calculateRank(totalScore: number): string {
  if (totalScore >= 10000) return "Lore Master";
  if (totalScore >= 5000) return "Chronicler";
  if (totalScore >= 2500) return "Lore Scholar";
  if (totalScore >= 1000) return "Veteran";
  if (totalScore >= 500) return "Guardian";
  if (totalScore >= 200) return "Risen";
  if (totalScore >= 50) return "Lightbearer";
  return "Kinderguardian";
}

// Ghost commentary for quiz results
export function getGhostCommentary(score: number, total: number, difficulty: Difficulty): string {
  const percentage = (score / total) * 100;
  
  const comments = {
    perfect: [
      "Incredible, Guardian! You know the lore better than I do!",
      "Flawless! The Cryptarchs would be impressed.",
      "Perfect score! You truly are a Chronicler.",
    ],
    excellent: [
      "Excellent work, Guardian! Your knowledge of the Light is strong.",
      "Very impressive! Ikora would approve of your studies.",
      "Outstanding! You've clearly been reading the Archives.",
    ],
    good: [
      "Well done, Guardian. Keep studying and you'll master this.",
      "Good effort! There's always more lore to discover.",
      "Not bad! The Traveler's history is vast.",
    ],
    average: [
      "Keep at it, Guardian. Knowledge is a weapon too.",
      "There's room for improvement. Perhaps visit the Archives?",
      "The lore is deep, Guardian. Don't give up.",
    ],
    poor: [
      "Don't worry, Guardian. Even Cayde didn't know everything.",
      "The journey of a thousand miles... starts with reading more lore tabs.",
      "Perhaps start with the basics? I can help!",
    ],
  };
  
  let category: keyof typeof comments;
  if (percentage === 100) category = "perfect";
  else if (percentage >= 80) category = "excellent";
  else if (percentage >= 60) category = "good";
  else if (percentage >= 40) category = "average";
  else category = "poor";
  
  // Add difficulty modifier
  const difficultyBonus = difficulty === "wizard" ? " On Wizard difficulty, no less!" : 
                          difficulty === "knight" ? " Knight difficulty is no joke." : "";
  
  const commentList = comments[category];
  return commentList[Math.floor(Math.random() * commentList.length)] + difficultyBonus;
}


// Seeded random number generator for deterministic daily quizzes
function seededRandom(seed: number): () => number {
  return function() {
    seed = (seed * 1103515245 + 12345) & 0x7fffffff;
    return seed / 0x7fffffff;
  };
}

// Get today's date string in YYYY-MM-DD format (UTC)
export function getTodayDateString(): string {
  const now = new Date();
  return `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, '0')}-${String(now.getUTCDate()).padStart(2, '0')}`;
}

// Convert date string to numeric seed
function dateToSeed(dateStr: string): number {
  let hash = 0;
  for (let i = 0; i < dateStr.length; i++) {
    const char = dateStr.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash;
  }
  return Math.abs(hash);
}

// Seeded shuffle array
function seededShuffleArray<T>(array: T[], random: () => number): T[] {
  const result = [...array];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

// Generate daily challenge quiz - same questions for all users on the same day
export function generateDailyChallenge(dateStr?: string): {
  date: string;
  questions: QuizQuestion[];
  difficulty: Difficulty;
  timeLimit: number;
} {
  const date = dateStr || getTodayDateString();
  const seed = dateToSeed(date);
  const random = seededRandom(seed);
  
  // Determine difficulty based on day of week (harder on weekends)
  const dayOfWeek = new Date(date).getUTCDay();
  const difficulty: Difficulty = dayOfWeek === 0 || dayOfWeek === 6 ? "wizard" : 
                                  dayOfWeek === 3 || dayOfWeek === 5 ? "knight" : "acolyte";
  
  // Fixed 10 questions for daily challenge
  const questionCount = 10;
  
  // Shuffle lore entries with seed
  const shuffledLore = seededShuffleArray([...destinyLore], random);
  
  const questions: QuizQuestion[] = [];
  
  for (let i = 0; i < questionCount && i < shuffledLore.length; i++) {
    const entry = shuffledLore[i];
    
    // Determine question type based on seeded random
    const typeRand = random();
    let questionType: QuestionType;
    if (difficulty === "acolyte") {
      questionType = typeRand < 0.4 ? "true_false" : "multiple_choice";
    } else if (difficulty === "knight") {
      questionType = typeRand < 0.3 ? "true_false" : typeRand < 0.7 ? "multiple_choice" : "fill_blank";
    } else {
      questionType = typeRand < 0.2 ? "true_false" : typeRand < 0.5 ? "fill_blank" : "multiple_choice";
    }
    
    // Generate question based on type (using seeded generation)
    const question = generateSeededQuestion(entry, difficulty, questionType, random, `daily-${date}-${i}`);
    questions.push(question);
  }
  
  // Time limit based on difficulty
  const timeLimit = difficulty === "acolyte" ? 45 : difficulty === "knight" ? 30 : 20;
  
  return {
    date,
    questions,
    difficulty,
    timeLimit,
  };
}

// Generate a question with seeded randomness
function generateSeededQuestion(
  entry: LoreEntry,
  difficulty: Difficulty,
  type: QuestionType,
  random: () => number,
  id: string
): QuizQuestion {
  const points = type === "multiple_choice" 
    ? (difficulty === "acolyte" ? 10 : difficulty === "knight" ? 20 : 30)
    : type === "true_false"
    ? (difficulty === "acolyte" ? 5 : difficulty === "knight" ? 10 : 15)
    : (difficulty === "acolyte" ? 15 : difficulty === "knight" ? 25 : 40);
  
  if (type === "true_false") {
    const isTrue = random() > 0.5;
    const statement = isTrue 
      ? `${entry.title} is associated with ${entry.category}.`
      : `${entry.title} is associated with ${getWrongCategory(entry.category, random)}.`;
    
    return {
      id,
      loreEntryId: entry.id,
      category: entry.category,
      type: "true_false",
      difficulty,
      question: statement,
      correctAnswer: isTrue ? "True" : "False",
      options: ["True", "False"],
      points,
    };
  }
  
  if (type === "fill_blank") {
    const words = entry.title.split(" ");
    if (words.length > 1) {
      const blankIndex = Math.floor(random() * words.length);
      const answer = words[blankIndex];
      words[blankIndex] = "_____";
      
      return {
        id,
        loreEntryId: entry.id,
        category: entry.category,
        type: "fill_blank",
        difficulty,
        question: `Complete the name: ${words.join(" ")}`,
        correctAnswer: answer,
        options: [],
        points,
      };
    }
  }
  
  // Default to multiple choice
  const wrongAnswers = getSeededWrongAnswers(entry.title, entry.category, 3, random);
  const options = seededShuffleArray([entry.title, ...wrongAnswers], random);
  
  return {
    id,
    loreEntryId: entry.id,
    category: entry.category,
    type: "multiple_choice",
    difficulty,
    question: `Which of the following is associated with ${entry.category}?`,
    correctAnswer: entry.title,
    options,
    points,
  };
}

// Get wrong category for true/false questions
function getWrongCategory(correctCategory: string, random: () => number): string {
  const categories = Object.keys(loreCategories).filter(c => c !== correctCategory);
  return categories[Math.floor(random() * categories.length)];
}

// Get seeded wrong answers
function getSeededWrongAnswers(correctAnswer: string, category: string, count: number, random: () => number): string[] {
  const answerPools: Record<string, string[]> = {
    "Guardians": ["Titan", "Hunter", "Warlock", "Ghost", "Lightbearer"],
    "The Hive": ["Thrall", "Acolyte", "Knight", "Wizard", "Oryx", "Savathûn"],
    "The Fallen": ["Dreg", "Vandal", "Captain", "Kell", "Eramis", "Mithrax"],
    "The Vex": ["Goblin", "Hobgoblin", "Minotaur", "Hydra", "Atheon"],
    "The Cabal": ["Legionary", "Phalanx", "Centurion", "Ghaul", "Calus"],
    "The Darkness": ["The Witness", "Pyramid", "Rhulk", "Nezarec"],
    "Weapons": ["Gjallarhorn", "Thorn", "Last Word", "Ace of Spades", "Whisper"],
    "Raids": ["Vault of Glass", "King's Fall", "Last Wish", "Deep Stone Crypt"],
    "Characters": ["Zavala", "Ikora", "Cayde-6", "Saint-14", "Eris Morn"],
  };
  
  const pool = answerPools[category] || [
    "The Traveler", "The Darkness", "Guardians", "The Hive", "The Fallen"
  ];
  
  const filtered = pool.filter(a => a.toLowerCase() !== correctAnswer.toLowerCase());
  const shuffled = seededShuffleArray(filtered, random);
  return shuffled.slice(0, count);
}

// Check if user has completed today's daily challenge
export function getDailyChallengeId(dateStr?: string): string {
  const date = dateStr || getTodayDateString();
  return `daily-${date}`;
}

// Get lore entry by ID for deep linking
export function getLoreEntryById(id: string): LoreEntry | undefined {
  return destinyLore.find(entry => entry.id === id);
}

// Get all lore entries for browsing
export function getAllLoreEntries(): LoreEntry[] {
  return destinyLore;
}

// Get lore entries by category
export function getLoreEntriesByCategory(category: string): LoreEntry[] {
  return destinyLore.filter(entry => entry.category === category);
}
