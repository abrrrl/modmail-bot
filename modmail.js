const {
  Client, GatewayIntentBits, EmbedBuilder
} = require('discord.js');

require('dotenv').config();

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.DirectMessages,
    GatewayIntentBits.MessageContent
  ],
  partials: ['CHANNEL', 'MESSAGE']
});

const GUILD_ID   = '1478933038971879561';
const MODMAIL_CH = '1500374376279965877';

client.once('ready', () => {
  console.log(`✅ Modmail bot connected as ${client.user.tag}`);
});

client.on('messageCreate', async (message) => {
  if (message.author.bot) return;

  // DM recibido → reenviar al staff
  if (!message.guild) {
    try {
      const guild = await client.guilds.fetch(GUILD_ID);
      const modmailChannel = await guild.channels.fetch(MODMAIL_CH);

      const staffEmbed = new EmbedBuilder()
        .setTitle('📩 New modmail message')
        .setColor(0x9B59B6)
        .setThumbnail(message.author.displayAvatarURL({ dynamic: true }))
        .addFields(
          { name: 'From', value: `<@${message.author.id}> \`${message.author.tag}\``, inline: true },
          { name: 'User ID', value: `\`${message.author.id}\``, inline: true },
          { name: 'Message', value: message.content || '*No text*', inline: false }
        )
        .setTimestamp()
        .setFooter({ text: `Reply: !reply ${message.author.id} [your message]` });

      if (message.attachments.size > 0) {
        const urls = message.attachments.map(a => a.url).join('\n');
        staffEmbed.addFields({ name: 'Attachments', value: urls });
      }

      await modmailChannel.send({ embeds: [staffEmbed] });

      const confirmEmbed = new EmbedBuilder()
        .setDescription(`. . . your messαge hαs been received, a stαff member will get bαck to you shortly`)
        .setColor(0x9B59B6);

      await message.author.send({ embeds: [confirmEmbed] });

    } catch (err) {
      console.error('Error forwarding message:', err);
    }
    return;
  }

  // Respuesta del staff: !reply <userId> <mensaje>
  if (message.guild && message.channel.id === MODMAIL_CH && message.content.startsWith('!reply')) {
    const args = message.content.slice('!reply'.length).trim().split(' ');
    const targetId = args.shift();
    const response = args.join(' ');

    if (!targetId || !response) {
      await message.reply('⚠️ Usage: `!reply <userID> <message>`');
      return;
    }

    try {
      const targetUser = await client.users.fetch(targetId);

      const replyEmbed = new EmbedBuilder()
        .setDescription(response)
        .setColor(0x9B59B6)
        .setFooter({ text: `sent by ${message.author.tag}` });

      const followupEmbed = new EmbedBuilder()
        .setDescription(`-# if your question wasn't resolved, feel free to send another message or open a support ticket in the server.`)
        .setColor(0x2b2b2b);

      await targetUser.send({ embeds: [replyEmbed] });
      await targetUser.send({ embeds: [followupEmbed] });

      const confirmStaff = new EmbedBuilder()
        .setDescription(`✅ Reply sent to **${targetUser.tag}** by ${message.author.tag}`)
        .setColor(0x2ECC71);

      await message.channel.send({ embeds: [confirmStaff] });

    } catch (err) {
      console.error('Error sending reply:', err);
      await message.reply('⚠️ Could not send the reply. The user may have DMs disabled.');
    }
  }
});

client.login(process.env.TOKEN);
