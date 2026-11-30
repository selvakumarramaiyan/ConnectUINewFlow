
export interface SoftSkillsVideoDetails {
  vId: number;
  training: string;
  videoId: string;
  trackCompletion: boolean;
}

export interface VideoPlaybackToken {
  token: string;
}

export interface VideoPlaybackValidation {
  isValid: boolean;
  message: string;
}

export interface VideoHeartbeatRequest {
  vId: number;
  token: string;
  currentTime: number;
}

export interface VideoTokenRequest {
  vId: number;
  token: string;
}

export interface VideoCompletionProgress {
  completedCount: number;
  requiredCount: number;
  certificateEligible: boolean;
  employeeName: string | null;
  completionDate: string | null;
}
