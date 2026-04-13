const trans = require('discord-html-transcripts'); module.exports = { name: 'transcript', async execute(m) {
        if (!m.channel.name.startsWith('ticket-')) return;
        const a = await trans.createTranscript(m.channel, { fileName: `transcript.html` });
        m.reply({ content: '📑 Here is the current transcript:', files: [a] });
    }};