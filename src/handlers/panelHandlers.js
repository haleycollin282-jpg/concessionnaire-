const { ActionRowBuilder, ModalBuilder, TextInputBuilder, TextInputStyle, EmbedBuilder } = require('discord.js');
const { recordSale, getEmployee, getConfig, getLeaderboard } = require('../database');
const { receiptEmbed, formatMoney } = require('../utils/embeds');
const { isEmployee } = require('../utils/permissions');

async function handleButton(interaction) {
  if (interaction.customId === 'panel_vente') {
    if (!isEmployee(interaction)) {
      return interaction.reply({ content: '⛔ Tu dois être employé pour enregistrer une vente.', ephemeral: true });
    }

    const modal = new ModalBuilder().setCustomId('modal_vente').setTitle('Enregistrer une vente');

    const vehiculeInput = new TextInputBuilder().setCustomId('vehicule').setLabel('Véhicule vendu').setStyle(TextInputStyle.Short).setRequired(true);
    const achatInput = new TextInputBuilder().setCustomId('prix_achat').setLabel("Prix d'achat usine").setStyle(TextInputStyle.Short).setRequired(true).setPlaceholder('ex: 15000');
    const venteInput = new TextInputBuilder().setCustomId('prix_vente').setLabel('Prix de vente client').setStyle(TextInputStyle.Short).setRequired(true).setPlaceholder('ex: 22000');

    modal.addComponents(
      new ActionRowBuilder().addComponents(vehiculeInput),
      new ActionRowBuilder().addComponents(achatInput),
      new ActionRowBuilder().addComponents(venteInput)
    );

    return interaction.showModal(modal);
  }

  if (interaction.customId === 'panel_stats') {
    const emp = getEmployee(interaction.guildId, interaction.user.id);
    const cfg = getConfig(interaction.guildId);

    if (!emp) {
      return interaction.reply({ content: "Tu n'as aucune vente enregistrée pour l'instant.", ephemeral: true });
    }

    const embed = new EmbedBuilder()
      .setTitle(`📊 Statistiques — ${interaction.user.username}`)
      .setColor(0x9b59b6)
      .addFields(
        { name: 'Ventes réalisées', value: `${emp.total_sales}`, inline: true },
        { name: 'Bénéfice total généré', value: formatMoney(emp.total_profit, cfg.currency), inline: true },
        { name: 'Commission totale gagnée', value: formatMoney(emp.total_commission, cfg.currency), inline: true },
        { name: 'Solde à verser', value: formatMoney(emp.balance, cfg.currency), inline: true }
      );

    return interaction.reply({ embeds: [embed], ephemeral: true });
  }

  if (interaction.customId === 'panel_classement') {
    const top = getLeaderboard(interaction.guildId, 10);
    const cfg = getConfig(interaction.guildId);

    if (top.length === 0) {
      return interaction.reply({ content: "Aucune vente enregistrée pour l'instant.", ephemeral: true });
    }

    const medals = ['🥇', '🥈', '🥉'];
    const lines = top.map((e, i) => `${medals[i] ?? `${i + 1}.`} <@${e.user_id}> — ${e.total_sales} ventes — ${formatMoney(e.total_profit, cfg.currency)}`);

    const embed = new EmbedBuilder().setTitle('🏆 Classement des vendeurs').setColor(0xe67e22).setDescription(lines.join('\n'));

    return interaction.reply({ embeds: [embed], ephemeral: true });
  }
}

async function handleModal(interaction) {
  if (interaction.customId !== 'modal_vente') return;

  const vehicule = interaction.fields.getTextInputValue('vehicule');
  const prixAchatRaw = interaction.fields.getTextInputValue('prix_achat').replace(',', '.').trim();
  const prixVenteRaw = interaction.fields.getTextInputValue('prix_vente').replace(',', '.').trim();

  const prixAchat = Number(prixAchatRaw);
  const prixVente = Number(prixVenteRaw);

  if (Number.isNaN(prixAchat) || Number.isNaN(prixVente) || prixAchat < 0 || prixVente < 0) {
    return interaction.reply({ content: '⚠️ Merci de saisir des montants numériques valides.', ephemeral: true });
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

  await interaction.reply({ embeds: [embed], ephemeral: true });

  if (cfg.receipt_channel_id) {
    const channel = await interaction.guild.channels.fetch(cfg.receipt_channel_id).catch(() => null);
    if (channel) channel.send({ embeds: [embed] }).catch(() => {});
  }
}

module.exports = { handleButton, handleModal };
