module.exports = { 
    name: 'uptime', 
    execute(m, args, c) { 
        let s = Math.floor(c.uptime / 1000); 
        let d = Math.floor(s / 86400); s %= 86400; 
        let h = Math.floor(s / 3600); s %= 3600; 
        let min = Math.floor(s / 60); s %= 60;
        m.reply('⏱️ Uptime: ' + d + 'd ' + h + 'h ' + min + 'm ' + s + 's');
    }
};