const { SlashCommandBuilder, ActionRowBuilder, StringSelectMenuBuilder } = require("discord.js");
const db = require("../db");

module.exports = {

data: new SlashCommandBuilder()
    .setName("delacc")
    .setDescription("Xóa acc (admin hoặc người tạo)"),

async execute(interaction) {

    db.all("SELECT * FROM accounts", [], (err, rows) => {

        if (err || !rows?.length) {
            return interaction.reply({
                content: "❌ Không có acc",
                ephemeral: true
            });
        }

        const menu = new StringSelectMenuBuilder()
            .setCustomId("delete_select_acc")
            .setPlaceholder("Chọn acc cần xóa");

        rows.forEach(acc => {
            menu.addOptions({
                label: acc.username.slice(0, 100),
                description: acc.rank || "No rank",
                value: String(acc.id)
            });
        });

        interaction.reply({
            content: "🗑️ Chọn acc muốn xóa:",
            components: [new ActionRowBuilder().addComponents(menu)],
            ephemeral: true
        });
    });
},

async handle(interaction) {

    // =========================
    // CHỌN ACC
    // =========================
    if (interaction.isStringSelectMenu() && interaction.customId === "delete_select_acc") {

        const id = interaction.values[0];

        db.get("SELECT * FROM accounts WHERE id = ?", [id], (err, acc) => {

            if (err || !acc) {
                return interaction.reply({
                    content: "❌ Không tìm thấy acc",
                    ephemeral: true
                });
            }

            const menu = new StringSelectMenuBuilder()
                .setCustomId(`delete_confirm_${id}`)
                .setPlaceholder("Xác nhận xóa?")
                .addOptions(
                    { label: "❌ Hủy", value: "no" },
                    { label: "🗑️ Xóa", value: "yes" }
                );

            return interaction.reply({
                content:
`⚠️ XÓA ACC

Username: ${acc.username}
Rank: ${acc.rank}

Bạn chắc chắn muốn xóa?`,
                components: [new ActionRowBuilder().addComponents(menu)],
                ephemeral: true
            });
        });

        return true;
    }

    // =========================
    // XÁC NHẬN XÓA
    // =========================
    if (interaction.isStringSelectMenu() && interaction.customId.startsWith("delete_confirm_")) {

        const id = interaction.customId.split("_")[2];
        const choice = interaction.values[0];

        if (choice === "no") {
            return interaction.reply({
                content: "❌ Đã hủy",
                ephemeral: true
            });
        }

        db.get("SELECT * FROM accounts WHERE id = ?", [id], (err, acc) => {

            if (err || !acc) {
                return interaction.reply({
                    content: "❌ Không tìm thấy acc",
                    ephemeral: true
                });
            }

            // =========================
            // PERMISSION CHECK
            // =========================
            const isAdmin = interaction.member.permissions.has("Administrator");
            const isOwner = acc.createdBy === interaction.user.id;

            if (!isAdmin && !isOwner) {
                return interaction.reply({
                    content: "❌ Bạn không có quyền xóa acc này",
                    ephemeral: true
                });
            }

            db.run("DELETE FROM accounts WHERE id = ?", [id]);

            return interaction.reply({
                content: `🗑️ Đã xóa acc: ${acc.username}`,
                ephemeral: true
            });
        });

        return true;
    }

    return false;
}

};