const { EmbedBuilder } = require('discord.js');

function formatMoney(amount, currency) {
  return `${Number(amount).toLocaleString('fr-FR', { maximumFractionDigits: 2 })} ${currency}`;
}

function receiptEmbed({ user, vehicle, purchasePrice, salePrice, profit, commission, percentage, currency, saleNumber }) {
  return new EmbedBuilder()
    .setTitle('🧾 Reçu de caisse')
    .setColor(profit >= 0 ? 0x2ecc71 : 0xe74c3c)
    .addFields(
      { name: 'Vendeur', value: `<@${user.id}>`, inline: true },
      { name: 'Véhicule', value: vehicle, inline: true },
      { name: 'N° de vente', value: saleNumber ? `#${saleNumber}` : '—', inline: true },
      { name: "Prix d'achat (usine)", value: formatMoney(purchasePrice, currency), inline: true },
      { name: 'Prix de vente', value: formatMoney(salePrice, currency), inline: true },
      { name: 'Bénéfice', value: formatMoney(profit, currency), inline: true },
      { name: 'Commission employé', value: `${formatMoney(commission, currency)} (${percentage}%)`, inline: true }
    )
    .setFooter({ text: 'Concessionnaire • Reçu généré automatiquement' })
    .setTimestamp();
}

module.exports = { formatMoney, receiptEmbed };
