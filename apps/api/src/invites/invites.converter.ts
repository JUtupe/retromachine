import { Invite, type Prisma } from "generated/prisma/client";
import {
  InviteResponse,
  ReceivedInviteResponse,
} from "shared/model/invite/Invite.response";
import type { withLogoId } from "../organization/organization-logo";

export const toInviteResponse = (invite: Invite): InviteResponse => {
  return {
    email: invite.email,
    team_id: invite.team_id,
    role: invite.role,
  };
};

type ReceivedInvite = Prisma.InviteGetPayload<{
  include: {
    Team: { include: { Organization: { include: typeof withLogoId } } };
    User: true;
  };
}>;

export const toReceivedInviteResponse = ({
  Team: team,
  User: sender,
  ...invite
}: ReceivedInvite): ReceivedInviteResponse | null =>
  team && {
    id: invite.id,
    role: invite.role,
    team_name: team.name,
    organization_name: team.Organization?.name ?? null,
    organization_logo_id: team.Organization?.Logo?.id ?? null,
    invited_by: sender?.nick ?? null,
  };
