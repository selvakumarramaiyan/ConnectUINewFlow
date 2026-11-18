export interface LoginRequestDto {
  userInput: string;
  password: string;
}

export interface LoginResponseDto {
  userId: number | string | null;
  userRole: number | null;
  accessToken: string | null;
  refreshToken: string | null;
  tokenType: string | null;
  accessTokenExpiresAt: string | null;
  refreshTokenExpiresAt: string | null;
  mfaRequired: boolean;
  mfaChallengeId: string | null;
  maskedEmail: string | null;
  otpExpiresAt: string | null;
  resendAvailableAt: string | null;
}

export interface ApiResponse<T> {
  data: T | null;
  success: boolean;
  message: string;
  statusCode: number;
  errors: string[];
}

export type LoginApiResponse = ApiResponse<LoginResponseDto>;
