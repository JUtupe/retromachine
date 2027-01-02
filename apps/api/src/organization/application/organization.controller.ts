import { ForbiddenError, subject } from "@casl/ability";
import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  ForbiddenException,
  Get,
  HttpCode,
  Param,
  Post,
  Put,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from "@nestjs/common";
import { FileInterceptor } from "@nestjs/platform-express";
import { Throttle } from "@nestjs/throttler";
import type { Organization } from "generated/prisma/client";
import { MAX_LOGO_BYTES } from "shared/model/organization/organization.logo";
import {
  OrganizationMemberRequest,
  OrganizationRequest,
} from "shared/model/organization/organization.request";
import type {
  OrganizationResponse,
  OrganizationTeamResponse,
} from "shared/model/organization/organization.response";
import type { UserInTeamResponse } from "shared/model/user/user.response";
import { JWTUser } from "src/auth/jwt/JWTUser";
import { JwtGuard } from "src/auth/jwt/jwt.guard";
import { User } from "src/auth/jwt/jwtuser.decorator";
import { type Action, AuthAbilityFactory } from "../../auth/auth.ability";
import { PrismaService } from "../../prisma/prisma.service";
import { SENSITIVE_THROTTLE } from "../../security/http-throttler.guard";
import { toUserInTeamResponse } from "../../user/application/user.converter";
import { OrganizationService } from "../organization.service";
import { isOrganizationCreationEnabled } from "../organization-creation";
import { isLogoPng } from "../organization-logo";
import { toOrganizationResponse } from "./organization.converter";

@UseGuards(JwtGuard)
@Controller("organizations")
export class OrganizationController {
  constructor(
    private readonly organizations: OrganizationService,
    private readonly prisma: PrismaService,
    private readonly abilities: AuthAbilityFactory,
  ) {}

  // Limited, because every attempt tells whether an address is taken.
  @Throttle(SENSITIVE_THROTTLE)
  @Post()
  async create(
    @User() user: JWTUser,
    @Body() request: OrganizationRequest,
  ): Promise<OrganizationResponse> {
    if (!isOrganizationCreationEnabled()) throw new ForbiddenException();
    return toOrganizationResponse(
      await this.organizations.create(user.id, request),
    );
  }

  @Throttle(SENSITIVE_THROTTLE)
  @Put(":id")
  async edit(
    @User() user: JWTUser,
    @Param("id") id: string,
    @Body() request: OrganizationRequest,
  ): Promise<OrganizationResponse> {
    await this.getPermitted(user, id, "update");
    return toOrganizationResponse(await this.organizations.edit(id, request));
  }

  /** The teams stay with their members, but outside of any organization. */
  @Delete(":id")
  @HttpCode(204)
  async delete(@User() user: JWTUser, @Param("id") id: string): Promise<void> {
    await this.getPermitted(user, id, "delete");
    await this.organizations.delete(id);
  }

  @Throttle(SENSITIVE_THROTTLE)
  @Put(":id/logo")
  @HttpCode(204)
  @UseInterceptors(
    FileInterceptor("logo", { limits: { files: 1, fileSize: MAX_LOGO_BYTES } }),
  )
  async setLogo(
    @User() user: JWTUser,
    @Param("id") id: string,
    @UploadedFile() file?: { buffer: Buffer },
  ): Promise<void> {
    await this.getPermitted(user, id, "update");
    if (!file || !isLogoPng(file.buffer)) {
      throw new BadRequestException("The logo must be a small PNG");
    }
    await this.organizations.setLogo(id, file.buffer);
  }

  @Delete(":id/logo")
  @HttpCode(204)
  async removeLogo(
    @User() user: JWTUser,
    @Param("id") id: string,
  ): Promise<void> {
    await this.getPermitted(user, id, "update");
    await this.organizations.removeLogo(id);
  }

  @Get(":id/members")
  async getMembers(
    @User() user: JWTUser,
    @Param("id") id: string,
  ): Promise<UserInTeamResponse[]> {
    await this.getPermitted(user, id, "update");
    const members = await this.prisma.user.findMany({
      where: { organization_id: id },
      orderBy: [{ nick: "asc" }, { id: "asc" }],
    });
    return members.flatMap((member) =>
      member.organization_role
        ? toUserInTeamResponse(member, member.organization_role)
        : [],
    );
  }

  @Put(":id/members/:userId")
  @HttpCode(204)
  async setMemberRole(
    @User() user: JWTUser,
    @Param("id") id: string,
    @Param("userId") userId: string,
    @Body() request: OrganizationMemberRequest,
  ): Promise<void> {
    await this.getPermitted(user, id, "update");
    await this.organizations.setMemberRole(user.id, id, userId, request.role);
  }

  /** Also how a member leaves: everybody may remove themselves. */
  @Delete(":id/members/:userId")
  @HttpCode(204)
  async removeMember(
    @User() user: JWTUser,
    @Param("id") id: string,
    @Param("userId") userId: string,
  ): Promise<void> {
    await this.getPermitted(user, id, userId === user.id ? "read" : "update");
    await this.organizations.removeMember(user.id, id, userId);
  }

  @Get(":id/teams")
  async getTeams(
    @User() user: JWTUser,
    @Param("id") id: string,
  ): Promise<OrganizationTeamResponse[]> {
    await this.getPermitted(user, id, "update");
    const teams = await this.prisma.team.findMany({
      where: { organization_id: id },
      include: { _count: { select: { TeamUser: true } } },
      orderBy: [{ name: "asc" }, { id: "asc" }],
    });
    return teams.flatMap(({ slug, _count, ...team }) =>
      slug
        ? { id: team.id, name: team.name, slug, members_count: _count.TeamUser }
        : [],
    );
  }

  private async getPermitted(
    user: JWTUser,
    id: string,
    action: Action,
  ): Promise<Organization> {
    const organization = await this.prisma.organization.findUniqueOrThrow({
      where: { id },
    });
    ForbiddenError.from(this.abilities.create(user)).throwUnlessCan(
      action,
      subject("Organization", organization),
    );
    return organization;
  }
}
