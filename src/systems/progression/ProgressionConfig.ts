export const PROGRESSION_STORAGE_KEY = 'void-runner-progression';
export const PROGRESSION_STORAGE_VERSION = 2;

export const XP_REWARDS = {
  missionEasy: 50,
  missionMedium: 100,
  missionHard: 200,
  missionExtreme: 350,
  challenge: 75,
  dailyChallenge: 75,
  achievement: 100,
  runComplete: 25,
  distanceMilestonePer500: 25,
} as const;

export const COIN_REWARDS = {
  missionEasy: 25,
  missionMedium: 50,
  missionHard: 100,
  missionExtreme: 175,
  challenge: 40,
  dailyChallenge: 40,
  achievement: 50,
  runComplete: 10,
  distanceMilestonePer500: 10,
} as const;
