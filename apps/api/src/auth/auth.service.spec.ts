import { AuthService } from "./auth.service";

jest.mock("src/prisma/prisma.service", () => ({ PrismaService: class {} }), {
  virtual: true,
});

jest.mock("./session/auth-session.service", () => ({
  AuthSessionService: class {},
}));

describe("AuthService", () => {
  const googleUser = {
    id: "google-id",
    email: "user@example.com",
    emailVerified: true,
    firstName: "New",
    lastName: "Name",
    picture: "https://example.com/new-avatar.jpg",
  };
  const existingUser = {
    id: "user-id",
    nick: "Old Name",
    email: googleUser.email,
    avatar_link: "https://example.com/old-avatar.jpg",
    google_id: googleUser.id,
  };
  const updatedUser = {
    ...existingUser,
    nick: "New Name",
    avatar_link: googleUser.picture,
  };
  const prismaService = {
    user: {
      findFirst: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
    },
  };
  const sessions = { create: jest.fn() };
  let service: AuthService;

  beforeEach(() => {
    jest.clearAllMocks();
    service = new AuthService(sessions as never, prismaService as never);
  });

  it("updates the name and avatar of an existing Google user", async () => {
    prismaService.user.findFirst.mockResolvedValue(existingUser);
    prismaService.user.update.mockResolvedValue(updatedUser);
    sessions.create.mockResolvedValue({ access_token: "token" });

    await expect(service.googleAuth(googleUser)).resolves.toEqual({
      access_token: "token",
      is_new_user: false,
    });

    expect(prismaService.user.update).toHaveBeenCalledWith({
      where: { id: existingUser.id },
      data: {
        nick: "New Name",
        avatar_link: googleUser.picture,
        email_verified: true,
      },
    });
    expect(sessions.create).toHaveBeenCalledWith(updatedUser);
  });

  it("stores a new user's email in lower case and whether Google verified it", async () => {
    prismaService.user.findFirst.mockResolvedValue(null);
    prismaService.user.create.mockResolvedValue(existingUser);

    for (const emailVerified of [true, false]) {
      await expect(
        service.googleAuth({
          ...googleUser,
          email: "User@Example.com",
          emailVerified,
        }),
      ).resolves.toMatchObject({ is_new_user: true });

      expect(prismaService.user.create.mock.lastCall?.[0].data).toMatchObject({
        email: "user@example.com",
        email_verified: emailVerified,
      });
    }
  });

  it.each([
    ["User@Example.com", true, true],
    ["user@example.com", false, false],
    // The saved address is another one, so nobody has confirmed it.
    ["new@example.com", true, false],
  ])("updates whether the saved email is verified (%s, %s)", async (email, emailVerified, expected) => {
    prismaService.user.findFirst.mockResolvedValue(existingUser);
    prismaService.user.update.mockResolvedValue(updatedUser);

    await service.googleAuth({ ...googleUser, email, emailVerified });

    expect(prismaService.user.update.mock.calls[0][0].data.email_verified).toBe(
      expected,
    );
  });
});
