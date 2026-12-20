const { DataTypes } = require("sequelize");

module.exports = {
    async up(queryInterface) {
        const columns = await queryInterface.describeTable("accounts");
        if (!columns.templateUsername) {
            await queryInterface.addColumn("accounts", "templateUsername", {
                type: DataTypes.STRING,
                allowNull: true,
            });
        }
    },
};
