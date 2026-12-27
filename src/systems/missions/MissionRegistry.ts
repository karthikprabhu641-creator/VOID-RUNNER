import type { MissionConfig } from './MissionConfig';

export const MISSION_REGISTRY: readonly MissionConfig[] = [
  { id: 'distance-500', name: 'First Stretch', description: 'Run 500 metres without crashing.', category: 'distance', objectiveType: 'distance', target: 500, unit: 'm', difficulty: 'Easy', mode: 'mission' },
  { id: 'distance-1000', name: 'Long Haul', description: 'Run 1,000 metres without crashing.', category: 'distance', objectiveType: 'distance', target: 1000, unit: 'm', difficulty: 'Medium', mode: 'mission' },
  { id: 'distance-2500', name: 'Far Runner', description: 'Run 2,500 metres without crashing.', category: 'distance', objectiveType: 'distance', target: 2500, unit: 'm', difficulty: 'Hard', mode: 'mission' },
  { id: 'distance-5000', name: 'The Horizon', description: 'Run 5,000 metres without crashing.', category: 'distance', objectiveType: 'distance', target: 5000, unit: 'm', difficulty: 'Extreme', mode: 'mission' },
  { id: 'survive-30', name: 'Warm Up', description: 'Survive for 30 seconds.', category: 'survival', objectiveType: 'survival_time', target: 30, unit: 's', difficulty: 'Easy', mode: 'mission' },
  { id: 'survive-60', name: 'Steady Pace', description: 'Survive for 60 seconds.', category: 'survival', objectiveType: 'survival_time', target: 60, unit: 's', difficulty: 'Medium', mode: 'mission' },
  { id: 'survive-120', name: 'Endurance', description: 'Survive for 120 seconds.', category: 'survival', objectiveType: 'survival_time', target: 120, unit: 's', difficulty: 'Hard', mode: 'mission' },
  { id: 'survive-1000', name: 'No Stopping', description: 'Survive until you have run 1,000 metres.', category: 'survival', objectiveType: 'distance', target: 1000, unit: 'm', difficulty: 'Hard', mode: 'mission' },
  { id: 'jump-10', name: 'High Step', description: 'Jump 10 times in one run.', category: 'movement', objectiveType: 'jumps', target: 10, unit: 'jumps', difficulty: 'Easy', mode: 'mission' },
  { id: 'jump-slide-10', name: 'Up and Under', description: 'Jump 10 times and slide 10 times.', category: 'movement', objectiveType: 'jumps_and_slides', target: 10, unit: 'each', difficulty: 'Medium', mode: 'mission' },
  { id: 'slide-10', name: 'Low Profile', description: 'Slide 10 times in one run.', category: 'movement', objectiveType: 'slides', target: 10, unit: 'slides', difficulty: 'Easy', mode: 'mission' },
  { id: 'lane-25', name: 'Lane Dancer', description: 'Change lanes 25 times in one run.', category: 'movement', objectiveType: 'lane_changes', target: 25, unit: 'changes', difficulty: 'Medium', mode: 'mission' },
  { id: 'avoid-20', name: 'Quick Reflexes', description: 'Successfully pass 20 obstacles.', category: 'obstacles', objectiveType: 'obstacles_avoided', target: 20, unit: 'obstacles', difficulty: 'Medium', mode: 'mission' },
  { id: 'avoid-50', name: 'Untouchable', description: 'Successfully pass 50 obstacles.', category: 'obstacles', objectiveType: 'obstacles_avoided', target: 50, unit: 'obstacles', difficulty: 'Hard', mode: 'mission' },
  { id: 'clean-run', name: 'Flawless Run', description: 'Complete at least 500 metres without a collision.', category: 'obstacles', objectiveType: 'no_collision', target: 500, unit: 'm', difficulty: 'Hard', mode: 'mission' },
  { id: 'jungle-avoid', name: 'Canopy Dash', description: 'Avoid 12 obstacles in the jungle.', category: 'obstacles', objectiveType: 'obstacles_avoided', target: 12, unit: 'obstacles', difficulty: 'Medium', mode: 'world_challenge', worldId: 'jungle' },
  { id: 'cyber-survive', name: 'Neon Circuit', description: 'Survive 60 seconds in Cyber City.', category: 'survival', objectiveType: 'survival_time', target: 60, unit: 's', difficulty: 'Hard', mode: 'world_challenge', worldId: 'cyber' },
  { id: 'desert-distance', name: 'Dune Runner', description: 'Run 1,000 metres in the desert.', category: 'distance', objectiveType: 'distance', target: 1000, unit: 'm', difficulty: 'Hard', mode: 'world_challenge', worldId: 'desert' },
  { id: 'frozen-survive', name: 'Cold Endurance', description: 'Survive 60 seconds in Frozen Mountains.', category: 'survival', objectiveType: 'survival_time', target: 60, unit: 's', difficulty: 'Hard', mode: 'world_challenge', worldId: 'frozen' },
];

export function getMission(id: string): MissionConfig {
  const mission = MISSION_REGISTRY.find((item) => item.id === id);
  if (!mission) {
    throw new Error(`Unknown mission "${id}".`);
  }
  return mission;
}
