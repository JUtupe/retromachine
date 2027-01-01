import type {
  AuthParams,
  LoginResponse,
} from "shared/model/auth/auth.interface";
import { axiosInstance } from "@/api/AxiosInstance";

const loginRequests = new Map<string, Promise<LoginResponse>>();

const loginGoogle = (params: AuthParams): Promise<LoginResponse> => {
  const key = JSON.stringify(params);
  const existing = loginRequests.get(key);
  if (existing) return existing;
  const request = axiosInstance
    .get<LoginResponse>("google/login", { params, withCredentials: true })
    .then((res) => res.data);
  loginRequests.set(key, request);
  void request.catch(() => loginRequests.delete(key));
  return request;
};

export const AuthService = {
  loginGoogle,
};
