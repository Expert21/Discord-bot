# Veronica Discord Bot

A basic but functional Discord bot that fetches and displays random images, videos, and GIFs from Reddit.

## Features

- Fetch random media from any subreddit
- Default subreddit: r/pics
- Optional NSFW content filtering
- Basic utility commands (hello, ping, help)
- Slash command support (experimental)

## Commands

### Prefix Commands
- `!hello` - Bot greeting
- `!ping` - Check bot latency/responsiveness
- `!help` - Display available commands
- `!ri [subreddit] [nsfw flag]` - Fetch random media from specified subreddit
  - **Examples:**
    - `!ri` - Random image from r/pics (default)
    - `!ri memes` - Random media from r/memes
    - `!ri dankmemes nsfw` - Random media from r/dankmemes including NSFW content

### Slash Commands
Slash command functionality is currently experimental and may not work completely.

## Technologies Used

- **discord.js** - Discord API wrapper
- **axios** - HTTP requests to Reddit's JSON API

## Setup Notes

This bot is configured for personal use and documentation purposes. No API keys or special credentials are required as it uses Reddit's public JSON endpoints.

## Current Limitations

- Slash commands are not fully polished and may have issues
- Relies on Reddit's public JSON API (no OAuth required)

## Future Improvements

- Polish slash command implementation
- Add more media filtering options
- Improve error handling for invalid subreddits
- Add media type filtering (images only, videos only, etc.)
