import type {
  InviteResponse,
  ReceivedInviteResponse,
} from "shared/model/invite/Invite.response";
import type {
  PokerDeckRequest,
  PokerDeckResponse,
} from "shared/model/poker/poker.types";
import {
  EditTeamInviteRequest,
  MoveTeamToOrganizationRequest,
  TeamRequest,
  TeamUserRequest,
} from "shared/model/team/team.request";
import type {
  InvitedTeamResponse,
  TeamResponse,
} from "shared/model/team/team.response";
import { axiosInstance } from "@/api/AxiosInstance";

const getTeamById = async (teamId: string): Promise<TeamResponse> => {
  return axiosInstance.get(`teams/${teamId}`).then((res) => res.data);
};

const getTeamByInviteKey = async (
  inviteKey: string,
): Promise<InvitedTeamResponse> => {
  return axiosInstance
    .get("teams", {
      params: {
        invite_key: inviteKey,
      },
    })
    .then((res) => res.data);
};

const putTeamMember = async (
  teamId: string,
  user: TeamUserRequest,
): Promise<void> => {
  return axiosInstance.put(`teams/${teamId}/members`, user);
};

const deleteTeamMember = async (
  teamId: string,
  email: string,
): Promise<void> => {
  return axiosInstance.delete(`teams/${teamId}/members/${email}`);
};

const acceptTeamInvite = async (inviteKey: string): Promise<void> => {
  return axiosInstance.post(`teams/link_invite/${inviteKey}/accept`);
};

const getInvitesByTeamId = async (
  teamId: string,
): Promise<InviteResponse[]> => {
  return axiosInstance.get(`invites?team_id=${teamId}`).then((res) => res.data);
};

const getReceivedInvites = async (): Promise<ReceivedInviteResponse[]> => {
  return axiosInstance.get("invites/@me").then((res) => res.data);
};

const acceptReceivedInvite = async (inviteId: string): Promise<void> => {
  return axiosInstance.post(`invites/${inviteId}/accept`);
};

const declineReceivedInvite = async (inviteId: string): Promise<void> => {
  return axiosInstance.delete(`invites/${inviteId}`);
};

const createTeam = async (team: TeamRequest): Promise<TeamResponse> => {
  return axiosInstance.post("teams", team).then((res) => res.data);
};

const editTeam = async (
  teamId: string,
  team: TeamRequest,
): Promise<TeamResponse> => {
  return axiosInstance.put(`teams/${teamId}`, team).then((res) => res.data);
};

const editTeamInvitation = async (
  teamId: string,
  invitation: EditTeamInviteRequest,
): Promise<TeamResponse> => {
  return axiosInstance
    .put(`teams/${teamId}/link_invite`, invitation)
    .then((res) => res.data);
};

const deleteTeam = async (teamId: string): Promise<void> => {
  return axiosInstance.delete(`teams/${teamId}`);
};

/** To the organization of the signed-in user. */
const moveTeamToOrganization = async (
  teamId: string,
  request: MoveTeamToOrganizationRequest = {},
): Promise<TeamResponse> => {
  return axiosInstance
    .put(`teams/${teamId}/organization`, request)
    .then((res) => res.data);
};

const getPokerDecks = async (teamId: string): Promise<PokerDeckResponse[]> =>
  axiosInstance.get(`teams/${teamId}/poker_decks`).then((res) => res.data);

const createPokerDeck = async (
  teamId: string,
  deck: PokerDeckRequest,
): Promise<PokerDeckResponse> =>
  axiosInstance
    .post(`teams/${teamId}/poker_decks`, deck)
    .then((res) => res.data);

const updatePokerDeck = async (
  teamId: string,
  deckId: string,
  deck: PokerDeckRequest,
): Promise<PokerDeckResponse> =>
  axiosInstance
    .put(`teams/${teamId}/poker_decks/${deckId}`, deck)
    .then((res) => res.data);

const deletePokerDeck = async (teamId: string, deckId: string): Promise<void> =>
  axiosInstance.delete(`teams/${teamId}/poker_decks/${deckId}`);

export const TeamService = {
  getTeamById,
  getTeamByInviteKey,
  putTeamMember,
  removeTeamMember: deleteTeamMember,
  acceptTeamInvite,
  getInvitesByTeamId,
  getReceivedInvites,
  acceptReceivedInvite,
  declineReceivedInvite,
  createTeam,
  editTeam,
  editTeamInvitation,
  deleteTeam,
  moveTeamToOrganization,
  getPokerDecks,
  createPokerDeck,
  updatePokerDeck,
  deletePokerDeck,
};
