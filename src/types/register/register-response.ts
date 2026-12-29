export interface RegisterResponse {
  id: string;
  email: string;
  active: boolean;
  terms: string;
  emailSent: boolean;
  mock_verification_token?: string;
}
