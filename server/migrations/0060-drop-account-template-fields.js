module.exports = {
    async up(queryInterface) {
        const columns = await queryInterface.describeTable("accounts");
        for (const column of ["templateUsername", "templatePasswordEncrypted", "templatePasswordIV", "templatePasswordAuthTag"]) {
            if (columns[column]) {
                await queryInterface.removeColumn("accounts", column);
            }
        }
    },
};
