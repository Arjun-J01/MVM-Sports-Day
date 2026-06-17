export interface House {
  id: string;
  name: string;
  color: string;
  captain: string;
  motto: string;
  created_at: string;
}

export interface SportsEvent {
  id: string;
  name: string;
  category: 'boys' | 'girls' | 'mixed';
  type: 'track' | 'field' | 'relay';
  status: 'upcoming' | 'in_progress' | 'completed';
  scheduled_time: string | null;
  completed_at: string | null;
  created_at: string;
}

export interface Result {
  id: string;
  event_id: string;
  house_id: string;
  position: 1 | 2 | 3;
  points: number;
  athlete_name: string | null;
  created_at: string;
  houses?: House;
  events?: SportsEvent;
}

export interface BonusPoint {
  id: string;
  house_id: string;
  points: number;
  reason: string;
  created_at: string;
  houses?: House;
}

export interface Announcement {
  id: string;
  type: 'result' | 'bonus' | 'general';
  title: string;
  message: string;
  event_id: string | null;
  is_active: boolean;
  created_at: string;
}

export interface PointAuditLog {
  id: string;
  house_id: string;
  points_change: number;
  source_type: 'result' | 'bonus' | 'correction';
  source_id: string | null;
  description: string;
  created_at: string;
  houses?: House;
}

export interface ScoringConfig {
  id: string;
  position: number;
  points: number;
  created_at: string;
}

export interface HouseStats {
  house: House;
  totalPoints: number;
  goldCount: number;
  silverCount: number;
  bronzeCount: number;
  eventsParticipated: number;
  winPercentage: number;
}

export interface LeaderboardEntry {
  house: House;
  totalPoints: number;
  goldCount: number;
  silverCount: number;
  bronzeCount: number;
  rank: number;
}
