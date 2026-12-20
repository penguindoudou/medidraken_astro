// The standing "waiting for Simon" page: which batches are on it, and where the to-dos come from.
// Add a batch when its PR is ready for review; take it out once all its answers are acted on.
// Card ids and batch ids are the keys Simon's answers are saved under: never reuse or rename one.
export default {
  title: 'Waiting for you',
  intro: 'Everything that waits for you, in one place: choices first, then site changes, phone checks and to-dos. Your answers save as you go.',
  batches: ['2026-12-19', '2026-12-20'], // scripts/review/manifests/<id>.mjs, captured with capture.mjs
  todos: 'plans/growth/todos.md', // public file: only open items under people's headings (not "Claude") are shown
};
