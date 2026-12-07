/**
 * Evaluates a user's answer against a question's ground truth and keyword rubric.
 */
function gradeQuestion(question) {
  const userRaw = (question.user_answer || '').trim();
  if (!userRaw) {
    return { isCorrect: false };
  }

  const type = question.question_type;
  const correctRaw = (question.correct_answer || '').trim();

  if (type === 'MCQ' || type === 'True/False') {
    return {
      isCorrect: userRaw.toLowerCase() === correctRaw.toLowerCase()
    };
  }

  // Short Answer or Long Answer: check exact/substring match or keyword coverage
  const normalizedUser = userRaw.toLowerCase();
  const normalizedCorrect = correctRaw.toLowerCase();

  if (normalizedUser === normalizedCorrect || normalizedUser.includes(normalizedCorrect)) {
    return { isCorrect: true };
  }

  let keywords = [];
  if (Array.isArray(question.keywords)) {
    keywords = question.keywords;
  } else if (typeof question.keywords === 'string' && question.keywords) {
    try {
      keywords = JSON.parse(question.keywords);
    } catch {
      keywords = [];
    }
  }

  if (keywords.length > 0) {
    const matched = keywords.filter((kw) => normalizedUser.includes(String(kw).toLowerCase()));
    const requiredMatches = type === 'Long Answer' ? Math.min(2, keywords.length) : 1;
    if (matched.length >= requiredMatches && userRaw.length >= 1) {
      return { isCorrect: true };
    }
  }

  // Fallback token overlap for substantive free-form answers
  const stopWords = new Set(['the', 'and', 'for', 'with', 'that', 'this', 'from', 'into', 'are', 'was']);
  const tokens = normalizedCorrect
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 3 && !stopWords.has(w));

  if (tokens.length > 0) {
    const hits = tokens.filter((t) => normalizedUser.includes(t));
    if (hits.length / tokens.length >= 0.35) {
      return { isCorrect: true };
    }
  }

  return { isCorrect: false };
}

module.exports = { gradeQuestion };
