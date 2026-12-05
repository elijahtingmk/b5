import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { test } from 'node:test';

const require = createRequire(import.meta.url);
const generateResult = require('@bigfive-org/results');

const DOMAINS = ['O', 'C', 'E', 'A', 'N'];

function fullScores() {
  const scores = {};
  for (const domain of DOMAINS) {
    scores[domain] = {
      score: 72,
      count: 24,
      result: 'high',
      facet: {}
    };
    for (let facet = 1; facet <= 6; facet++) {
      scores[domain].facet[String(facet)] = {
        score: 8 + facet,
        count: 4,
        result: facet % 2 === 0 ? 'high' : 'low'
      };
    }
  }
  return scores;
}

test('domain summaries name their own domain, not another domain', () => {
  const { languages } = generateResult.getInfo();
  assert.ok(languages.length > 0);

  for (const language of languages) {
    const template = generateResult.getTemplate(language.id);
    const titles = template.map((domain) => ({
      domain: domain.domain,
      title: domain.title.trim()
    }));

    for (const domain of template) {
      assert.equal(domain.results.length, 3, `${language.id} ${domain.domain}`);
      for (const result of domain.results) {
        for (const other of titles) {
          if (other.domain === domain.domain) continue;
          assert.equal(
            result.text.includes(other.title),
            false,
            `${language.id} ${domain.domain} ${result.score} names ${other.domain} (${other.title})`
          );
        }
      }
    }
  }

  const indonesian = generateResult.getTemplate('id');
  const extraversion = indonesian.find((domain) => domain.domain === 'E');
  for (const result of extraversion.results) {
    assert.match(result.text, /Ekstraversi/);
    assert.doesNotMatch(result.text, /Kehati-hatian/);
  }
});

test('every facet has a score and score label in every result locale', () => {
  const { languages } = generateResult.getInfo();
  const scores = fullScores();

  for (const language of languages) {
    const results = generateResult({ lang: language.id, scores });
    assert.equal(results.length, DOMAINS.length, language.id);

    const seen = new Set();
    for (const domain of results) {
      assert.equal(
        domain.facets.length,
        6,
        `${language.id} ${domain.domain} facet count`
      );
      for (const facet of domain.facets) {
        seen.add(`${domain.domain}${facet.facet}`);
        assert.equal(
          typeof facet.score,
          'number',
          `${language.id} ${domain.domain} ${facet.facet} ${facet.title} score`
        );
        assert.ok(
          facet.score > 0,
          `${language.id} ${domain.domain} ${facet.title} score`
        );
        assert.ok(
          facet.scoreText === 'low' ||
            facet.scoreText === 'neutral' ||
            facet.scoreText === 'high',
          `${language.id} ${domain.domain} ${facet.title} score label`
        );
        assert.equal(typeof facet.text, 'string');
        assert.ok(facet.text.length > 0, `${language.id} ${facet.title} text`);
      }
    }
    assert.equal(seen.size, 30, `${language.id} facet keys`);
  }
});
