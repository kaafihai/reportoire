
import xmlData from './data/basic.xml?raw';
import { expect, test } from 'vitest'
import { parseJunit, aggregateField } from '../lib/parser';

test('parse basic.xml', () => {
  const parsedXml = parseJunit(xmlData);
  expect(parsedXml.failures).toBe(null);
  expect(aggregateField(parsedXml.children, 'failures')).toBe(1);
  expect(parsedXml.tests).toBe(null)
  expect(aggregateField(parsedXml.children, 'tests')).toBe(9);
  expect(parsedXml.time?.toFixed(3)).toBe("15.683")
})
