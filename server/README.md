# خادم غرف المجلس (Cloudflare Worker)
- العنوان: `wss://majlis-rooms.njo010om.workers.dev/room/<كود>`
- كل غرفة Durable Object يحفظ حضور اللاعبين ويرسله للكل. منطق اللعبة كله عند المضيف.
- يقبل الاتصال من `mohammedsaud-bot.github.io` ومن التطبيق (Origin: null) فقط.
- حدود: 12 لاعباً للغرفة، 4.5KB للحضور، 20 رسالة/ثانية لكل لاعب.
