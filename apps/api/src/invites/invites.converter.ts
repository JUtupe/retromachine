import { Invite, type Prisma } from "generated/prisma/client";
import {
  InviteResponse,
  ReceivedInviteResponse,
} from "shared/model/invite/Invite.response";

export const toInviteResponse = (invite: Invite): InviteResponse => {
  return {
    email: invite.email,
    team_id: invite.team_id,
    role: invite.role,
  };
};

type ReceivedInvite = Prisma.InviteGetPayload<{
  include: { Team: { include: { Organization: true } }; User: true };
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
    invited_by: sender?.nick ?? null,
  };
