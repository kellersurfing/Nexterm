const Identity = require('../models/Identity');
const { listIdentities } = require("../controllers/identity");
const { getEntryIdentityIds } = require("./folderInheritance");
const { getEntryScope, isIdentityAllowedForEntry, isIdentityAllowedForScope } = require("./resourceValidation");
const { resolveIdentityUsername } = require("./usernameTemplate");
const { getAccountTemplateContext } = require("./templateCredentials");

const CREDENTIALLESS_PROTOCOLS = ['telnet', 'demo'];

const attachAccountPassword = (identity, accountPassword) => {
    if (!identity || !accountPassword || identity.isDirect) return identity;
    const plain = typeof identity.get === "function" ? identity.get({ plain: true }) : { ...identity };
    plain.accountPassword = accountPassword;
    return plain;
};

const resolveIdentity = async (entry, identityId, directIdentity = null, accountId = null, options = {}) => {
    const protocol = entry.type === "server" ? entry.config?.protocol : entry.type;
    const requiresIdentity = !entry.type?.startsWith('pve-') && !CREDENTIALLESS_PROTOCOLS.includes(protocol);

    if (directIdentity) {
        return {
            id: null,
            name: 'Direct Connection',
            username: directIdentity.username,
            type: directIdentity.type,
            isDirect: true,
            directCredentials: {
                password: directIdentity.password,
                "ssh-key": directIdentity.sshKey,
                passphrase: directIdentity.passphrase
            }
        };
    }

    const accessibleIds = accountId ? new Set((await listIdentities(accountId)).map(i => i.id)) : null;
    const scope = accountId ? await getEntryScope(entry) : null;
    // Per-user template credentials (set by the account owner in Settings → Account).
    const { username: accountUsername, password: accountPassword } = await getAccountTemplateContext(accountId);

    if (identityId) {
        const identity = await Identity.findByPk(identityId);
        if (!identity) return { identity: null, requiresIdentity };
        if (!isIdentityAllowedForEntry(identity, entry.id)) return { identity: null, requiresIdentity, accessDenied: true };
        if (accessibleIds && (!accessibleIds.has(identity.id)
            || !isIdentityAllowedForScope(identity, scope.organizationId, accountId))) {
            return { identity: null, requiresIdentity, accessDenied: true };
        }
        return attachAccountPassword(resolveIdentityUsername(identity, entry, accountUsername), accountPassword);
    }

    const entryIdentityIds = await getEntryIdentityIds(entry, { ...options, ...(accountId ? { accountId } : {}) });

    for (const entryIdentityId of entryIdentityIds) {
        if (accessibleIds && !accessibleIds.has(entryIdentityId)) continue;
        const identity = await Identity.findByPk(entryIdentityId);
        if (identity && (!scope || isIdentityAllowedForScope(identity, scope.organizationId, accountId))) return attachAccountPassword(resolveIdentityUsername(identity, entry, accountUsername), accountPassword);
    }

    return { identity: null, requiresIdentity };
};

module.exports = { resolveIdentity };
