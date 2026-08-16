import { UserType, UserStatus } from '../enums';
import { Email, PhoneNumber } from '../value-objects';

export interface UserProfileProps {
  id?: string;
  keycloakUserId: string;
  firstName: string;
  lastName: string;
  email: Email;
  phone: PhoneNumber;
  userType: UserType;
  status?: UserStatus;
  createdAt?: Date;
  updatedAt?: Date;
}

export class UserProfile {
  private readonly _id?: string;
  private readonly _keycloakUserId: string;
  private _firstName: string;
  private _lastName: string;
  private _email: Email;
  private _phone: PhoneNumber;
  private readonly _userType: UserType;
  private _status: UserStatus;
  private readonly _createdAt: Date;
  private _updatedAt: Date;

  constructor(props: UserProfileProps) {
    this._id = props.id;
    this._keycloakUserId = props.keycloakUserId;
    this._firstName = props.firstName.trim();
    this._lastName = props.lastName.trim();
    this._email = props.email;
    this._phone = props.phone;
    this._userType = props.userType;
    this._status = props.status || UserStatus.PENDING_VERIFICATION;
    this._createdAt = props.createdAt || new Date();
    this._updatedAt = props.updatedAt || new Date();
  }

  public get id(): string | undefined {
    return this._id;
  }

  public get keycloakUserId(): string {
    return this._keycloakUserId;
  }

  public get firstName(): string {
    return this._firstName;
  }

  public get lastName(): string {
    return this._lastName;
  }

  public get email(): Email {
    return this._email;
  }

  public get phone(): PhoneNumber {
    return this._phone;
  }

  public get userType(): UserType {
    return this._userType;
  }

  public get status(): UserStatus {
    return this._status;
  }

  public get createdAt(): Date {
    return this._createdAt;
  }

  public get updatedAt(): Date {
    return this._updatedAt;
  }

  public activate(): void {
    this._status = UserStatus.ACTIVE;
    this._updatedAt = new Date();
  }

  public deactivate(): void {
    this._status = UserStatus.INACTIVE;
    this._updatedAt = new Date();
  }

  public suspend(): void {
    this._status = UserStatus.SUSPENDED;
    this._updatedAt = new Date();
  }

  public updateProfile(firstName?: string, lastName?: string, phone?: PhoneNumber): void {
    if (firstName) this._firstName = firstName.trim();
    if (lastName) this._lastName = lastName.trim();
    if (phone) this._phone = phone;
    this._updatedAt = new Date();
  }
}
