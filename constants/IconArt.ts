/* The drawings used on Home and the map, in the same style as the profile icons. */
export const ICON_ART = {
  pin: require('@/assets/icons/pin.png'),
  map: require('@/assets/icons/map.png'),
  swipe: require('@/assets/icons/swipe.png'),
  locate: require('@/assets/icons/locate.png'),
  city: require('@/assets/icons/city.png'),
  notifications: require('@/assets/icons/notifications.png'),
  cart: require('@/assets/icons/cart.png'),
  phone: require('@/assets/icons/phone.png'),
  shield: require('@/assets/icons/shield.png'),
} as const;

const CATEGORY: Array<[RegExp, number]> = [
  [/photo|video/i, require('@/assets/icons/cat-camera.png')],
  [/hair|barb|braid/i, require('@/assets/icons/cat-scissors.png')],
  [/food|cake|bak|cater/i, require('@/assets/icons/cat-cake.png')],
  [/fashion|cloth|tailor|wear|shirt|dress|gown|ankara/i, require('@/assets/icons/cat-shirt.png')],
  [/shoe|sneaker|loafer|sandal|slipper|slide|boot/i, require('@/assets/icons/cat-shoe.png')],
  [/makeup|beauty|nail/i, require('@/assets/icons/cat-lipstick.png')],
  [/event|plan/i, require('@/assets/icons/cat-gift.png')],
  [/art|paint|design|draw/i, require('@/assets/icons/cat-palette.png')],
  [/repair|plumb|tool|build/i, require('@/assets/icons/cat-tools.png')],
  [/tech|laptop|web|software/i, require('@/assets/icons/cat-laptop.png')],
];
const STALL = require('@/assets/icons/cat-stall.png');

/** The drawing for a kind of work; anything unrecognised gets the market stall. */
export const categoryArt = (name: string): number => CATEGORY.find(([re]) => re.test(name))?.[1] ?? STALL;
