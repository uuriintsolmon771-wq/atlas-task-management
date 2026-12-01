import { Role } from '@prisma/client';

/** JWT-ээс баталгаажаад request.user-д орох хэрэглэгч */
export interface AuthUser {
  id: number;
  name: string;
  email: string;
  role: Role;
}
