require('dotenv').config();
const { Client, GatewayIntentBits, Collection } = require('discord.js');

// Create a new client instance
const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.MessageContent,
    ]
});

// Collection to store commands
client.commands = new Collection();

// When the client is ready, run this code once
client.once('ready', () => {
    console.log(`✅ Logged in as ${client.user.tag}!`);
    console.log(`Bot is in ${client.guilds.cache.size} server(s)`);
});

// Listen for slash commands
client.on('interactionCreate', async interaction => {
    if (!interaction.isChatInputCommand()) return;

    const { commandName } = interaction;

    if (commandName === 'hello') {
        await interaction.reply('Hello there! 👋');
    }
});

// Listen for message commands (prefix-based)
client.on('messageCreate', async message => {
    // Ignore messages from bots
    if (message.author.bot) return;

    const prefix = '!';
    
    // Check if message starts with prefix
    if (!message.content.startsWith(prefix)) return;

    // Parse the command
    const args = message.content.slice(prefix.length).trim().split(/ +/);
    const command = args.shift().toLowerCase();

    // Hello command
    if (command === 'hello') {
        message.reply('Hello there! 👋');
    }

    // Ping command (bonus!)
    if (command === 'ping') {
        const sent = await message.reply('Pinging...');
        const timeDiff = sent.createdTimestamp - message.createdTimestamp;
        sent.edit(`🏓 Pong! Latency: ${timeDiff}ms | API Latency: ${Math.round(client.ws.ping)}ms`);
    }

    // Help command
    if (command === 'help') {
        message.reply(
            '**Available Commands:**\n' +
            '`!hello` - Get a friendly greeting\n' +
            '`!ping` - Check bot latency\n' +
            '`!help` - Show this message\n\n' +
            '**Slash Commands:**\n' +
            '`/hello` - Get a friendly greeting'
        );
    }
});

// Login to Discord
client.login(process.env.DISCORD_TOKEN);