require('dotenv').config();
const { REST, Routes } = require('discord.js');

const commands = [
    {
        name: 'hello',
        description: 'Get a friendly greeting from the bot',
    },
    {
        name: 'randommedia',
        description: 'Get random media (images/videos/gifs) from a subreddit',
        options: [
            {
                name: 'subreddit',
                description: 'The subreddit to fetch from (e.g., cats, funny, gifs)',
                type: 3, // STRING type
                required: false,
            },
            {
                name: 'nsfw',
                description: 'Allow NSFW content (only works in age-restricted channels)',
                type: 5, // BOOLEAN type
                required: false,
            },
        ],
    },
];

const rest = new REST({ version: '10' }).setToken(process.env.DISCORD_TOKEN);

(async () => {
    try {
        console.log('Started refreshing application (/) commands.');

        await rest.put(
            Routes.applicationCommands(process.env.CLIENT_ID),
            { body: commands },
        );

        console.log('✅ Successfully reloaded application (/) commands.');
    } catch (error) {
        console.error(error);
    }
})();