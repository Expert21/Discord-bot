require('dotenv').config();
const { Client, GatewayIntentBits, Collection, EmbedBuilder } = require('discord.js');
const axios = require('axios');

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

// Function to fetch random image/video/gif from Reddit
async function getRedditMedia(subreddit, allowNSFW = false) {
    try {
        // Fetch posts from the subreddit
        const response = await axios.get(`https://www.reddit.com/r/${subreddit}/hot.json?limit=100`);
        const posts = response.data.data.children;

        // Filter posts to only include those with media (images, videos, gifs)
        const mediaPosts = posts.filter(post => {
            const url = post.data.url;
            const domain = post.data.domain;
            
            // Check for images
            const isImage = url.match(/\.(jpeg|jpg|gif|png|webp)$/i) || 
                           url.includes('i.redd.it') ||
                           url.includes('i.imgur.com');
            
            // Check for videos
            const isVideo = post.data.is_video || 
                           domain === 'v.redd.it' ||
                           url.includes('gfycat.com') ||
                           url.includes('redgifs.com') ||
                           url.includes('imgur.com/a/') ||
                           url.includes('imgur.com/gallery/');
            
            // Check for animated gifs (giphy, tenor, etc.)
            const isAnimatedGif = url.includes('giphy.com') ||
                                 url.includes('tenor.com') ||
                                 url.includes('gif');
            
            const isMedia = isImage || isVideo || isAnimatedGif;
            
            // Filter NSFW posts unless explicitly allowed
            const nsfwCheck = allowNSFW ? true : !post.data.over_18;
            
            return isMedia && nsfwCheck;
        });

        if (mediaPosts.length === 0) {
            return null;
        }

        // Pick a random media post
        const randomPost = mediaPosts[Math.floor(Math.random() * mediaPosts.length)];
        
        // Determine the best URL to use for the media
        let mediaUrl = randomPost.data.url;
        let mediaType = 'image'; // default
        
        // Handle Reddit-hosted videos
        if (randomPost.data.is_video && randomPost.data.media) {
            mediaUrl = randomPost.data.media.reddit_video.fallback_url;
            mediaType = 'video';
        }
        // Handle v.redd.it links
        else if (randomPost.data.domain === 'v.redd.it') {
            mediaUrl = randomPost.data.url;
            mediaType = 'video';
        }
        // Handle gifs
        else if (mediaUrl.match(/\.gif$/i) || mediaUrl.includes('gfycat') || mediaUrl.includes('giphy')) {
            mediaType = 'gif';
        }
        // Imgur albums/galleries need special handling
        else if (mediaUrl.includes('imgur.com/a/') || mediaUrl.includes('imgur.com/gallery/')) {
            mediaType = 'album';
        }
        
        return {
            title: randomPost.data.title,
            url: mediaUrl,
            postUrl: `https://reddit.com${randomPost.data.permalink}`,
            author: randomPost.data.author,
            subreddit: randomPost.data.subreddit,
            nsfw: randomPost.data.over_18,
            type: mediaType
        };
    } catch (error) {
        console.error('Error fetching from Reddit:', error.message);
        return null;
    }
}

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

    if (commandName === 'randommedia') {
        const subreddit = interaction.options.getString('subreddit') || 'pics';
        const allowNSFW = interaction.options.getBoolean('nsfw') || false;
        
        // Check if channel is marked as NSFW if user wants NSFW content
        if (allowNSFW && !interaction.channel.nsfw) {
            await interaction.reply({
                content: '🔞 NSFW content can only be posted in age-restricted channels! Please use this command in an NSFW channel or remove the NSFW parameter.',
                ephemeral: true // Only the user who ran the command can see this
            });
            return;
        }

        await interaction.deferReply(); // This gives us more time to fetch the media

        const mediaData = await getRedditMedia(subreddit, allowNSFW);

        if (!mediaData) {
            await interaction.editReply(`❌ Couldn't find any media in r/${subreddit}. Try a different subreddit!`);
            return;
        }

        // Handle different media types
        if (mediaData.type === 'album') {
            // For albums, just provide the link
            await interaction.editReply(`📸 **${mediaData.title}**\n\nThis is an album/gallery. View it here: ${mediaData.url}\n\nFrom r/${mediaData.subreddit} | Posted by u/${mediaData.author}${mediaData.nsfw ? ' | 🔞 NSFW' : ''}`);
            return;
        }

        // Create a fancy embed to display the media
        const embed = new EmbedBuilder()
            .setColor('#FF4500') // Reddit's orange color
            .setTitle(mediaData.title)
            .setURL(mediaData.postUrl);

        // Set the appropriate media field based on type
        if (mediaData.type === 'video') {
            // For videos, Discord embeds work better with direct links in the message
            await interaction.editReply({
                content: `🎥 **${mediaData.title}**\n${mediaData.url}\n\nFrom r/${mediaData.subreddit} | Posted by u/${mediaData.author}${mediaData.nsfw ? ' | 🔞 NSFW' : ''}`,
            });
        } else {
            // For images and gifs, use embed
            embed.setImage(mediaData.url);
            embed.setFooter({ text: `From r/${mediaData.subreddit} | Posted by u/${mediaData.author}${mediaData.nsfw ? ' | 🔞 NSFW' : ''}` });
            embed.setTimestamp();

            await interaction.editReply({ embeds: [embed] });
        }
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

    // Ping command
    if (command === 'ping') {
        const sent = await message.reply('Pinging...');
        const timeDiff = sent.createdTimestamp - message.createdTimestamp;
        sent.edit(`🏓 Pong! Latency: ${timeDiff}ms | API Latency: ${Math.round(client.ws.ping)}ms`);
    }

    // Random image command
    if (command === 'randommedia' || command === 'ri') {
        const subreddit = args[0] || 'pics'; // Default to r/pics if no subreddit provided
        const allowNSFW = args.includes('--nsfw') || args.includes('-n'); // Check for NSFW flag
        
        // Check if channel is marked as NSFW if user wants NSFW content
        if (allowNSFW && !message.channel.nsfw) {
            message.reply('🔞 NSFW content can only be posted in age-restricted channels! Please use this command in an NSFW channel or remove the `--nsfw` flag.');
            return;
        }

        const loading = await message.reply('🔍 Fetching random media...');

        const mediaData = await getRedditMedia(subreddit, allowNSFW);

        if (!mediaData) {
            loading.edit(`❌ Couldn't find any media in r/${subreddit}. Try a different subreddit!`);
            return;
        }

        // Handle different media types
        if (mediaData.type === 'album') {
            // For albums, just provide the link
            loading.edit(`📸 **${mediaData.title}**\n\nThis is an album/gallery. View it here: ${mediaData.url}\n\nFrom r/${mediaData.subreddit} | Posted by u/${mediaData.author}${mediaData.nsfw ? ' | 🔞 NSFW' : ''}`);
            return;
        }

        // Create a fancy embed to display the media
        const embed = new EmbedBuilder()
            .setColor('#FF4500') // Reddit's orange color
            .setTitle(mediaData.title)
            .setURL(mediaData.postUrl);

        // Set the appropriate media field based on type
        if (mediaData.type === 'video') {
            // For videos, Discord embeds work better with direct links in the message
            loading.edit({
                content: `🎥 **${mediaData.title}**\n${mediaData.url}\n\nFrom r/${mediaData.subreddit} | Posted by u/${mediaData.author}${mediaData.nsfw ? ' | 🔞 NSFW' : ''}`,
            });
        } else {
            // For images and gifs, use embed
            embed.setImage(mediaData.url);
            embed.setFooter({ text: `From r/${mediaData.subreddit} | Posted by u/${mediaData.author}${mediaData.nsfw ? ' | 🔞 NSFW' : ''}` });
            embed.setTimestamp();

            loading.edit({ content: null, embeds: [embed] });
        }
    }

    // Help command
    if (command === 'help') {
        message.reply(
            '**Available Commands:**\n' +
            '`!hello` - Get a friendly greeting\n' +
            '`!ping` - Check bot latency\n' +
            '`!randomimage [subreddit] [--nsfw]` or `!ri [subreddit] [--nsfw]` - Get random media (images/videos/gifs) from Reddit\n' +
            '  Example: `!ri cats` or `!randomimage funny --nsfw`\n' +
            '  Note: NSFW content only works in age-restricted channels\n' +
            '`!help` - Show this message\n\n' +
            '**Slash Commands:**\n' +
            '`/hello` - Get a friendly greeting\n' +
            '`/randomimage [subreddit] [nsfw]` - Get random media from Reddit'
        );
    }
});

// Login to Discord
client.login(process.env.DISCORD_TOKEN);