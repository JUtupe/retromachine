# Organizations

An organization groups teams. An account belongs to at most one organization, and
a team can also exist without any.

In the web app, `/organization/create` creates one and `/organization` is for its
managers. The next steps are the subdomains (`<slug>.retromachine.eu`) and the logo;
until then the address is only reserved.

## Turning it on

People can create organizations only when the API runs with
`ORGANIZATION_CREATION_ENABLED=true`. Without it `POST /organizations` answers 403 and
the web app hides the way there: it reads `can_create_organization` from `GET /users/@me`,
so it needs no variable and no build of its own. Organizations that already exist keep
working, also for new members and teams.

## Rules

- Everybody in a team of an organization is a member of that organization. Joining
  the team, by a link or by an invitation, joins the organization too.
- Nobody joins without agreeing: adding by e-mail always makes an invitation, which
  the person accepts or declines on the home page.
- Somebody from another organization can be invited but cannot join: the API answers
  409 and the invitation stays.
- A user with an organization creates teams only in it. Teams they had before stay
  outside until the owner moves them with `PUT /teams/:id/organization`. The move
  takes all members along without asking them, or fails with the e-mails of those who
  belong elsewhere.
- Leaving removes the member from all teams of the organization. Their teams go to
  an admin of the team, or else to another member. The last owner cannot leave.
  The web app offers it only in the settings, so only to managers: an admin removes
  other members. The API lets everybody leave.
- Deleting an organization keeps its teams and their members.

| Role in the organization | Can do |
| --- | --- |
| `USER` | Create teams, leave |
| `ADMIN` | Also edit the organization, manage members except owners, list and delete all its teams |
| `OWNER` | Also manage owners and delete the organization |

The role says nothing about the content of teams: managers see the name, the slug and
the number of members of every team, but not its retros, unless they belong to it.

## Slugs

Rules and reserved words are in `packages/shared/model/slug.ts`. A team slug is unique
in its organization. It is made from the name when the team is created or moved and
does not follow later changes of the name, so links keep working.

## Changing memberships

Use `joinTeam` from `apps/api/src/organization/membership.ts` to add anybody to an
existing team. The first rule spans three tables, so the database cannot check it alone:
the functions there lock rows in one order (organization, team, user).

Errors are codes from `packages/shared/model/organization/organization.errors.ts`.
