export const DEFAULT_README = `# DisFlow Discord Bot

Generated with DisFlow.

## Setup
1. Install [NodeJS](https://nodejs.org/en/download)

2. Install dependencies:

   \`\`\`bash
   npm install
   \`\`\`

3. Copy \`.env.example\` to \`.env\` and add your Discord bot token. On older Node
   versions, export \`DISCORD_TOKEN\` in your shell instead.

4. Start the bot:

   \`\`\`bash
   npm start
   \`\`\`

Event handlers in \`events/\` and slash commands in \`commands/\` are registered
automatically by \`index.js\`. Startup logic from the main file also runs from
\`index.js\` before the bot logs in.
`;

/**
 * Returns the README that should be used for this application. Applications
 * without custom content fall back to the generated default template.
 */
export function resolveReadme(readme?: string | null) {
	return readme && readme.trim().length > 0 ? readme : DEFAULT_README;
}
