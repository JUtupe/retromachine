# Organizations

An organization groups teams. An account belongs to at most one organization, and
a team can also exist without any.

In the web app, `/organization/create` creates one and `/organization` is for its
managers.

## Turning it on

People can create organizations only when the API runs with
`ORGANIZATION_CREATION_ENABLED=true`. Without it `POST /organizations` answers 403 and
the web app hides the way there: it reads `can_create_organization` from `GET /users/@me`,
so it needs no variable and no build of its own. Organizations that already exist keep
working, also for new members and teams.

## Subdomains

With `ORGANIZATION_SUBDOMAINS_ENABLED=true` in the API, members open the app at
`https://<slug>.retromachine.eu`. Without it the address is only reserved.

- `GET /users/@me` returns `web_origin`, the address where this user opens the app.
  `RequireAuth` opens the same screen there, so links to the main address and to a
  former address of the organization keep working for members. People without an
  organization are taken to the main address. Invitations open anywhere.
- Guests see the landing page only at the main address; a subdomain asks them to sign
  in. It does not say whether such an organization exists.
- The choices of a browser (language, theme, cookie consent, seen release notes) go
  through `sharedStorage`, which also keeps them in a cookie of the main address.
- Analytics reports the main address, never the name of an organization.
- How the sign-in works there is in [auth-security.md](auth-security.md).

Turn it on **after** the web server serves the app at the subdomains, otherwise
members are sent to an address that does not work:

1. a DNS record `*.retromachine.eu` and a certificate for it,
2. a server that gives the subdomains the web app; the API stays at the main address:

   ```nginx
   server {
       listen 443 ssl;
       server_name *.retromachine.eu;
       # Only the main address belongs in search results.
       add_header X-Robots-Tag "noindex" always;
       location / {
           proxy_pass http://127.0.0.1:81;
           proxy_set_header Host $http_host;
       }
   }
   ```

3. the variable. To go back, remove it first.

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
| `ADMIN` | Also edit the organization and its logo, manage members except owners, list and delete all its teams |
| `OWNER` | Also manage owners and delete the organization |

The role says nothing about the content of teams: managers see the name, the slug and
the number of members of every team, but not its retros, unless they belong to it.

## Slugs

Rules and reserved words are in `packages/shared/model/slug.ts`. A team slug is unique
in its organization. It is made from the name when the team is created or moved and
does not follow later changes of the name, so links keep working.

## Logo

Managers set it in `/organization`. Members see it in the bar at the top, invited
people in the invitation.

- The browser draws whatever the user picks (PNG, JPG, WebP, SVG) as a PNG of at most
  256 × 256 pixels (`apps/web/src/lib/logoImage.ts`) and sends only that. An SVG can
  contain scripts, so the API refuses it, like anything else that is not a small PNG.
- The PNG is in the table `OrganizationLogo`. There are few of them and they are small,
  so they need no file storage, and the backup of the database contains them. Reading
  an organization takes only the id of the logo.
- `GET /organization-logos/:id` is open, because `<img>` cannot send the access token.
  A new logo gets a new id, so browsers keep the image forever. For bigger files, such
  as attachments, use an object storage instead.

## Changing memberships

Use `joinTeam` from `apps/api/src/organization/membership.ts` to add anybody to an
existing team. The first rule spans three tables, so the database cannot check it alone:
the functions there lock rows in one order (organization, team, user).

Errors are codes from `packages/shared/model/organization/organization.errors.ts`.
