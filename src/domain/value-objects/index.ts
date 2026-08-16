import { ValidationError } from '../../shared/errors/app.error';

export class Email {
  private readonly value: string;

  constructor(email: string) {
    if (!email || !this.validate(email)) {
      throw new ValidationError(`Invalid email address format: ${email}`);
    }
    this.value = email.toLowerCase().trim();
  }

  private validate(email: string): boolean {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  }

  public getValue(): string {
    return this.value;
  }

  public equals(other: Email): boolean {
    return this.value === other.getValue();
  }
}

export class PhoneNumber {
  private readonly value: string;

  constructor(phone: string) {
    if (!phone || !this.validate(phone)) {
      throw new ValidationError(`Invalid phone number format: ${phone}`);
    }
    this.value = phone.trim();
  }

  private validate(phone: string): boolean {
    // E.164 or common phone format validation
    const phoneRegex = /^\+?[1-9]\d{1,14}$/;
    return phoneRegex.test(phone.replace(/[\s\-\(\)]/g, ''));
  }

  public getValue(): string {
    return this.value;
  }

  public equals(other: PhoneNumber): boolean {
    return this.value === other.getValue();
  }
}
