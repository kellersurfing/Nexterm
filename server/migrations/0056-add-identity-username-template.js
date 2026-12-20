const { DataTypes } = require("sequelize");

module.exports = {
    async up(queryInterface) {
        const columns = await queryInterface.describeTable("identities");
        if (!columns.usernameTemplate) {
            await queryInterface.addColumn("identities", "usernameTemplate", {
                type: DataTypes.STRING(512),
                allowNull: true,
            });
        }
    },
};
