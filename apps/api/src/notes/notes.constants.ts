export const NOTE_MAX_LENGTH = 1000;

/**
 * The most ids one request can load or mark as seen
 */
export const NOTE_IDS_MAX_COUNT = 50;

/**
 * Postgres text can't hold a null character, a query with one fails
 */
export const NULL_CHARACTER = '\0';
