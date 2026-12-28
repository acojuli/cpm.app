import { Account } from "./account";

export interface UserDetail {
  email: string;
  active: boolean;
  verification_required?: boolean;
  terms?: Date | string;
  documents?: string[];
  accounts?: Account[];
  createdAt?: Date | string;
  updatedAt?: Date | string;
  address?: string;
  zip_code?: string;
  country?: string;
  firstname?: string;
  lastname?: string;
  legalId?: string;
  name?: string;
  phoneNumber?: string;
  sex?: string;
  subject_politically?: boolean;
  subject_uif?: boolean;
  profile_complete?: boolean;
  id?: string;
  full_name?: string;
  avatar?: string;
  username?: string;
  birthday?: string;
  balance: {
    available: number;
    invested: number;
    locked: number;
  };
}

export type UserSessionResponse = Pick<UserDetail, "email" | "active"> &
  Partial<Omit<UserDetail, "email" | "active">> & {
    verification_required?: boolean;
  };

export const normalizeUserDetail = (user: UserSessionResponse): UserDetail => ({
  ...user,
  balance: user.balance || { available: 0, invested: 0, locked: 0 },
});
