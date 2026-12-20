/**
 * Dynamic username templates for identities (e.g. PAM/RDP gateway logon formats).
 *
 * A template like `FIRMA\{username}+DOMAINADMIN+FIRMA\{serverName}`
 * is resolved per connection: `{username}` comes from the identity, `{serverName}`
 * from the entry (server) the user is connecting to. Unknown placeholders are
 * left untouched so typos stay visible instead of silently vanishing.
 *
 * Supported placeholders:
 *   {username}   - the connecting account's template username (Settings → Account)
 *                  if set, otherwise the identity's username as entered
 *   {user}       - username without domain prefix/suffix
 *   {domain}     - domain part of the identity username (DOMAIN\user or user@domain)
 *   {serverName} - name of the entry being connected to
 *   {ip} / {hostname} - host/ip of the entry
 *   {port}       - port of the entry
 */

const splitUsername = (raw) => {
    const value = (raw || "").trim();
    if (!value) return { user: "", domain: "" };
    if (value.includes("\\")) {
        const idx = value.indexOf("\\");
        return { domain: value.slice(0, idx), user: value.slice(idx + 1) };
    }
    if (value.includes("@")) {
        const idx = value.indexOf("@");
        return { user: value.slice(0, idx), domain: value.slice(idx + 1) };
    }
    return { user: value, domain: "" };
};

const buildUsernameContext = (entry, identity, accountUsername = null) => {
    const cfg = entry?.config || {};
    // The connecting account's own template username wins over the identity's
    // username so one shared organization identity can serve every user.
    const effective = (accountUsername || "").trim() || (identity?.username || "").trim();
    const { user, domain } = splitUsername(effective);
    return {
        username: effective,
        user,
        domain,
        serverName: entry?.name || "",
        ip: cfg.ip || "",
        hostname: cfg.ip || "",
        port: cfg.port != null ? String(cfg.port) : "",
    };
};

const applyUsernameTemplate = (template, context = {}) => {
    if (!template) return template;
    return String(template).replace(/\{(\w+)\}/g, (match, key) =>
        context[key] === undefined || context[key] === null || context[key] === "" ? match : String(context[key])
    );
};

/**
 * Returns the identity with a concrete username if a template is configured.
 * The result is a plain object; `templateApplied` marks that the username was
 * built dynamically and must not be post-processed (e.g. domain splitting).
 */
const resolveIdentityUsername = (identity, entry, accountUsername = null) => {
    if (!identity || !identity.usernameTemplate) return identity;
    const plain = typeof identity.get === "function" ? identity.get({ plain: true }) : { ...identity };
    plain.username = applyUsernameTemplate(plain.usernameTemplate, buildUsernameContext(entry, plain, accountUsername));
    plain.templateApplied = true;
    return plain;
};

module.exports = { applyUsernameTemplate, buildUsernameContext, resolveIdentityUsername, splitUsername };
