// Utilities
import { lowerCase } from './lower-case.js'
import { specials } from './specials.js'

const word = "[^\\s'’\\(\\)!?;:\"-]"
const regex = new RegExp(`(?:(?:(\\s?(?:^|[.\\(\\)!?;:"-])\\s*)(${word}))|(${word}))(${word}*[’']*${word}*)`, "g")

const convertToRegExp = (specials: string[]): [RegExp, string][] => specials.map(s => [new RegExp(`\\b${s}\\b`, 'gi'), s])

function parseMatch(match: string): string | null {
  const firstCharacter = match[0]

  // test first character
  if (/\s/.test(firstCharacter)) {
    // if whitespace - trim and return
    return match.slice(1)
  }
  if (/[\(\)]/.test(firstCharacter)) {
    // if parens - this shouldn't be replaced
    return null
  }

  return match
}

function followsStandaloneParenthetical(lead: string, offset: number, str: string): boolean {
  if (!/^\)\s+$/.test(lead)) {
    return false
  }

  // Keep adjacent suffixes such as "cat(s)" distinct from standalone phrases.
  let depth = 1
  for (let i = offset - 1; i >= 0; i--) {
    if (str[i] === ')') {
      depth++
    } else if (str[i] === '(' && --depth === 0) {
      return i === 0 || /\s/.test(str[i - 1])
    }
  }
  return false
}

export default (str: string, options:  { special?: string[] } = {}) => {
  str = str.toLowerCase().replace(regex, (m, lead = '', forced, lower, rest, offset, string) => {
    const isLastWord = m.length + offset >= string.length;

    const afterParenthetical = followsStandaloneParenthetical(lead, offset, string)
    const parsedMatch = afterParenthetical ? m : parseMatch(m)
    if (!parsedMatch) {
      return m
    }
    if (!forced || afterParenthetical) {
      const fullLower = (lower || forced) + rest

      if (lowerCase.has(fullLower) && !isLastWord) {
        return parsedMatch
      }
    }

    return lead + (lower || forced).toUpperCase() + rest
  })

  const customSpecials = options.special || []
  const replace = [...specials, ...customSpecials]
  const replaceRegExp = convertToRegExp(replace)

  replaceRegExp.forEach(([pattern, s]) => {
    str = str.replace(pattern, s)
  })

  return str
}
