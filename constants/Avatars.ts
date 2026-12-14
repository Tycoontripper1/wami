/* Wami's own avatars, for people who would rather not use a photo. Flat characters
   with no background, so the picker can put any of AVATAR_BACKGROUNDS behind them. */
export const AVATARS = [
  require('@/assets/avatars/avatar-01.png'),
  require('@/assets/avatars/avatar-02.png'),
  require('@/assets/avatars/avatar-03.png'),
  require('@/assets/avatars/avatar-04.png'),
  require('@/assets/avatars/avatar-05.png'),
  require('@/assets/avatars/avatar-06.png'),
  require('@/assets/avatars/avatar-07.png'),
  require('@/assets/avatars/avatar-08.png'),
  require('@/assets/avatars/avatar-09.png'),
  require('@/assets/avatars/avatar-10.png'),
  require('@/assets/avatars/avatar-11.png'),
  require('@/assets/avatars/avatar-12.png'),
  require('@/assets/avatars/avatar-13.png'),
  require('@/assets/avatars/avatar-14.png'),
  require('@/assets/avatars/avatar-15.png'),
  require('@/assets/avatars/avatar-16.png'),
  require('@/assets/avatars/avatar-17.png'),
  require('@/assets/avatars/avatar-18.png'),
  require('@/assets/avatars/avatar-19.png'),
  require('@/assets/avatars/avatar-20.png'),
  require('@/assets/avatars/avatar-21.png'),
  require('@/assets/avatars/avatar-22.png'),
  require('@/assets/avatars/avatar-23.png'),
  require('@/assets/avatars/avatar-24.png'),
] as const;

export const AVATAR_BACKGROUNDS = ['#FFC233', '#4C7DF0', '#14B06B', '#F5503A', '#00BCD4', '#B58CF5', '#FF8A1F', '#0A3A44'] as const;

/** Who each avatar shows, in the same order as AVATARS, so a man gets a man and a woman a woman. */
export const AVATAR_GENDER = [
  'm', 'f', 'm', 'f', 'm', 'f', 'm', 'f', 'f', 'm', 'f', 'f',
  'm', 'f', 'm', 'f', 'm', 'f', 'm', 'f', 'm', 'f', 'm', 'f',
] as const;

export type AvatarGender = 'male' | 'female';

/** Reads a gender out of whatever the API sent (`male`, `Female`, `m`, `f`). Anything else is unknown. */
export function genderOf(value: unknown): AvatarGender | undefined {
  const v = String(value ?? '').trim().toLowerCase();
  if (v === 'male' || v === 'm' || v === 'man') return 'male';
  if (v === 'female' || v === 'f' || v === 'woman') return 'female';
  return undefined;
}

/** Indexes into AVATARS for one gender. */
export function avatarIndexes(gender: AvatarGender): number[] {
  const want = gender === 'male' ? 'm' : 'f';
  return AVATAR_GENDER.map((g, i) => (g === want ? i : -1)).filter((i) => i >= 0);
}
