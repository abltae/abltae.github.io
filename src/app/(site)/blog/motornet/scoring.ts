// The rules, shared by the game and by the Worker that saves finished games.

export const ROUNDS = 10;
export const LIVES = 3;
export const MAX_MULTIPLIER = 5;
const BASE = 100;

// Someone who only guesses reaches the last rank in 1 of 50 games.
export const RANKS = [
  { name: "Curious Observer", from: 0 },
  { name: "Keen Eye", from: 300 },
  { name: "Amateur Sleuth", from: 700 },
  { name: "Private Eye", from: 1200 },
  { name: "Chief Inspector", from: 1800 },
  { name: "Master Detective", from: 2500 },
];

/** What the next right answer multiplies by, after `streak` right answers in a row. */
export const multiplier = (streak: number) => Math.min(streak + 1, MAX_MULTIPLIER);
export const worth = (streak: number) => BASE * multiplier(streak);

/** Where a game stands after these answers. */
export function tally(answers: boolean[]) {
  let points = 0;
  let streak = 0;
  let longest = 0;
  let right = 0;
  for (const correct of answers) {
    if (correct) {
      points += worth(streak);
      streak += 1;
      right += 1;
      longest = Math.max(longest, streak);
    } else {
      streak = 0;
    }
  }
  const lives = LIVES - (answers.length - right);
  return {
    points,
    streak,
    longest,
    right,
    rounds: answers.length,
    lives,
    accuracy: answers.length ? Math.round((100 * right) / answers.length) : 0,
    rank: RANKS.findLastIndex(({ from }) => points >= from),
    over: lives <= 0 || answers.length >= ROUNDS,
  };
}

export type Tally = ReturnType<typeof tally>;
