const { PermissionsBitField } = require('discord.js');
const { getConfig } = require('../database');

function isStaff(interaction) {
  const member = interaction.member;
  if (!member) return false;
  if (member.permissions.has(PermissionsBitField.Flags.Administrator)) return true;
  if (member.permissions.has(PermissionsBitField.Flags.ManageGuild)) return true;

  const cfg = getConfig(interaction.guildId);
  if (cfg.staff_role_id && member.roles.cache.has(cfg.staff_role_id)) return true;
  return false;
}

function isEmployee(interaction) {
  const member = interaction.member;
  if (!member) return false;

  const cfg = getConfig(interaction.guildId);
  if (!cfg.employee_role_id) return true; // aucun rôle employé défini -> tout le monde peut vendre
  return member.roles.cache.has(cfg.employee_role_id) || isStaff(interaction);
}

module.exports = { isStaff, isEmployee };
