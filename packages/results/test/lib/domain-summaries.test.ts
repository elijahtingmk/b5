import { getTemplate } from '../../src'
import languages from '../../src/data/languages'

const DOMAINS = ['O', 'C', 'E', 'A', 'N']

it('domain summaries do not name another domain', async () => {
  for (const language of languages) {
    const template = await getTemplate(language.code)
    const titles = template.map((domain) => ({
      domain: domain.domain,
      title: domain.title.trim()
    }))

    for (const domain of template) {
      expect(domain.results.map((result) => result.score)).toEqual([
        'low',
        'neutral',
        'high'
      ])
      for (const result of domain.results) {
        for (const other of titles) {
          if (other.domain === domain.domain) continue
          expect(result.text.includes(other.title)).toBe(false)
        }
      }
    }
  }

  const indonesian = await getTemplate('id')
  const extraversion = indonesian.find((domain) => domain.domain === 'E')
  if (extraversion == null) throw new Error('Indonesian Extraversion template missing')
  for (const result of extraversion.results) {
    expect(result.text).toContain('Ekstraversi')
    expect(result.text).not.toContain('Kehati-hatian')
  }
})

it('every locale lists all 30 facets', async () => {
  for (const language of languages) {
    const template = await getTemplate(language.code)
    expect(template.map((domain) => domain.domain).sort()).toEqual([...DOMAINS].sort())
    const seen = new Set<string>()
    for (const domain of template) {
      expect(domain.facets.map((facet) => facet.facet)).toEqual([1, 2, 3, 4, 5, 6])
      for (const facet of domain.facets) {
        seen.add(`${domain.domain}${facet.facet}`)
        expect(facet.title.length).toBeGreaterThan(0)
        expect(facet.text.length).toBeGreaterThan(0)
      }
    }
    expect(seen.size).toBe(30)
  }
})
