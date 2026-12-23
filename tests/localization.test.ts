import test from 'node:test'
import assert from 'node:assert/strict'
import { localizeNotification } from '../src/lib/localization.ts'

const english = (alert_type: string, message: string) => localizeNotification({ alert_type, title: '', message }, 'en').message

test('notifications stored in French are readable in English', () => {
  assert.equal(english('renewal', 'Netflix sera renouvelé dans 3 jours pour 13,49 €.'), 'Netflix will renew in 3 days for 13,49 €.')
  assert.equal(english('renewal', "Netflix sera renouvelé aujourd'hui pour 13,49 €."), 'Netflix will renew today for 13,49 €.')
  assert.equal(english('trial_ending', "La période d'essai de Canva Pro se termine dans 1 jours."), 'The Canva Pro trial ends tomorrow.')
  assert.equal(english('price_increase', 'Le prix de Netflix est passé de 13,49 € à 14,99 € selon les opérations bancaires importées.'),
    'Netflix increased from 13,49 € to 14,99 € according to your imported bank transactions.')
})

test('household bills are readable in French', () => {
  assert.equal(localizeNotification({ alert_type: 'general', title: 'Household bill due soon', message: 'Rent is due on 02 Jan 2027 for 800 EUR.' }, 'fr').message,
    'Rent arrive à échéance le 02 Jan 2027 pour 800 EUR.')
})
