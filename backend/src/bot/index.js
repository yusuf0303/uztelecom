const { Telegraf, Markup } = require('telegraf');
const User = require('../models/User');
const Branch = require('../models/Branch');

let bot;
const userSessions = {}; // In-memory session manager

function isValidTelegramButtonUrl(urlStr) {
  try {
    const url = new URL(urlStr);
    if (url.hostname === 'localhost' || url.hostname === '127.0.0.1' || url.hostname.includes('localhost')) {
      return false;
    }
    return true;
  } catch (err) {
    return false;
  }
}

function getCleanWebAppUrl(chatId) {
  let baseUrl = process.env.WEBAPP_URL || 'https://localhost:5173';
  if (baseUrl.endsWith('/')) {
    baseUrl = baseUrl.slice(0, -1);
  }
  return `${baseUrl}/webapp?telegram_id=${chatId}`;
}

const initBot = () => {
  const token = process.env.BOT_TOKEN;
  if (!token) {
    console.warn('WARNING: BOT_TOKEN is not defined in .env. Telegram Bot is disabled.');
    return null;
  }

  bot = new Telegraf(token);

  // Bot commands
  bot.start(async (ctx) => {
    const chatId = ctx.chat.id.toString();
    
    try {
      const user = await User.findOne({ telegram_id: chatId }).populate('branch_id');
      if (user) {
        if (user.status === 'active') {
          const webAppUrl = getCleanWebAppUrl(chatId);
          const isHttps = webAppUrl.startsWith('https://');
          const isBtnUrlValid = isValidTelegramButtonUrl(webAppUrl);

          if (isHttps && isBtnUrlValid) {
            return ctx.reply(
              `Assalomu alaykum, ${user.full_name}!\nSiz tizimda ro'yxatdan o'tgansiz. Ish panelini ochish uchun quyidagi tugmani bosing:`,
              Markup.keyboard([
                [Markup.button.webApp('Ish panelini ochish 🚀', webAppUrl)]
              ]).resize()
            );
          } else if (!isHttps && isBtnUrlValid) {
            return ctx.reply(
              `Assalomu alaykum, ${user.full_name}!\nSiz tizimda ro'yxatdan o'tgansiz. Ish panelini ochish uchun quyidagi tugmani bosing:`,
              Markup.inlineKeyboard([
                [Markup.button.url('Ish panelini ochish 🚀', webAppUrl)]
              ])
            );
          } else {
            return ctx.reply(
              `Assalomu alaykum, ${user.full_name}!\nSiz tizimda ro'yxatdan o'tgansiz.\n\nIsh panelini ochish uchun quyidagi havolani bosing:\n\n👉 <a href="${webAppUrl}">Ish panelini ochish</a>\n\n<i>(Eslatma: Haqiqiy tugma ko'rinishida bo'lishi uchun .env faylida HTTPS tunnel havolasini sozlang)</i>`,
              { parse_mode: 'HTML' }
            );
          }
        } else if (user.status === 'pending') {
          return ctx.reply(
            `Assalomu alaykum, ${user.full_name}!\nSizning so'rovingiz administrator tomonidan ko'rib chiqilmoqda. Iltimos, tasdiqlashni kuting.`
          );
        } else {
          return ctx.reply('Sizning hisobingiz nofaol holatda. Administrator bilan bog\'laning.');
        }
      }

      // Start registration flow
      userSessions[chatId] = { step: 'awaiting_name' };
      ctx.reply(
        "Assalomu alaykum! Uztelecom xodimlarining davomomat tizimiga xush kelibsiz.\n\nRo'yxatdan o'tish uchun to'liq ism-sharifingizni kiriting (F.I.SH.):"
      );
    } catch (err) {
      console.error('Error in bot start handler:', err);
      ctx.reply('Xatolik yuz berdi. Iltimos keyinroq qayta urinib ko\'ring.');
    }
  });

  // Handle contact sharing
  bot.on('contact', async (ctx) => {
    const chatId = ctx.chat.id.toString();
    const session = userSessions[chatId];

    if (!session || session.step !== 'awaiting_phone') {
      return ctx.reply("Iltimos, ro'yxatdan o'tishni boshidan boshlang. Buning uchun /start ni bosing.");
    }

    session.phone_number = ctx.message.contact.phone_number;
    
    try {
      const branches = await Branch.find();
      if (branches.length === 0) {
        delete userSessions[chatId];
        return ctx.reply("Tizimda filiallar topilmadi. Iltimos, avval administrator filiallarni kiritsin va keyin qayta ro'yxatdan o'ting.");
      }

      session.step = 'awaiting_branch';
      
      const inlineButtons = branches.map(b => 
        Markup.button.callback(b.name, `select_branch:${b._id}`)
      );
      
      // Group inline buttons into rows of 2
      const rows = [];
      for (let i = 0; i < inlineButtons.length; i += 2) {
        rows.push(inlineButtons.slice(i, i + 2));
      }

      ctx.reply(
        "Rahmat! Endi o'zingiz ishlaydigan Uztelecom filialini tanlang:",
        Markup.inlineKeyboard(rows)
      );
    } catch (err) {
      console.error(err);
      ctx.reply('Xatolik yuz berdi. Iltimos qayta urinib ko\'ring.');
    }
  });

  // Handle callback queries (Branch selection)
  bot.on('callback_query', async (ctx) => {
    const chatId = ctx.chat.id.toString();
    const session = userSessions[chatId];
    const data = ctx.callbackQuery.data;

    if (data.startsWith('select_branch:')) {
      if (!session || session.step !== 'awaiting_branch') {
        return ctx.answerCbQuery("Ro'yxatdan o'tish seans muddati tugagan.", { show_alert: true });
      }

      const branchId = data.split(':')[1];
      
      try {
        const branch = await Branch.findById(branchId);
        if (!branch) {
          return ctx.answerCbQuery('Filial topilmadi!', { show_alert: true });
        }

        // Save new user in database as pending approval
        const newUser = new User({
          telegram_id: chatId,
          full_name: session.full_name,
          phone_number: session.phone_number,
          branch_id: branchId,
          role: 'employee',
          status: 'pending'
        });

        await newUser.save();
        delete userSessions[chatId];

        await ctx.answerCbQuery('Muvaffaqiyatli tanlandi!');
        await ctx.editMessageText(
          `Ro'yxatdan o'tish so'rovingiz qabul qilindi!\n\n📋 F.I.SH.: ${newUser.full_name}\n📞 Telefon: ${newUser.phone_number}\n📍 Filial: ${branch.name}\n\nAdministrator tasdiqlagach, sizga xabar yuboramiz.`
        );
      } catch (err) {
        console.error(err);
        ctx.answerCbQuery('Xatolik yuz berdi. Iltimos keyinroq urinib ko\'ring.', { show_alert: true });
      }
    }
  });

  // Handle name input
  bot.on('text', async (ctx) => {
    const chatId = ctx.chat.id.toString();
    const session = userSessions[chatId];

    if (!session) {
      return ctx.reply("Salom! Davomomat tizimidan foydalanish uchun /start buyrug'ini yuboring.");
    }

    if (session.step === 'awaiting_name') {
      session.full_name = ctx.message.text.trim();
      session.step = 'awaiting_phone';

      return ctx.reply(
        "Rahmat! Endi telefon raqamingizni pastdagi 'Telefon raqamini yuborish' tugmasini bosib ulashing:",
        Markup.keyboard([
          [Markup.button.contactRequest('Telefon raqamini yuborish 📞')]
        ]).oneTime().resize()
      );
    }
  });

  bot.catch((err, ctx) => {
    console.error('Telegraf global boundary error caught:', err);
  });

  bot.launch()
    .then(() => console.log('Telegram Bot successfully started!'))
    .catch(err => console.error('Failed to launch Telegram Bot:', err));

  // Enable graceful stop
  process.once('SIGINT', () => bot.stop('SIGINT'));
  process.once('SIGTERM', () => bot.stop('SIGTERM'));

  return bot;
};

// Send message to employee when admin approves registration
const sendApprovalNotification = async (telegramId, userName, branchName) => {
  if (!bot) return;
  try {
    const webAppUrl = getCleanWebAppUrl(telegramId);
    const isHttps = webAppUrl.startsWith('https://');
    const isBtnUrlValid = isValidTelegramButtonUrl(webAppUrl);

    if (isHttps && isBtnUrlValid) {
      await bot.telegram.sendMessage(
        telegramId,
        `Tabriklaymiz, ${userName}!\nSizning Uztelecom davomomat tizimidagi hisobingiz administrator tomonidan tasdiqlandi.\n\n📍 Filial: ${branchName}\n\nQuyidagi tugma orqali ish panelini ochishingiz va davomomatni boshlashingiz mumkin:`,
        Markup.keyboard([
          [Markup.button.webApp('Ish panelini ochish 🚀', webAppUrl)]
        ]).resize()
      );
    } else if (!isHttps && isBtnUrlValid) {
      await bot.telegram.sendMessage(
        telegramId,
        `Tabriklaymiz, ${userName}!\nSizning Uztelecom davomomat tizimidagi hisobingiz administrator tomonidan tasdiqlandi.\n\n📍 Filial: ${branchName}\n\nIsh panelini ochish va davomomatni boshlash uchun quyidagi tugmani bosing:`,
        Markup.inlineKeyboard([
          [Markup.button.url('Ish panelini ochish 🚀', webAppUrl)]
        ])
      );
    } else {
      await bot.telegram.sendMessage(
        telegramId,
        `Tabriklaymiz, ${userName}!\nSizning Uztelecom davomomat tizimidagi hisobingiz administrator tomonidan tasdiqlandi.\n\n📍 Filial: ${branchName}\n\nIsh panelini ochish va davomomatni boshlash uchun quyidagi havolani bosing:\n\n👉 <a href="${webAppUrl}">Ish panelini ochish</a>\n\n<i>(Eslatma: Haqiqiy tugma ko'rinishida bo'lishi uchun .env faylida HTTPS tunnel havolasini sozlang)</i>`,
        { parse_mode: 'HTML' }
      );
    }
    console.log(`Sent approval notification to Telegram ID: ${telegramId}`);
  } catch (err) {
    console.error(`Failed to send Telegram notification to ${telegramId}:`, err.message);
  }
};

const sendGroupAttendanceNotification = async (log, user, branch) => {
  const groupId = process.env.REPORT_GROUP_ID || '-1004300329053';
  if (!bot || !groupId) return;

  try {
    const timeFormatted = new Date(log.timestamp).toLocaleTimeString('uz-UZ', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    const dateFormatted = log.date;
    const typeLabel = log.type === 'check_in' ? 'Ish boshladi 🟢' : 
                      log.type === 'lunch_out' ? 'Tushlikka chiqdi 🟡' :
                      log.type === 'lunch_in' ? 'Tushlikdan qaytdi 🔵' : 'Ishni tugatdi 🔴';
    const distanceM = log.distance_meters || 0;
    const geofenceText = log.is_inside_geofence 
      ? `🟢 Filial hududida (${distanceM}m)` 
      : `⚠️ Filialdan tashqarida! (${distanceM}m)`;

    const caption = `<b>📊 Davomomat xabari:</b>\n\n` +
                    `👤 <b>Xodim:</b> ${user.full_name}\n` +
                    `📞 <b>Telefon:</b> ${user.phone_number}\n` +
                    `📍 <b>Filial:</b> ${branch.name}\n` +
                    `⏱ <b>Hodisa:</b> ${typeLabel}\n` +
                    `📅 <b>Sana/Vaqt:</b> ${dateFormatted} ${timeFormatted}\n` +
                    `🗺 <b>Geozona:</b> ${geofenceText}\n\n` +
                    `📍 <b>Joylashuv:</b> <a href="https://www.google.com/maps?q=${log.latitude},${log.longitude}">Google Xaritada ko'rish 🗺</a>`;

    // Send photo if it exists
    if (log.photo_url) {
      const path = require('path');
      const fs = require('fs');
      const photoPath = path.join(__dirname, '../../', log.photo_url);
      
      if (fs.existsSync(photoPath)) {
        await bot.telegram.sendPhoto(groupId, { source: photoPath }, {
          caption,
          parse_mode: 'HTML'
        });
        return;
      }
    }

    // Fallback to text message if photo doesn't exist
    await bot.telegram.sendMessage(groupId, caption, { parse_mode: 'HTML' });
  } catch (err) {
    console.error('Failed to send group notification:', err.message);
  }
};

module.exports = {
  initBot,
  sendApprovalNotification,
  sendGroupAttendanceNotification
};
