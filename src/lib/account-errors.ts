/** Says what to do next. The raw messages of the account server are written for developers. */
export function explain(message: string): string {
  const text = message.toLowerCase();
  if (text.includes("invalid login")) return "That email and password don't match. Check both, or reset the password.";
  if (text.includes("not confirmed")) return "Confirm your email first. The link is in the message we sent you.";
  if (text.includes("already registered")) return "This email already has an account. Sign in instead.";
  if (text.includes("not authorized")) return "This site can't send email to that address yet, so it can't make the account. Every tool marked \"No account needed\" still works.";
  if (text.includes("email rate limit")) return "This site has sent all the emails it may send this hour. Try again in an hour.";
  if (text.includes("rate limit") || text.includes("security purposes")) return "Too many tries. Wait a minute, then try again.";
  if (text.includes("password")) return "Choose a longer password: at least 8 characters, with letters and numbers.";
  if (text.includes("fetch") || text.includes("network")) return "No connection to the account server. The tools work without it.";
  return "That didn't work. Try again in a moment.";
}
