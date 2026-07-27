const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const { getLeaderboard, getConfig } = require('../database');
const { formatMoney } = require('../utils/embeds');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('classement')
    .setDescription('Afficher le classement des meilleurs vendeurs'),

  async execute(interaction) {
    const top = getLeaderboard(interaction.guildId, 10);
    const cfg = getConfig(interaction.guildId);

    if (top.length === 0) {
      return interaction.reply({ content: "Aucune vente enregistrée pour l'instant.", ephemeral: true });
    }

    const medals = ['🥇', '🥈', '🥉'];
    const lines = top.map((e, i) => `${medals[i] ?? `${i + 1}.`} <@${e.user_id}> — ${e.total_sales} ventes — ${formatMoney(e.total_profit, cfg.currency)} de bénéfice`);

    const embed = new EmbedBuilder()
      .setTitle('🏆 Classement des vendeurs')
      .setColor(0xe67e22)
      .setDescription(lines.join('\n'));

    return interaction.reply({ embeds: [embed] });
  }
};
