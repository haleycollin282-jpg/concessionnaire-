const { SlashCommandBuilder, EmbedBuilder, ChannelType } = require('discord.js');
const { getConfig, upsertConfig, setEmployeePercentage } = require('../database');
const { isStaff } = require('../utils/permissions');

function configEmbed(cfg) {
  return new EmbedBuilder()
    .setTitle('⚙️ Configuration du concessionnaire')
    .setColor(0x3498db)
    .addFields(
      { name: 'Rôle staff', value: cfg.staff_role_id ? `<@&${cfg.staff_role_id}>` : 'Non défini', inline: true },
      { name: 'Rôle employé', value: cfg.employee_role_id ? `<@&${cfg.employee_role_id}>` : 'Tous les membres', inline: true },
      { name: 'Salon des reçus', value: cfg.receipt_channel_id ? `<#${cfg.receipt_channel_id}>` : 'Non défini', inline: true },
      { name: 'Devise', value: cfg.currency, inline: true },
      { name: 'Pourcentage par défaut', value: `${cfg.default_percentage}%`, inline: true }
    );
}

module.exports = {
  data: new SlashCommandBuilder()
    .setName('config')
    .setDescription('Configurer le bot concessionnaire (staff uniquement)')
    .addSubcommand(sc => sc.setName('setup').setDescription('Configuration initiale')
      .addRoleOption(o => o.setName('role_staff').setDescription('Rôle staff (accès complet)').setRequired(true))
      .addRoleOption(o => o.setName('role_employe').setDescription('Rôle employé (peut enregistrer des ventes)').setRequired(false))
      .addChannelOption(o => o.setName('salon_recu').setDescription('Salon où envoyer les reçus de caisse').addChannelTypes(ChannelType.GuildText).setRequired(false))
      .addStringOption(o => o.setName('devise').setDescription("Symbole de devise (ex: $, €)").setRequired(false))
      .addNumberOption(o => o.setName('pourcentage_defaut').setDescription('Pourcentage de commission par défaut').setRequired(false)))
    .addSubcommand(sc => sc.setName('pourcentage-defaut').setDescription('Définir le pourcentage de commission par défaut')
      .addNumberOption(o => o.setName('valeur').setDescription('Pourcentage (ex: 10 pour 10%)').setRequired(true)))
    .addSubcommand(sc => sc.setName('pourcentage-employe').setDescription("Définir un pourcentage spécifique pour un employé")
      .addUserOption(o => o.setName('utilisateur').setDescription('Employé concerné').setRequired(true))
      .addNumberOption(o => o.setName('valeur').setDescription('Pourcentage (ex: 15 pour 15%)').setRequired(true)))
    .addSubcommand(sc => sc.setName('salon-recu').setDescription('Définir le salon des reçus de caisse')
      .addChannelOption(o => o.setName('salon').setDescription('Salon texte').addChannelTypes(ChannelType.GuildText).setRequired(true)))
    .addSubcommand(sc => sc.setName('voir').setDescription('Afficher la configuration actuelle')),

  async execute(interaction) {
    if (!isStaff(interaction)) {
      return interaction.reply({ content: "⛔ Tu n'as pas la permission d'utiliser cette commande (rôle staff requis).", ephemeral: true });
    }

    const sub = interaction.options.getSubcommand();
    const guildId = interaction.guildId;

    if (sub === 'setup') {
      const staffRole = interaction.options.getRole('role_staff');
      const employeeRole = interaction.options.getRole('role_employe');
      const salon = interaction.options.getChannel('salon_recu');
      const devise = interaction.options.getString('devise');
      const pct = interaction.options.getNumber('pourcentage_defaut');
      const current = getConfig(guildId);

      const updated = upsertConfig(guildId, {
        staff_role_id: staffRole.id,
        employee_role_id: employeeRole ? employeeRole.id : current.employee_role_id,
        receipt_channel_id: salon ? salon.id : current.receipt_channel_id,
        currency: devise ?? current.currency,
        default_percentage: pct ?? current.default_percentage
      });

      return interaction.reply({ embeds: [configEmbed(updated)], ephemeral: true });
    }

    if (sub === 'pourcentage-defaut') {
      const valeur = interaction.options.getNumber('valeur');
      upsertConfig(guildId, { default_percentage: valeur });
      return interaction.reply({ content: `✅ Pourcentage par défaut mis à jour : **${valeur}%**`, ephemeral: true });
    }

    if (sub === 'pourcentage-employe') {
      const user = interaction.options.getUser('utilisateur');
      const valeur = interaction.options.getNumber('valeur');
      setEmployeePercentage(guildId, user.id, valeur);
      return interaction.reply({ content: `✅ Pourcentage de <@${user.id}> mis à jour : **${valeur}%**`, ephemeral: true });
    }

    if (sub === 'salon-recu') {
      const salon = interaction.options.getChannel('salon');
      upsertConfig(guildId, { receipt_channel_id: salon.id });
      return interaction.reply({ content: `✅ Les reçus de caisse seront envoyés dans <#${salon.id}>`, ephemeral: true });
    }

    if (sub === 'voir') {
      return interaction.reply({ embeds: [configEmbed(getConfig(guildId))], ephemeral: true });
    }
  }
};
