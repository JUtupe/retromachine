import { randomUUID } from "node:crypto";
import { ForbiddenError } from "@casl/ability";
import {
  BadRequestException,
  ForbiddenException,
  NotFoundException,
} from "@nestjs/common";
import type { Role } from "generated/prisma/client";
import { AuthAbilityFactory } from "../../src/auth/auth.ability";
import type { JWTUser } from "../../src/auth/jwt/JWTUser";
import { InvitesController } from "../../src/invites/invites.controller";
import { OrganizationController } from "../../src/organization/application/organization.controller";
import { OrganizationLogoController } from "../../src/organization/application/organization-logo.controller";
import { OrganizationService } from "../../src/organization/organization.service";
import type { PrismaService } from "../../src/prisma/prisma.service";
import { TeamController } from "../../src/team/application/team.controller";
import { TeamService } from "../../src/team/team.service";
import { UserController } from "../../src/user/application/user.controller";
import { cleanUp, connect, createUser } from "./database";

const conflict = (error: string, rest = {}) => ({
  response: { statusCode: 409, error, ...rest },
});

describe("organizations in PostgreSQL", () => {
  const retroGateway = {
    handleTeamUserAdded: jest.fn(),
    handleTeamUserRemoved: jest.fn(),
    handleTeamDeleted: jest.fn(),
  };
  const sockets = { revokeUser: jest.fn(), revokeTeam: jest.fn() };
  const abilities = new AuthAbilityFactory();
  let prisma: PrismaService;
  let teamService: TeamService;
  let teams: TeamController;
  let organizations: OrganizationController;
  const teamIds: string[] = [];
  const userIds: string[] = [];
  const organizationIds: string[] = [];

  beforeAll(async () => {
    process.env.ORGANIZATION_CREATION_ENABLED = "true";
    prisma = await connect();
    teamService = new TeamService(
      prisma,
      retroGateway as never,
      sockets as never,
    );
    teams = new TeamController(teamService, prisma, abilities);
    organizations = new OrganizationController(
      new OrganizationService(prisma, retroGateway as never, sockets as never),
      prisma,
      abilities,
    );
  });
  beforeEach(() => jest.clearAllMocks());
  afterAll(() => cleanUp(prisma, { teamIds, userIds, organizationIds }));

  const newUser = async (name = "user") => {
    const user = await createUser(prisma, name);
    userIds.push(user.id);
    return user.id;
  };

  /** What JwtStrategy reads for a request. */
  const signedIn = async (id: string): Promise<JWTUser> => {
    const { TeamUsers, ...user } = await prisma.user.findUniqueOrThrow({
      where: { id },
      include: { TeamUsers: true },
    });
    return {
      ...user,
      teams: TeamUsers.map(({ team_id, role }) => ({ id: team_id, role })),
    };
  };

  const newOrganization = async (ownerId: string) => {
    const organization = await organizations.create(await signedIn(ownerId), {
      name: "Nordwind",
      slug: `test-${randomUUID().slice(0, 30)}`.replace(/-$/, ""),
    });
    organizationIds.push(organization.id);
    return organization;
  };

  const newTeam = async (ownerId: string, name = "Frontend", slug?: string) => {
    const team = await teams.createTeam(await signedIn(ownerId), {
      name,
      slug,
    });
    teamIds.push(team.id);
    return team;
  };

  const addToTeam = (teamId: string, userId: string, role: Role = "USER") =>
    teamService.addUserToTeam(userId, teamId, role);

  const getPlace = (id: string) =>
    prisma.user.findUniqueOrThrow({
      where: { id },
      select: { organization_id: true, organization_role: true },
    });
  const nowhere = { organization_id: null, organization_role: null };

  const getMembers = async (teamId: string) =>
    Object.fromEntries(
      (await prisma.teamUsers.findMany({ where: { team_id: teamId } })).map(
        ({ user_id, role }) => [user_id, role],
      ),
    );

  const setup = async () => {
    const ownerId = await newUser("owner");
    const organization = await newOrganization(ownerId);
    return { ownerId, organization };
  };

  const newMember = async (organizationId: string, role: Role = "USER") => {
    const id = await newUser("member");
    await prisma.user.update({
      where: { id },
      data: { organization_id: organizationId, organization_role: role },
    });
    return id;
  };

  describe("creating turned off", () => {
    beforeEach(() => {
      delete process.env.ORGANIZATION_CREATION_ENABLED;
    });
    afterEach(() => {
      process.env.ORGANIZATION_CREATION_ENABLED = "true";
    });

    const canCreate = async (id: string) =>
      (await new UserController(prisma, abilities).getUser(await signedIn(id)))
        .can_create_organization;

    it("refuses a new organization and tells the web app", async () => {
      const id = await newUser();

      await expect(newOrganization(id)).rejects.toThrow(ForbiddenException);
      expect(await getPlace(id)).toEqual(nowhere);
      expect(await canCreate(id)).toBe(false);

      process.env.ORGANIZATION_CREATION_ENABLED = "true";
      expect(await canCreate(id)).toBe(true);
      await newOrganization(id);
      expect(await canCreate(id)).toBe(false);
    });

    it("keeps the existing organizations working", async () => {
      process.env.ORGANIZATION_CREATION_ENABLED = "true";
      const { ownerId, organization } = await setup();
      delete process.env.ORGANIZATION_CREATION_ENABLED;

      await expect(
        organizations.edit(await signedIn(ownerId), organization.id, {
          name: "Renamed",
          slug: organization.slug,
        }),
      ).resolves.toMatchObject({ name: "Renamed" });
      await expect(newTeam(ownerId)).resolves.toMatchObject({
        organization_id: organization.id,
      });
    });
  });

  describe("one account, one organization", () => {
    it("makes the creator the owner and shows the organization to them", async () => {
      const { ownerId, organization } = await setup();

      const me = await new UserController(prisma, abilities).getUser(
        await signedIn(ownerId),
      );

      expect(me.organization).toEqual({ ...organization, role: "OWNER" });
    });

    it("refuses a second organization and does not leave it behind", async () => {
      const { ownerId } = await setup();
      const slug = `second-${randomUUID().slice(0, 8)}`;

      await expect(
        organizations.create(await signedIn(ownerId), { name: "Second", slug }),
      ).rejects.toMatchObject(conflict("in_other_organization"));
      await expect(
        prisma.organization.count({ where: { slug } }),
      ).resolves.toBe(0);
    });

    it("lets only one of the parallel requests create an organization", async () => {
      const id = await newUser();
      const user = await signedIn(id);

      const results = await Promise.allSettled(
        Array.from({ length: 5 }, () =>
          organizations.create(user, {
            name: "Parallel",
            slug: `parallel-${randomUUID().slice(0, 8)}`,
          }),
        ),
      );

      const created = results.flatMap((result) =>
        result.status === "fulfilled" ? result.value.id : [],
      );
      organizationIds.push(...created);
      expect(created).toHaveLength(1);
      await expect(getPlace(id)).resolves.toEqual({
        organization_id: created[0],
        organization_role: "OWNER",
      });
    });

    it("refuses a taken address", async () => {
      const { organization } = await setup();
      const other = await setup();

      await expect(
        organizations.create(await signedIn(await newUser()), organization),
      ).rejects.toMatchObject(conflict("slug_taken"));
      await expect(
        organizations.edit(
          await signedIn(other.ownerId),
          other.organization.id,
          organization,
        ),
      ).rejects.toMatchObject(conflict("slug_taken"));
    });

    it("takes a new team member into the organization", async () => {
      const { ownerId, organization } = await setup();
      const team = await newTeam(ownerId);
      const userId = await newUser();

      await addToTeam(team.id, userId, "ADMIN");

      // A role in a team says nothing about the role in the organization.
      await expect(getPlace(userId)).resolves.toEqual({
        organization_id: organization.id,
        organization_role: "USER",
      });
    });

    it("keeps the role of a manager who joins another team", async () => {
      const { ownerId, organization } = await setup();
      const admin = await newMember(organization.id, "ADMIN");

      await addToTeam((await newTeam(ownerId)).id, admin);

      expect((await getPlace(admin)).organization_role).toBe("ADMIN");
    });

    it("keeps members of another organization out of a team", async () => {
      const { ownerId } = await setup();
      const team = await newTeam(ownerId);
      const other = await setup();

      await expect(addToTeam(team.id, other.ownerId)).rejects.toMatchObject(
        conflict("in_other_organization"),
      );
      expect(await getMembers(team.id)).toEqual({ [ownerId]: "OWNER" });
    });

    it("lets an invited person choose between two organizations", async () => {
      const first = await setup();
      const second = await setup();
      const firstTeam = await newTeam(first.ownerId);
      const secondTeam = await newTeam(second.ownerId);
      const userId = await newUser("invited");
      const { email } = await prisma.user.findUniqueOrThrow({
        where: { id: userId },
      });
      const invites = new InvitesController(prisma, abilities, teamService);
      await teamService.putTeamMember(
        await signedIn(first.ownerId),
        firstTeam.id,
        { email, role: "USER" },
      );
      await teamService.putTeamMember(
        await signedIn(second.ownerId),
        secondTeam.id,
        { email, role: "USER" },
      );

      const received = await invites.getReceivedInvites(await signedIn(userId));
      expect(received).toMatchObject([
        { organization_name: "Nordwind", invited_by: "owner" },
        { organization_name: "Nordwind" },
      ]);
      await expect(getPlace(userId)).resolves.toEqual(nowhere);

      await invites.acceptInvite(await signedIn(userId), received[1].id);
      await expect(getPlace(userId)).resolves.toMatchObject({
        organization_id: second.organization.id,
      });

      // The other one stays, so it can be accepted after leaving.
      await expect(
        invites.acceptInvite(await signedIn(userId), received[0].id),
      ).rejects.toMatchObject(conflict("in_other_organization"));
      await expect(
        invites.getReceivedInvites(await signedIn(userId)),
      ).resolves.toEqual([received[0]]);
    });
  });

  describe("teams and their slugs", () => {
    it("numbers the same names, also when they are created in parallel", async () => {
      const { ownerId } = await setup();

      const created = await Promise.all(
        Array.from({ length: 4 }, () => newTeam(ownerId, "Zespół Łódź")),
      );

      expect(created.map(({ slug }) => slug).sort()).toEqual([
        "zespol-lodz",
        "zespol-lodz-2",
        "zespol-lodz-3",
        "zespol-lodz-4",
      ]);
    });

    it("lets two organizations use the same slug", async () => {
      const [first, second] = [await setup(), await setup()];

      await newTeam(first.ownerId, "HR", "people");
      await expect(
        newTeam(second.ownerId, "HR", "people"),
      ).resolves.toMatchObject({ slug: "people" });
      await expect(
        newTeam(first.ownerId, "Other", "people"),
      ).rejects.toMatchObject(conflict("slug_taken"));
    });

    it("keeps the slug when the name changes and changes it on request", async () => {
      const { ownerId } = await setup();
      const team = await newTeam(ownerId, "Frontend");
      await newTeam(ownerId, "Backend");
      const edit = async (request: { name: string; slug?: string }) => {
        await teams.editTeam(await signedIn(ownerId), request, team.id);
        return prisma.team.findUniqueOrThrow({ where: { id: team.id } });
      };

      await expect(edit({ name: "Web" })).resolves.toMatchObject({
        name: "Web",
        slug: "frontend",
      });
      await expect(edit({ name: "Web", slug: "web" })).resolves.toMatchObject({
        slug: "web",
      });
      await expect(
        edit({ name: "Web", slug: "backend" }),
      ).rejects.toMatchObject(conflict("slug_taken"));
    });

    it("leaves teams outside of organizations as they were", async () => {
      const ownerId = await newUser();
      const team = await newTeam(ownerId);

      expect(team).toMatchObject({ organization_id: null, slug: null });
      await expect(newTeam(ownerId, "Named", "named")).rejects.toMatchObject({
        status: 400,
      });
    });

    it("refuses half of a pair in the database", async () => {
      const { ownerId, organization } = await setup();
      const team = await newTeam(ownerId);

      await expect(
        prisma.team.update({ where: { id: team.id }, data: { slug: null } }),
      ).rejects.toThrow();
      await expect(
        prisma.user.update({
          where: { id: await newUser() },
          data: { organization_id: organization.id },
        }),
      ).rejects.toThrow();
    });
  });

  describe("moving a team", () => {
    const move = async (userId: string, teamId: string, slug?: string) =>
      teams.moveToOrganization(await signedIn(userId), teamId, { slug });

    /** A private team whose owner has joined an organization later. */
    const privateTeam = async (role: Role = "USER") => {
      const { organization } = await setup();
      const ownerId = await newUser("mover");
      const team = await newTeam(ownerId, "Po godzinach");
      await prisma.user.update({
        where: { id: ownerId },
        data: { organization_id: organization.id, organization_role: role },
      });
      return { ownerId, organization, team };
    };

    it("takes the members along", async () => {
      const { ownerId, organization, team } = await privateTeam();
      const memberId = await newUser();
      await addToTeam(team.id, memberId);

      await expect(move(ownerId, team.id)).resolves.toMatchObject({
        organization_id: organization.id,
        slug: "po-godzinach",
      });
      await expect(getPlace(memberId)).resolves.toEqual({
        organization_id: organization.id,
        organization_role: "USER",
      });
      await expect(move(ownerId, team.id)).rejects.toMatchObject(
        conflict("team_in_organization"),
      );
    });

    it("moves nobody when a member is in another organization", async () => {
      const { ownerId, team } = await privateTeam();
      const other = await setup();
      const memberId = await newUser();
      await addToTeam(team.id, memberId);
      await addToTeam(team.id, other.ownerId);
      const { email } = await prisma.user.findUniqueOrThrow({
        where: { id: other.ownerId },
      });

      await expect(move(ownerId, team.id)).rejects.toMatchObject(
        conflict("members_in_other_organization", { emails: [email] }),
      );
      await expect(getPlace(memberId)).resolves.toEqual(nowhere);
      await expect(
        prisma.team.findUniqueOrThrow({ where: { id: team.id } }),
      ).resolves.toMatchObject({ organization_id: null, slug: null });
    });

    it("is only for the owner of the team, who needs an organization", async () => {
      const { team, organization } = await privateTeam();
      const admin = await newMember(organization.id, "OWNER");
      await addToTeam(team.id, admin, "ADMIN");
      await expect(move(admin, team.id)).rejects.toBeInstanceOf(
        ForbiddenException,
      );

      const loner = await newUser();
      const ownTeam = await newTeam(loner);
      await expect(move(loner, ownTeam.id)).rejects.toMatchObject(
        conflict("no_organization"),
      );
    });

    it("does not miss somebody who joins at the same time", async () => {
      for (let round = 0; round < 10; round++) {
        const { ownerId, organization, team } = await privateTeam();
        const memberId = await newUser();

        await Promise.all([
          move(ownerId, team.id),
          addToTeam(team.id, memberId),
        ]);

        expect((await getPlace(memberId)).organization_id).toBe(
          organization.id,
        );
      }
    });
  });

  describe("logo", () => {
    // The smallest header that passes the check; the last byte tells them apart.
    const png = (mark: number) => {
      const buffer = Buffer.alloc(40, mark);
      Buffer.from("89504e470d0a1a0a0000000d49484452", "hex").copy(buffer);
      buffer.writeUInt32BE(32, 16);
      buffer.writeUInt32BE(32, 20);
      return { buffer };
    };
    const setLogo = async (
      callerId: string,
      id: string,
      file?: { buffer: Buffer },
    ) => organizations.setLogo(await signedIn(callerId), id, file);
    const getLogoId = async (id: string) =>
      (await new UserController(prisma, abilities).getUser(await signedIn(id)))
        .organization?.logo_id;
    const download = async (logoId: string) => {
      const response = { set: jest.fn() };
      const file = await new OrganizationLogoController(prisma).get(
        logoId,
        response as never,
      );
      const chunks: Buffer[] = [];
      for await (const chunk of file.getStream()) chunks.push(chunk);
      return Buffer.concat(chunks);
    };

    it("gives every new logo a new address and forgets the old one", async () => {
      const { ownerId, organization } = await setup();
      expect(organization.logo_id).toBeNull();

      await setLogo(ownerId, organization.id, png(1));
      const first = (await getLogoId(ownerId)) ?? "";
      expect(await download(first)).toEqual(png(1).buffer);

      await setLogo(ownerId, organization.id, png(2));
      const second = (await getLogoId(ownerId)) ?? "";
      expect(second).not.toBe(first);
      expect(await download(second)).toEqual(png(2).buffer);
      await expect(download(first)).rejects.toThrow(NotFoundException);

      await organizations.removeLogo(await signedIn(ownerId), organization.id);
      expect(await getLogoId(ownerId)).toBeNull();
      await expect(download(second)).rejects.toThrow(NotFoundException);
    });

    it("keeps one logo when two are sent at the same time", async () => {
      const { ownerId, organization } = await setup();

      await Promise.all(
        [1, 2, 3].map((mark) => setLogo(ownerId, organization.id, png(mark))),
      );

      await expect(
        prisma.organizationLogo.count({
          where: { organization_id: organization.id },
        }),
      ).resolves.toBe(1);
    });

    it("stays when the organization is renamed and goes away with it", async () => {
      const { ownerId, organization } = await setup();
      await setLogo(ownerId, organization.id, png(1));
      const logoId = (await getLogoId(ownerId)) ?? "";

      await expect(
        organizations.edit(await signedIn(ownerId), organization.id, {
          name: "Renamed",
          slug: organization.slug,
        }),
      ).resolves.toMatchObject({ logo_id: logoId });

      await organizations.delete(await signedIn(ownerId), organization.id);
      await expect(download(logoId)).rejects.toThrow(NotFoundException);
    });

    it("is changed only by managers", async () => {
      const { ownerId, organization } = await setup();
      const member = await newMember(organization.id);
      const stranger = (await setup()).ownerId;
      const admin = await newMember(organization.id, "ADMIN");
      await setLogo(admin, organization.id, png(1));
      const logoId = await getLogoId(ownerId);

      for (const id of [member, stranger]) {
        await expect(
          setLogo(id, organization.id, png(2)),
        ).rejects.toBeInstanceOf(ForbiddenError);
        await expect(
          organizations.removeLogo(await signedIn(id), organization.id),
        ).rejects.toBeInstanceOf(ForbiddenError);
      }
      expect(await getLogoId(ownerId)).toBe(logoId);
    });

    it("refuses anything but a PNG", async () => {
      const { ownerId, organization } = await setup();
      const svg = Buffer.from("<svg xmlns='http://www.w3.org/2000/svg'></svg>");

      for (const file of [undefined, { buffer: svg }]) {
        await expect(setLogo(ownerId, organization.id, file)).rejects.toThrow(
          BadRequestException,
        );
      }
      expect(await getLogoId(ownerId)).toBeNull();
    });

    it("is shown to people who are invited", async () => {
      const { ownerId, organization } = await setup();
      const team = await newTeam(ownerId);
      await setLogo(ownerId, organization.id, png(1));
      const { invite_key } = await prisma.team.update({
        where: { id: team.id },
        data: { invite_key: randomUUID() },
      });

      await expect(
        teams.getTeamByInviteKey(await signedIn(await newUser()), {
          invite_key: invite_key ?? "",
        }),
      ).resolves.toMatchObject({
        organization_logo_id: await getLogoId(ownerId),
      });
    });
  });

  describe("members", () => {
    const remove = async (callerId: string, id: string, userId: string) =>
      organizations.removeMember(await signedIn(callerId), id, userId);

    it("takes a leaving member out of the teams of the organization only", async () => {
      const { ownerId, organization } = await setup();
      const team = await newTeam(ownerId);
      const userId = await newUser();
      const ownTeam = await newTeam(userId, "Private");
      await addToTeam(team.id, userId);
      const staying = await newUser();
      await addToTeam(team.id, staying);
      const task = await prisma.task.create({
        data: { description: "Task", team_id: team.id, owner_id: userId },
      });

      await remove(userId, organization.id, userId);

      await expect(getPlace(userId)).resolves.toEqual(nowhere);
      expect(await getMembers(team.id)).toEqual({
        [ownerId]: "OWNER",
        [staying]: "USER",
      });
      expect(await getMembers(ownTeam.id)).toEqual({ [userId]: "OWNER" });
      await expect(
        prisma.task.findUniqueOrThrow({ where: { id: task.id } }),
      ).resolves.toMatchObject({ owner_id: null });
      expect(sockets.revokeUser.mock.calls).toEqual([[team.id, userId]]);
      expect(retroGateway.handleTeamUserRemoved.mock.calls).toEqual([
        [team.id, userId],
      ]);
    });

    it("gives the teams of a removed owner to an admin of the team", async () => {
      const { ownerId, organization } = await setup();
      const teamOwner = await newMember(organization.id);
      const team = await newTeam(teamOwner);
      const [user, admin] = [await newUser(), await newUser()];
      await addToTeam(team.id, user);
      await addToTeam(team.id, admin, "ADMIN");

      await remove(ownerId, organization.id, teamOwner);

      expect(await getMembers(team.id)).toEqual({
        [user]: "USER",
        [admin]: "OWNER",
      });
    });

    it("lets a manager see and delete a team that nobody is left in, but not open it", async () => {
      const { ownerId, organization } = await setup();
      const teamOwner = await newMember(organization.id);
      const team = await newTeam(teamOwner, "HR");
      await remove(ownerId, organization.id, teamOwner);
      const manager = await signedIn(ownerId);

      await expect(
        organizations.getTeams(manager, organization.id),
      ).resolves.toEqual([
        { id: team.id, name: "HR", slug: "hr", members_count: 0 },
      ]);
      await expect(teams.getTeam(manager, team.id)).rejects.toBeInstanceOf(
        ForbiddenError,
      );
      await teams.deleteTeam(manager, team.id);
      await expect(prisma.team.count({ where: { id: team.id } })).resolves.toBe(
        0,
      );
    });

    it("does not let the last owner leave or give up the role", async () => {
      const { ownerId, organization } = await setup();
      const second = await newMember(organization.id);
      const setRole = async (callerId: string, userId: string, role: Role) =>
        organizations.setMemberRole(
          await signedIn(callerId),
          organization.id,
          userId,
          { role },
        );

      await expect(
        remove(ownerId, organization.id, ownerId),
      ).rejects.toMatchObject(conflict("last_owner"));
      await expect(setRole(ownerId, ownerId, "USER")).rejects.toMatchObject(
        conflict("last_owner"),
      );

      await setRole(ownerId, second, "OWNER");
      await remove(ownerId, organization.id, ownerId);
      await expect(getPlace(ownerId)).resolves.toEqual(nowhere);
    });

    it("keeps one owner when two of them leave at the same time", async () => {
      for (let round = 0; round < 10; round++) {
        const { ownerId, organization } = await setup();
        const second = await newMember(organization.id, "OWNER");

        const results = await Promise.allSettled([
          remove(ownerId, organization.id, ownerId),
          remove(second, organization.id, second),
        ]);

        expect(results.map(({ status }) => status).sort()).toEqual([
          "fulfilled",
          "rejected",
        ]);
      }
    });

    it("does not leave a removed member in a team they join at the same time", async () => {
      for (let round = 0; round < 10; round++) {
        const { ownerId, organization } = await setup();
        const team = await newTeam(ownerId);
        const userId = await newMember(organization.id);

        await Promise.allSettled([
          remove(ownerId, organization.id, userId),
          addToTeam(team.id, userId),
        ]);

        const inTeam = userId in (await getMembers(team.id));
        const { organization_id } = await getPlace(userId);
        expect(organization_id).toBe(inTeam ? organization.id : null);
      }
    });

    it("limits what admins, members and strangers can do", async () => {
      const { ownerId, organization } = await setup();
      const admin = await newMember(organization.id, "ADMIN");
      const user = await newMember(organization.id);
      const stranger = (await setup()).ownerId;
      const { id } = organization;
      const setRole = async (callerId: string, userId: string, role: Role) =>
        organizations.setMemberRole(await signedIn(callerId), id, userId, {
          role,
        });

      await expect(remove(admin, id, ownerId)).rejects.toBeInstanceOf(
        ForbiddenException,
      );
      await expect(setRole(admin, user, "OWNER")).rejects.toBeInstanceOf(
        ForbiddenException,
      );
      await expect(setRole(admin, ownerId, "USER")).rejects.toBeInstanceOf(
        ForbiddenException,
      );
      await expect(
        organizations.delete(await signedIn(admin), id),
      ).rejects.toBeInstanceOf(ForbiddenError);
      for (const callerId of [user, stranger]) {
        const caller = await signedIn(callerId);
        await expect(remove(callerId, id, admin)).rejects.toBeInstanceOf(
          ForbiddenError,
        );
        await expect(
          setRole(callerId, callerId, "OWNER"),
        ).rejects.toBeInstanceOf(ForbiddenError);
        await expect(
          organizations.edit(caller, id, organization),
        ).rejects.toBeInstanceOf(ForbiddenError);
        await expect(
          organizations.getMembers(caller, id),
        ).rejects.toBeInstanceOf(ForbiddenError);
        await expect(organizations.getTeams(caller, id)).rejects.toBeInstanceOf(
          ForbiddenError,
        );
      }

      await setRole(admin, user, "ADMIN");
      await expect(
        organizations.getMembers(await signedIn(user), id),
      ).resolves.toHaveLength(3);
      await remove(admin, id, user);
      await expect(getPlace(user)).resolves.toEqual(nowhere);
    });
  });

  it("gives the teams back to their members when it is deleted", async () => {
    const { ownerId, organization } = await setup();
    const team = await newTeam(ownerId);

    await organizations.delete(await signedIn(ownerId), organization.id);

    await expect(getPlace(ownerId)).resolves.toEqual(nowhere);
    await expect(
      prisma.team.findUniqueOrThrow({ where: { id: team.id } }),
    ).resolves.toMatchObject({ organization_id: null, slug: null });
    expect(await getMembers(team.id)).toEqual({ [ownerId]: "OWNER" });
  });

  describe("an invitation link", () => {
    const openLink = async (teamId: string, userId: string) => {
      const invite_key = randomUUID();
      await prisma.team.update({
        where: { id: teamId },
        data: { invite_key },
      });
      return teams.getTeamByInviteKey(await signedIn(userId), { invite_key });
    };

    it("tells which organization one joins", async () => {
      const { ownerId, organization } = await setup();
      const team = await newTeam(ownerId);

      await expect(
        openLink(team.id, await newUser("guest")),
      ).resolves.toMatchObject({
        organization_id: organization.id,
        organization_name: "Nordwind",
      });
    });

    it("names no organization for a team without one", async () => {
      const team = await newTeam(await newUser("owner"));

      await expect(
        openLink(team.id, await newUser("guest")),
      ).resolves.toMatchObject({
        organization_id: null,
        organization_name: null,
      });
    });
  });
});
