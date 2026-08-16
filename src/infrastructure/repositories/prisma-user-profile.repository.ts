import { PrismaClient } from '@prisma/client';
import { IUserProfileRepository, UserProfileFilter } from '../../domain/repositories/user-profile.repository.interface';
import { UserProfile } from '../../domain/entities/user-profile.entity';
import { UserType, UserStatus } from '../../domain/enums';
import { Email, PhoneNumber } from '../../domain/value-objects';

export class PrismaUserProfileRepository implements IUserProfileRepository {
  constructor(private readonly prisma: PrismaClient) {}

  public async save(userProfile: UserProfile): Promise<UserProfile> {
    const data = await this.prisma.userProfile.create({
      data: {
        keycloakUserId: userProfile.keycloakUserId,
        firstName: userProfile.firstName,
        lastName: userProfile.lastName,
        email: userProfile.email.getValue(),
        phone: userProfile.phone.getValue(),
        userType: userProfile.userType as any,
        status: userProfile.status as any,
      },
    });

    return this.mapToDomain(data);
  }

  public async findById(id: string): Promise<UserProfile | null> {
    const data = await this.prisma.userProfile.findUnique({
      where: { id },
    });
    return data ? this.mapToDomain(data) : null;
  }

  public async findByKeycloakUserId(keycloakUserId: string): Promise<UserProfile | null> {
    const data = await this.prisma.userProfile.findUnique({
      where: { keycloakUserId },
    });
    return data ? this.mapToDomain(data) : null;
  }

  public async findByEmail(email: string): Promise<UserProfile | null> {
    const data = await this.prisma.userProfile.findUnique({
      where: { email: email.toLowerCase().trim() },
    });
    return data ? this.mapToDomain(data) : null;
  }

  public async findByPhone(phone: string): Promise<UserProfile | null> {
    const data = await this.prisma.userProfile.findUnique({
      where: { phone: phone.trim() },
    });
    return data ? this.mapToDomain(data) : null;
  }

  public async findMany(filter: UserProfileFilter = {}): Promise<{ users: UserProfile[]; total: number }> {
    const where: any = {};

    if (filter.userType) where.userType = filter.userType;
    if (filter.status) where.status = filter.status;
    if (filter.search) {
      where.OR = [
        { firstName: { contains: filter.search, mode: 'insensitive' } },
        { lastName: { contains: filter.search, mode: 'insensitive' } },
        { email: { contains: filter.search, mode: 'insensitive' } },
        { phone: { contains: filter.search, mode: 'insensitive' } },
      ];
    }

    const [total, records] = await Promise.all([
      this.prisma.userProfile.count({ where }),
      this.prisma.userProfile.findMany({
        where,
        skip: filter.skip || 0,
        take: filter.take || 20,
        orderBy: { createdAt: 'desc' },
      }),
    ]);

    return {
      users: records.map((r) => this.mapToDomain(r)),
      total,
    };
  }

  public async update(userProfile: UserProfile): Promise<UserProfile> {
    if (!userProfile.id) {
      throw new Error('Cannot update UserProfile without ID');
    }

    const data = await this.prisma.userProfile.update({
      where: { id: userProfile.id },
      data: {
        firstName: userProfile.firstName,
        lastName: userProfile.lastName,
        phone: userProfile.phone.getValue(),
        status: userProfile.status as any,
      },
    });

    return this.mapToDomain(data);
  }

  public async delete(id: string): Promise<void> {
    await this.prisma.userProfile.delete({
      where: { id },
    });
  }

  public async deleteByKeycloakUserId(keycloakUserId: string): Promise<void> {
    await this.prisma.userProfile.deleteMany({
      where: { keycloakUserId },
    });
  }

  private mapToDomain(record: any): UserProfile {
    return new UserProfile({
      id: record.id,
      keycloakUserId: record.keycloakUserId,
      firstName: record.firstName,
      lastName: record.lastName,
      email: new Email(record.email),
      phone: new PhoneNumber(record.phone),
      userType: record.userType as UserType,
      status: record.status as UserStatus,
      createdAt: record.createdAt,
      updatedAt: record.updatedAt,
    });
  }
}
