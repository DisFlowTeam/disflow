---
title: Block reference
description: Every block in the editor and what it does.
---

Blocks are grouped by category in the editor menu. The blocks you see depend on where you are
working — an event editor offers event information, while the main file offers general-purpose
blocks.

## Client

These blocks read from the running bot (`disflowClient`), so they work in the main file, event
handlers and slash commands. Values that only exist after login, such as the username or avatar,
fall back to an empty value in the main file.

| Block | What it does |
| --- | --- |
| Client ID | The bot's user ID |
| Client Username | The bot's username |
| Client Display Name | The bot's display name |
| Client Avatar URL | The bot's avatar image URL, with a selectable size |
| Client Banner URL | The bot's profile banner URL, empty when it has none |
| Client Application ID | The bot's application ID, used by invites and commands |
| Client Ping | The gateway heartbeat ping in milliseconds |
| Client Uptime | How long the bot has been online |
| Client Status | The bot's current status, such as online or idle |
| Client Guild Count | How many servers the bot is in |
| Client User Count | How many users are in the bot's cache |
| Client Channel Count | How many channels are in the bot's cache |
| Client Created At | When the bot account was created |
| Client Ready | Whether the bot has finished logging in |

## Console

| Block | What it does |
| --- | --- |
| Print | Shows text in the bot's console |
| Clear Console | Clears the console output |
| Input | Asks for text in the console |
| Throw Error | Stops the graph and reports an error |

## Control

| Block | What it does |
| --- | --- |
| If | Chooses between two paths based on a condition |
| While | Repeats while a condition stays true |
| Repeat | Repeats a set number of times |
| For Each | Runs once for every item in a list |
| Switch | Chooses between several cases |
| Try Catch | Keeps the bot running when part of the graph fails |
| Wait | Pauses before continuing |
| Boolean | Provides a true or false value |
| Null | Provides an empty value |
| Comparison | Compares two values, such as “is greater than” |

## Maths

| Block | What it does |
| --- | --- |
| Number | Provides a number you type in |
| Operate | Adds, subtracts, multiplies or divides |
| MathFunctions | Advanced calculations such as absolute value or square root |
| Random Number | Picks a random number |
| Round Number | Rounds a number up, down or to the nearest whole number |

## Text Tools

| Block | What it does |
| --- | --- |
| Text | Provides text you type in |
| New Line | Adds a line break |
| Create Text With | Builds text from a template; `{{{name}}}` adds an input called `name` |
| Replace Text | Finds and replaces part of a text |
| Reverse Text | Reverses the characters |
| Text Length | Counts the characters |
| Text Includes | Checks whether text contains something |
| Text Starts With | Checks how text begins |
| Text Ends With | Checks how text ends |

## Variables

| Block | What it does |
| --- | --- |
| Create Variable | Stores a value under a name |
| Set Variable | Changes a stored value |
| Variable | Reads a stored value |

## Data

| Block | What it does |
| --- | --- |
| Create List | Makes a list of values |
| Add To List | Adds an item to a list |
| Get List Item | Reads one item from a list |
| List Length | Counts the items in a list |
| Join List | Combines a list into text |
| Random Item | Picks a random item from a list |
| JSON Parse | Turns JSON text into usable data |
| JSON Stringify | Turns data into JSON text |
| Current Time | Gets the current date and time |
| Format Date | Displays a date in a readable format |
| Date Difference | Measures the time between two dates |

## Database

The database blocks store information that survives restarts, such as points, settings or
reminders.

| Block | What it does |
| --- | --- |
| Open Database | Opens a database file |
| Set Value | Stores a value under a key |
| Get Value | Reads a stored value |
| Delete Value | Removes a value |
| Has Key | Checks whether a key exists |
| Add To Number | Increases a stored number |
| Subtract From Number | Decreases a stored number |
| Push To List | Adds an item to a stored list |
| Get All Entries | Reads everything in the database |
| Clear Database | Removes all stored entries |

## Discord

| Block | What it does |
| --- | --- |
| Get Property | Reads a detail from a Discord object, such as `author.username` |
| Get Bot Client | Refers to the running bot |
| Fetch Message | Looks up a message by channel and message ID |
| Fetch User | Looks up a user by ID |
| Set Presence | Changes the bot's status or activity |

## Messages

| Block | What it does |
| --- | --- |
| Send Message | Posts a message with an optional embed and action row |
| Reply To Message | Replies to a message with an optional embed and action row |
| Edit Message | Changes a message, including its embed and action row |
| Delete Message | Deletes a message |
| Add Reaction | Adds an emoji reaction |
| Remove Reaction | Removes a reaction |
| Send DM | Sends a direct message with an optional embed and action row |
| Send File | Uploads a file with an optional embed and action row |
| Send Typing | Shows “bot is typing…” in a channel |
| Pin Message | Pins a message |
| Unpin Message | Unpins a message |
| Bulk Delete Messages | Deletes several messages at once |

The **Message** category adds **Message Content** and **Message Author** for message events.

## Members

| Block | What it does |
| --- | --- |
| Add Role | Gives a role to a member |
| Remove Role | Takes a role away |
| Find Role | Looks up a role in the server |
| Create Role | Creates a new role |
| Delete Role | Deletes a role |
| Find Member | Looks up a member |
| Kick Member | Removes a member from the server |
| Ban Member | Bans a member |
| Unban Member | Lifts a ban |
| Timeout Member | Stops a member from sending messages for a while |
| Remove Timeout | Ends a timeout early |
| Set Nickname | Changes a member's nickname |
| Move Member To Voice | Moves a member to another voice channel |
| Disconnect From Voice | Disconnects a member from voice |

## Channels

| Block | What it does |
| --- | --- |
| Find Channel | Looks up a channel |
| Create Channel | Creates a new channel |
| Delete Channel | Deletes a channel |
| Rename Channel | Renames a channel |
| Set Channel Topic | Changes a channel's topic |
| Set Slowmode | Limits how often members can post |
| Set Channel Permissions | Changes who can do what in a channel |
| Create Invite | Creates an invite link |
| Create Thread | Starts a thread |
| Archive Thread | Archives a thread |
| Unarchive Thread | Reopens an archived thread |
| Add Member To Thread | Adds someone to a thread |
| Remove Member From Thread | Removes someone from a thread |

## Embeds

| Block | What it does |
| --- | --- |
| Create Embed | Starts an empty embed builder |
| Embed Text | Sets the title, description, title URL and colour |
| Embed Meta | Sets the author, footer and optional timestamp |
| Embed Media | Sets the thumbnail and large image |
| Embed Field | Adds a name/value field, optionally inline |

## Components

| Block | What it does |
| --- | --- |
| Action Row | Holds up to five buttons or one select menu in a row |
| Create Button | Adds a clickable button |
| Create Select Menu | Adds a text-option select menu |
| User Select Menu | Adds a user picker |
| Role Select Menu | Adds a role picker |
| Mentionable Select Menu | Adds a user-or-role picker |
| Channel Select Menu | Adds a channel picker, optionally filtered by channel type |
| Add Text Input | Adds a field to a pop-up form |

## Interaction

| Block | What it does |
| --- | --- |
| Interaction | Provides the current interaction |
| Interaction Type | Tells you what kind of interaction it is |
| Get int type | Provides the interaction type as a number |
| Get Interaction Value | Reads a value from the interaction |
| Is Interaction Type | Checks whether it is a particular type |
| Get Command Option | Reads an option from a slash command |
| Get Subcommand | Reads the subcommand that was used |
| Get Subcommand Group | Reads the subcommand group that was used |
| Subcommand Match | Compares the subcommand to a value |
| Get Focused Option | Reads the option being autocompleted |
| Get Text Input | Reads a field from a pop-up form |
| Get Selection | Reads a selected menu value |
| Reply To Interaction | Sends the first response with an optional embed and action row |
| Defer Reply | Buys more time before replying |
| Edit Reply | Changes a response, including its embed and action row |
| Delete Reply | Removes a response |
| Follow Up | Sends another message with an optional embed and action row |
| Update Interaction | Updates a button or menu interaction, including its embed and row |
| Defer Update | Acknowledges without changing the interaction |
| Show Modal | Opens a pop-up form |
| Await Button Click | Waits for someone to press a button |
| Await Message | Waits for a follow-up message |
| Respond To Autocomplete | Sends autocomplete suggestions |

## Event Data

| Block | What it does |
| --- | --- |
| Event Value | Provides the information sent with an event, such as the member or message |

## Start blocks

Every graph starts at a start block: **On Start**, an event block such as **Guild Member Add**, or
**On Command**. See [Events](/guides/events/) for the full list.

## A missing block?

If a block you expect is not in the menu, it is not available in that editor. General-purpose
blocks are in the main file; event information only appears in event editors.

## A missing block in the docs?

If a block you see in the UI is not here, please either [open an issue](https://github.com/DisFlowTeam/disflow/issues) or
create a [pull request](https://github.com/DisFlowTeam/disflow/pulls) to add the said block. We always welcome new contributors :)