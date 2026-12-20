const Account = require("../models/Account");
const Identity = require("../models/Identity");

/**
 * Per-account template credentials (Settings -> Account -> PAM / Template).
 * The only user-facing source is the linked personal identity
 * (accounts.personalIdentityId): its username and password feed the
 * {username} placeholder and the connection password of the entry's
 * identity template. The identity must belong to the account.
 */

const getAccountTemplateContext = async (accountId) => {
    if (!accountId) return { username: null, password: null };
    const account = await Account.findByPk(accountId, { attributes: ["personalIdentityId"] });
    if (!account?.personalIdentityId) return { username: null, password: null };
    const personal = await Identity.findByPk(account.personalIdentityId);
    if (!personal || personal.accountId !== accountId) return { username: null, password: null };
    const { getIdentityCredentials } = require("../controllers/identity");
    const password = (await getIdentityCredentials(personal.id)).password || null;
    return { username: personal.username || null, password };
};

module.exports = { getAccountTemplateContext };
