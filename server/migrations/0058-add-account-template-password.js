const { DataTypes } = require("sequelize");

module.exports = {
    async up(queryInterface) {
        const columns = await queryInterface.describeTable("accounts");
        const sealed = {
            templatePasswordEncrypted: DataTypes.TEXT,
            templatePasswordIV: DataTypes.TEXT,
            templatePasswordAuthTag: DataTypes.TEXT,
        };
        for (const [name, type] of Object.entries(sealed)) {
            if (!columns[name]) {
                await queryInterface.addColumn("accounts", name, { type, allowNull: true });
            }
        }
    },
};
