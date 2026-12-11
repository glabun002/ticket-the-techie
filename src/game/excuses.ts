import type { MuniKind, TargetKind } from './types';

/** What each double-parker says when it pulls over. */
export const EXCUSES: Record<TargetKind, string[]> = {
  rideshare: [
    'Just grabbing an oat matcha!',
    'Pickup is 2 min away (it is 12)',
    "My rider said 'here is fine'",
    'Hazards on = legal, right?',
    'Five stars if you look away',
    'The app told me to stop here',
  ],
  suv: [
    'We just closed our Series A!',
    "I'm pre-revenue AND pre-parking",
    'Parking is a legacy concept',
    'My runway covers this',
    "It's a pivot, not a violation",
    "I'm disrupting curb space",
  ],
  bot: [
    'BEEP. BURRITO INBOUND.',
    'I AM A PEDESTRIAN (BETA)',
    'REROUTING... REROUTING...',
    'SIDEWALK IS MY TAM',
    '404: CURB NOT FOUND',
  ],
  shuttle: [
    "Wi-Fi's better right here",
    'Boarding 60 engineers, brb',
    'This IS a bus stop, emotionally',
    'Standup ran long. So did we.',
    'Next stop: Mountain View',
  ],
};

/** What they say once the citation is under the wiper. */
export const REACTIONS: Record<TargetKind, string[]> = {
  rideshare: ['There goes my surge bonus', 'One star. ONE.', 'Can I Venmo you instead?'],
  suv: ['Put it on the cap table!', 'Do you know my valuation?!', "I'll expense it.", 'Tweeting about this.'],
  bot: ['CITATION.EXE RECEIVED', 'SAD BEEP.', 'ESCALATING TO HUMAN'],
  shuttle: ['Bill it to the campus', "We'll A/B test compliance", 'Legal is on Slack already'],
};

export const MUNI_PLEAS: Record<MuniKind, string[]> = {
  bus: ["I'm literally the bus", 'Public transit! Do not ticket!', '38 Geary coming through'],
  streetcar: ['F Market. Hands off.', 'Vintage 1948. Be gentle.', 'Ding ding! Not a techie!'],
};

export const MUNI_OUCH = ['HEY! I carry 60 people!', 'You ticketed the BUS?', 'Rude. -150.'];
