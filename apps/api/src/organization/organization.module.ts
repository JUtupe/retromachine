import { Module } from "@nestjs/common";
import { JwtStrategy } from "src/auth/jwt/jwt.strategy";
import { AuthAbilityFactory } from "../auth/auth.ability";
import { RetroModule } from "../retro/retro.module";
import { OrganizationController } from "./application/organization.controller";
import { OrganizationLogoController } from "./application/organization-logo.controller";
import { OrganizationService } from "./organization.service";

@Module({
  imports: [RetroModule],
  controllers: [OrganizationController, OrganizationLogoController],
  providers: [OrganizationService, JwtStrategy, AuthAbilityFactory],
})
export class OrganizationModule {}
