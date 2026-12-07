// Game data straight from the design doc. Routes 3–5 are defined but ship as updates.

export const KMH = 0.15; // world px/s -> displayed km/h

export const ROUTES = [
  {
    id: 0, name: 'Village Lane', feel: 'Wide, gentle bends, few hazards', flag: '#2F6FD6',
    unlock: 0, target: [30, 45], pay: 20, available: true,
    width: 240, top: 620, gravity: 460, grip: 1,
    radius: [300, 560], swing: [0.25, 0.55], straight: [380, 820],
    hazards: { pothole: 3, bump: 2, dog: 1 }, hazardGap: [1000, 1500],
    chaos: 0, cargo: ['eggs', 'chicken'], seed: 1107,
    ground: { grass: '#9CCB5E', grass2: '#8DBE52', road: '#837A82', edge: '#F4EBDD', line: '#FFD25A', shoulder: '#C9A46A' },
  },
  {
    id: 1, name: 'Terrace Road', feel: 'Tight hairpins, mud', flag: '#3BA55C',
    unlock: 8, target: [40, 60], pay: 35, available: true,
    width: 200, top: 700, gravity: 520, grip: 1,
    radius: [190, 330], swing: [0.45, 0.8], straight: [280, 620],
    hazards: { pothole: 3, bump: 1, mud: 3, rubble: 2, goats: 1, dog: 1 }, hazardGap: [850, 1300],
    chaos: 0.25, cargo: ['eggs', 'chicken', 'rice', 'cake'], seed: 2231,
    ground: { grass: '#7FBF5A', grass2: '#6EAE4B', road: '#B98E5A', edge: '#E7CE9F', line: null, shoulder: '#9C7444' },
  },
  { id: 2, name: 'Pass Road', feel: 'One lane, cliff edges, oncoming buses', flag: '#E2412E', unlock: 22, target: [50, 70], pay: 55, available: false },
  { id: 3, name: 'Monsoon Road', feel: 'Rain, landslides, low grip', flag: '#FFC93C', unlock: 38, target: [60, 80], pay: 80, available: false },
  { id: 4, name: 'Snow Pass', feel: 'Ice, fog, everything at once', flag: '#FFFFFF', unlock: 52, target: [70, 90], pay: 110, available: false },
];

// weight: speeds you up; brake: braking power; wobble: how fast the meter fills
export const CARGO = {
  eggs:    { name: 'Egg crate', unit: 'eggs', pieces: 12, weight: 1, brake: 1, wobble: 1 },
  chicken: { name: 'Live chicken', unit: 'chicken', pieces: 1, weight: 1, brake: 1, wobble: 1.1 },
  rice:    { name: 'Rice sack', unit: 'kg of rice', pieces: 10, weight: 1.35, brake: 0.62, wobble: 0.8 },
  cake:    { name: 'Wedding cake', unit: 'tiers', pieces: 3, weight: 1, brake: 1, wobble: 1.05 },
};

export const BIKES = [
  { id: 'rusty', name: 'Rusty Courier', price: 0, quirk: 'The baseline. Squeaky.', turn: 1, wobble: 1, bounce: 1, grav: 1, color: '#B5532F', color2: '#7D3A22' },
  { id: 'bmx', name: 'BMX', price: 150, quirk: 'Turns sharper, but cargo wobbles more.', turn: 1.3, wobble: 1.35, bounce: 1.1, grav: 1, color: '#2F6FD6', color2: '#FFC93C' },
  { id: 'bamboo', name: 'Bamboo Bike', price: 400, quirk: 'Light and bouncy. Big air off bumps.', turn: 1.1, wobble: 0.9, bounce: 2, grav: 0.94, color: '#C9B458', color2: '#6E8B2E' },
  { id: 'tandem', name: 'Tandem', price: 700, quirk: 'Long and stable, wide turns.', soon: true },
  { id: 'cart', name: 'Shopping Cart', price: 1000, quirk: 'Slides through corners.', soon: true },
];

export const COSMETICS = [
  { id: 'pot', kind: 'helmets', name: 'Cooking pot', price: 50, quirk: 'Clangs on every bump.' },
  { id: 'melon', kind: 'helmets', name: 'Watermelon', price: 120, quirk: 'Fresh. Mostly.' },
  { id: 'cone', kind: 'helmets', name: 'Traffic cone', price: 200, quirk: 'Very visible.' },
  { id: 'flowers', kind: 'trails', name: 'Flower trail', price: 150, quirk: 'Leaves petals behind.' },
  { id: 'sparkles', kind: 'trails', name: 'Sparkle trail', price: 300, quirk: 'For a glamorous getaway.' },
];

// Customers: look + lines by mood (0 = nothing left, 3 = perfect)
export const CUSTOMERS = [
  { name: 'Auntie Maya', skin: '#C68B59', hair: '#2B1B12', hairStyle: 'bun', shirt: '#E2412E', glasses: false },
  { name: 'Mr. Pemba', skin: '#B97A4A', hair: '#1E1410', hairStyle: 'cap', shirt: '#2F6FD6', glasses: true },
  { name: 'Chef Rosa', skin: '#E0AC7E', hair: '#5A2E1A', hairStyle: 'chef', shirt: '#FFFFFF', glasses: false },
  { name: 'Little Tika', skin: '#A86F45', hair: '#20140E', hairStyle: 'pigtails', shirt: '#FFC93C', glasses: false },
  { name: 'Grandpa Joe', skin: '#F0C29A', hair: '#E6E1D8', hairStyle: 'bald', shirt: '#3BA55C', glasses: true },
  { name: 'Ms. Dolma', skin: '#D09A6A', hair: '#3A2216', hairStyle: 'long', shirt: '#8E5BC9', glasses: false },
];

export const LINES = {
  3: ['Perfect! Here, keep the change!', 'Not a scratch! Amazing!', 'You are my hero!'],
  2: ['Close enough. Thanks!', 'Mostly fine. Mostly.', 'I can work with this.'],
  1: ['...is that all of it?', 'Hm. Well. Thanks, I guess.', 'What happened out there?'],
  0: ['...', 'You brought me... nothing?', '*slowly closes door*'],
};

export const CHAOS = {
  brakefail: { icon: '🛑', text: 'Brakes failing!' },
  rain:      { icon: '🌧️', text: 'Sudden rain!' },
  fog:       { icon: '🌫️', text: 'Fog ahead!' },
  monkey:    { icon: '🐒', text: 'Monkey incoming!' },
  tailwind:  { icon: '💨', text: 'Tailwind!' },
  horn:      { icon: '📯', text: 'Bus horn!' },
};
