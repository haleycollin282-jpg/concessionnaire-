const { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const { isStaff } = require('../utils/permissions');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('panel')
    .setDescription('Publier le panneau employé dans ce salon (staff uniquement)'),

  async execute(interaction) {
    if (!isStaff(interaction)) {
      return interaction.reply({ content: '⛔ Réservé au staff.', ephemeral: true });
    }

    const embed = new EmbedBuilder()
      .setTitle('🚗 Panneau Employé — Concessionnaire')
      .setDescription('Utilisez les boutons ci-dessous pour gérer vos ventes.')
      .setColor(0xf1c40f)
      .addFields(
        { name: '🧾 Enregistrer une vente', value: 'Ouvre un formulaire pour déclarer une vente et générer le reçu de caisse.' },
        { name: '📊 Mes statistiques', value: 'Affiche vos ventes, votre bénéfice généré et votre solde de commission.' },
        { name: '🏆 Classement', value: 'Affiche le classement des meilleurs vendeurs.' }
      );

    const row = new ActionRowBuilder().addComponents(
      new ButtonBuilder().setCustomId('panel_vente').setLabel('Enregistrer une vente').setEmoji('🧾').setStyle(ButtonStyle.Success),
      new ButtonBuilder().setCustomId('panel_stats').setLabel('Mes statistiques').setEmoji('📊').setStyle(ButtonStyle.Primary),
      new ButtonBuilder().setCustomId('panel_classement').setLabel('Classement').setEmoji('🏆').setStyle(ButtonStyle.Secondary)
    );

    await interaction.channel.send({ embeds: [embed], components: [row] });
    return interaction.reply({ content: '✅ Panneau publié.', ephemeral: true });
  }
};
