const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const { getEmployee, getConfig } = require('../database');
const { formatMoney } = require('../utils/embeds');
const { isStaff } = require('../utils/permissions');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('stats')
    .setDescription('Afficher les statistiques de vente')
    .addUserOption(o => o.setName('utilisateur').setDescription("Voir les stats d'un autre employé (staff uniquement)").setRequired(false)),

  async execute(interaction) {
    let target = interaction.user;
    const requested = interaction.options.getUser('utilisateur');

    if (requested && requested.id !== interaction.user.id) {
      if (!isStaff(interaction)) {
        return interaction.reply({ content: "⛔ Seul le staff peut consulter les statistiques d'un autre employé.", ephemeral: true });
      }
      target = requested;
    }

    const emp = getEmployee(interaction.guildId, target.id);
    const cfg = getConfig(interaction.guildId);

    if (!emp) {
      return interaction.reply({ content: `Aucune vente enregistrée pour <@${target.id}>.`, ephemeral: true });
    }

    const embed = new EmbedBuilder()
      .setTitle(`📊 Statistiques — ${target.username}`)
      .setColor(0x9b59b6)
      .setThumbnail(target.displayAvatarURL())
      .addFields(
        { name: 'Ventes réalisées', value: `${emp.total_sales}`, inline: true },
        { name: 'Bénéfice total généré', value: formatMoney(emp.total_profit, cfg.currency), inline: true },
        { name: 'Commission totale gagnée', value: formatMoney(emp.total_commission, cfg.currency), inline: true },
        { name: 'Solde à verser', value: formatMoney(emp.balance, cfg.currency), inline: true }
      );

    return interaction.reply({ embeds: [embed], ephemeral: !requested });
  }
};
