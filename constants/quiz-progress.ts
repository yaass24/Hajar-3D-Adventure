// Stable topic IDs preserve partial progress when the question bank grows.
export interface QuizSave { version: 2; answered: string[]; currentId: string }
const LEGACY_IDS = ['oasis', 'qarah', 'unesco'];

export function resumeQuiz(saved: unknown, ids: string[]) {
  if (!ids.length) throw new Error('Question bank must not be empty');
  let answered: string[] = [];
  let currentId: string | undefined;
  if (typeof saved === 'number' && Number.isFinite(saved)) {
    answered = LEGACY_IDS.slice(0, Math.max(0, Math.min(3, Math.floor(saved)))).filter(id => ids.includes(id));
  } else if (saved && typeof saved === 'object' && 'version' in saved && saved.version === 2) {
    const value = saved as Partial<QuizSave>;
    answered = Array.isArray(value.answered) ? [...new Set(value.answered.filter(id => typeof id === 'string' && ids.includes(id)))] : [];
    currentId = typeof value.currentId === 'string' && ids.includes(value.currentId) ? value.currentId : undefined;
  }
  const id = currentId ?? ids.find(id => !answered.includes(id)) ?? ids[0];
  return { idx: ids.indexOf(id), answered, solved: answered.includes(id) };
}
