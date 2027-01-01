import { rasenganPower } from '../powers/rasengan.js';
import { chidoriPower } from '../powers/chidori.js';
import { hollowPurplePower } from '../powers/hollowPurple.js';
import { sharinganPower } from '../powers/sharingan.js';
import { domainExpansionPower } from '../powers/domainExpansion.js';
import { energyShieldPower } from '../powers/energyShield.js';
import { energyBlastPower } from '../powers/energyBlast.js';

export const POWERS = [
  rasenganPower,
  chidoriPower,
  hollowPurplePower,
  sharinganPower,
  domainExpansionPower,
  energyShieldPower,
  energyBlastPower,
];

export function getPowerById(id) {
  return POWERS.find((p) => p.id === id) || POWERS[0];
}
