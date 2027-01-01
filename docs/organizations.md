# Organizations

An organization groups teams. An account belongs to at most one organization, and
a team can also exist without any.

The API is ready, but the web app does not use it yet. The next steps are the
screens, the subdomains (`<slug>.retromachine.eu`) and the logo.

## Rules

- Everybody in a team of an organization is a member of that organization. Joining
  the team, by a link, by e-mail or at the first sign-in, joins the organization too.
- Somebody from another organization cannot join: the API answers 409. At the first
  sign-in the oldest invitation decides, and those from other organizations stay.
- A user with an organization creates teams only in it. Teams they had before stay
  outside until the owner moves them with `PUT /teams/:id/organization`. The move
  takes all members along, or fails with the e-mails of those who belong elsewhere.
- Leaving removes the member from all teams of the organization. Their teams go to
  an admin of the team, or else to another member. The last owner cannot leave.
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
