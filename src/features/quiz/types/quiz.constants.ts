/** Seconds a player gets per question in timed mode. */
export const TIME_LIMIT_S = 30;

/** Extra seconds the server allows for network lag before calling an answer late. */
export const TIME_GRACE_S = 2;

export const QUIZ_SIZES = [5, 10, 20] as const;
export type QuizSize = (typeof QUIZ_SIZES)[number];

/** Guest attempts are deleted (TTL index) this long after they start. */
export const GUEST_ATTEMPT_TTL_MS = 24 * 60 * 60 * 1000;

export const GUEST_COOKIE = "dq_guest";
