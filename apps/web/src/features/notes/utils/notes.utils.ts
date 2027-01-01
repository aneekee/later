export const formatNoteCount = (count: number) =>
  `${String(count)} ${count === 1 ? 'note' : 'notes'}`;
