
const {
  Client,
  GatewayIntentBits,
  REST,
  Routes,
  SlashCommandBuilder,
  EmbedBuilder
} = require("discord.js");

const client = new Client({
  intents: [GatewayIntentBits.Guilds]
});

const commands = [
  new SlashCommandBuilder()
    .setName("help")
    .setDescription("Bekijk alle Fortnite commands"),

  new SlashCommandBuilder()
    .setName("shop")
    .setDescription("Bekijk de Fortnite Item Shop"),

  new SlashCommandBuilder()
    .setName("tournaments")
    .setDescription("Bekijk Fortnite toernooien"),

  new SlashCommandBuilder()
    .setName("news")
    .setDescription("Bekijk Fortnite nieuws"),

  new SlashCommandBuilder()
    .setName("stats")
    .setDescription("Bekijk Fortnite spelerstatistieken")
    .addStringOption(option =>
      option.setName("username")
        .setDescription("Je Fortnite gebruikersnaam")
        .setRequired(true)
    )
].map(command => command.toJSON());

client.once("ready", async () => {
  console.log(`Bot online als ${client.user.tag}`);

  const rest = new REST({ version: "10" })
    .setToken(process.env.DISCORD_TOKEN);

  try {
    await rest.put(
      Routes.applicationGuildCommands(
        process.env.CLIENT_ID,
        process.env.GUILD_ID
      ),
      { body: commands }
    );

    console.log("Slash commands geregistreerd!");
  } catch (error) {
    console.error(error);
  }
});

client.on("interactionCreate", async interaction => {
  if (!interaction.isChatInputCommand()) return;

  if (interaction.commandName === "help") {
    const embed = new EmbedBuilder()
      .setTitle("Fortnite Manager")
      .setDescription(
        "/shop\n/tournaments\n/news\n/stats"
      )
      .setColor("#5865F2");

    return interaction.reply({ embeds: [embed] });
  }

  if (interaction.commandName === "shop") {
    return interaction.reply(
      "De Fortnite Item Shop wordt binnenkort aangesloten!"
    );
  }

  if (interaction.commandName === "tournaments") {
    return interaction.reply(
      "Toernooien worden binnenkort aangesloten!"
    );
  }

  if (interaction.commandName === "news") {
    return interaction.reply(
      "Fortnite nieuws wordt binnenkort aangesloten!"
    );
  }

  if (interaction.commandName === "stats") {
    const username = interaction.options.getString("username");

    return interaction.reply(
      `Statistieken voor **${username}** worden binnenkort aangesloten!`
    );
  }
});

client.login(process.env.DISCORD_TOKEN);
