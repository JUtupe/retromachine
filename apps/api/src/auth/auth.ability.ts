import { AbilityBuilder, type PureAbility } from "@casl/ability";
import {
  createPrismaAbility,
  type PrismaQuery,
  type Subjects,
} from "@casl/prisma";
import { Injectable } from "@nestjs/common";
import {
  Board,
  Organization,
  Retrospective,
  Role,
  Team,
  TeamUsers,
} from "generated/prisma/client";
import { JWTUser } from "./jwt/JWTUser";

export type Action = "create" | "read" | "update" | "delete" | "startRetro";

type AppSubjects = Subjects<{
  Team: Team;
  TeamMember: TeamUsers;
  Retro: Retrospective;
  Board: Board;
  Organization: Organization;
}>;
export type AppAbility = PureAbility<[Action, AppSubjects], PrismaQuery>;

@Injectable()
export class AuthAbilityFactory {
  create(user: JWTUser) {
    const { can, build } = new AbilityBuilder<AppAbility>(createPrismaAbility);

    const userTeamIds = user.teams.map((team) => team.id);
    const ownerTeamIds = user.teams
      .filter((team) => team.role === Role.OWNER)
      .map((team) => team.id);
    const adminTeamIds = user.teams
      .filter((team) => team.role === Role.ADMIN)
      .map((team) => team.id);

    can("create", "Team");
    can("read", "Team", { id: { in: userTeamIds } });

    can("update", "Team", { id: { in: [...adminTeamIds, ...ownerTeamIds] } });
    can("delete", "Team", { id: { in: ownerTeamIds } });

    can("startRetro", "Team", {
      id: { in: [...adminTeamIds, ...ownerTeamIds] },
    });

    can("read", "Retro", { team_id: { in: userTeamIds } });

    can("update", "Board", {
      team_id: { in: [...adminTeamIds, ...ownerTeamIds] },
    });
    can("read", "Board", { team_id: { in: userTeamIds } });

    if (user.organization_id) {
      const organization = { id: user.organization_id };
      const isOwner = user.organization_role === Role.OWNER;

      can("read", "Organization", organization);
      if (isOwner || user.organization_role === Role.ADMIN) {
        can("update", "Organization", organization);
        // Managers do not see what is inside the teams they do not belong to,
        // but they have to be able to remove a team that nobody is left in.
        can("delete", "Team", { organization_id: organization.id });
      }
      if (isOwner) can("delete", "Organization", organization);
    }

    return build();
  }
}
