# Template Identities (dynamic usernames)

Regular identities have a fixed username. A **template identity** builds the username
dynamically per server entry at connection time. This is needed for PAM/RDP gateway
setups (Netwrix SBPAM, BeyondTrust, ...) where the target server is addressed via the
username instead of the IP.

## Setup

1. Create a new identity under **Settings → Identities** (auth type *Password*).
2. Enter a username in the **Username** field (e.g. `mmustermann`) — or, if the
   identity is shared with an organization, leave it empty and let every user
   link their **Own identity** under **Settings → Account → PAM / Template**.
3. Enter the template with placeholders in the **Username Template** field.

At connect time `{username}` resolves to the connecting user's template username;
if not set, the identity's own username is used (previous behaviour).

The user-facing way to supply per-user data is the **PAM / Template** section in
Settings → Account: pick an **Own identity** (any personal or private identity
that belongs to you). Its username and password are used for every connection —
the username template itself stays on the shared server identity, so nothing is
duplicated. Only identities owned by the account can be linked (foreign or
shared organization identities are rejected). This is the **only** per-user
source; earlier `templateUsername`/`templatePassword` account fields and their
API were removed in migration 0060 (stale column values could shadow the
linked identity).

## Placeholders

| Placeholder    | Meaning                                              |
|----------------|------------------------------------------------------|
| `{username}`   | the connecting user's **template username** (Settings → Account) if set, otherwise the identity's username |
| `{user}`       | effective username without the domain part           |
| `{domain}`     | domain part of `DOMAIN\user` or `user@domain`        |
| `{serverName}` | name of the server entry being connected to          |
| `{ip}` / `{hostname}` | IP/host of the server entry                  |
| `{port}`       | port of the server entry                             |

Unknown placeholders are left untouched (they stay as `{foo}`) so typos remain
immediately visible.

## Example: Netwrix SBPAM RDP gateway

SBPAM expects a username of the following form at the gateway:

```
FIRMA\mmustermann+DOMAINADMIN+FIRMA\SRV-001-ADMIN
```

- `FIRMA\mmustermann` → your own account → template username in **Settings → Account**
  (or the identity username if you don't use a shared identity)
- `DOMAINADMIN` → target role/account (static in the template)
- `FIRMA\SRV-001-ADMIN` → privileged account, named after the server entry

**Template:**

```
FIRMA\{username}+DOMAINADMIN+FIRMA\{serverName}
```

Connecting to the server entry `SRV-001-ADMIN` now automatically builds
`FIRMA\mmustermann+DOMAINADMIN+FIRMA\SRV-001-ADMIN`.

Since all connections run through the gateway, every server entry points to the same
gateway IP and port (default `3389`). Each user stores their own gateway password as
**Template password** in their account settings (or everyone shares the identity's
password if the PAM account password is common). The target server is addressed
exclusively via `{serverName}` in the username — so the server entry name must match
the privileged account name in SBPAM.

## Per-user private identities (organization)

If several people share one organization, each of them can keep a **private identity**:
an organization identity that only its owner can see and use. Create it in
**Settings → Identities** with the organization selected as scope and tick
**Private (only for me)** — or in the server dialog via **Only for me (private)**
when adding a new shared identity.

- Every active member may create and manage their own private identities; no
  `identities.manage` permission is needed for that. Shared organization identities
  still require it, and even organization admins cannot see or edit other users'
  private identities.
- Link each private identity to the server entries its owner should reach (or let the
  user add it in the server's settings). At connect time the picker only offers
  identities the current user owns or that are shared with the organization.
- Combined with templates this gives the classic PAM setup: one shared server entry,
  one template `FIRMA\{username}+DOMAINADMIN+FIRMA\{serverName}`, and each user's
  private identity carries that user's own `{username}` — so the same entry builds
  `FIRMA\mmustermann+…` for one user and `FIRMA\jschmidt+…` for another.

## Notes

- Template-built usernames are **not** split at the first backslash of `DOMAIN\user`;
  the whole string is passed to the gateway verbatim as the RDP username.
- The template applies to all protocols (RDP, SSH, VNC, ...) but only takes effect when
  set. Identities without a template behave exactly as before.
- As usual, a specific identity can be selected in the connection options of each
  server entry.
