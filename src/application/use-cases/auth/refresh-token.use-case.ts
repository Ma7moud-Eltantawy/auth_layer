import { RefreshTokenDto } from '../../dto';
import { TokenResponse, IIdentityProvider } from '../../interfaces/identity-provider.interface';

export class RefreshTokenUseCase {
  constructor(private readonly identityProvider: IIdentityProvider) {}

  public async execute(dto: RefreshTokenDto): Promise<TokenResponse> {
    return this.identityProvider.refreshToken(dto.refreshToken);
  }
}
