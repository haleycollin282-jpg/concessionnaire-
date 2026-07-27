const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const { getGuildReport, getConfig } = require('../database');
const { formatMoney } = require('../utils/embeds');
const { isStaff } = require('../utils/permissions');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('caisse')
    .setDescription('Afficher le rapport global de la caisse (staff uniquement)'),

  async execute(interaction) {
    if (!isStaff(interaction)) {
      return interaction.reply({ content: '⛔ Réservé au staff.', ephemeral: true });
    }

    const { totals, employees, totalUnpaid } = getGuildReport(interaction.guildId);
    const cfg = getConfig(interaction.guildId);

    const embed = new EmbedBuilder()
      .setTitle('🏦 Rapport de caisse — Concessionnaire')
      .setColor(0x2c3e50)
      .addFields(
        { name: 'Ventes totales', value: `${totals.sale_count}`, inline: true },
        { name: "Total des achats usine", value: formatMoney(totals.total_purchase, cfg.currency), inline: true },
        { name: "Chiffre d'affaires", value: formatMoney(totals.total_revenue, cfg.currency), inline: true },
        { name: 'Bénéfice total', value: formatMoney(totals.total_profit, cfg.currency), inline: true },
        { name: 'Commissions totales', value: formatMoney(totals.total_commission, cfg.currency), inline: true },
        { name: 'Commissions non versées', value: formatMoney(totalUnpaid, cfg.currency), inline: true }
      );

    if (employees.length > 0) {
      const breakdown = employees
        .slice(0, 15)
        .map(e => `<@${e.user_id}> — ${e.total_sales} ventes — ${formatMoney(e.total_profit, cfg.currency)} bénéfice — solde: ${formatMoney(e.balance, cfg.currency)}`)
        .join('\n');
      embed.addFields({ name: 'Détail par employé', value: breakdown });
    }

    return interaction.reply({ embeds: [embed] });
  }
};
