import { isAxiosError } from "axios";
import type { OrganizationConflictResponse } from "shared/model/organization/organization.errors";
import type { OrganizationRequest } from "shared/model/organization/organization.request";
import type {
  OrganizationResponse,
  OrganizationTeamResponse,
} from "shared/model/organization/organization.response";
import type { UserInTeamResponse } from "shared/model/user/user.response";
import type { UserRole } from "shared/model/user/user.role";
import { axiosInstance } from "@/api/AxiosInstance";

const createOrganization = async (
  request: OrganizationRequest,
): Promise<OrganizationResponse> =>
  axiosInstance.post("organizations", request).then((res) => res.data);

const editOrganization = async (
  id: string,
  request: OrganizationRequest,
): Promise<OrganizationResponse> =>
  axiosInstance.put(`organizations/${id}`, request).then((res) => res.data);

const setLogo = async (id: string, png: Blob): Promise<void> => {
  const form = new FormData();
  form.append("logo", png, "logo.png");
  await axiosInstance.put(`organizations/${id}/logo`, form);
};

const removeLogo = async (id: string): Promise<void> =>
  axiosInstance.delete(`organizations/${id}/logo`);

const deleteOrganization = async (id: string): Promise<void> =>
  axiosInstance.delete(`organizations/${id}`);

const getMembers = async (id: string): Promise<UserInTeamResponse[]> =>
  axiosInstance.get(`organizations/${id}/members`).then((res) => res.data);

const setMemberRole = async (
  id: string,
  userId: string,
  role: UserRole,
): Promise<void> =>
  axiosInstance.put(`organizations/${id}/members/${userId}`, { role });

/** Also how the signed-in user leaves. */
const removeMember = async (id: string, userId: string): Promise<void> =>
  axiosInstance.delete(`organizations/${id}/members/${userId}`);

const getTeams = async (id: string): Promise<OrganizationTeamResponse[]> =>
  axiosInstance.get(`organizations/${id}/teams`).then((res) => res.data);

export const OrganizationService = {
  createOrganization,
  editOrganization,
  setLogo,
  removeLogo,
  deleteOrganization,
  getMembers,
  setMemberRole,
  removeMember,
  getTeams,
};

export const getLogoUrl = (logoId: string): string =>
  axiosInstance.getUri({ url: `organization-logos/${logoId}` });

/** Why the API refused a change; undefined for any other error. */
export const getOrganizationConflict = (
  error: unknown,
): OrganizationConflictResponse | undefined =>
  isAxiosError<OrganizationConflictResponse>(error) &&
  error.response?.status === 409
    ? error.response.data
    : undefined;
