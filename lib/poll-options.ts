// Shared with the workshop form. The API always validates the submitted array again.
export function parsePollOptions(input: unknown): {error: string} | {options: string[]} {
 if (!Array.isArray(input) || input.length < 2 || input.length > 6)
  return {error: "Enter 2 to 6 choices, one per line. For example, put Yes and No on separate lines."};
 const options: string[] = [];
 const seen = new Set<string>();
 for (const raw of input) {
  if (typeof raw !== "string" || !raw.trim() || raw.trim().length > 200)
   return {error: "Each choice needs 1 to 200 characters."};
  const value = raw.trim();
  const key = value.toLowerCase();
  if (seen.has(key)) return {error: "Poll options must be distinct. Change or remove the repeated choice."};
  seen.add(key);
  options.push(value);
 }
 return {options};
}
