const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const { ensureEmployee, payEmployee, getConfig } = require('../database');
const { formatMoney } = require('../utils/embeds');
const { isStaff } = require('../utils/permissions');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('solde')
    .setDescription('Gérer les soldes de commission des employés')
    .addSubcommand(sc => sc.setName('voir').setDescription("Voir le solde d'un employé")
      .addUserOption(o => o.setName('utilisateur').setDescription('Employé').setRequired(true)))
    .addSubcommand(sc => sc.setName('payer').setDescription('Marquer un solde comme payé (staff uniquement)')
      .addUserOption(o => o.setName('utilisateur').setDescription('Employé').setRequired(true))
      .addNumberOption(o => o.setName('montant').setDescription('Montant à payer (laisser vide pour tout payer)').setRequired(false))),

  async execute(interaction) {
    const sub = interaction.options.getSubcommand();
    const user = interaction.options.getUser('utilisateur');
    const cfg = getConfig(interaction.guildId);

    if (sub === 'voir') {
      if (!isStaff(interaction) && user.id !== interaction.user.id) {
        return interaction.reply({ content: '⛔ Tu ne peux consulter que ton propre solde.', ephemeral: true });
      }
      const emp = ensureEmployee(interaction.guildId, user.id);
      const embed = new EmbedBuilder()
        .setTitle(`💰 Solde de ${user.username}`)
        .setColor(0x1abc9c)
        .setDescription(`Solde à verser : **${formatMoney(emp.balance, cfg.currency)}**`);
      return interaction.reply({ embeds: [embed], ephemeral: true });
    }

    if (sub === 'payer') {
      if (!isStaff(interaction)) {
        return interaction.reply({ content: '⛔ Réservé au staff.', ephemeral: true });
      }
      const montant = interaction.options.getNumber('montant');
      const paid = payEmployee(interaction.guildId, user.id, montant ?? null, interaction.user.id);

      if (paid <= 0) {
        return interaction.reply({ content: `<@${user.id}> n'a aucun solde à verser.`, ephemeral: true });
      }

      const embed = new EmbedBuilder()
        .setTitle('💸 Paiement effectué')
        .setColor(0x2ecc71)
        .setDescription(`**${formatMoney(paid, cfg.currency)}** ont été versés à <@${user.id}> par <@${interaction.user.id}>.`);

      return interaction.reply({ embeds: [embed] });
    }
  }
};
