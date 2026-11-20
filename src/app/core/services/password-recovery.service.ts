
import { Injectable } from '@angular/core';

export interface PasswordSetRequest {
  userInput: string;
  newPassword: string;
  confirmPassword: string;
  isNewLogin: boolean;
  mfaChallengeId: string | null;
  otp: number | null;
}

export interface PasswordSetResponseData {
  mfaRequired: boolean;
  passwordChanged: boolean;
  mfaChallengeId: string | null;
  maskedEmail: string | null;
  otpExpiresAt: string | null;
  resendAvailableAt: string | null;
}

export interface PasswordSetResponse {
  data: PasswordSetResponseData | null;
  success: boolean;
  message: string;
  statusCode: number;
  errors: string[];
}

export interface PasswordRecoveryData {
  userInput: string;
  newPassword: string;
  confirmPassword: string;
  isNewLogin?: boolean;
  mfaChallengeId: string;
  maskedEmail: string | null;
  otpExpiresAt: string | null;
  resendAvailableAt: string | null;
}

@Injectable({
  providedIn: 'root'
})
export class PasswordRecoveryStateService {
  private recoveryData: PasswordRecoveryData | null = null;

  set(data: PasswordRecoveryData): void {
    this.recoveryData = { ...data };
  }

  get(): PasswordRecoveryData | null {
    return this.recoveryData ? { ...this.recoveryData } : null;
  }

  hasPendingRecovery(): boolean {
    return this.recoveryData !== null;
  }

  // Update challenge and expiry details after resending OTP
  updateChallenge(data: {
    mfaChallengeId?: string | null;
    maskedEmail?: string | null;
    otpExpiresAt?: string | null;
    resendAvailableAt?: string | null;
  }): void {
    if (!this.recoveryData) return;

    this.recoveryData = {
      ...this.recoveryData,
      mfaChallengeId: data.mfaChallengeId || this.recoveryData.mfaChallengeId,
      maskedEmail: data.maskedEmail ?? this.recoveryData.maskedEmail,
      otpExpiresAt: data.otpExpiresAt ?? this.recoveryData.otpExpiresAt,
      resendAvailableAt: data.resendAvailableAt ?? this.recoveryData.resendAvailableAt
    };
  }

  clear(): void {
    this.recoveryData = null;
  }
}
