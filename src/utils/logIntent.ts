const NUMBER = /\d|\b(one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|\w+teen|twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety|hundred)\b/i;

// Words that can turn a question into something to log: "I had rice, is that okay?"
const LOGGING_WORDS = /\b(ate|eaten|eating|had|having|drank|drunk|drinking|finished|just|log|record|add|save|track|note|put|kumain|kinain|kumakain|uminom|ininom|nakain|i-?log|ilagay|idagdag)\b/i;

const GREETING = /^(hi|hey|hello|yo|good (morning|afternoon|evening|day)|thanks|thank you|thank you so much|okay|ok|great|cool|nice|bye|goodbye|kumusta|kamusta|salamat|magandang (umaga|tanghali|hapon|gabi))( (there|po|buddy|buddybetes|again|so much))*$/i;

const QUESTION = /\?\s*$|^(what|what's|why|how|when|where|who|which|can|could|should|would|will|is|are|do|does|did|tell me|explain|ano|bakit|paano|kailan|pwede|puwede)\b/i;

const COMMAND = /\b(log|logging|record|add|save|track|note|put|i-?log|ilagay|idagdag)\b/i;

// Questions about a number, like "is 120 okay?" or "normal ba ang 120?". Kept narrower than QUESTION
// so that "when I woke up it was 120" and "my sugar is 180, is that bad?" still count as readings.
const NUMBER_QUESTION = /^((hi|hey|hello|so|and|but|um|uh|okay|ok|buddy|buddybetes)[\s,]+)*(is|are|does|what|what's|why|how|should|(can|could|would) (?!you\b)|(can|could|would) you (tell|explain)|(normal|okay|ok|mataas|mababa|delikado)( lang)?( po)? ba)\b/i;

/**
 * True for greetings and plain questions, which can go straight to the assistant.
 * Anything doubtful returns false so the AI still checks it for a reading or a meal.
 */
export const isClearlyNotALog = (text: string): boolean => {
  const message = text.trim().replace(/’/g, "'");
  if (NUMBER.test(message) && NUMBER_QUESTION.test(message) && !COMMAND.test(message)) return true;
  if (NUMBER.test(message) || LOGGING_WORDS.test(message)) return false;
  const plain = message.replace(/[.,!?]+/g, ' ').replace(/\s+/g, ' ').trim();
  return GREETING.test(plain) || QUESTION.test(message);
};
