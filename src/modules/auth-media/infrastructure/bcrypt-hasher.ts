import bcrypt from 'bcryptjs';
import type { PasswordHasher } from '../domain/repositories';

export const DEFAULT_BCRYPT_ROUNDS = 12;

// Pre-computed bcrypt cost-12 hash used for timing equalization when an email does not exist
const DUMMY_BCRYPT_HASH =
  '$2b$12$C6UzMDM.H6dfI/f/IKxGhu6D2x5rM5L2K8f3zG2rH0tW8k2X6yY9e';

export class BcryptPasswordHasher implements PasswordHasher {
  private readonly rounds: number;

  constructor(rounds: number = DEFAULT_BCRYPT_ROUNDS) {
    this.rounds = rounds;
  }

  async hash(plainPassword: string): Promise<string> {
    return bcrypt.hash(plainPassword, this.rounds);
  }

  async verify(plainPassword: string, hash: string): Promise<boolean> {
    return bcrypt.compare(plainPassword, hash);
  }

  async verifyDummy(plainPassword: string): Promise<void> {
    await bcrypt.compare(plainPassword, DUMMY_BCRYPT_HASH);
  }
}
