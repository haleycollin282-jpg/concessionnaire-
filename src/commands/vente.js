const { SlashCommandBuilder } = require('discord.js');
const { recordSale, getConfig } = require('../database');
const { receiptEmbed } = require('../utils/embeds');
const { isEmployee } = require('../utils/permissions');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('vente')
    .setDescription('Enregistrer une vente de véhicule')
    .addStringOption(o => o.setName('vehicule').setDescription('Nom du véhicule vendu').setRequired(true))
    .addNumberOption(o => o.setName('prix_achat').setDescription("Prix d'achat usine du véhicule").setRequired(true))
    .addNumberOption(o => o.setName('prix_vente').setDescription('Prix de vente au client').setRequired(true)),

  async execute(interaction) {
    if (!isEmployee(interaction)) {
      return interaction.reply({ content: '⛔ Tu dois être employé pour enregistrer une vente.', ephemeral: true });
    }

    const vehicule = interaction.options.getString('vehicule');
    const prixAchat = interaction.options.getNumber('prix_achat');
    const prixVente = interaction.options.getNumber('prix_vente');

    if (prixAchat < 0 || prixVente < 0) {
      return interaction.reply({ content: '⚠️ Les prix ne peuvent pas être négatifs.', ephemeral: true });
    }

    const result = recordSale(interaction.guildId, interaction.user.id, vehicule, prixAchat, prixVente);
    const cfg = getConfig(interaction.guildId);

    const embed = receiptEmbed({
      user: interaction.user,
      vehicle: vehicule,
      purchasePrice: prixAchat,
      salePrice: prixVente,
      profit: result.profit,
      commission: result.commission,
      percentage: result.percentage,
      currency: cfg.currency,
      saleNumber: result.saleId
    });

    await interaction.reply({ embeds: [embed] });

    if (cfg.receipt_channel_id && cfg.receipt_channel_id !== interaction.channelId) {
      const channel = await interaction.guild.channels.fetch(cfg.receipt_channel_id).catch(() => null);
      if (channel) channel.send({ embeds: [embed] }).catch(() => {});
    }
  }
};
