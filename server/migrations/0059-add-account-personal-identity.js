const { DataTypes } = require("sequelize");

module.exports = {
    async up(queryInterface) {
        const columns = await queryInterface.describeTable("accounts");
        if (!columns.personalIdentityId) {
            await queryInterface.addColumn("accounts", "personalIdentityId", {
                type: DataTypes.INTEGER,
                allowNull: true,
                references: { model: "identities", key: "id" },
                onDelete: "SET NULL",
            });
        }
    },
};
