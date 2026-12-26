
const {
  Client,
  GatewayIntentBits,
  REST,
  Routes,
  SlashCommandBuilder,
  PermissionFlagsBits
} = require("discord.js");

const client = new Client({
  intents: [GatewayIntentBits.Guilds]
});

const commands = [
  new SlashCommandBuilder()
    .setName("warn")
    .setDescription("Warn a member")
    .addUserOption(o =>
      o.setName("member").setDescription("Member").setRequired(true))
    .addStringOption(o =>
      o.setName("reason").setDescription("Reason").setRequired(true))
    .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers),

  new SlashCommandBuilder()
    .setName("kick")
    .setDescription("Kick a member")
    .addUserOption(o =>
      o.setName("member").setDescription("Member").setRequired(true))
    .addStringOption(o =>
      o.setName("reason").setDescription("Reason").setRequired(true))
    .setDefaultMemberPermissions(PermissionFlagsBits.KickMembers),

  new SlashCommandBuilder()
    .setName("ban")
    .setDescription("Ban a member")
    .addUserOption(o =>
      o.setName("member").setDescription("Member").setRequired(true))
    .addStringOption(o =>
      o.setName("reason").setDescription("Reason").setRequired(true))
    .setDefaultMemberPermissions(PermissionFlagsBits.BanMembers),

  new SlashCommandBuilder()
    .setName("execute")
    .setDescription("Run a preset bot action")
    .addStringOption(o =>
      o.setName("action")
        .setDescription("Choose an action")
        .setRequired(true)
        .addChoices(
          { name: "Server information", value: "info" },
          { name: "Bot status", value: "status" }
        ))
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
].map(command => command.toJSON());

client.once("ready", async () => {
  console.log(`Online as ${client.user.tag}`);

  const rest = new REST({ version: "10" })
    .setToken(process.env.DISCORD_TOKEN);

  await rest.put(
    Routes.applicationGuildCommands(
      process.env.CLIENT_ID,
      process.env.GUILD_ID
    ),
    { body: commands }
  );

  console.log("Slash commands registered!");
});

client.on("interactionCreate", async interaction => {
  if (!interaction.isChatInputCommand()) return;

  const name = interaction.commandName;

  if (["warn", "kick", "ban"].includes(name)) {
    const permissions = {
      warn: PermissionFlagsBits.ModerateMembers,
      kick: PermissionFlagsBits.KickMembers,
      ban: PermissionFlagsBits.BanMembers
    };

    if (!interaction.memberPermissions.has(permissions[name])) {
      return interaction.reply({
        content: "You don't have permission!",
        ephemeral: true
      });
    }

    const user = interaction.options.getUser("member");
    const reason = interaction.options.getString("reason");

    if (user.id === interaction.user.id ||
        user.id === client.user.id) {
      return interaction.reply({
        content: "You cannot moderate this member.",
        ephemeral: true
      });
    }

    try {
      const member = await interaction.guild.members.fetch(user.id);

      if (name === "warn") {
        await user.send(
          `You have received a warning in ${interaction.guild.name}. Reason: ${reason}`
        ).catch(() => {});

        await interaction.reply(
          `${user.tag} has been warned. Reason: ${reason}`
        );
      }

      if (name === "kick") {
        await member.kick(reason);
        await interaction.reply(
          `${user.tag} has been kicked. Reason: ${reason}`
        );
      }

      if (name === "ban") {
        await member.ban({ reason });
        await interaction.reply(
          `${user.tag} has been banned. Reason: ${reason}`
        );
      }
    } catch (error) {
      await interaction.reply({
        content: "Action failed. Check bot permissions and role hierarchy.",
        ephemeral: true
      });
    }
  }

  if (name === "execute") {
    if (!interaction.memberPermissions.has(
      PermissionFlagsBits.Administrator
    )) {
      return interaction.reply({
        content: "Administrator permission required.",
        ephemeral: true
      });
    }

    const action = interaction.options.getString("action");

    if (action === "info") {
      await interaction.reply(
        `Server: ${interaction.guild.name}\nMembers: ${interaction.guild.memberCount}`
      );
    }

    if (action === "status") {
      await interaction.reply("Moderation bot is online!");
    }
  }
});

client.login(process.env.DISCORD_TOKEN);
