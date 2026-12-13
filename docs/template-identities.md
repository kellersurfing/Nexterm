# Template Identities (dynamic usernames)

Regular identities have a fixed username. A **template identity** builds the username
dynamically per server entry at connection time. This is needed for PAM/RDP gateway
setups (Netwrix SBPAM, BeyondTrust, ...) where the target server is addressed via the
username instead of the IP.

## Setup

1. Create a new identity under **Settings → Identities** (auth type *Password*).
2. Enter your own user in the **Username** field (e.g. `mmustermann`).
3. Enter the template with placeholders in the **Username Template** field.

## Placeholders

| Placeholder    | Meaning                                              |
|----------------|------------------------------------------------------|
| `{username}`   | the identity's username (as entered)                 |
| `{user}`       | username without the domain part                     |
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

- `FIRMA\mmustermann` → your own account → identity username
- `DOMAINADMIN` → target role/account (static in the template)
- `FIRMA\SRV-001-ADMIN` → privileged account, named after the server entry

**Template:**

```
FIRMA\{username}+DOMAINADMIN+FIRMA\{serverName}
```

Connecting to the server entry `SRV-001-ADMIN` now automatically builds
`FIRMA\mmustermann+DOMAINADMIN+FIRMA\SRV-001-ADMIN`.

Since all connections run through the gateway, every server entry points to the same
gateway IP and port (default `3389`); the identity's password is identical for all
entries. The target server is addressed exclusively via `{serverName}` in the username —
so the server entry name must match the privileged account name in SBPAM.

## Notes

- Template-built usernames are **not** split at the first backslash of `DOMAIN\user`;
  the whole string is passed to the gateway verbatim as the RDP username.
- The template applies to all protocols (RDP, SSH, VNC, ...) but only takes effect when
  set. Identities without a template behave exactly as before.
- As usual, a specific identity can be selected in the connection options of each
  server entry.
