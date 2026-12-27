import type { DailyChallenge } from './DailyChallenge';

export const DAILY_CHALLENGE_REGISTRY: readonly DailyChallenge[] = [
  { id:'daily-distance-1000', title:'Daily Distance', description:'Travel 1,000 metres.', type:'distance', target:1000, xpReward:75, coinReward:40 },
  { id:'daily-obstacles-50', title:'Hazard Scanner', description:'Avoid 50 obstacles.', type:'obstacles', target:50, xpReward:75, coinReward:40 },
  { id:'daily-jumps-20', title:'Air Routine', description:'Perform 20 jumps.', type:'jumps', target:20, xpReward:75, coinReward:40 },
  { id:'daily-slides-20', title:'Low Approach', description:'Perform 20 slides.', type:'slides', target:20, xpReward:75, coinReward:40 },
  { id:'daily-survival-120', title:'Two Minute Focus', description:'Survive for 120 seconds.', type:'survival', target:120, xpReward:75, coinReward:40 },
  { id:'daily-mission-1', title:'Mission Operative', description:'Complete one mission.', type:'mission', target:1, xpReward:75, coinReward:40 },
  { id:'daily-jungle', title:'Jungle Patrol', description:'Run in Jungle Run.', type:'world', target:1, xpReward:75, coinReward:40, worldId:'jungle' },
  { id:'daily-cyber', title:'Neon Patrol', description:'Run in Cyber City.', type:'world', target:1, xpReward:75, coinReward:40, worldId:'cyber' },
  { id:'daily-desert', title:'Dune Patrol', description:'Run in Desert Escape.', type:'world', target:1, xpReward:75, coinReward:40, worldId:'desert' },
  { id:'daily-frozen', title:'Ice Patrol', description:'Run in Frozen Mountains.', type:'world', target:1, xpReward:75, coinReward:40, worldId:'frozen' },
];
