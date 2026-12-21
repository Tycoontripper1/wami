// The flat drawings used while signing up, with their width / height.
const art = (src: number, w: number, h: number) => ({ src, ratio: w / h });

export const ONBOARDING_ART = {
  search: art(require('@/assets/welcome/w-search.png'), 278, 280),
  megaphone: art(require('@/assets/welcome/w-megaphone.png'), 280, 273),
  bagstar: art(require('@/assets/welcome/w-bagstar.png'), 240, 280),
  nearby: art(require('@/assets/welcome/w-nearby.png'), 249, 280),
  city: art(require('@/assets/welcome/w-city.png'), 280, 265),
  globe: art(require('@/assets/welcome/w-globe.png'), 222, 280),
  bell: art(require('@/assets/welcome/w-bell.png'), 241, 280),
  camera: art(require('@/assets/welcome/w-camera.png'), 300, 221),
  video: art(require('@/assets/welcome/w-video.png'), 280, 234),
  makeup: art(require('@/assets/welcome/w-makeup.png'), 197, 280),
  balloons: art(require('@/assets/welcome/w-balloons.png'), 229, 280),
  dress: art(require('@/assets/welcome/w-dress.png'), 162, 280),
  cake: art(require('@/assets/welcome/w-cake.png'), 300, 299),
  nails: art(require('@/assets/welcome/w-nails.png'), 147, 280),
  dryer: art(require('@/assets/welcome/w-dryer.png'), 280, 278),
  sneaker: art(require('@/assets/welcome/w-sneaker.png'), 280, 187),
  toolbox: art(require('@/assets/welcome/w-toolbox.png'), 280, 224),
  palette: art(require('@/assets/welcome/w-palette.png'), 280, 274),
  calendar: art(require('@/assets/welcome/w-calendar.png'), 300, 233),
  parcel: art(require('@/assets/welcome/w-parcel.png'), 300, 289),
  rider: art(require('@/assets/welcome/w-rider.png'), 360, 297),
};

export type OnboardingArtName = keyof typeof ONBOARDING_ART;

const CATEGORY: Array<[RegExp, OnboardingArtName]> = [
  [/video|film/i, 'video'],
  [/photo/i, 'camera'],
  [/nail/i, 'nails'],
  [/makeup|beauty/i, 'makeup'],
  [/event|plan|decor/i, 'balloons'],
  [/fashion|cloth|tailor|wear/i, 'dress'],
  [/food|cake|bak|cater/i, 'cake'],
  [/hair|barb|braid/i, 'dryer'],
  [/shoe|sneaker/i, 'sneaker'],
  [/repair|plumb|tool|build/i, 'toolbox'],
];

/** The drawing for a kind of work; anything else gets the paint palette. */
export const categoryDrawing = (name: string) => ONBOARDING_ART[CATEGORY.find(([re]) => re.test(name))?.[1] ?? 'palette'];
