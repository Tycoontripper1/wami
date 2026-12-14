/* Wami's illustrated stickers: flat drawings (no sticker border) of the things the app
   is about. Each ships as 1x, @2x and @3x PNGs in assets/stickers. Use them through
   <Sticker name="..." />; the sources (SVG) live in docs/icons-final. The bold flat set
   (24 drawings: the categories, bag, heart, chat, calendar and more) lives in
   assets/illustrations and is the one to use; the rest are older. */
export const STICKERS = {
  map: require('@/assets/illustrations/map.png'),
  calendar: require('@/assets/illustrations/calendar.png'),
  chat: require('@/assets/illustrations/chat.png'),
  bag: require('@/assets/illustrations/bag.png'),
  bell: require('@/assets/illustrations/bell.png'),
  heart: require('@/assets/illustrations/heart.png'),
  search: require('@/assets/illustrations/search.png'),
  coins: require('@/assets/illustrations/coins.png'),
  scissors: require('@/assets/illustrations/scissors.png'),
  basket: require('@/assets/stickers/basket.png'),
  parcel: require('@/assets/illustrations/parcel.png'),
  wallet: require('@/assets/illustrations/wallet.png'),
  medal: require('@/assets/illustrations/medal.png'),
  receipt: require('@/assets/illustrations/receipt.png'),
  shield: require('@/assets/illustrations/shield.png'),
  gift: require('@/assets/illustrations/gift.png'),
  pin: require('@/assets/stickers/pin.png'),
  camera: require('@/assets/illustrations/camera.png'),
  cake: require('@/assets/illustrations/cake.png'),
  shoe: require('@/assets/illustrations/shoe.png'),
  palette: require('@/assets/illustrations/palette.png'),
  shirt: require('@/assets/illustrations/shirt.png'),
  lipstick: require('@/assets/illustrations/lipstick.png'),
  tools: require('@/assets/illustrations/tools.png'),
  laptop: require('@/assets/illustrations/laptop.png'),
  photo: require('@/assets/stickers/photo.png'),
  brush: require('@/assets/stickers/brush.png'),
  stall: require('@/assets/illustrations/stall.png'),
} as const;

export type StickerName = keyof typeof STICKERS;
