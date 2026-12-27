/**
 * The one form in which addresses are stored and compared. Letter case does not
 * tell mailboxes apart, but PostgreSQL would treat `Jan@` and `jan@` as two.
 */
export const normalizeEmail = (email: string): string =>
  email.trim().toLowerCase();
