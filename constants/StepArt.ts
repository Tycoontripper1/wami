/* calendar: a booking asked   bubble: agreed   clock: the work under way */
export type StepKind = 'receipt' | 'coins' | 'box' | 'van' | 'house' | 'medal' | 'calendar' | 'bubble' | 'clock' | 'chat';

/* The stages of an order or a booking, drawn in the same style as the other icons. */
export const STEP_ART: Record<StepKind, number> = {
  receipt: require('@/assets/steps/receipt.png'),
  coins: require('@/assets/steps/coins.png'),
  box: require('@/assets/steps/box.png'),
  van: require('@/assets/welcome/w-rider.png'), // a rider with the parcel,
  house: require('@/assets/steps/house.png'),
  medal: require('@/assets/steps/medal.png'),
  calendar: require('@/assets/steps/calendar.png'),
  bubble: require('@/assets/steps/bubble.png'),
  chat: require('@/assets/steps/bubble.png'),
  clock: require('@/assets/steps/clock.png'),
};
