/* Wami's illustrated stickers: flat drawings (no sticker border) of the things the app
   is about. Each ships as 1x, @2x and @3x PNGs in assets/stickers. Use them through
   <Sticker name="..." />; the sources (SVG) live in docs/icons-final. */
export const STICKERS = {
  map: require('@/assets/stickers/map.png'),
  calendar: require('@/assets/stickers/calendar.png'),
  chat: require('@/assets/stickers/chat.png'),
  bag: require('@/assets/stickers/bag.png'),
  bell: require('@/assets/stickers/bell.png'),
  heart: require('@/assets/stickers/heart.png'),
  search: require('@/assets/stickers/search.png'),
  coins: require('@/assets/stickers/coins.png'),
  scissors: require('@/assets/stickers/scissors.png'),
  basket: require('@/assets/stickers/basket.png'),
  parcel: require('@/assets/stickers/parcel.png'),
  wallet: require('@/assets/stickers/wallet.png'),
  medal: require('@/assets/stickers/medal.png'),
  receipt: require('@/assets/stickers/receipt.png'),
  shield: require('@/assets/stickers/shield.png'),
  gift: require('@/assets/stickers/gift.png'),
  pin: require('@/assets/stickers/pin.png'),
} as const;

export type StickerName = keyof typeof STICKERS;
