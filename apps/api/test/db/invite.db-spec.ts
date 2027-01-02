import { AuthAbilityFactory } from "../../src/auth/auth.ability";
import type { JWTUser } from "../../src/auth/jwt/JWTUser";
import { InvitesController } from "../../src/invites/invites.controller";
import type { PrismaService } from "../../src/prisma/prisma.service";
import { TeamService } from "../../src/team/team.service";
import { cleanUp, connect, createUser } from "./database";

describe("received invitations in PostgreSQL", () => {
  const handleTeamUserAdded = jest.fn();
  let prisma: PrismaService;
  let teams: TeamService;
  let invites: InvitesController;
  let owner: JWTUser;
  let teamId: string;
  const teamIds: string[] = [];
  const userIds: string[] = [];

  const newUser = async (name: string) => {
    const user = await createUser(prisma, name);
    userIds.push(user.id);
    return user as unknown as JWTUser;
  };
  const invite = async (user: JWTUser, role: "USER" | "ADMIN" = "USER") => {
    await teams.putTeamMember(owner, teamId, { email: user.email, role });
    return prisma.invite.findUniqueOrThrow({
      where: { team_id_email: { team_id: teamId, email: user.email } },
    });
  };
  const getRoles = async (user: JWTUser) =>
    (
      await prisma.teamUsers.findMany({
        where: { team_id: teamId, user_id: user.id },
      })
    ).map(({ role }) => role);
  const countInvites = () =>
    prisma.invite.count({ where: { team_id: teamId } });

  beforeAll(async () => {
    prisma = await connect();
    teams = new TeamService(
      prisma,
      { handleTeamUserAdded } as never,
      { revokeUser: jest.fn() } as never,
    );
    invites = new InvitesController(prisma, new AuthAbilityFactory(), teams);
    owner = await newUser("owner");
  });
  beforeEach(async () => {
    jest.clearAllMocks();
    const team = await teams.createTeam(owner, { name: "Invite test" });
    teamIds.push(team.id);
    teamId = team.id;
  });
  afterAll(() => cleanUp(prisma, { teamIds, userIds }));

  it("puts the user in the team with the invited role after accepting", async () => {
    const user = await newUser("invited");
    const { id } = await invite(user, "ADMIN");

    await expect(invites.getReceivedInvites(user)).resolves.toEqual([
      {
        id,
        role: "ADMIN",
        team_name: "Invite test",
        organization_name: null,
        organization_logo_id: null,
        invited_by: "owner",
      },
    ]);
    await expect(getRoles(user)).resolves.toEqual([]);

    await invites.acceptInvite(user, id);

    await expect(getRoles(user)).resolves.toEqual(["ADMIN"]);
    await expect(countInvites()).resolves.toBe(0);
    expect(handleTeamUserAdded.mock.calls).toEqual([[teamId, user.id]]);
  });

  it("leaves no trace after declining", async () => {
    const user = await newUser("declining");
    const { id } = await invite(user);

    await invites.declineInvite(user, id);

    await expect(getRoles(user)).resolves.toEqual([]);
    await expect(countInvites()).resolves.toBe(0);
  });

  it("does not let anybody else answer", async () => {
    const invited = await newUser("invited");
    const { id } = await invite(invited);
    const unverified = { ...invited, email_verified: false };

    for (const user of [await newUser("stranger"), owner, unverified]) {
      await expect(invites.getReceivedInvites(user)).resolves.toEqual([]);
      await expect(invites.acceptInvite(user, id)).rejects.toThrow();
      await expect(invites.declineInvite(user, id)).rejects.toThrow();
    }

    await expect(countInvites()).resolves.toBe(1);
    await expect(
      prisma.teamUsers.count({ where: { team_id: teamId } }),
    ).resolves.toBe(1);
  });

  it("works once, also when it is accepted many times in parallel", async () => {
    const user = await newUser("impatient");
    const { id } = await invite(user);

    const results = await Promise.allSettled(
      Array.from({ length: 5 }, () => invites.acceptInvite(user, id)),
    );

    expect(results.filter(({ status }) => status === "fulfilled")).toHaveLength(
      1,
    );
    await expect(getRoles(user)).resolves.toEqual(["USER"]);
  });

  it("disappears when the user joins by the link", async () => {
    const user = await newUser("linked");
    await invite(user);

    await teams.addUserToTeam(user.id, teamId, "USER");

    await expect(countInvites()).resolves.toBe(0);
  });

  it("does not change the role of somebody who is already in the team", async () => {
    const user = await newUser("member");
    await teams.addUserToTeam(user.id, teamId, "USER");
    const { id } = await prisma.invite.create({
      data: {
        email: user.email,
        team_id: teamId,
        from: owner.id,
        role: "ADMIN",
      },
    });

    await invites.acceptInvite(user, id);

    await expect(getRoles(user)).resolves.toEqual(["USER"]);
    await expect(countInvites()).resolves.toBe(0);
  });
});
