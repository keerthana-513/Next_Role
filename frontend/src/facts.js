// Flags resume lines that are not in the original resume. Works without AI.
const titles = new Set(['PROFESSIONAL SUMMARY', 'SUMMARY', 'EDUCATION', 'SKILLS', 'TECHNICAL SKILLS', 'EXPERIENCE',
  'INTERNSHIPS', 'PROJECTS', 'CERTIFICATIONS', 'ACHIEVEMENTS', 'CO-CURRICULAR ACTIVITIES'])
const norm = (text) => text.replace(/\s+/g, ' ').trim().toLowerCase()
const words = (text) => norm(text).match(/[\p{L}\p{N}]+(?:[.+#-]*[\p{L}\p{N}+#]+)*%?/gu) ?? []

export function unsupported(original, edited) {
  const source = norm(original)
  const known = new Set(words(original))
  return edited.split('\n').map((line) => line.trim())
    .filter((line) => line && !titles.has(line) && !source.includes(norm(line)))
    .map((line) => ({ line, added: [...new Set(words(line).filter((w) => !known.has(w)))] }))
}
