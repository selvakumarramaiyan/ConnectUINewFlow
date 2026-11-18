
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

  // Store recovery details after OTP is sent
  set(data: PasswordRecoveryData): void {
    this.clear();
    this.recoveryData = { ...data };
  }

  // Get recovery details on OTP screen
  get(): PasswordRecoveryData | null {
    return this.recoveryData ? { ...this.recoveryData } : null;
  }

  // Check whether an OTP challenge is available
  hasPendingRecovery(): boolean {
    return this.recoveryData !== null;
  }

  // Clear temporary recovery details
  clear(): void {
    this.recoveryData = null;
  }
}
