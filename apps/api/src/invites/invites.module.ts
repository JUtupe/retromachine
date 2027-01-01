import { Module } from "@nestjs/common";
import { JwtStrategy } from "src/auth/jwt/jwt.strategy";
import { AuthAbilityFactory } from "../auth/auth.ability";
import { TeamModule } from "../team/team.module";
import { InvitesController } from "./invites.controller";

@Module({
  imports: [TeamModule],
  controllers: [InvitesController],
  providers: [JwtStrategy, AuthAbilityFactory],
})
export class InvitesModule {}
