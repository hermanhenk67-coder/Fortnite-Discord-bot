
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
    .setDescription("Bekijk de actuele Fortnite Item Shop"),

  new SlashCommandBuilder()
    .setName("news")
    .setDescription("Bekijk het laatste Fortnite nieuws"),

  new SlashCommandBuilder()
    .setName("tournaments")
    .setDescription("Bekijk Fortnite toernooien"),

  new SlashCommandBuilder()
    .setName("stats")
    .setDescription("Bekijk Fortnite spelerstatistieken")
    .addStringOption(option =>
      option.setName("username")
        .setDescription("Je Fortnite gebruikersnaam")
        .setRequired(true)
    )
].map(command => command.toJSON());

async function getJSON(url) {
  const response = await fetch(url, {
    headers: { "User-Agent": "FortniteManagerDiscordBot/1.0" },
    signal: AbortSignal.timeout(15000)
  });

  if (!response.ok) {
    throw new Error(`API fout: ${response.status}`);
  }

  return response.json();
}

function findArray(data, possibleKeys) {
  if (!data || typeof data !== "object") return [];

  if (Array.isArray(data)) return data;

  for (const key of possibleKeys) {
    if (Array.isArray(data[key])) return data[key];
  }

  for (const value of Object.values(data)) {
    const result = findArray(value, possibleKeys);
    if (result.length) return result;
  }

  return [];
}

function formatDate(value) {
  if (!value) return "Datum onbekend";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);

  return date.toLocaleString("nl-NL", {
    dateStyle: "short",
    timeStyle: "short"
  });
}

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
    console.error("Command registratie mislukt:", error);
  }
});

client.on("interactionCreate", async interaction => {
  if (!interaction.isChatInputCommand()) return;

  try {
    if (interaction.commandName === "help") {
      const embed = new EmbedBuilder()
        .setTitle("🎮 Fortnite Manager")
        .setDescription(
          "**Beschikbare commands:**\n\n" +
          "🛒 `/shop` – Item Shop\n" +
          "📰 `/news` – Fortnite nieuws\n" +
          "🏆 `/tournaments` – Toernooien\n" +
          "📊 `/stats` – Spelerstatistieken"
        )
        .setColor("#5865F2");

      return interaction.reply({ embeds: [embed] });
    }

    await interaction.deferReply();

    // ITEM SHOP
    if (interaction.commandName === "shop") {
      const result = await getJSON(
        "https://itemshop.gg/api/v1/shop/fortnite"
      );

      const shop = result.data || result;
      const sections = shop.sections || [];
      const items = sections.flatMap(section =>
        (section.items || []).map(item => ({
          ...item,
          section: section.title
        }))
      );

      if (!items.length) {
        return interaction.editReply(
          "De Item Shop bevat momenteel geen items."
        );
      }

      const embed = new EmbedBuilder()
        .setTitle("🛒 Fortnite Item Shop")
        .setDescription(
          `Shopdatum: **${shop.shopDate || "Vandaag"}**\n` +
          `Aantal items: **${shop.itemCount || items.length}**`
        )
        .setColor("#5865F2");

      for (const item of items.slice(0, 10)) {
        const price = item.price?.amount;
        embed.addFields({
          name: item.name || "Onbekend item",
          value:
            `Categorie: ${item.section || item.type || "Onbekend"}\n` +
            `Prijs: ${price != null ? price + " V-Bucks" : "Onbekend"}`,
          inline: true
        });
      }

      embed.setFooter({
        text: "Data van itemshop.gg"
      });

      embed.setURL("https://itemshop.gg/fortnite");

      return interaction.editReply({ embeds: [embed] });
    }

    // FORTNITE NIEUWS
    if (interaction.commandName === "news") {
      const result = await getJSON(
        "https://fortnite-api.com/v2/news?language=nl"
      );

      const news = result.data?.br?.motds || [];

      if (!news.length) {
        return interaction.editReply(
          "Er is momenteel geen Fortnite nieuws beschikbaar."
        );
      }

      const embed = new EmbedBuilder()
        .setTitle("📰 Fortnite Nieuws")
        .setColor("#5865F2");

      for (const article of news.slice(0, 5)) {
        embed.addFields({
          name: article.title || article.tabTitle || "Fortnite update",
          value: (article.body || "Geen extra informatie.")
            .slice(0, 1000)
        });
      }

      embed.setFooter({
        text: "Fortnite nieuws"
      });

      return interaction.editReply({ embeds: [embed] });
    }

    // TOERNOOIEN
    if (interaction.commandName === "tournaments") {
      const result = await getJSON(
        "https://fnapi.osirion.gg/v1/tournaments"
      );

      const tournaments = findArray(result, [
        "tournaments",
        "events",
        "data",
        "results"
      ]);

      const embed = new EmbedBuilder()
        .setTitle("🏆 Fortnite Toernooien")
        .setColor("#5865F2");

      if (!tournaments.length) {
        embed.setDescription(
          "Ik kon momenteel geen toernooien ophalen. " +
          "Bekijk de officiële Fortnite toernooienpagina hieronder."
        );
      } else {
        for (const tournament of tournaments.slice(0, 8)) {
          const name =
            tournament.name ||
            tournament.title ||
            tournament.eventName ||
            "Fortnite evenement";

          const start =
            tournament.startTime ||
            tournament.startDate ||
            tournament.start;

          const end =
            tournament.endTime ||
            tournament.endDate ||
            tournament.end;

          embed.addFields({
            name: String(name).slice(0, 250),
            value:
              `Start: ${formatDate(start)}\n` +
              `Einde: ${formatDate(end)}`
          });
        }
      }

      embed.setURL("https://www.fortnite.com/competitive/events");

      return interaction.editReply({ embeds: [embed] });
    }

    // STATS: blijft voorlopig een placeholder
    if (interaction.commandName === "stats") {
      const username = interaction.options.getString("username");

      return interaction.editReply(
        `Statistieken voor **${username}** worden nog aangesloten.`
      );
    }

  } catch (error) {
    console.error("Command fout:", error);

    const message =
      "Er ging iets mis bij het ophalen van Fortnite gegevens. Probeer het later opnieuw.";

    if (interaction.deferred || interaction.replied) {
      return interaction.editReply(message);
    }

    return interaction.reply({
      content: message,
      ephemeral: true
    });
  }
});

client.login(process.env.DISCORD_TOKEN);
