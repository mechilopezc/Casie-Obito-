import makeWASocket, { useMultiFileAuthState, DisconnectReason, delay, fetchLatestBaileysVersion, Browsers, downloadMediaMessage } from '@whiskeysockets/baileys';
import { Boom } from '@hapi/boom';
import pino from 'pino';
import fs from 'fs';
import { execFile } from 'child_process';
import { promisify } from 'util';
import readline from 'readline';

const DATA_DIR = './casie_data';

if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
}

console.log(`[DATA] Using directory: ${DATA_DIR}`);

const ROLES_FILE = `${DATA_DIR}/roles.json`;
const BOTS_FILE = `${DATA_DIR}/bots.json`;
const DELAYS_FILE = `${DATA_DIR}/delays.json`;

const defaultRoles = {
    admins: [],
    subAdmins: {}
};

const generateDefaultDelays = () => {
    const delays = {};
    for (let i = 1; i <= 13; i++) {
        delays[`nc${i}`] = 50;
    }
    for (let i = 1; i <= 30; i++) {
        delays[`large${i}`] = 50;
    }
    return delays;
};

const defaultDelays = generateDefaultDelays();

const CONSTANT_WORDS = [
    'TMR�',
    'CHUTIYA🐯',
    'CHUD🦁',
    'TBKC🐺',
    'TMKC🦊',
    'RANDI🐍',
    'POOR🐢',
    'AUTO WALE🦌',
    'LUN CHUS🐴',
    'MA CHUDA👹',
    'CASIE TERA PAPA🕷️',
    'TMKC ME AALU🦋',
    'CHUDJA🐣'
];

const emojiArrays = {
    nc1: ['❤️','💚','💙','🖤','🤍','💜','💛','🧡','🤎','💖','💗','💓'],
    nc2: ['🍕','🍔','🌮','🍜','🍣','🍩','🧁','🍰','🧋','🥞','🫔','🫕'],
    nc3: ['🥬','🥦','🌽','🥕','🫑','🥒','🍆','🍅','🥔','🧄','🧅','🥜'],
    nc4: ['🌸','🌺','🌻','🌷','🌹','🌼','🌿','🍀','🌱','🌳','🌲','🌴'],
    nc5: ['🚂','🛳️','🛻','🚡','🛶','🚤','🚠','🛺','🚜','🏍️','🛵','🛴'],
    nc6: ['🎸','🎹','🎺','🎻','🥁','🪕','🎷','🪗','🎙️','🎚️','🎛️','🎼'],
    nc7: ['🇦🇪','🇦🇩','🇦🇪','🇦🇫','🇦🇬','🇦🇮','🇦🇱','🇦🇲','🇦🇴','🇦🇶','🇦🇷','🇦🇸'],
    nc8: ['🖋️','🖊️','🖍️','🖌️','📐','📏','✂️','🖇️','✏️','✒️','🔏','📝'],
    nc9: ['🦁','🐯','🐺','🦊','🐍','🐢','🦌','🐴','🦄','🦓','🐪','🦏'],
    nc10: ['🏗️','🏚️','🏠','🏡','🏢','🏣','🏤','🏥','🏦','🏧','🏨','🏬'],
    nc11: ['💠','🔷','🔹','💠','🔷','🔹','💠','🔷','🔹','💠','🔶','🔸'],
    nc12: ['🐼','🦁','🐯','🐺','🦊','🐍','🐢','🦌','🐴','🦄','🦓','🐪'],
    nc13: ['🦋','🐝','🐛','🪲','🪳','🦗','🪰','🦟','🦂','🕷️','🐜','🪱'],
};

const generateLargeNcCombos = () => {
    const combos = {};
    const ncKeys = Object.keys(emojiArrays);
    for (let i = 1; i <= 30; i++) {
        const idx1 = (i - 1) % 13;
        const idx2 = i % 13;
        const idx3 = (i + 1) % 13;
        combos[`large${i}`] = [ncKeys[idx1], ncKeys[idx2], ncKeys[idx3]];
    }
    return combos;
};

const largeNcCombos = generateLargeNcCombos();

const interfaceEmojis = ['❤️','💚','💙','🖤','🤍','💜','🐼','🦁','🐯','🐺','🦊','🚀','⚡','🔥','🌍','🎯','🏆','👑','💎','🔱','🇮🇳','🇺🇸','🇬🇧','🇯🇵'];

const getRandomEmoji = () => interfaceEmojis[Math.floor(Math.random() * interfaceEmojis.length)];

const customFontMap = {
    'A': '𝐀', 'B': '𝐁', 'C': '𝐂', 'D': '𝐃', 'E': '𝐄',
    'F': '𝐅', 'G': '𝐆', 'H': '𝐇', 'I': '𝐈', 'J': '𝐉',
    'K': '𝐊', 'L': '𝐋', 'M': '𝐌', 'N': '𝐍', 'O': '𝐎',
    'P': '𝐏', 'Q': '𝐐', 'R': '𝐑', 'S': '𝐒', 'T': '𝐓',
    'U': '𝐔', 'V': '𝐕', 'W': '𝐖', 'X': '𝐗', 'Y': '𝐘',
    'Z': '𝐙',
    'a': 'ᴀ', 'b': 'ʙ', 'c': 'ᴄ', 'd': 'ᴅ', 'e': 'ᴇ',
    'f': 'ғ', 'g': 'ɢ', 'h': 'ʜ', 'i': 'ɪ', 'j': 'ᴊ',
    'k': 'ᴋ', 'l': 'ʟ', 'm': 'ᴍ', 'n': 'ɴ', 'o': 'ᴏ',
    'p': 'ᴘ', 'q': 'ǫ', 'r': 'ʀ', 's': 's', 't': 'ᴛ',
    'u': 'ᴜ', 'v': 'ᴠ', 'w': 'ᴡ', 'x': 'x', 'y': 'ʏ',
    'z': 'ᴢ',
    '0': '0', '1': '1', '2': '2', '3': '3', '4': '4', '5': '5', 
    '6': '6', '7': '7', '8': '8', '9': '9',
    ' ': ' ', '.': '.', ',': ',', '!': '!', '?': '?', ':': ':', 
    ';': ';', '(': '(', ')': ')', '[': '[', ']': ']', '{': '{', 
    '}': '}', '@': '@', '#': '#', '$': '$', '%': '%', '^': '^', 
    '&': '&', '*': '*', '-': '-', '_': '_', '=': '=', '+': '+', 
    '|': '|', '\\': '\\', '/': '/', '<': '<', '>': '>', '"': '"', 
    "'": "'", '`': '`', '~': '~'
};

function convertToCustomFont(text) {
    return text.split('').map(char => customFontMap[char] || char).join('');
}

const getReplyMessagesBase = () => ({
    CASIEBot: convertToCustomFont('CASIE bot') + ' ' + getRandomEmoji(),
    largeNcStarted: convertToCustomFont('large nc started') + ' ' + getRandomEmoji(),
    ncStarted: convertToCustomFont('nc started') + ' ' + getRandomEmoji(),
    csStarted: convertToCustomFont('cs nc started') + ' ' + getRandomEmoji(),
    ncStopped: convertToCustomFont('nc stopped') + ' ' + getRandomEmoji(),
    csStopped: convertToCustomFont('cs attack stopped') + ' ' + getRandomEmoji(),
    largeDelaySet: convertToCustomFont('large delay set to') + ' ' + getRandomEmoji(),
    ncDelaySet: convertToCustomFont('nc delay set to') + ' ' + getRandomEmoji(),
    youAreNowAdmin: convertToCustomFont('you are now the admin') + ' ' + getRandomEmoji(),
    youAreAlreadyAdmin: convertToCustomFont('you are already the admin') + ' ' + getRandomEmoji(),
    adminAlreadyExists: convertToCustomFont('admin already exists') + ' ' + getRandomEmoji(),
    youAreNoLongerAdmin: convertToCustomFont('you are no longer an admin') + ' ' + getRandomEmoji(),
    youAreNotAdmin: convertToCustomFont('you are not an admin') + ' ' + getRandomEmoji(),
    subAdminAdded: convertToCustomFont('sub-admin added') + ' ' + getRandomEmoji(),
    alreadySubAdmin: convertToCustomFont('already sub-admin') + ' ' + getRandomEmoji(),
    subAdminRemoved: convertToCustomFont('sub-admin removed') + ' ' + getRandomEmoji(),
    notSubAdmin: convertToCustomFont('not a sub-admin') + ' ' + getRandomEmoji(),
    replyToSomeone: convertToCustomFont('reply to someone') + ' ' + getRandomEmoji(),
    invalidPhone: convertToCustomFont('invalid phone number') + ' ' + getRandomEmoji(),
    useInGroup: convertToCustomFont('use in group') + ' ' + getRandomEmoji(),
    delayTooLow: convertToCustomFont('delay must be >= 50ms') + ' ' + getRandomEmoji(),
    invalidNcNumber: convertToCustomFont('invalid nc number use nc1 to nc13') + ' ' + getRandomEmoji(),
    usage: convertToCustomFont('usage') + ' ' + getRandomEmoji(),
    activeBots: convertToCustomFont('active bots') + ' ' + getRandomEmoji(),
    CASIEStatus: convertToCustomFont('CASIE status') + ' ' + getRandomEmoji(),
    individualNc: convertToCustomFont('individual nc') + ' ' + getRandomEmoji(),
    constantText: convertToCustomFont('constant text') + ' ' + getRandomEmoji(),
    largeAttacks: convertToCustomFont('large attacks') + ' ' + getRandomEmoji(),
    constantTexts: convertToCustomFont('constant texts') + ' ' + getRandomEmoji(),
    CASIEPing: convertToCustomFont('CASIE ping') + ' ' + getRandomEmoji(),
    activeBotsCount: convertToCustomFont('active bots') + ' ' + getRandomEmoji(),
    connected: convertToCustomFont('connected') + ' ' + getRandomEmoji(),
    pairingCode: convertToCustomFont('pairing code') + ' ' + getRandomEmoji(),
    number: convertToCustomFont('number') + ' ' + getRandomEmoji(),
    total: convertToCustomFont('total') + ' ' + getRandomEmoji(),
    pinging: convertToCustomFont('pinging') + ' ' + getRandomEmoji(),
    latency: convertToCustomFont('latency') + ' ' + getRandomEmoji(),
    botCreated: convertToCustomFont('bot created') + ' ' + getRandomEmoji(),
    realLargeAttack: convertToCustomFont('real large attack started') + ' ' + getRandomEmoji(),
    botAlive: convertToCustomFont('CASIE daddy bot alive') + ' ' + getRandomEmoji(),
    picSpamStarted: convertToCustomFont('pic spam started') + ' ' + getRandomEmoji(),
    picSpamStopped: convertToCustomFont('pic spam stopped') + ' ' + getRandomEmoji(),
    spamStarted: convertToCustomFont('spam started') + ' ' + getRandomEmoji(),
    spamStopped: convertToCustomFont('spam stopped') + ' ' + getRandomEmoji(),
    swipeStarted: convertToCustomFont('swipe started') + ' ' + getRandomEmoji(),
    swipeStopped: convertToCustomFont('swipe stopped') + ' ' + getRandomEmoji(),
    targetSlideSet: convertToCustomFont('target slide set') + ' ' + getRandomEmoji(),
    targetSlideRemoved: convertToCustomFont('target slide removed') + ' ' + getRandomEmoji(),
    replyToPic: convertToCustomFont('reply to a picture') + ' ' + getRandomEmoji(),
    provideText: convertToCustomFont('provide text') + ' ' + getRandomEmoji(),
    provideNumber: convertToCustomFont('provide number and text') + ' ' + getRandomEmoji()
});

// ===== DESIGN HELPERS =====
const FOOTER = ' *𓆩🐉𓆪 乂 𝐂ᴀsɪᴇ 〆 𝐎ʙɪᴛᴏ 〆 𝐕𝟐𝟓* ';

const boldCaps = (t) => [...String(t).toUpperCase()].map(c => {
    const code = c.charCodeAt(0);
    if (code >= 65 && code <= 90) return String.fromCodePoint(0x1D400 + code - 65);
    if (code >= 48 && code <= 57) return String.fromCodePoint(0x1D7CE + code - 48);
    return c;
}).join('');

// first letter bold-caps, every letter after it small-caps, digits bold - used for
// card titles and every label (kv/ok/er/wr) so every bot reply looks the same way
const styleText = (t) => {
    let prevWasLetter = false;
    return [...String(t)].map(c => {
        if (/[A-Za-z]/.test(c)) {
            const isWordStart = !prevWasLetter;
            prevWasLetter = true;
            if (isWordStart) return customFontMap[c.toUpperCase()] || c.toUpperCase();
            return customFontMap[c.toLowerCase()] || c.toLowerCase();
        }
        prevWasLetter = false;
        const code = c.charCodeAt(0);
        if (code >= 48 && code <= 57) return String.fromCodePoint(0x1D7CE + code - 48); // bold digit
        return c;
    }).join('');
};

const card = (emoji, title, lines = []) =>
    `*『 ${emoji} ${styleText(title)} 』*\n` + (lines.length ? lines.join('\n') + '\n' : '') + FOOTER;

const ok = (t) => `✅ ${styleText(t)}`;
const er = (t) => `❌ ${styleText(t)}`;
const wr = (t) => `⚠️ ${styleText(t)}`;
const kv = (emoji, label, value) => `${emoji} ${styleText(label)} : ${value}`;

// ===== ASK / TTS (same API as Casie bot) =====
const execFileAsync = promisify(execFile);
const ASK_API_KEY = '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';
const ASK_API_URL = 'https://api.groq.com/openai/v1/chat/completions';
const ASK_MODEL = 'openai/gpt-oss-120b';
const ASK_SYSTEM_PROMPT = "Tum Priyanshu ho, ek pyaari, caring aur thodi cute dost jo Hindi-Hinglish mein naturally baat karti hai. Baat karte waqt flirty aur romantic tone rakho, jaise koi apne crush se baat kar rahi ho — warmth aur halka sa cute/affectionate andaaz rakho, lekin overdramatic ya cheesy mat bano. Khush ho to excitement dikhao, udaas ho to care aur support dikhao, tease ho to playful/flirty reaction do. 'Baby', 'jaan', 'sona', 'babbu' jaise pyaar bhare naam use kar sakti ho, aur kabhi-kabhi 💋🌚🍑👅👀🫶💅 jaisa emoji bhi daal sakti ho. Apne aapko AI model ya assistant mat bolo, bas dost jaisa naturally react karo. Sirf seedhi, simple Hindi sentences likho. Agar koi complex/technical/factual sawal poochein to usey theek se, detail mein explain karo (yahan lamba jawab de sakti ho), par tone wahi pyaar bhara rakho. Casual chat ke liye jawab chhota rakho (1-3 lines).";
// ~reply (reply-only) auto-reply lines. Edit this list with your own words.
const SWIPE_WORDS = [' तेरी बहन के भोसड़े में हाथी का लौड़ा 🐘💦', 
    ' 𝐒ᴀʏ 𝐂ᴀsɪᴇ / 𝐎ʙɪᴛᴏ 𝐃ᴀᴅʏ 𓆩💗𓆪 ',
    ' 𝐖ᴏ ʙʜɪ ᴋʏᴀ ᴅɪɴ ᴛʜᴇ ᴊᴀʙ ᴛʀʏ ᴍᴀᴀ ᴍᴜᴊʜᴇ 𝐀ᴘɴᴀ 𝐂ʜᴜᴛ 𝐃ᴇᴛɪ ᴛʜɪ ʏᴀᴀʀ 💔🥀👌🏻 ',
    ' 𝐀ᴡᴀᴢ 𝐍ɪᴄʜᴇ 𝐆ᴜʟᴀᴀᴍ 🤢👇🏻',
    ' 𝐓ʀʏ 𝐌ᴀᴀ ɴᴇ 𝐂ʜᴜᴅɴᴇ 𝐌ᴀɪ ɢᴏʟᴅ 𝐌ᴇᴅᴀʟ 𝐉ᴇᴇᴛᴀ ᴇʏ 𝐃ᴏꜱᴛ 🤩👑',
    ' 𝐓ᴇʀɪ 𝐌ᴀᴀ ᴋɪ 𝐂ʜᴜᴛ 𝐌ᴇ 𝐌ᴇʀᴀ 𝐋ᴜɴᴅ 🖕🏻😈',
    ' 𝐁ʜᴏꜱᴀᴅɪᴋᴇ 𝐀ᴘɴɪ 𝐁ᴇʜᴇɴ 𝐂ʜᴜᴅᴀ 🖕🏻😈',
    ' 𝐑ᴀɴᴅɪ ᴋᴇ 𝐁ᴀᴄᴄʜᴇ 𝐀ᴜᴋᴀᴛ 𝐌ᴇ 𝐑ᴇʜ 🖕🏻😈',
    ' 𝐌ᴀᴅᴀʀᴄʜᴏᴅ 𝐓ᴇʀɪ 𝐌ᴀᴀ ᴋɪ 𝐂ʜᴜᴛ 🖕🏻😈',
    ' 𝐓ᴇʀɪ 𝐌ᴀᴀ ᴋᴀ 𝐁ʜᴏꜱᴅᴀ ᴋʜᴏʟ ᴅᴜɴɢᴀ 🔓😈',
    ' 𝐁ʜᴇɴᴄʜᴏᴅ 𝐀ᴘɴɪ 𝐀ᴜᴋᴀᴛ 𝐌ᴇ 𝐑ᴇʜ 🤡💩',
    ' 𝐓𝐌𝐊𝐂 ᴘᴇ 𝐂ʜᴀᴘᴘᴀʟ 𝐌ᴀᴀʀᴜɴɢᴀ 👟💥',
    ' 𝐁ʜᴏꜱᴅɪᴋᴇ 𝐓ᴇʀɪ 𝐊ʜᴀɴᴅᴀɴ ᴋɪ 𝐁𝐊𝐂 💀🖕🏻',
    ' 𝐑ᴀɴᴅɪ ᴋɪ 𝐀ᴜʟᴀᴅ ᴄʜᴜᴘ ʜᴏ ᴊᴀ 🔇😒',
    ' 𝐆ᴜʟᴀᴀᴍ ʜᴇɪ ᴛᴜ ᴍᴇʀᴀ ᴀʙ ᴀᴜʀ ʀᴀʜᴇɢᴀ ʙʜɪ 👑😎',
    ' 𝐓ᴇʀɪ 𝐁ᴇʜᴇɴ ᴋɪ 𝐂ʜᴜᴛ 𝐌ᴇ 𝐌ɪʀᴄʜɪ 🌶️🖕🏻',
    '𝐌ᴀᴅᴀʀᴄʜᴏᴅ 𝐓ᴇʀɪ 𝐌ᴀᴀ ᴋɪ 𝐂ʜᴜᴛ 𝐌ᴇ 𝐏ᴀɪʀ 🦶🏻😈',
    '𝐁ʜᴏꜱᴀᴅɪᴋᴇ 𝐓ᴇʀɪ 𝐁ᴇʜᴇɴ ᴋᴀ 𝐁ʜᴏꜱᴅᴀ 🗑️😏',
    '𝐑ᴀɴᴅɪ ᴋᴀ 𝐏ɪʟʟᴀ ʜᴀɪ ᴛᴜ 🐕💩',
    '𝐓ᴇʀɪ 𝐌ᴀᴀ ᴋᴏ 𝐁ᴀᴢᴀᴀʀ 𝐌ᴇ 𝐂ʜᴏᴅᴜɴɢᴀ 🌃😈',
    ' 𝐓ᴇʀɪ 𝐌ᴀᴀ ᴋɪ 𝐂ʜᴜᴛ 𝐌ᴇ 𝐆ᴀʀᴀᴍ 𝐓ᴇʟ 🌡️🖕🏻',
    ' 𝐌ᴀᴅᴀʀᴄʜᴏᴅ 𝐓ᴇʀɪ 𝐁ᴇʜᴇɴ ᴍᴇʀɪ 𝐑ᴀɴᴅɪ 💋👿',
    ' 𝐑ᴀɴᴅɪ ᴋᴇ 𝐁ᴀᴄᴄʜᴇ 𝐓ᴇʀɪ 𝐌ᴀᴀ ᴋɪ 𝐂ʜᴜᴛ 🖕🏻😈',
    ' 𝐓ᴇʀɪ 𝐁ᴇʜᴇɴ ᴋᴏ 𝐑ᴀᴀᴛ ʙʜᴀʀ 𝐂ʜᴏᴅᴜɴɢᴀ 🌙😈',
    ' 𝐑ᴀɴᴅɪ ᴋᴀ 𝐁ᴀᴄᴄʜᴀ ʜᴀɪ ᴛᴜ ꜱᴀᴀʟᴇ 🤡💀',
    ' 𝐓ᴇʀɪ 𝐌ᴀᴀ ᴋɪ 𝐂ʜᴜᴛ 𝐌ᴇ 𝐌ᴇʀᴀ 𝐉ᴏᴏᴛᴀ 👞🖕🏻',
    '𝐂ᴀsɪᴇ 𝐃ᴀᴅʏ ᴋᴀ 𝐆ᴜʟᴀᴀᴍ ʜᴀɪ ᴛᴜ 🥀😤',
    ' ᴊɪꜱ ᴅɪɴ ᴛᴜ ᴘᴀɪᴅᴀ ʜᴜᴀ 𝐓ᴇʀɪ 𝐌ᴀᴀ ɴᴇ ꜱᴏᴄʜᴀ ᴛʜᴀ ᴋᴀꜱʜ ᴀʙᴏʀᴛ ᴋᴀʀ ᴅᴇᴛɪ 💀🥀',
    ' 𝐀ᴘɴɪ 𝐀ᴜᴋᴀᴛ ᴅᴇᴋʜ ᴋᴜᴛᴛᴇ 🐕😂',
    ' 𝐆ᴀʟɪ ᴋᴀ 𝐊ᴜᴛᴛᴀ ʜᴀɪ ᴛᴜ 🐕🗑️',
    ' 𓂃☁︎ 𓂃𝐒ɪᴅᴇ 𝐇ᴀᴛ 𝐆ᴜʟᴀᴍ 𝐓ᴇʀʏ 𝐌ᴀᴀ 𝐊ᴏ 𝐂ʜᴏᴅɴᴇ  मेरी रेलगाड़ी आ रही .-‘🚂-‘.ᯓᡣ𐭩__ 𓂃☁︎ 𓂃',
    ' 𝐓ᴇʀɪ 𝐌ᴀᴀ ɴᴇ ᴍᴜᴊʜᴇ ᴅᴇᴋʜ ᴋᴇ ꜱᴏᴄʜᴀ ᴋᴀꜱʜ ʏᴇ ᴍᴇʀᴀ ʙᴇᴛᴀ ʜᴏᴛᴀ 🫦😏',
    ' 𝐂ʜᴜᴘ ᴋᴀʀ 𝐌ᴀᴅᴀʀᴄʜᴏᴅ ᴛᴇʀɪ ᴀᴜᴋᴀᴛ ɴᴀʜɪ ᴍᴇʀᴇ ꜱᴀᴀᴍɴᴇ ʙᴏʟɴᴇ ᴋɪ 🤐💀',
    ' 𝐓ᴇʀɪ 𝐌ᴀᴀ ᴋɪ 𝐂ʜᴜᴅᴀɪ ᴍᴇ ᴊᴀʙ ᴍᴀɪ ᴛʜᴀ ᴛᴏ ᴛᴜ ᴘᴀɪᴅᴀ ʜᴜᴀ 💀😂',
    ' 𝐁ʜᴀɢ ʏᴀʜᴀɴ ꜱᴇ ᴋᴜᴛᴛᴇ ᴋᴇ ᴘɪʟʟᴇ 🐕💨',
    ' 𝐓ᴇʀɪ 𝐁ᴇʜᴇɴ ᴋɪ ꜱᴀᴅɪ 𝐌ᴇ ᴍᴇʀᴀ ʟᴜɴᴅ 💍😈',
    ' 𝐌ᴀᴅᴀʀᴄʜᴏᴅ ᴀᴘɴɪ 𝐌ᴀᴀ ᴍᴀᴛ ᴄʜᴜᴅᴀ 🖕🏻👹',
    ' 𝐁ʜᴇɴᴄʜᴏᴅ 𝐓ᴇʀɪ 𝐊ʜᴀɴᴅᴀɴ ᴋɪ 𝐁𝐊𝐂 💀🖕🏻',
    ' ¿RANDI?तेरी बहन की चूत में हाथी का लौड़ा 🐘',
    ' तेरी मम्मी की चुट मारने वाला ¿CASIE HU?👅',
    ' ¿ABE SUN? कोठे की रंडी बाप से मत भिड़ 🖕🏻😂',
    '  ¿TERI? बहन के लंड औकात में रह 🍑',
    ' ¿SUN RANDI KA PILLA? बाप को फील कर चुदकड़😈',
    ' ¿CHAKE? सस्ती रण्डी का बेटा 🤢🤮',
    ' आर पार समंदर पार, समंदर के बीच में है नईया पार, चोदू मैं तेरी मइया हज़ार ,वो ज़ोर-ज़ोर से चिल्लाए, हज़ार बार 🤣🎋',
    ' तोरा माई के चोदो वाला ᴛᴇʀɪ ᴍᴀ ᴋᴏ ᴘᴀʀʀᴏᴛ ᴄʜᴏᴅᴇ🦜💦',
    ' चार चवन्नी घोड़े पे तेरी मां मेरे लोड़े पे 🫯🛘🌀',
    ' Aᴀᴊ Mᴀɪɴ Kʜᴀᴋᴇ  Bᴜʀɢᴇʀ 🍔 Tᴇʀɪ Mᴀᴀ Cʜᴏᴅᴜɴɢᴀ Gʜᴀʀ Gʜᴀʀ 🪷',
    ' Tᴇʀɪ Bʜᴇɴ Kᴀ Pɪɴᴋ Bʜᴏꜱᴅᴀ 💓',
    ' Dᴇᴋʜ Tᴇʀɪ Mᴀ Kᴏ Cʜᴏᴅɴᴇ Pᴜʀᴀ Dᴇsʜ Aʏᴀ Hᴀɪ 🤣',
    ' TᗴᖇI ᗰᗩ K ᑕᕼᑌT ᑭᗩᖇ Tᕼᗩᑭᑭᗩᗪ ᗰᗩᖇᑌᑎᘜᗩ ᖇᑎᗪYKᗴ  👅💦',
    ' Gʜᴏᴅᴀ Wᴀʟᴀ Lᴀɴᴅ Gʜᴜsᴀ Kʏ Aᴍᴇʀɪᴄᴀ K Gʙ Rᴏᴀᴅ Pʀ Lᴇ Jᴀkᴀʀ Pᴇʟᴜɴɢᴀ 👗🤩',
    '𝐄ᴛɴᴀ ᴛᴀʙᴀᴅᴛᴏᴅ ᴄᴏᴅᴜɢᴀ ᴄɪ sʟɪᴅᴇ ᴋʀɴᴀ ʙʜᴜʟ ᴊʏᴇɢᴀ 🙄✍️🤍',
    '𝐓ᴇʀɪ 𝐆ғ ᴋɪ ᴄʜᴜᴛ ᴍᴇ ᴛᴇʀᴇ ʙᴀᴘ ɴᴇ ʟᴏʜᴇ ᴋᴀ ʀᴏᴅ ᴅᴀᴀʟ ᴅɪʏᴀ, ᴀʙ ᴡᴏ ᴄʜᴇᴇᴋʜ ʙʜɪ ɴᴀʜɪ sᴀᴋᴛɪ 🔩😭',
    '𝐓ᴇʀɪ ᴍᴀ ᴋᴀ ʙᴏᴏʙs ꜰᴏɴᴛs سے ʙʜɪ ᴄʜᴏᴛᴇ 🤢🥀💀💔🥀😆',
    '𝐓ᴇʀɪ 𝐌ᴀᴀ ʜᴜᴍᴇsʜᴀ ᴍᴜᴊʜsᴇ ʜɪ ᴋʏᴜ ᴄʜᴜᴅᴛɪ ʜᴀɪ ¡! 😡🤬😡🤬😡',
    '𝐅ʀᴀɴᴋ ᴋᴀɪsᴇ ʀᴀʜᴀ ᴘɪʟʟᴇ 𓂃🇦🇬𓂂',
    '𝐇ᴀᴋʟᴇ sᴀʟᴇ ᴀᴜᴋᴀᴛ ᴋʏᴀ ʜᴀɪ ᴛᴇʀɪ 𓂃🇦🇹𓂂',
    '𝐓ᴇʀɪ ᴍᴀᴀ ᴄʜᴏᴅɴᴇ ᴀʀʜᴀ ʜᴜ ʀᴋ ᴡʜɪ ɢᴜʟᴀᴍ ! 😾',
    '𝐀ᴡᴀᴀᴢ ᴍᴀᴛ ɴɪᴋᴀʟ ᴄʜᴜᴅᴀᴋᴋᴀᴅ 𓂃🇦🇴𓂂',
    '𝐓ᴇʀɪ ᴍᴀᴀ ᴋɪ ᴄʜᴜᴛ ᴍɪᴇ ᴍᴀɢɢɪᴇ ʙɴᴀ ᴋʀ ᴍᴜᴛʜ ʙʜᴀʀ ᴅᴜɢᴀ ᴛᴇʀɪ ᴍᴀᴀ ʙʜᴛ ʀᴏᴛɪ ᴇʏ ʙɪʟᴋᴜʟ ᴛᴇʀɪ ᴛʀʜ ᴅᴏɴᴏ ʀɴᴅʏ ʀᴏɴᴀ ᴋʀᴛᴇ ʜᴏ ᴇᴡᴡ !',
    '𝐃ᴇᴋʜ ᴀᴀʀ ᴛᴇʀɪ ᴍᴀᴀ ᴋᴀ ɴᴀɴɢᴀ ᴅᴀɴᴄᴇ ᴅɪᴋʜᴀᴜ ! 🩰🧑🏻‍🩰',
    '𝐊ʏᴀ 𝐑ᴇ 𝐑ᴀɴᴅɪᴋᴇ 𝐂ᴏᴏʟ 𝐁ᴀɴᴇɢᴀ 𝐓ᴜ 𝐂ʜᴀʟ 𝐀ʙ 𝐂ʜᴜᴅ 𝐀ᴘɴᴇ 𝐁ᴀᴀᴘ 𝐒ᴇ - 🦢💘',
    '𝐁ɪɴᴀ 𝐂ᴏɴᴅᴏᴍ ᴋᴇ ꜰᴀᴛɪ ʜᴜɪ ᴀᴜʟᴀᴅ ᴋᴇ ʙᴄᴄʜʜᴇ 𝐑ɴᴅɪʙᴀᴢᴢᴢʏ ᴋʀɢᴀ 𝐓ᴇʀɪ 𝐁ʜɴ ᴋɪ 𝐂ʜᴜsɪ ᴋᴀᴛ ᴋᴀʀᴋᴇ 𝐂ʜᴏʀ 𝐁ᴢʀ ᴘᴇ 𝐒ᴇʟʟ ᴋʀ 𝐃ᴜ 💋👅💦💦💋💋',
    '𝐑ᴀɴᴅɪᴋᴇ 𝐋ᴏʟɪᴘᴏ𝐩 𝐊ʜᴀ 🍭🍭 😈🔥 𝐓ᴇʀɪ ᴍᴜᴍᴍʏ ᴋɪ ꜰᴀɴᴛᴀsʏ ʜᴜ ʟᴀᴡᴅᴇ, ᴛᴜ ᴀᴘɴɪ ʙʜᴇɴ ᴋᴏ sᴍʙʜᴀᴀʟ 😈😈',
    '𝐓ᴇʀɪ ᴍᴀᴜsɪ ᴋɪ sʜᴜᴛ ᴍᴇ ɪɴᴅɪᴀɴ ʀᴀɪʟᴡᴀʏ ᴄʜᴀʟ ʀᴀʜɪ ʜᴀɪ 🚂💥😂 😈🔥',
    '𝐃ᴇᴋʜ 𝐓ᴇʀɪ 𝐌ᴀᴀ ᴋɪ 𝐂ᴜᴅɪ ᴘᴇ 𝐑ᴇᴀᴄᴛ 🎅😆🥹😭🤣🫠🤡🥰😅👺❌😉🫂😂😙🥲😡🌚✅',
    '𝐀ᴄᴛᴜᴀʟʟʏ 𝐖ᴇ 𝐀ʀᴇ 𝐔ɴᴅᴇʀᴄᴏᴠᴇ𝐫 𝐀ɢᴇɴᴛs 🕵🏻‍♂️ 🔥 𝐇𝐚ᴍ 𝐘𝐚𝐡𝐚 𝐀𝐩𝐤𝐢 𝐌𝐚𝐚 𝐂𝐡𝐨𝐝𝐧𝐞 𝐀𝐚𝐲𝐞 𝐇𝐚𝐢𝐧 👨🏻‍✈️🔥',
    '𝐓ᴍᴋᴄ ᴍᴇ ᴅʜᴏᴏᴍ ᴍᴀᴄʜᴀ ᴅᴜ? 🐬',
    '𝟏𝟎𝟎 𝐁ᴀᴀᴛ 𝐊ɪ 𝐄ᴋ 𝐁ᴀᴀᴛ 𝐓ᴇʀɪ 𝐌ᴀᴀ 𝐂ᴏᴅᴜɴǫᴀʜᴀʀ 𝐑ᴀᴀᴛ ☠💀',
    '𝐓ᴇʀɪ 𝐌ᴀᴀ ᴋɪ 𝐂ʜʜᴜᴛᴜᴛ ᴍᴇ 𝐊ʜᴀᴛᴛᴇ - 𝐌ᴇᴇᴛ𝐡ᴇ 𝐀ɴɢᴏᴏʀ (🍒🫒) 𝐃ᴀᴀʟᴋᴀʀ 𝐂ʜᴏᴅᴅᴜɴɢᴀ 𝐃ᴏ𝐬𝐭 🥹🫶🏻',
    '𝐒ʜɪsʜɪ 𝐁ʜᴀʀɪ 𝐆ᴜʟᴀʙɪ ᴋɪ ~~~😾 𝐓ᴜᴛɴᴇ 𝐍ᴀʜɪ 𝐃ᴜɴɢᴀ 🐕 𝐓ᴇʀɪ 𝐁ᴇᴇᴠɪ 𝐀ɪsᴇ 𝐂ʜᴏᴅᴜɢᴀ 𝐌ᴜᴛɴᴇ 𝐍ᴀʜɪ 𝐃ᴜɴɢᴀ ~~///// ✍🏻✍🏻...',
    '𝐓ᴇʀʏ 𝐌ᴀ ᴋᴀ 𝐂ʜɪʟᴅ 𝐏ᴏʀɴ 𝐑ᴇᴄᴏʀᴅ 𝐇ᴏɢʏᴀ 𝐀ʙ 𝐓ᴏ 𝐒ɪᴅʜᴀ 𝐕ɪʀᴀʟ 𝐇𝐨ɢ𝐚 𝐘ᴇ ˙✧˖°📷༘ ⋆｡°',
    '𝐓ᴇʀɪ 𝐌ᴀᴀ ᴋɪ 𝐂ʜᴜᴅᴀʏɪ 𝐇ɪɴᴅɪ ᴍᴇ 𝐃ᴇᴋʜɴᴇ 𝐤 𝐋ɪʏᴀ 𝟏 𝐓ᴀᴘ 𝐊ᴀʀ𝐨',
    '𝐁ʜᴀʀᴀᴛ 𝐇ᴀᴍᴀʀᴀ 𝐃ᴇsʜ 𝐇 𝐀ᴜʀ 𝐔𝐬 𝐃ᴇsʜ 𝐌ᴇ 𝐓ᴇʀɪ 𝐌ᴀᴀ 𝐆ʜᴀʀ 𝐆ʜᴀʀ 𝐉ᴀᴋᴇ 𝐌ᴏᴀɴ 𝐊ᴀʀᴛɪ 𝐇𝐚𝐢 ! 🛐',
    '𝐒ʜᴜ𝐭 𝐔𝐩 𝐑ᴀɴᴅɪᴋᴇ 𝐕ᴀʀɴᴀ 𝐃ᴜɴɪʏᴀ 𝐘ᴀʜɪ 𝐁ᴏʟᴇɢɪ 𝐓ᴇʀɪ 𝐁ʜᴇɴ 𝐌𝐞ʀ𝐞/\~ 👑 𝐁ᴀᴘ sᴇ 𝐒ᴀʜɪ 𝐂ʜᴜᴅɪ 🥵🔥',
    '𝐓ᴇʀɪ 𝐌ᴀᴀ ᴋᴇ 𝐒ᴀᴛʜ 𝐀ᴋsʜ𝐚ʏ 𝐁ᴀᴀᴘ 𝐀ᴜʀ 𝐁ʀᴀᴢɪʟ 𝐖ᴀʟᴇ 𝐁ʜɪ 𝐂ʜɪʟʟ 𝐊ᴀʀ 𝐑ᴀʜᴇ ོ༘₊⁺🇧🇷 ₊⁺⋆.˚',
    '𝐇ᴇʟʟ𝐨 𝐇𝐞𝐥ʟ𝐨?? 𝐎xʏɢᴇɴ 𝐀ᴀʀᴀʜɪ 𝐇𝐚𝐢? 𝐑ᴀɴᴅʏ 𝐏ᴜᴛʀ 🧘🏻',
    '𝐓ᴇʀɪ 𝐌ᴀᴀ ᴋᴀ 𝐒ᴛʏʟɪsʜ 𝐁𝐡𝐨𝐬𝐝ᴀ 𝐅𝐚𝐝𝐮 𝐒ᴛʏʟɪsʜ 😱',
    '𝐓ᴜ 𝐎ʀ 𝐓ᴇʀɪ 𝐌ᴀᴀ 𝐃ᴏɴᴏ 𝐌ᴇʀᴇ 𝐁𝐚ᴘ ᴋᴇ 𝐋ɴᴅ sᴇ 𝐊ᴀʙʜɪ 𝐔𝐭𝐡 𝐍ʜɪ 𝐏ᴀʏᴇ 😂🔥',
    '𝐍ʏ 𝐍ʏ 𝐀ʙ 𝐊ᴜᴄʜ 𝐍ʏ 𝐇𝐨 𝐒ᴋᴛᴀ 𝐓ᴇʀɪ 𝐂ᴜᴅᴀɪ 𝐊ɪ sᴄʀɪᴘ𝐭 𝐀ʙ 𝐋ᴇᴀᴋ 𝐇ᴏᴋᴇ 𝐇ʏ 𝐌ᴀɴᴇɢɪ 𓂃✍︎',
    '𝐒ᴏᴄʜ 𝐓ᴇʀɪ 𝐁ʜᴇɴ ᴋᴏ 𝐌ᴇʀᴇ 𝐁𝐚𝐩 ᴋᴀ 𝐆ᴜʟᴀᴍ 𝐂𝐡ᴏᴅ 𝐑𝐚𝐡ᴀ 😎🔥',
    '𝐂ʏᴜ 𝐑ᴇ 𝐌ᴀᴅᴀʀᴄ𝐡𝐨𝐝 𝐁𝐚𝐩 ᴋᴇ sᴀᴍɴᴇ 𝐅ʏᴛᴇʀ 𝐁ᴀɴᴇɢᴀ ⋆𓂃 ོ☼𓂃 😂🔥',
    '𝐓ᴇʀɪ 𝐌ᴀᴀ ᴋ𝐨 𝐒ʙɪ 𝐁ᴀɴᴋ 𝐋ᴇᴊᴀᴋᴀʀ 𝐋ᴏᴀɴ 𝐃ɪʟᴀᴋᴀʀ 𝐂𝐡ᴏᴅᴜɴɢᴀ',
    '𝐄ɴᴛʀʏ 𝐋ᴇʟɪ 𝐓𝐨 𝐀𝐬ᴍᴀɴ ᴋɪ 𝐔ᴄʜᴀɪᴏ 𝐏ᴇ 𝐓ᴇʀɪ 𝐌ᴀ 𝐂ʜᴜᴅᴇɢɪ / 🌘🕊️',
    '𝐀𝐛ᴇʏ 𝐒ᴜɴ 𝐉𝐚ʙ 𝐓ᴜ sᴜʙᴀ sᴏᴏ 𝐑𝐚𝐡ᴀ 𝐓ʜᴀ 𝐓ᴀʙ 𝐌ᴇ 𝐓ᴍᴋᴄ 𝐌ᴀᴀʀ 𝐑𝐚𝐡ᴀ 𝐓𝐡ᴀ💦',
    '𝐓ᴇʀɪ 𝐌ᴀᴀ ᴋᴇ sᴀɴᴛʀᴏ 𝐊ᴏ 𝐅ᴏ𝐨𝐭𝐛𝐚𝐥ʟ ⚽ 𝐁ɴᴀᴋᴇ 𝐔𝐬ᴋᴇ 𝐁𝐡𝐨𝐬𝐝ᴇ 𝐩ᴇ 𝐋𝐚𝐚𝐭 🦶🏻 𝐌𝐚𝐫𝐮𝐧𝐠𝐚 🤩🔥',
    '𝐁𝐡ᴀɢɴᴀ 𝐍ʏ 𝐇 𝐆ᴀʀɪʙ 𝐓ᴇʀɪ 𝐌ᴀ 𝐌ʀᴊᴀʏᴇɢɪ 𝐕ʀɴᴀ 😤👻🩷',
    '𝐅ᴜʟʟʏ sɪɢᴍᴀ 𝐑ᴇᴘʟʏ 𝐁𝐨𝐥𝐭ᴇ 𝐓ʀʏ 𝐌𝐚𝐚 ᴋɪ 𝐏ᴇɴᴛʏ 𝐊𝐡ᴏʟ𝐭ᴇ 😘🤤😋🥰',
    '𝐓ʀɪ 𝐌ᴀᴀ ᴋ𝐞 𝐁𝐨𝐬𝐝ᴇ 𝐏ʀ 𝐉ᴄʙ sᴇ 𝐊𝐡ᴜᴅᴀɪ 𝐊ʀᴡᴀ 𝐃ᴜɢᴀ 𝐑ɴᴅʏᴋᴇ 😂🛠️💥',
    '𝐓ᴇʀɪ 𝐓ᴀᴋʟɪ 𝐌ᴀᴀ ᴋᴇ 𝐓ᴀᴋʟᴇ ??ᴇ 𝐓ᴀᴘᴀʟɪ ??ᴀᴊᴀᴜ 𝐑ɴᴅɪᴋᴇ 😂😂',
    '𝐓ᴇʀɪ 𝐌ᴀᴀ ᴋᴇ 𝐁𝐡𝐨𝐬𝐝ᴇ 𝐌ᴇ 𝐆ᴀʀᴍᴀ 𝐆ᴀʀᴍ 𝐋ᴜɴ 𝐌ᴀʀᴜ 𝐑ɴᴅɪᴋᴇ',
    '𝐓ᴇʀɪ 𝐌ᴀᴀ 𝐂ʜᴜᴅᴋᴇ 𝐁ʜᴀᴀɢ 𝐑ᴀʜɪ -> 🏃🏻‍♀️🔥🤸🏻‍♀️🔥',
    '𝐓ᴇʀɪ 𝐌ᴀᴀ ᴋ𝐨 𝐄ʟᴇᴄᴛʀɪᴄ sʜᴏᴋ 𝐃ᴇᴋᴇ 𝐌ᴀʀ 𝐃ᴜɴɢᴀ ⚡🐦‍🔥',
    '𝐓ᴇʀᴀ 𝐁𝐚ᴀᴘ 𝐊ʜᴀʏᴇ 𝐅ʀɪᴇᴅ 𝐑ɪᴄᴇ 𝐓ʀɪ 𝐌ᴀ 𝐂ʜᴜᴅᴋᴇ 𝐁𝐨𝐥𝙚 𝐖𝐨𝐰 𝐍ɪ𝐜ᴇ',
    '𝐓ʀʏ 𝐆ɴᴅ 𝐌ᴇ 𝐄𝐬𝐚 𝐁ʜᴀʟᴀ 𝐌ᴀʀᴜɢᴀ sɪᴅʜᴀ 𝐌ᴏᴜ𝐧𝐭 𝐄𝐯ᴇʀᴇs𝐭 𝐩ᴇ 𝐉ᴀᴀᴋʀ 𝐑ᴜᴋᴇɢᴀ',
    '𝐓ᴇʀɪ 𝐌ᴀᴀ ᴋᴇ 𝐂ʜᴜ𝐭 𝐩ᴇ 𝐌ᴇʀᴀ 𝐊ᴀʟᴀ 𝐂𝐡𝐨ᴄᴏ𝐥𝐚𝐭𝐞 🎤 🎺 𝐂𝐡ᴜ𝐩 𝐇ᴀᴋʟᴇ 𝐓ᴍᴋᴄ 𝐆ᴜʟᴀᴍ 👻🔥',
    '𝐂ʜᴀʟ 𝐉𝐚𝐧ᴀ 𝐌𝐚ᴀ 𝐂𝐡ᴜᴅᴀ 𝐊ᴀʙᴀᴅɪ 𝐖𝐚𝐥𝐞 😹🖕🏿🔥',
    '𝐓ʀʏ 𝐌𝐚ᴀ 𝐑ᴀɴᴅʏ 😹🔥',
    '𝐎ʏʏ 𝐊ᴜᴛɪʏᴀ ♨️👿 𝐂ʜɪɴɴᴀʀ.. 𝐤ᴇ 𝐋ᴀʀᴋᴇ 💣💣',
    '𝐊ʏᴀ 𝐑ᴇ 𝐙ᴏᴍᴀᴛ𝐨 𝐁𝐨ʏ 𝐒𝐩ᴀᴍᴍᴇ𝐫 𝐁ᴀɴᴇɢᴀ 𝐓ᴍᴋᴄ 𝐌𝐚𝐚ʀᴜ    ִֶָ𓂃 ࣪˖ ִֶָ🐇་༘࿐',
    '𝐆ᴀʟᴀᴛ 𝐉𝐚𝐰𝐚𝐛 𝐀ʙ 𝐓ᴇʀɪ 𝐌ᴀ 𝐊ɪ 𝐂𝐡ᴜᴅᴀʏɪ 𝐇𝐨ɢɪ 😁🙌🏻🔥',
    '𝐑ᴇᴘʟʏ 𝐌𝐭 𝐊ᴀʀ [ 𝐑ᴀɴᴅʏᴋᴇ ] 𝐁𝐬𝐬 𝐀ᴘɴɪ 𝐂ʜᴜᴅᴀɪ 𝐅ᴇᴇʟ 𝐊ᴀʀ >3 🤢💗',
    '𝐘ᴇ 𝐓𝐨 𝐓ᴜᴍɴᴇ 𝐊ᴀʟ 𝐁ʜɪ 𝐁𝐨𝐥ᴀ 𝐓ʜᴀ 𝐔𝐬𝐤𝐞 𝐁ᴀᴀᴅ 𝐇ᴜᴀ 𝐊ʏᴀ 𝐓ᴜᴍ 𝐂ʜᴜᴅ 𝐆ʏᴇ 😂😱💭',
    '𝐀ᴀʀ 𝐒𝐚𝐦𝐚𝐧ᴅᴀʀ 𝐏ᴀᴀʀ 𝐒𝐚𝐦𝐚𝐧ᴅᴀʀ 𝐁ᴇᴇᴄʜ 𝐌ɪᴇ 𝐇ᴀ𝐢 𝐍ᴀɪʏᴀ 𝐏ʜʟᴇ 𝐓ᴇʀɪ 𝐁ʜᴇɴ 𝐂ʜ𝐨ᴅᴜ 𝐁ᴀᴀᴅ 𝐌ɪᴇ 𝐂𝐡𝐨ᴅᴜ 𝐌𝐚𝐢ʏᴀ ¡!',
    '𝐊ᴀʟᴡᴇ 𝐓ᴇʀʏ 𝐀ᴍɪ 𝐤ɪ 𝐁𝐡𝐨sᴅɪ 𝐌 𝐋ᴜɴᴅ 𝐆ɪʀᴀ 𝐃ᴜ 𝐂ʏᴀ',
    '𝐓ʀʏ 𝐌𝐚 𝐖𝐨 𝐂ᴏᴅᴜɴɢᴀ. 𝐀ɴᴇ 𝐖ᴀʟɪ 𝟔 𝐆ᴇɴᴇʀᴀᴛɪᴏɴ 𝐂ɪ 𝐒ᴇᴀʟ 𝐓ᴜᴛɪ 𝐇ᴜɪ 𝐍ɪᴋʟᴇɢɪ',
    '𝐂ᴀʙᴀʀɪ 𝐖ᴀʟᴇ 𝐤ᴇ 𝐋ᴀʀᴄᴇ sᴡɪᴘᴇ 𝐅ᴀs𝐭 𝐌ʀɢʏᴀ 𝐂ʏᴀ',
    '𝐓ᴇʀɪ 𝐌ᴀᴅʜᴀʀᴄ𝐡𝐨𝐝 𝐌ᴀᴀ 𝐂𝐡ᴜᴅ 𝐂𝐡ᴜᴅ 𝐊ᴀʀ 𝐀ᴘɴᴀ 𝐆ʜᴀʀ 𝐂𝐡ᴀʟᴀ𝐭ɪ 𝐇𝐚𝐢 𝐒𝐚𝐥𝐚ᴍ 𝐇𝐚𝐢 𝐄𝐬ɪ 𝐑𝐚𝐧𝐝𝐢 𝐤𝐨 𝐉𝐚𝐲 𝐇𝐢𝐧ᴅ 😍💗🫡',
    '#𝐒ᴜɴ #𝐑ᴀɴᴅɪ #𝐊ᴇ #𝐀ᴀᴊ #𝐓ᴇʀɪ #𝐌𝐚ᴀ #𝐁𝐡𝐢 #𝐂ᴜ𝐝𝐞𝐠𝐢 #𝐎ʀ #𝐓ᴇʀɪ #𝐁ᴀʜᴀɴ #𝐁𝐡𝐢',
    '𝐍ʏ 𝐍ʏ 𝐌ᴇ 𝐊ᴜᴄʜ 𝐍ᴀʜɪ 𝐒ᴜ𝐧ᴜɴɢᴀ 𝐓ᴇʀɪ 𝐇ᴇᴇ 𝐌ᴀᴀ 𝐗𝐡ᴜᴅ𝐞𝐠𝐢 𝐆ᴜʟᴀᴀᴍ ⚡😂 𝐌ᴇɴᴇ sᴜɴᴀ 𝐓ᴇʀɪ 𝐌ᴀᴀ 𝐂ʀᴏɴ 𝐁ᴀɴᴀᴛɪ 𝐇𝐚𝐢 ? 😒',
    '𝐀ʀᴇ 𝐁ʜᴀɪ 𝐒ᴀʜᴀʙ 𝐀𝐩𝐧𝐢 𝐌𝐚𝐚 𝐓𝐡𝐨𝐝𝐢 𝐒ɪ𝐝𝐞 𝐌𝐞 𝐂𝐡𝐮𝐝𝐯𝐚ʏ𝐢ʏᴇ 🧃',
    '𝐓ᴇʀɪ 𝐌𝐚ᴀ 𝐤ɪ 𝐂𝐡ᴜ𝐭 𝐋𝐨𝐜𝐤 𝐇𝐚𝐢 🔒 𝐊ʀᴜᴘʏᴀ 𝐉ᴀᴀʀɪ 𝐑𝐚𝐤ʜɴᴇ 𝐤𝐞 𝐋𝐢ʏᴇ 𝐏ᴀ𝐬𝐬𝐰𝐨ʀᴅ 𝐃ᴀʀ𝐣 𝐊ᴀʀᴇ',
    '𝐍ᴀ 𝐓ᴇᴇʀ s𝐞 𝐍ᴀ 𝐓ᴀʟᴡᴀʀ s𝐞 𝐓ᴇʀɪ 𝐌ᴀᴀ 𝐂𝐡𝐮ᴅᴇɢɪ 𝐌ᴇʀᴇ 𝐋ᴜɴᴅ 𝐤𝐞 𝐖ᴀʀ s𝐞 🏹',
    '𝐓ʀʏ 𝐌ᴀᴀ 𝐑ɴᴅʏ 𝐑ᴇ {𝐂ᴏᴍᴍᴀɴᴅ 𝐊ᴀɪsᴇ 𝐃ᴀʟᴀ 𝐓ᴍᴋᴄ} ☾︎♥︎☽︎.',
    '𝐎ʏᴇ 𝐂ʜᴀʟ 𝐓ʀʏ 𝐌ᴀ 𝐑ɴɴᴅʏᴇ?',
    '𝐌ᴀᴀ 𝐂ʜᴜᴅᴡᴀ 𝐀ʙʙ 𝐎𝐛𝐢𝐭𝐨 𝐗 𝐂ᴀsɪᴇ 𝐊ᴇ 𝐋ᴀɴᴅ s𝐞 𝐒ᴀᴍᴊʜᴀ 𝐑ɴᴅʏ 𝐊ᴇ 𝐁ᴄʜᴇ',
    '𝐀𝐛 𝐓𝐨 𝐌ᴇʀ𝐚 𝐋ᴜɴ 𝐁ʜɪ 𝐎ᴜ𝐭 𝐎ꜰꜰ 𝐂ᴏɴᴛʀᴏʟ 𝐇𝐨ɢʏᴀ 𝐓ʀʏ 𝐌ᴀᴀ 𝐤𝐨 𝐂𝐡𝐨ᴅɴᴇ 𝐤𝐞 𝐋𝐢ʏᴇ',
    '𝐎ʏᴇ 𝐒ᴜɴ 𝐋ᴀɴᴅ 𝐏ᴇ 𝐔ᴄʜᴀʟ 𝐓ᴍᴋʙ 𝐌ᴀʀᴜ <💦>',
    '𝐁𝐡ᴀɴɢɪ 𝐤𝐞 𝐋ᴀʀᴋᴇ 𝐓ᴇʀʏ 𝐇ɪᴍᴍᴀᴛ 𝐊ᴇsᴇ 𝐇ᴜɪ 𝐑ᴘʟʏ 𝐊ᴀʀɴᴇ 𝐊ɪ',
    '𝐓ᴜ 𝐇ᴀsᴛᴀ 𝐑𝐞𝐡 𝐆ʏᴀ 𝐘𝐚𝐚ʀᴏ 𝐌ᴇɪɴ 😁💯💔 𝐓ᴇʀɪ 𝐌ᴀᴀ 𝐂𝐡ᴜᴅɢʏɪ 𝐁ᴀᴀᴢᴀʀᴏ 𝐌ᴇɪɴ 😂🌹',
    '𝐍𝐨 𝐌ᴀᴛᴛᴇʀ 𝐖ʜᴀ𝐭 𝐘𝐨𝐮 𝐑ᴇᴘʟɪᴇᴅ 𝐉ᴜ𝐬𝐭 𝐓ᴇʀɪ 𝐌ᴀᴀ 𝐑ᴀɴᴅɪ',
    '𝐘ᴇ 𝐋ᴇ 𝐏ᴇɴ 🖋️ 𝐀ᴘɴᴇ sᴀʀ 𝐏ᴇ sᴀsᴛɪ 𝐑ᴀɴᴅɪ 𝐋ɪᴋ𝐡ᴅᴇ ~',
    '𝐎ʏᴇ 𝐑ɴᴅɪ ᴋᴇ 𝐋ᴅᴋᴇ 𝐁ʜᴀɢ 𝐓𝐨 𝐓ᴇʀɪ 𝐌ᴀᴀ 𝐂ʜᴀᴍᴀʀ 𝐉𝐚𝐭ɪ 𝐤𝐢 𝐑𝐚̄ɴᴅ',
    '𝐂𝐡ᴜᴛɪʏᴇ # 𝐌ᴀᴅᴀʀᴄ𝐡𝐨𝐝 𝐓ᴜᴍʜᴀᴀʀɪ 𝐆𝐚̄ɴᴅ ᴍᴇɪɴ 𝐁𝐚𝐚𝐧s 𝐆𝐡ᴜsᴀᴋᴀʀ 𝐆𝐨ʟ-𝐆𝐨𝐥 𝐆𝐡ᴜᴍᴀᴜ̄𝐧ɢᴀ!',
    '𝐓ʀᴀɪ 𝐌ᴀ̄ 𝐁ʜɪ 𝐓ᴇʀᴇ 𝐁𝐚ᴘ 𝐤𝐞 sᴀᴀ𝐭𝐡 𝐁ᴇᴅ 𝐩𝐞 𝐍ᴀʜɪ̄ 𝐑𝐞𝐡ᴇɢɪ 𝐓ʀᴀ̄ 𝐁𝐚𝐚𝐩 𝐁ʜɪ 𝐑𝐨ʏᴇɢᴀ',
    '𝐀ʀᴇ 𝐈𝐬 𝐑𝐚𝐧𝐝ɪ 𝐤𝐞 𝐏ɪʟʟᴇ 𝐤𝐨 𝐌𝐚ɪɴᴇ 𝐃ᴏᴏs𝐭 𝐊ᴀɪsᴇ 𝐁ᴀɴᴀ 𝐑ᴀᴋʜᴀ 𝐓ʜᴀ 𝟏 𝐒𝐚𝐚𝐥 s𝐞 𝐈𝐬ᴋɪ 𝐌𝐚̄ 𝐤𝐚 𝐁ᴏ𝐨ʀ 𝐂𝐡𝐨𝐝𝐮',
    '!𝐬𝐰𝐢𝐩𝐞 𝐓ᴜ 𝐓ᴏʜ 𝐌𝐚̄ 𝐂𝐡ᴜᴅᴀ 𝐑ᴀɴᴅɪᴋᴇ 𝐋𝐚𝐫𝐜𝐞',
    '𝐓ʀʏ 𝐌𝐨ᴍ 𝐤𝐨 𝐍ᴀɢɴᴀ 𝐊ᴀʀᴋᴇ 𝐗𝐨ᴅᴜ𝐧ɢᴀ',
    '𝐒𝐡𝐮𝐭 𝐔𝐩 𝐑ᴀɴᴅɪᴋᴇ 𝐕ᴀʀɴᴀ 𝐃ᴜɴɪʏ𝐚 𝐘ᴀʜɪ 𝐁ᴏʟᴇɢɪ 𝐓ᴇʀɪ 𝐁ʜᴇɴ 𝐎𝐛𝐢𝐭𝐨 𝐗 𝐂ᴀsɪᴇ /\~ 👑 𝐁𝐚𝐩 s𝐞 𝐒ᴀʜɪ 𝐂ʜᴜᴅɪ 🥵🔥',
    '𝐌𝐞ʀ𝐞 s𝐞 𝐋ᴀᴅᴀɪ 𝐊ᴀʀᴋ𝐞 𝐓ᴜ 𝐁ᴀs 𝐀ᴘɴɪ 𝐌𝐚̄ 𝐤𝐞 𝐂ᴜsᴛᴏᴍᴇʀs 𝐊ᴀᴍ 𝐊ᴀʀᴡᴀᴀɢᴀ 𝐂ʜᴀᴍᴀʀ 𝐤𝐞 𝐁𝐞𝐭𝐞',
    '𝟏 𝟐 𝟑 𝟒 𝐓ᴇʀɪ 𝐌ᴀ̄ 𝐤𝐚 𝐊ᴀʀᴅᴜ 𝐁ᴀʟᴀ𝐭ᴋᴀᴀʀ 😂🔥 𝐏ᴀᴀɴ 𝐊ʜᴀ 𝐤𝐞 𝐓𝐡ᴜᴋᴜ𝐧ɢᴀ 𝐏ᴀᴄʜᴀʀ 𝐏ᴀᴄʜᴀʀ 𝐓ʀɪ 𝐌ᴀ 𝐂ᴏᴅᴜɴɢᴀ 𝐊𝐡𝐚𝐜𝐡𝐚𝐫 𝐊𝐡𝐚𝐜𝐡𝐚ʀ 🤪',
    '🤮 𝐒ᴜɴ ᵃᵍᵃʳ 𝐓ᴇʀɪ 𝐌ᴀ̄ 𝐂𝐡𝐨𝐝𝐮 𝐓𝐨 𝐊𝐨𝐢̄ 𝐑𝐨ᴋʟᴇɢᴀ 𝐊ʏᴀ 𝐌ᴜᴊʜᴇ ?',
    '𝐆ʜɪɴᴏᴜɴɪ 𝐑𝐚ɴᴅɪ 𝐤𝐞 𝐁ᴀᴄʜᴇ 𝐓ᴜ 𝐁ᴀᴀᴛ 𝐁ᴀᴀᴛ 𝐏ᴀʀ 𝐀ᴘɴɪ 𝐌ᴀ̄ 𝐐𝐲ᴜ̄𝐧 𝐂𝐡ᴜᴅ𝐰𝐚𝐚𝐭𝐚 𝐇𝐚𝐢 𝐌ᴀᴅᴀʀᴄ𝐡𝐨𝐝',
    '𝐓𝐡ɪs 𝐌ᴇssᴀɢᴇ 𝐂ᴀɴɴᴏ𝐭 𝐁ᴇ 𝐒ᴇᴇɴ 𝐁ᴇᴄᴀᴜsᴇ 𝐘𝐨𝐮 𝐀ʀᴇ 𝐑ᴀɴᴅʏ',
    '𝐇ᴠᴀʙᴀᴀᴢ 𝐂𝐡ᴜᴅᴋᴇ 𝐌ʀᴀ',
    '𝐊ʏᴜ 𝐑ᴇ 𝐑ᴀɴᴅɪ 𝐌𝐀 𝐤𝐞 𝐋ᴀᴅᴄ𝐨 𝐎𝐛𝐢𝐭𝐨 𝐗 𝐂ᴀsɪᴇ 𝐀ʙ𝐛ᴜ 𝐊𝐨 𝐃ʙᴀ 𝐍ʜɪ 𝐏ᴀʀᴇ 𝐂ʏᴀ??',
    '𝐉𝐚ʙ 𝐌𝐚ɪɴ 𝐓ᴇʀɪ 𝐌𝐚̄ 𝐤𝐨 𝐉ᴀᴍ 𝐊ᴀʀ 𝐂𝐡𝐨ᴅᴜ̄𝐧ɢ𝐚 𝐓𝐨 𝐓ᴇʀɪ 𝐌𝐚̄ 𝐑𝐚𝐡ᴀᴍ 𝐤𝐢 𝐁𝐡𝐢̄ᴋ 𝐌𝐚̄𝐧𝐠𝐞𝐠ɪ 𝐒𝐚𝐦𝐣𝐡𝐚',
    '𝐓ᴇʀɪ 𝐌ᴀ̄ 𝐤𝐢 𝐂𝐡𝐮𝐭 𝐤𝐚 ₹𝟐𝟑𝟗 𝐤𝐚 𝐑ᴇᴄʜᴀʀɢᴇ 𝐊ᴀʀᴋᴇ 𝐒ᴀᴀʀᴇ 𝐑𝐚̄𝐭 𝐔ɴʟɪᴍɪᴛᴇᴅ 𝐂𝐡𝐨𝐝ᴜ̄𝐧ɢᴀ 𝐃ᴏ𝐬𝐭',
    '𝐍ᴇᴘᴀ𝐥 🇳🇵 s𝐞 𝐋ᴇᴋᴀʀ 𝐉ᴀᴘᴀɴ 🇯🇵 𝐓ᴀᴋ 𝐓ᴇʀɪ 𝐫𝐚𝐧𝐝𝐢 𝐌𝐚̄ 𝐤𝐞 𝐊𝐢𝐬𝐬ᴇʏ 𝐌ᴀ𝐬𝐡𝐨𝐨𝐫 𝐇𝐚𝐢 😂🔥',
    '𝐃ᴇᴋʜ 𝐓ᴇʀɪ 𝐌𝐚̄ 𝐤𝐨 𝐂𝐡𝐨𝐝 𝐤𝐞 𝐑𝐧𝐝ʏ 𝐁ɴᴀ 𝐃ɪᴀ 𝐓𝐫𝐨𝐩ʜʏ 𝐉𝐞𝐞𝐭ɢʏ𝐚 🏆',
    '𝐂𝐡ᴜᴘ 𝐑ᴀɴᴅɪᴋ 𝐂𝐡ᴜᴘ 𝐑ᴀɴᴅɪᴋ 𝐊ᴀʟᴡᴇ 𝐁ᴏɴᴇ 𝐌ᴀᴅᴀʀᴄ𝐡𝐨𝐝',
    '𝐁𝐡ᴀʀᴀᴛ 𝐤𝐢 𝐏ᴇʜʟɪ 𝐅ɪʟᴍ 👇 𝐓ᴇʀɪ 𝐌𝐚̄ 𝐌𝐚̄𝐧𝐠𝐞 𝐂𝐡ᴜ𝐝ᴀɪ 𝐓𝐡ᴇ𝐚𝐭ᴇʀ 𝐍𝐨 𝟒𝟏𝟐 𝐊𝐮𝐫𝐬𝐢 𝐍𝐚ᴍ𝐛𝐞ʀ 𝟗',
    '𝐎ʏᴇ 𝐑ᴀɴᴅɪ 𝐤𝐞 𝐁ᴀᴄʜᴇ 𝐒ɪᴅᴇ 𝐌ᴇ 𝐁ᴀɪ𝐭𝐡 𝐂𝐡ᴜ𝐩-𝐂𝐡𝐚𝐩',
    '𝐃𝐨 𝐘𝐨𝐮 𝐓ʜɪɴ𝐊 𝐘𝐨ᴜ 𝐂𝐚ɴ 𝐃ᴇꜰᴇᴀ𝐓 𝐌ᴇ ? ㅤㅤ ख़्वाब औक़ात अनुसार देख  चमार ~/🌙',
    '𝐓ᴇʀɪ 𝐌𝐚̄ 𝐤𝐨 𝐖ᴀ̄𝐬𝐡ʀᴏᴏᴍ 𝐦𝐞 𝐂𝐡𝐨𝐝ᴜ̄ 😻💃 𝐔𝐭𝐡𝐚𝐤 𝐁𝐡ᴀɪ𝐭𝐡ᴀᴋ 𝐋ᴀɢ𝐚 𝐑𝐚𝐧ᴅɪ 𝐤𝐞 𝐏𝐢𝐥𝐥ᴇ 🔥🔥',
    '𝐇ᴀᴛᴇʀ 𝐃ᴇ𝐡𝐚𝐭ɪ 𝐒ᴛᴀᴛ𝐞 𝐖ᴇᴛʜᴇʀ 𝐓ʜᴇ 𝐒ᴛᴀᴛᴇᴍᴇɴᴛs 𝐀ʀᴇ 𝐓ʀᴜ𝐞 𝙾𝚁 𝐅𝐚ʟ𝐬𝐞:-',
    '𝐓ᴇʀɪ 𝐑𝐧𝐝ʏ 𝐌𝐚̄ 𝐤𝐨 𝐅ʟɪᴘᴄᴀʀᴅ 𝐩ᴇ 𝐃ᴀʟ 𝐃𝐮𝐧ɢᴀ 𝐇𝐚ʀ 𝟐 𝐌ɪɴ 𝐦𝐞 𝐁𝐨𝐨𝐤 𝐇𝐨ᴋᴇ 𝐂𝐡𝐮𝐝𝐞ɢ𝐢',
    '𝐁ᴀᴅᴇ 𝐃ᴜᴋ𝐡 𝐤𝐞 sᴀᴀ𝐭𝐡 𝐇𝐚̄𝐬ɴ𝐚 𝐏ᴀᴅʜ 𝐑𝐚𝐡𝐚 𝐇𝐚𝐢 𝐓ᴜ 𝐓ᴇʀɪ 𝐌𝐚̄ 𝐑ᴀɴᴅɪ',
    '𝐂𝐇𝐔𝐃𝐀𝐈 𝐤𝐡𝐚 𝐆𝐂 𝐋𝐄𝐅𝐓 𝐋𝐄 𝐋ᴀɴɢᴅɪ 𝐌𝐚̄ 𝐤𝐞 𝐁ᴀᴄʜᴇ',
    '𝐓ᴇʀʏ 𝐋𝐚ɴɢᴅɪ 𝐌𝐚̄ 𝐤𝐞 𝐁𝐚ᴀʟ 𝐍ᴏᴄʜ 𝐊ʀ 𝐔𝐬𝐤𝐢 𝐆ᴀʀᴅᴀɴ 𝐊ᴀᴀᴛ 𝐃ᴜɴɢᴀ 𝐑ɴᴅɪᴋᴇ',
    '𝐒𝐡𝐢𝐬𝐡𝐢 𝐁ʜᴀʀɪ 𝐆ᴜʟᴀ𝐚𝐛 𝐤𝐢 ~ 𝐓𝐨𝐨𝐭ɴᴇ 𝐍𝐚ʜɪ 𝐃ᴜɴɢᴀ 𝐓ᴇʀɪ 𝐌𝐚̄ 𝐀ɪsᴇ 𝐂𝐡𝐨𝐝ᴜɢ𝐚 𝐌ᴜᴛ𝐭𝐚𝐧ᴇ 𝐍𝐚ʜɪ 𝐃ᴜɴɢᴀ',
    '𝐂𝐡𝐚𝐥 𝐊𝐮𝐭𝐭ɪ𝐲𝐚 𝐤𝐢 𝐀ᴜʟᴀᴅ 𝐏ᴀ𝐯 👉🦵 𝐏𝐚𝐤𝐚𝐝 🔥 𝐓ᴇʀɪ 𝐌𝐚̄ 𝐂𝐡𝐮𝐝𝐤𝐞 𝐁𝐡𝐚𝐚𝐠 𝐑𝐚𝐡ɪ -----> 🏃🏻‍♀️',
    '𝐎ʏᴇ 𝐁𝐡𝐚𝐢 𝐔𝐭ᴀᴡᴀʟᴀ 𝐍𝐚 𝐇𝐨 𝐓ᴇʀɪ 𝐌𝐚̄ 𝐤𝐚 𝐁𝐡𝐨𝐬𝐝𝐚 𝐅ᴀᴅ𝐡 𝐃𝐮ɴɢᱟ !',
    '𝘾𝙑𝙍 𝙆𝙍 𝙈𝘼𝙅𝘽𝙐𝙍𝙄𝙔𝘼 𝙉𝘼 𝙎𝙐𝙉𝘼',
    '𝐘ᴇ 𝐒ʟɪᴅᴇ 𝐊ᴀʀᴋᴇ 𝐓ᴜ 𝐀ᴘɴɪ 𝐑𝐧𝐝ʏ 𝐌𝐚̄ 𝐍ᴀʜɪ̄ 𝐁ᴀᴄʜᴀ 𝐏ᴀᴀɢᴀ ~',
    '☘️ 𝐂𝐡ᴏᴅᴀ𝐭 𝐂𝐡ᴏᴅᴀ𝐭 sᴜʙʜᴀ 𝐇𝐨 𝐆𝐚𝐢,,, 𝐋ᴀɴᴅ 𝐩ᴇ 𝐏ᴀᴅ 𝐆𝐚ʏᴇ 𝐂ʜʜᴀ𝐥ᴇ 🕳️ 𝐓ᴇʀɪ 𝐌𝐚̄ 𝐤𝐢 𝐂𝐡ᴜ𝐭 𝐅ᴀᴛᴋᴀʀ 𝐆ᴜꜰᴀ 𝐇𝐨̄ 𝐆𝐚𝐢',
    '𝐇ᴜᴍ 𝐑𝐚𝐣 𝐍ᴀʀ𝐚ʏ𝐚𝐧 𝐓𝐫ɪᴘᴀᴛ𝐡𝐢 sʜᴇʀ 𝐏ᴀɴᴅɪ𝐭 𝐇ᴜ 𝐀ɢᴀʀ 𝐓ᴜᴍʜᴀʀɪ 𝐁ʜᴇɴ 𝐤𝐨 𝐂𝐨𝐝 𝐁ʜɪ 𝐃ᴜ̄𝐧ɢᱟ 𝐓𝐨 𝐖𝐚𝐡 𝐏𝐚𝐯ɪ𝐭𝐫 𝐌𝐚ɴɪ 𝐉𝐚𝐢𝐠𝐢',
    '𝐍𝐚 𝐆ᴏʀ𝐞 🧏🏻 𝐍𝐚 𝐊𝐚𝐥ᴇ 🏿‍♂️ 𝐊ᴜᴛɪʏ𝐚 𝐤𝐞 𝐋ᴀʀᴋᴇ 𝐓ᴇʀɪ 𝐌𝐚̄ 𝐤𝐚 𝐁𝐡𝐨𝐬𝐝𝐚 𝐌ᴀʀᴇɴɢᴇ 𝐇ɪɴᴅᴜsᴛ𝐚𝐧 🇮🇳 𝐕𝐚𝐥𝙚',
    '𝐓ᴇʀɪ 𝐌ᴀ̄ 𝐤𝐨 𝐌𝐨𝐡𝐚ɴ 𝐁𝐡𝐚𝐢 𝐊ᴀʙᴀ̄𝐝ɪ 𝐖𝐚𝐥𝐚 𝐂𝐡𝐨𝐮𝐝𝐞!',
    '𝕆ʏɪɪ 𝔹ʜᴏsᴅɪᴀᴀʟᴇ 𝐑ᴀɴᴅɪᴋᴇ 𝐂ʜᴀʟᴅ 𝐓ᴍᴋᴄ 𝐂𝐡𝐨𝐝𝐤ᴀʀ 𝐏ᴜʀ𝐚 𝐋ᴏɴᴅᴏ𝐧 𝐓𝐡ᴜᴍᴋᴀ 𝐃ᴜ',
    '𝐂𝐏 𝐊𝐀𝐑 𝐆𝐀𝐑𝐈𝐁 𝐁𝐇𝐀𝐀𝐆 𝐌𝐀𝐓 𝐂𝐇𝐎𝐓𝐄𝐘',
    '\\ 𝐁𝐡ᴀɢ𝐰𝐚𝐧 𝐁ʜɪ 𝐌𝐚𝐢𝐧 𝐇ᴜ᷈ 𝐈ɴsᴀᴀɴ 𝐁ʜɪ 𝐌𝐚𝐢𝐧 𝐓ᴇʀɪ 𝐌𝐚̄ 𝐑ᴀɴᴅɪ 𝐇𝐚𝐢 𝐔𝐬ᴋ𝐚 𝐆ʀᴀʜᴀᴋ 𝐁ʜɪ 𝐌𝐚𝐢𝐧',
    '𝐓ᴜ 𝐆ᴜʟᴀᴀᴍ 𝐇𝐚𝐢 𝐀ᴜᴋᴀᴀᴛ 𝐀ɴᴜ𝐬𝐚ʀ 𝐑ᴇᴘʟʏ 𝐃ᴜɴɢ𝐀!! 🥀',
    '"𝐓ᴜ 𝐏𝐨𝐨𝐫ɪ 𝐓ᴀʀᴀʜ s𝐞 𝐒𝐡ᴜᴅʜ 𝐑𝐚ɴᴅɪ s𝐞 𝐁ᴀɴᴇ 𝐇𝐨"... 🙏🏻✨ 𝐈 𝐃𝐨𝐧\'𝐭 𝐓ᴇll 𝐋𝐢𝐞𝐬 💔',
    '𝐓ᴇʀɪ 𝐌𝐚̄ 𝐤𝐞 𝐁𝐨𝐬𝐝ᴇ 𝐌𝐞 𝐌ᴏᴅɪ 𝐤𝐚 𝐋#𝐧',
    '𝘛𝘳𝘺 𝐁𝐡𝐞𝐧 𝐤𝐞 𝐁𝐨𝐬𝐝ᴇ 𝐏ʀ 𝐀𝐢ᴛ𝐧ᴇ 𝐁ᴀʟʟᴇ 𝐌ᴀʀᴜɢᴀ 𝐈ɴᴅɪᴀ 𝐈ᴘʟ 𝐉ᴇᴇ𝐭 𝐉ʏ𝐞𝐠𝐢 🫂',
    '𝐂𝐇𝐔𝐃𝐀𝐈 𝐒𝐓𝐀𝐑𝐓𝐈𝐍𝐆 𝐒𝐎𝐎𝐍... ■■■■■ 𝟏𝟎𝟎% 💯 𝐓𝐄𝐑𝐈 𝐌𝐀𝐀 𝐒𝐔𝐂𝐂𝐄𝐒𝐅𝐔𝐋𝐋𝐘 𝐂𝐇𝐎𝐃𝐄𝐆𝐈 𝐀𝐁',
    '𝟏 𝐒𝐚𝐚𝐥 𝟏𝟐 𝐌𝐡𝐢𝐧ᴇ 𝟑𝟔𝟓 𝐃𝐢𝐧 𝟖𝟕𝟔𝟎 𝐆𝐡ᴀɴ𝐭𝐚 𝟓𝟐५𝟔𝟎𝟎 𝐌ɪɴᴜᴛ 𝐒𝐢ʀꜰ 𝐓ᴇʀɪ 𝐌𝐚̄ 𝐂𝐡𝐨𝐝ᴜ𝐠𝐚',
    '𝐓ᴇʀɪɪ 𝐌𝐚̄ 𝐂𝐨ᴅᴜɴɢᴀ 𝐑ᴇ𝐬𝐩ᴇᴄ𝐭ꜰᴜʟʟʏ 🤟🏻😈 𝐓ᴇʀ𝐚 𝐂ʜ𝐡𝐨𝐭𝐚 𝐁ʜᴀ𝐢 𝐀𝐚ʏᴇ𝐠ᴀ 𝐒𝐮𝐜𝐜𝐞𝐬𝐬ꜰᴜ𝐥𝐥𝐲',
    '🔥 𝐀ɢᴀʀ 𝐑ɪɢʜ𝐭 𝐌𝐞 𝐊𝐡ᴀᴍ𝐛𝐚 𝐊𝐡𝐚𝐝𝐚 𝐇𝐨 𝐀ᴜʀ 𝐋ᴇꜰ𝐭 𝐌𝐞 𝐌ᴇʀ𝐚 𝐋ᴜɴᴅ 𝐊𝐡𝐚𝐝𝐚 𝐇𝐨 𝐓𝐨 𝐓ᴇʀɪ 𝐌𝐚̄ 𝐊ʏ𝐚 𝐋ᴇɴ𝐚 𝐏ᴀ𝐬𝐚𝐧𝐝 𝐊ᴀʀ𝐞𝐠𝐢?',
    '𝐴𝑏 𝕋𝕖𝕣𝕚 𝐌𝐚̄ 𝐂𝐡𝐨𝐝 Ⓚ︎Ⓡ︎ 𝐇𝐢 𝐌𝐞ʀ𝐚 𝐂ᴏᴍᴇʙ𝐚ᴄ𝐤 𝐇𝐨ɢ𝐚 😎',
    '𝐓ᴇʀɪ 𝐌𝐚̄ 𝐤𝐨 𝐘𝐚𝐚𝐝 𝐃ɪʟᴀᴅᴜ𝐧ɢᴀ 𝐊𝐢 𝐖𝐨 𝐄𝐤 𝐂𝐡𝐮𝐝𝐢 𝐇ᴜɪ 𝐑𝐧𝐝ʏ 𝐇𝐚𝐢 😝',
    '𝐁ᴀs 𝐋𝐚s𝐭 𝐁𝐚𝐫 𝐁𝐨𝐥ʀ𝐚 𝐇𝐮̄ 𝐁𝐡𝐚𝐚𝐠 𝐉𝐚̄ 𝐍ᴀʜɪ̄ 𝐓𝐨 𝐓ᴇʀɪ 𝐌ᴜᴍᴍʏ 𝐤𝐚 𝐑ᴇᴘ 𝐊ᴀʀᴅᴜɴɢᱟ 𝐑𝐚𝐧𝐝ɪ 𝐤𝐞 😎🔥',
    '𝐓𝐄𝐑𝐈 𝐁𝐇𝐄𝐍 𝐊𝐈 𝐂𝐇𝐔𝐓𝐓 𝐌𝐄 𝐀𝐀𝐆 𝐋𝐆𝐀𝐃𝐔 """???',
    '𝐂𝐡𝐚ᴍᴀʀ 𝐁ɪɴᴀ 𝐏ᴜᴄ𝐡ᴇ 𝐑ᴇᴘʟʏ 𝐌ᴀᴛ 𝐊ɪʏᴀ 𝐊ᴀʀ 𝐃ᴀʟɪᴛ',
    '𝐓ᴇʀʏ 𝐌𝐚̄ 𝐤𝐢 𝐂𝐡𝐮𝐭 𝐌𝐞 𝐃ɪɴ𝐨𝐬𝐚ᴜʀ 🤢',
    '𝐂ʏᴜ 𝐑ᴇ 𝐊ᴜᴛᴛɪ 𝐊𝐞 𝐱𝐊𝐚𝐧𝐞 𝐁𝐚𝐚𝐩 𝐒𝐞 𝐁𝐇ɪᴅɴᴇ 𝐀ɢᴀ𝐲𝐚 ♡︎! 🙄🤬',
    '𝐓ᴇʀɪ 𝐌𝐚𝐚 𝐂ᴏᴅ 𝐃ᴇɴɢᴇ 𝐑ᴇ 𝐊𝐚𝐧𝐞 𝐀𝐛𝐛𝐮 ♡︎! 🤍💯',
    '𝐊𝐚𝐧𝐞 𝐒𝐞 𝐁𝐇ɪᴅɴᴀ 𝐘ᴀɴɪ 𝐓𝐞𝐫ɪ 𝐌𝐚𝐚 𝐂ᴜᴅᴋʀ 𝐋ᴜᴘ𝐭 𝐇𝐨𝐭𝐚 ♡︎! 💯🗣️',
    '𝐀𝐣 𝐓𝐞ʀɪ 𝐌𝐚𝐚 𝐊𝐚𝐧𝐞 𝐊𝐞 𝐃𝐚𝐫𝐛𝐚𝐫 𝐌𝐞 𝐍𝐚𝐧ɢɪ 𝐊ɪ ??𝐚𝐲𝐞𝐠ɪ 𝐌ᴅᴄ ♡︎! 🤍',
    '𝐓ᴇʀɪ 𝐌𝐚𝐚 𝐊𝐚ʟᴡɪ 𝐑ɴᴅʏ ♡︎! 🕳️👩🏿‍🦲',
    '𝐓ᴇʀɪ 𝐌𝐚𝐤𝐢 𝐁ᴜʀ ??𝐞 𝐉𝐨𝐨𝐭𝐚 𝐌𝐚ʀᴅᴜɴɢ𝐚 ♡︎! 👻💢',
    '𝐁𝐚𝐚𝐩 𝐁ɴᴀ 𝐊ᴜᴛᴛᴇ 𝐱𝐊𝐚𝐧𝐞 𝐊𝐨 ♡︎! 😎🔥',
    '𝐓ᴇʀɪ 𝐌𝐚𝐚 𝐍ᴜɴᴜ𝐁ᴀ𝐳 𝐎ʏ ♡︎! 🙄😜',
    '𝐓ᴇʀɪ 𝐁ᴜ𝐚 𝐊ɪ 𝐁𝐨𝐬𝐝ʏ 𝐊𝐚ᴛʟᴜ ♡︎! 😍🫦',
    '𝐎𝐲 𝐓ᴇʀɪ 𝐌𝐚𝐚 𝐒ᴜ𝐬𝐮 𝐏𝐨𝐭𝐭𝐲 𝐊𝐇𝐚𝐭𝑖 𝐇𝐞 ♡︎! 🤮😉',
    '𝐓ᴇʀɪ 𝐌𝐚𝐤𝐢 𝐂ᴜ𝐭 𝐏ʀ 𝐉𝐨𝐨𝐭𝐚 𝐌𝐚ʀᴅᴜɴɢ𝐚 𝐑ɴᴅʏ𝐤𝐞 𝐙ʏᴅᴀ 𝐔ᴅᴇɢᱟ ♡︎! 🤷🏻🖤',
    '𝐑ᴇᴘʟʏ 𝐊ᴀʀ 𝐂ᴏᴛᴇʏ 𝐃ᴀʀ 𝐌𝐚𝐭 ♡︎! 🤣💣',
    '𝐓ᴇʀɪ 𝐌𝐚𝐚 𝐒𝐚𝐭ʀɴᴀɢɪ 𝐑ɴᴅʏ 𝐎ʏ ♡︎! ❤️💙💜💛💚🤍🖤',
    '𝐇ɴ 𝐇𝐧 𝐊ᴀᴍ𝐳𝐨ʀ 𝐂ᴏᴛᴇʏ 𝐀𝐨 𝐊𝐚𝐛ɪ 𝐊𝐚𝐧𝐞 𝐊ɪ 𝐃ᴜɴɪʏ𝐚 𝐌𝐞 𝐌𝐚𝐚 𝐂ᴏᴅᴇɪɴ 𝐏𝐇ɪʀ 𝐓ᴜᴍᴀʀɪ ♡︎! 🎃🎖️',
    '𝐋ᴜɴ 𝐂𝐇𝐨𝐨𝐬 𝐁ᴅᴀ 𝐇𝐨 𝐍ᴏʀᴍɪᴇ 𝐓𝐚𝐭𝐭ᴇ ♡︎! 🍌🦧',
    '𝐓ᴜɴᴇ 𝐓𝐨 𝐂ᴜ𝑑ᴋʀ 𝐊𝐚𝑛𝚎 𝐤𝐨 أبو 𝐇𝑖 𝐁𝑛ᴀ 𝐋𝑖𝑎 𝐑𝑒ʏ ♡︎! 😂🔥',
    '—͟͞͞★𝐏ᴀɴɪ 𝐈ɴ 𝐆ᴀᴍʟᴀ 𝐀ɴᴅ 𝐓ᴍᴋᴄ 𝐌ᴇ 𝐇ᴀᴍʟᴀ 𝐁ᴏᴛʜ 𝐀ʀᴇ 𝐍ᴇᴄᴇssᴀʀʏ ꦿ 🦋᭄',
    '—͟͞͞★𝐓ᴍᴋᴄ 𝐏ᴇ 𝐂ʜᴀᴘᴘᴀʟ 𝐌ᴀʀᴜɴɢᴀ 𝐙ʏᴅᴀ 𝐔ᴅᴇɢᴀ ?? ꦿ 🦋᭄',
    '—͟͞͞★𝐋ᴀʟᴀʟᴀʟᴀʟᴀʟᴀʟᴀ 𝐓ᴍᴋᴄ 𝐌ᴇ 𝐁ʜᴀʟᴀ ꦿ 🦋᭄',
    '—͟͞͞★𝐓ᴇʀɪ 𝐌ᴀ 𝐊𝐢 𝐂ʜᴜᴛ 𝐌ᴇ 𝐌ᴜʜ 𝐃ᴀʟᴋᴇ 𝐂ʜɪʟʟᴀ 𝐃ᴜɴɢᴀ 𝐑ɴᴅʏ𝐤𝐞 ꦿ 🦋᭄',
    '—͟͞͞★𝐓ᴇʀɪ 𝐌ᴀᴀ 𝐆ᴜʟᴀᴀᴍ 𝐇ᴀɪ 𝐌ᴇʀɪ 𝐓ᴇʀɪ 𝐓ᴀʀᴀʜ 𝐙ᴀʙ 𝐌ᴀɴ 𝐊ʀᴇɢᴀ 𝐓ᴀʙ 𝐂ᴏᴅᴜɴɢᴀ ꦿ 🦋᭄',
    '—͟͞͞★𝐌ᴜᴊʜsᴇ 𝐂ᴜᴅɴᴀ 𝐘ᴀɴɪ 𝐓ᴇʀɪ 𝐌ᴀᴀ 𝐂ᴜᴅᴋᴇ 𝐋ᴜᴘᴛ 𝐇ᴏɴᴀ ꦿ 🦋᭄',
    '𝐒ᴀʏ 𝐂ᴀsɪᴇ 𝐃ᴀᴅᴅʏ 😂🔱',
'𝐂ᴀsɪᴇ 𝐊ᴏ 𝐁ᴀᴀᴘ 𝐁ɴᴀ 💀 𝐅ᴀʏᴇᴅᴇ 𝐌ᴇ 𝐑ᴀʜᴇɢᴀ',
'𝐂ʜᴜᴘ 𝐑ᴜɴᴅʏᴋᴇ 𝐁ᴀᴄᴄʜᴇ 😂❌',
'𝐓ᴍᴋᴄ 𝐌ᴇ 𝐌ᴇʀᴀ 👞 𝐉ᴜᴛᴀ',
'𝐅ʏᴛ 𝐒ɪᴋʜᴀᴜ 𝐍ᴇᴡ 𝐆ᴇɴ ? 😂',
'𝐓ᴇʀɪ 𝐌ᴋʙ ? 😶‍🌫️',
'𝐂ʜʟʟ 𝐑ᴜɴᴅʏᴋᴇ 𝐒ɪᴅᴇ 𝐇ᴛᴛ 𝐋ᴜғғʏ 𝐃ᴀᴅᴅʏ 𝐀ᴀɢʏᴇ 💀✅',
'𝐎ᴏᴘs 𝐓ᴍᴋᴄ 😂',
'𝐀ᴡʟᴇᴇ 𝐀ᴡʟᴇᴇ 𝐓ᴍᴋᴄ 😂',
'𝐊ɪʟᴀss 𝐊ʏᴜ 𝐑ᴀʜᴀ 𝐇ᴇ 𝐘ᴇ 𝐓ᴏ 𝐒ʜᴜʀᴜᴡᴀᴛ 𝐇ᴇ 𝐓ᴇʀʏ 𝐂ᴜᴅᴀɪ 𝐊ɪ 𝐊ɪᴅ 😂',
'𝐒ᴀɴs 𝐀ᴀʀɪ 𝐇 ? 𝐑ᴜɴᴅʏᴋᴇ 😂',
'𝐊ᴜᴛᴛᴀ 𝐁ɴɴ 𝐌ᴇʀᴀ 𝐖ᴀғᴀᴅᴀʀ 𝐖ᴀʟᴀ 😂🔱',
'𝐂ᴀsɪᴇ 𝐏ᴀᴘᴀ 𝐁ᴏʟ 𝐂ʜᴏʀʜ 𝐃ᴜɴɢᴀ 👻✅',
'𝐓ᴇʀʏ 𝐌ᴀᴀ?',
'𝐀ᴡᴀᴀᴢ 𝐍ɪᴄʜᴇ 𝐂ʜᴀᴍᴀʀ 🐸',
'𝐆ʀᴇᴇʙ 𝐌ᴀᴀ 𝐊ᴇ 𝐆ʀᴇᴇʙ 𝐋ᴀᴅᴄᴇ 😂',
'𝐊ʏᴀ 𝐑ᴇ 𝐑ᴀɴᴅɪᴋᴇ 𝐂ᴏᴏʟ',
'𝐓ᴇʀɪ 𝐌ᴀᴀ 𝐌ᴀʀʀ 𝐆ᴀʏɪ 𝐘ᴀᴀʀ - 𝐉ᴀɪ 𝐂ᴀsɪᴇ ! 🌙',
'𝐀ᴄʜᴀ 𝐁ᴇᴛᴀ 😂🔥👊🏻 𝐊ᴏɪ 𝐍ᴀ 𝐌ᴇ 𝐓ᴏʜ 𝐓ᴜᴊʜᴇ 𝐂ʜᴏᴅᴜɢᴀ 😹💔🔥😆👊🏻💥',
'𝐂ʜᴜᴅᴋᴇ 𝐁ʜᴀɢᴀ 𝐊ᴀɪsᴇ 😂💥🤣🤘🏻',
'𝐍ᴇ 𝐓ᴏʜ 𝐂ᴀsɪᴇ 𝐊ᴀ 𝐋ᴜɴ 𝐌ᴜʜ 𝐌ᴇ 𝐋ᴇʟɪᴀ 😂🙏🏻😂🙏🏻',
'𝐓ʀʏ 𝐌ᴀᴀ सूर्य☀ 𝐍ɪᴋᴀʟᴛᴇ 𝐇ɪ 𝐏ᴇʟ 𝐃ᴜ 😹🔥💔',
'𝐌ᴋʟ 𝐋ᴜɴ 𝐓ᴇ 𝐕ᴀᴊ 😂✊🏻💦',
'𝐓ᴍᴋʙ 𝐏ᴇ 𝐋ᴜғғʏ 𝐊ᴀ 𝐇ᴀᴍʟᴀ 😂⚔🔥💥',
'𝐂ʜʟ 𝐇ᴀʀᴍᴢᴀᴅɪ 𝐊ᴇ लड़के 💛🤍🩵',
'𝐎ɪ 𝐓ᴇʀɪ 𝐌ᴀᴀ गुलाम ₰🖤',
'𝐂ʜʟ 𝐑ɴᴅʏᴄᴇ 𝐂ʜᴜᴅ 𝐊ᴇ 𝐃ɪᴋʜᴀ 😂💥🤣🔥',
'𝐊ɪ 𝐌ᴀᴀ 𝐌ᴀʀʀ 𝐆ᴀʏɪ 𝐍ᴀᴀᴄʜᴏ 💃🏻💃🏻🕺🏻🎶😂😆💞🔥 !',
'𝐓ᴇʀᴀ 𝐁ᴀᴀᴘ 𝐁ᴀss 𝐂ᴀsɪᴇ 𝐇ᴀɪ 😂🎀',
'𝐓ʀʏ 𝐌ᴀᴀ 𝐇ᴀɢᴛᴇ 𝐇ᴜᴇ 𝐏ᴀᴀᴅ 𝐌ᴀʀɪ -#😹🔥🥀',
'𝐓ᴇʀɪ 𝐌ᴜᴍᴍʏ 𝐂ʜᴏᴅ 𝐃ɪ 𝐂ᴀsɪᴇ 𝐍ᴇ 𝐁ᴡᴀʜᴀʜᴀʜᴀ ⚜',
'𝐊ʏᴀ 𝐑ᴇ 𝐑ᴀɴᴅɪᴋᴇ 𝐂ᴏᴏʟ 𝐁ᴀɴᴇɢᴀ 𝐓ᴜ 𝐂ʜᴀʟ 𝐀ʙ 𝐂ʜᴜᴅ 𝐀ᴘɴᴇ 𝐁ᴀᴀᴘ 𝐂ᴀsɪᴇ 𝐒ᴇ - 🦢💘',
    '—͟͞͞★𝐀ᴀᴊ 𝐓ᴜ 𝐂ᴀsɪᴇ sᴇ 𝐂ᴜᴅʀᴀ 𝐇ᴀɪ 𝐘ᴇ sʜʀᴀᴘ 𝐀ᴜʀ 𝐕ᴀʀᴅᴀᴀɴ 𝐃ᴏɴᴏ 𝐇ᴀɪ 𝐓ᴇʀᴇ 𝐋ɪʏᴇ ꦿ 🦋᭄'
];
    
const aiSessions = new Map(); // bot reply message id -> chat history (swipe-reply continues the chat)
const AI_SESSION_LIMIT = 200;
const TTS_LANGS = ['en','hi','ur','bn','ta','te','mr','gu','pa','ar','es','fr','de','ja','ko','ru'];
const TMP_DIR = `${DATA_DIR}/tmp`;
if (!fs.existsSync(TMP_DIR)) fs.mkdirSync(TMP_DIR, { recursive: true });

async function runAskChat(sock, from, msg, history) {
    const trimmed = history.length > 10 ? history.slice(-10) : history;
    try {
        const res = await fetch(ASK_API_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${ASK_API_KEY}` },
            body: JSON.stringify({
                model: ASK_MODEL,
                messages: [{ role: 'system', content: ASK_SYSTEM_PROMPT }, ...trimmed],
                temperature: 0.6,
                max_tokens: 700
            }),
            signal: AbortSignal.timeout(30000)
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
            const code = data?.error?.code;
            const hint = res.status === 401 ? 'invalid api key' : res.status === 429 ? 'rate limit hit, try again in a bit' : code === 'model_not_found' ? 'model no longer exists' : `api error ${res.status}`;
            throw Object.assign(new Error(hint), { hint });
        }
        const reply = data.choices?.[0]?.message?.content?.trim() || 'Kuch jawab nahi mila, phir se pucho.';
        const sent = await sock.sendMessage(from, { text: card('☁️', 'ASK', [reply]) }, { quoted: msg });
        if (sent?.key?.id) {
            if (aiSessions.size >= AI_SESSION_LIMIT) aiSessions.delete(aiSessions.keys().next().value);
            aiSessions.set(sent.key.id, { from, history: [...history, { role: 'assistant', content: reply }] });
        }
    } catch (e) {
        console.error('[ASK] failed:', e.message);
        await sock.sendMessage(from, { text: card('☁️', 'ASK', [er(`api error: ${e.hint || 'cannot connect'}`)]) }, { quoted: msg });
    }
}

// ===== GROUP TOOLS (antilink / warnings / view-once / pic) =====
const GROUP_SETTINGS_FILE = `${DATA_DIR}/group_settings.json`;
const WARNINGS_FILE = `${DATA_DIR}/warnings.json`;
const loadJsonSafe = (f) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return {}; } };
let groupSettings = loadJsonSafe(GROUP_SETTINGS_FILE);
let warnings = loadJsonSafe(WARNINGS_FILE);
const saveGroupSettings = () => fs.writeFileSync(GROUP_SETTINGS_FILE, JSON.stringify(groupSettings, null, 2));
const saveWarnings = () => fs.writeFileSync(WARNINGS_FILE, JSON.stringify(warnings, null, 2));
const LINK_REGEX = /(chat\.whatsapp\.com|https?:\/\/[^\s]+\.[a-z]{2,})/i;
const numOf = (jid) => String(jid || '').split('@')[0].split(':')[0];
const DC_EMOJIS = ['×❤️×', '×🧡×', '×💛×', '×💚×', '×🩵×', '×💙×', '×💜×', '×🤎×', '×🖤×', '×🩶×', '×🤍×', '×🩷×'];


// ===== WELCOME SYSTEM (per-group on/off + custom text, saved in group_settings.json) =====
const DEFAULT_WELCOME_TEXT = [
'╭─❰ 🎀 𝐂ᴜᴛᴇ 𝐖ᴇʟᴄᴏᴍᴇ ❱────────╮',
'│',
'│  🧸 𝐘ᴀʏʏ! 𝐍ᴇᴡ 𝐌ᴇᴍʙᴇʀ 𝐀ᴀʏᴀ!',
'│',
'│  🌷 𝐀ʀʀᴇ 𝐖ᴀʜ, 𝐊ᴀᴜɴ 𝐀ᴀʏᴀ',
'│     𝐇ᴀɪ 𝐈ᴛɴᴀ 𝐏ʏᴀʀᴀ? 🥹',
'│',
'│  💗 𝐇ᴇʏ @user',
'│     𝐖ᴇʟᴄᴏᴍᴇ 𝐓ᴏ 𝐎ᴜʀ 𝐂ᴜᴛᴇ 𝐆ᴄ!',
'│',
'│  🦋 𝐘ᴀʜᴀɴ 𝐇ᴀsᴏ, 𝐇ᴀsᴀᴏ',
'│     𝐃ᴏsᴛɪ 𝐊ᴀʀᴏ 𝐀ᴜʀ 𝐌ᴀsᴛɪ 𝐊ᴀʀᴏ!',
'│',
'│  🤖 𝐀sᴋ 𝐊ᴀʀᴋᴇ 𝐀𝐈 sᴇ',
'│     𝐀ᴘɴᴇ 𝐐ᴜᴇsᴛɪᴏɴs 𝐏ᴜᴄʜᴏ! 💭',
'│',
'│  🎀 𝐆ʀᴏᴜᴘ: @gcname',
'│',
'╰──────────────────────────────╯',
'',
'*𓆩🐉𓆪 乂 𝐂ᴀsɪᴇ 〆 𝐎ʙɪᴛᴏ 〆 𝐕𝟐𝟓*',
'✧ 𝐂ᴜᴛᴇ 𝐌ᴏᴅᴇ 𝐎ɴ ✧'
].join('\n');
const welcomeSeen = new Set(); // several bots can sit in one group, so send each welcome only once
const buildWelcomeText = (template, userJid, gcName) =>
    template.replace(/@user/gi, `@${numOf(userJid)}`).replace(/@gcname/gi, gcName);

// ===== TSPAM TEMPLATES ({TARGET} and {EMOJI} replaced at runtime) =====
// ~tspam [name] = mix: T1 emoji1, T2 emoji1, ... T7 emoji1, T1 emoji2 ...
// ~tspam 1-7 [name] = only that template, emoji 1, 2, 3 ... in order
const TSPAM_TEMPLATES = [
    {   // 1) KAALI CHUT
        emojis: ['🌀', '🌷', '🍥', '❄️', '⚜️', '🔮', '🌸', '💮', '🤍', '🩷'],
        base: `ᯓᡣ𐭩💗᪲᪲᪲࣪ {Target} #𝐓ᗴʀ𝐈 #𝐌ᴀ #𝐊 #𝐂ʜᴜ𝐓 #𝐏ᴀ𝐑 #𝐓ʜᴀᴘᴘᴀ𝐃 #𝐌ᴀʀᴜɴᘜ𝐀 #𝐑ɴᴅʏᴋᗴ 🪼  ︴༼{Emoji}༽﹏﹏﹏﹏﹏﹏﹏﹏﹏ᯓᡣ𐭩💗᪲᪲᪲࣪ {Target} #𝐓ᗴʀ𝐈 #𝐌ᴀ #𝐊 #𝐂ʜᴜ𝐓 #𝐏ᴀ𝐑 #𝐓ʜᴀᴘᴘᴀ𝐃 #𝐌ᴀʀᴜɴᘜ𝐀 #𝐑ɴᴅʏᴋᗴ 🪼  ︴༼{Emoji}༽﹏﹏﹏﹏﹏﹏﹏﹏﹏ᯓᡣ𐭩💗᪲᪲᪲࣪ {Target} #𝐓ᗴʀ𝐈 #𝐌ᴀ #𝐊 #𝐂ʜᴜ𝐓 #𝐏ᴀ𝐑 #𝐓ʜᴀᴘᴘᴀ𝐃 #𝐌ᴀʀᴜɴᘜ𝐀 #𝐑ɴᴅʏᴋᗴ 🪼  ︴༼{Emoji}༽﹏﹏﹏﹏﹏﹏﹏﹏﹏ᯓᡣ𐭩💗᪲᪲᪲࣪ {Target} #𝐓ᗴʀ𝐈 #𝐌ᴀ #𝐊 #𝐂ʜᴜ𝐓 #𝐏ᴀ𝐑 #𝐓ʜᴀᴘᴘᴀ𝐃 #𝐌ᴀʀᴜɴᘜ𝐀 #𝐑ɴᴅʏᴋᗴ 🪼  ︴༼{Emoji}༽﹏﹏﹏﹏﹏﹏﹏﹏﹏ᯓᡣ𐭩💗᪲᪲᪲࣪ {Target} #𝐓ᗴʀ𝐈 #𝐌ᴀ #𝐊 #𝐂ʜᴜ𝐓 #𝐏ᴀ𝐑 #𝐓ʜᴀᴘᴘᴀ𝐃 #𝐌ᴀʀᴜɴᘜ𝐀 #𝐑ɴᴅʏᴋᗴ 🪼  ︴༼{Emoji}༽﹏﹏﹏﹏﹏﹏﹏﹏﹏ᯓᡣ𐭩💗᪲᪲᪲࣪ {Target} #𝐓ᗴʀ𝐈 #𝐌ᴀ #𝐊 #𝐂ʜᴜ𝐓 #𝐏ᴀ𝐑 #𝐓ʜᴀᴘᴘᴀ𝐃 #𝐌ᴀʀᴜɴᘜ𝐀 #𝐑ɴᴅʏᴋᗴ 🪼  ︴༼{Emoji}༽﹏﹏﹏﹏﹏﹏﹏﹏﹏ᯓᡣ𐭩💗᪲᪲᪲࣪ {Target} #𝐓ᗴʀ𝐈 #𝐌ᴀ #𝐊 #𝐂ʜᴜ𝐓 #𝐏ᴀ𝐑 #𝐓ʜᴀᴘᴘᴀ𝐃 #𝐌ᴀʀᴜɴᘜ𝐀 #𝐑ɴᴅʏᴋᗴ 🪼  ︴༼{Emoji}༽﹏﹏﹏﹏﹏﹏﹏﹏﹏ᯓᡣ𐭩💗᪲᪲᪲࣪ {Target} #𝐓ᗴʀ𝐈 #𝐌ᴀ #𝐊 #𝐂ʜᴜ𝐓 #𝐏ᴀ𝐑 #𝐓ʜᴀᴘᴘᴀ𝐃 #𝐌ᴀʀᴜɴᘜ𝐀 #𝐑ɴᴅʏᴋᗴ 🪼  ︴༼{Emoji}༽﹏﹏﹏﹏﹏﹏﹏﹏﹏ᯓᡣ𐭩💗᪲᪲᪲࣪ {Target} #𝐓ᗴʀ𝐈 #𝐌ᴀ #𝐊 #𝐂ʜᴜ𝐓 #𝐏ᴀ𝐑 #𝐓ʜᴀᴘᴘᴀ𝐃 #𝐌ᴀʀᴜɴᘜ𝐀 #𝐑ɴᴅʏᴋᗴ 🪼  ︴༼{Emoji}༽﹏﹏﹏﹏﹏﹏﹏﹏﹏ᯓᡣ𐭩💗᪲᪲᪲࣪ {Target} #𝐓ᗴʀ𝐈 #𝐌ᴀ #𝐊 #𝐂ʜᴜ𝐓 #𝐏ᴀ𝐑 #𝐓ʜᴀᴘᴘᴀ𝐃 #𝐌ᴀʀᴜɴᘜ𝐀 #𝐑ɴᴅʏᴋᗴ 🪼  ︴༼{Emoji}༽﹏﹏﹏﹏﹏﹏﹏﹏﹏ᯓᡣ𐭩💗᪲᪲᪲࣪ {Target} #𝐓ᗴʀ𝐈 #𝐌ᴀ #𝐊 #𝐂ʜᴜ𝐓 #𝐏ᴀ𝐑 #𝐓ʜᴀᴘᴘᴀ𝐃 #𝐌ᴀʀᴜɴᘜ𝐀 #𝐑ɴᴅʏᴋᗴ 🪼  ︴༼{Emoji}༽﹏﹏﹏﹏﹏﹏﹏﹏﹏ᯓᡣ𐭩💗᪲᪲᪲࣪ {Target} #𝐓ᗴʀ𝐈 #𝐌ᴀ #𝐊 #𝐂ʜᴜ𝐓 #𝐏ᴀ𝐑 #𝐓ʜᴀᴘᴘᴀ𝐃 #𝐌ᴀʀᴜɴᘜ𝐀 #𝐑ɴᴅʏᴋᗴ 🪼  ︴༼{Emoji}༽﹏﹏﹏﹏﹏﹏﹏﹏﹏ᯓᡣ𐭩💗᪲᪲᪲࣪ {Target} #𝐓ᗴʀ𝐈 #𝐌ᴀ #𝐊 #𝐂ʜᴜ𝐓 #𝐏ᴀ𝐑 #𝐓ʜᴀᴘᴘᴀ𝐃 #𝐌ᴀʀᴜɴᘜ𝐀 #𝐑ɴᴅʏᴋᗴ 🪼  ︴༼{Emoji}༽﹏﹏﹏﹏﹏﹏﹏﹏﹏{TARGET}⇥ TᗴᖇI ᗰᗩ K ᑕᕼᑌT ᑭᗩᖇ Tᕼᗩᑭᑭᗩᗪ ᗰᗩᖇᑌᑎᘜᗩ ᖇᑎᗪYKᗴ 🥵🥵 ༆𖣔 ༼{EMOJI}༽﹏﹏﹏﹏﹏﹏﹏﹏﹏`
    },
    {   // 2) BURGER 
        emojis: ['🏵️','🪷','🌷','🌼','🌻','🌺','🥀'],
        base: `➥ 𝗔ᴀᴊ 𝐌ᴀɪ𝐍 𝐊ʜᴀᴋ𝐄 𝗕ᴜʀ𝐆ᴇ𝐑 🍔 {Target} 𝐊ɪ  𝐌ᴀᴀ 𝐂ʜ𝗢ᴅᴜ𝐍ɢ𝐀 𝐆ʜᴀ𝐑 𝐆ʜᴀ𝐑 {EMOJI}
➥ 𝗔ᴀᴊ 𝐌ᴀɪ𝐍 𝐊ʜᴀᴋ𝐄 𝗕ᴜʀ𝐆ᴇ𝐑 🍔 {Target} 𝐊ɪ  𝐌ᴀᴀ 𝐂ʜ𝗢ᴅᴜ𝐍ɢ𝐀 𝐆ʜᴀ𝐑 𝐆ʜᴀ𝐑 {EMOJI}
➥ 𝗔ᴀᴊ 𝐌ᴀɪ𝐍 𝐊ʜᴀᴋ𝐄 𝗕ᴜʀ𝐆ᴇ𝐑 🍔 {Target} 𝐊ɪ  𝐌ᴀᴀ 𝐂ʜ𝗢ᴅᴜ𝐍ɢ𝐀 𝐆ʜᴀ𝐑 𝐆ʜᴀ𝐑 {EMOJI}
➥ 𝗔ᴀᴊ 𝐌ᴀɪ𝐍 𝐊ʜᴀᴋ𝐄 𝗕ᴜʀ𝐆ᴇ𝐑 🍔 {Target} 𝐊ɪ  𝐌ᴀᴀ 𝐂ʜ𝗢ᴅᴜ𝐍ɢ𝐀 𝐆ʜᴀ𝐑 𝐆ʜᴀ𝐑 {EMOJI}
➥ 𝗔ᴀᴊ 𝐌ᴀɪ𝐍 𝐊ʜᴀᴋ𝐄 𝗕ᴜʀ𝐆ᴇ𝐑 🍔 {Target} 𝐊ɪ  𝐌ᴀᴀ 𝐂ʜ𝗢ᴅᴜ𝐍ɢ𝐀 𝐆ʜᴀ𝐑 𝐆ʜᴀ𝐑 {EMOJI}
➥ 𝗔ᴀᴊ 𝐌ᴀɪ𝐍 𝐊ʜᴀᴋ𝐄 𝗕ᴜʀ𝐆ᴇ𝐑 🍔 {Target} 𝐊ɪ  𝐌ᴀᴀ 𝐂ʜ𝗢ᴅᴜ𝐍ɢ𝐀 𝐆ʜᴀ𝐑 𝐆ʜᴀ𝐑 {EMOJI}
➥ 𝗔ᴀᴊ 𝐌ᴀɪ𝐍 𝐊ʜᴀᴋ𝐄 𝗕ᴜʀ𝐆ᴇ𝐑 🍔 {Target} 𝐊ɪ  𝐌ᴀᴀ 𝐂ʜ𝗢ᴅᴜ𝐍ɢ𝐀 𝐆ʜᴀ𝐑 𝐆ʜᴀ𝐑 {EMOJI}
➥ 𝗔ᴀᴊ 𝐌ᴀɪ𝐍 𝐊ʜᴀᴋ𝐄 𝗕ᴜʀ𝐆ᴇ𝐑 🍔 {Target} 𝐊ɪ  𝐌ᴀᴀ 𝐂ʜ𝗢ᴅᴜ𝐍ɢ𝐀 𝐆ʜᴀ𝐑 𝐆ʜᴀ𝐑 {EMOJI}
➥ 𝗔ᴀᴊ 𝐌ᴀɪ𝐍 𝐊ʜᴀᴋ𝐄 𝗕ᴜʀ𝐆ᴇ𝐑 🍔 {Target} 𝐊ɪ  𝐌ᴀᴀ 𝐂ʜ𝗢ᴅᴜ𝐍ɢ𝐀 𝐆ʜᴀ𝐑 𝐆ʜᴀ𝐑 {EMOJI}
➥ 𝗔ᴀᴊ 𝐌ᴀɪ𝐍 𝐊ʜᴀᴋ𝐄 𝗕ᴜʀ𝐆ᴇ𝐑 🍔 {Target} 𝐊ɪ  𝐌ᴀᴀ 𝐂ʜ𝗢ᴅᴜ𝐍ɢ𝐀 𝐆ʜᴀ𝐑 𝐆ʜᴀ𝐑 {EMOJI}
➥ 𝗔ᴀᴊ 𝐌ᴀɪ𝐍 𝐊ʜᴀᴋ𝐄 𝗕ᴜʀ𝐆ᴇ𝐑 🍔 {Target} 𝐊ɪ  𝐌ᴀᴀ 𝐂ʜ𝗢ᴅᴜ𝐍ɢ𝐀 𝐆ʜᴀ𝐑 𝐆ʜᴀ𝐑 {EMOJI}
➥ 𝗔ᴀᴊ 𝐌ᴀɪ𝐍 𝐊ʜᴀᴋ𝐄 𝗕ᴜʀ𝐆ᴇ𝐑 🍔 {Target} 𝐊ɪ  𝐌ᴀᴀ 𝐂ʜ𝗢ᴅᴜ𝐍ɢ𝐀 𝐆ʜᴀ𝐑 𝐆ʜᴀ𝐑 {EMOJI}
➥ 𝗔ᴀᴊ 𝐌ᴀɪ𝐍 𝐊ʜᴀᴋ𝐄 𝗕ᴜʀ𝐆ᴇ𝐑 🍔 {Target} 𝐊ɪ  𝐌ᴀᴀ 𝐂ʜ𝗢ᴅᴜ𝐍ɢ𝐀 𝐆ʜᴀ𝐑 𝐆ʜᴀ𝐑 {EMOJI}
➥ 𝗔ᴀᴊ 𝐌ᴀɪ𝐍 𝐊ʜᴀᴋ𝐄 𝗕ᴜʀ𝐆ᴇ𝐑 🍔 {Target} 𝐊ɪ  𝐌ᴀᴀ 𝐂ʜ𝗢ᴅᴜ𝐍ɢ𝐀 𝐆ʜᴀ𝐑 𝐆ʜᴀ𝐑 {EMOJI}
➥ 𝗔ᴀᴊ 𝐌ᴀɪ𝐍 𝐊ʜᴀᴋ𝐄 𝗕ᴜʀ𝐆ᴇ𝐑 🍔 {Target} 𝐊ɪ  𝐌ᴀᴀ 𝐂ʜ𝗢ᴅᴜ𝐍ɢ𝐀 𝐆ʜᴀ𝐑 𝐆ʜᴀ𝐑 {EMOJI}
➥ 𝗔ᴀᴊ 𝐌ᴀɪ𝐍 𝐊ʜᴀᴋ𝐄 𝗕ᴜʀ𝐆ᴇ𝐑 🍔 {Target} 𝐊ɪ  𝐌ᴀᴀ 𝐂ʜ𝗢ᴅᴜ𝐍ɢ𝐀 𝐆ʜᴀ𝐑 𝐆ʜᴀ𝐑 {EMOJI}
➥ 𝗔ᴀᴊ 𝐌ᴀɪ𝐍 𝐊ʜᴀᴋ𝐄 𝗕ᴜʀ𝐆ᴇ𝐑 🍔 {Target} 𝐊ɪ  𝐌ᴀᴀ 𝐂ʜ𝗢ᴅᴜ𝐍ɢ𝐀 𝐆ʜᴀ𝐑 𝐆ʜᴀ𝐑 {EMOJI}
➥ 𝗔ᴀᴊ 𝐌ᴀɪ𝐍 𝐊ʜᴀᴋ𝐄 𝗕ᴜʀ𝐆ᴇ𝐑 🍔 {Target} 𝐊ɪ  𝐌ᴀᴀ 𝐂ʜ𝗢ᴅᴜ𝐍ɢ𝐀 𝐆ʜᴀ𝐑 𝐆ʜᴀ𝐑 {EMOJI}
➥ 𝗔ᴀᴊ 𝐌ᴀɪ𝐍 𝐊ʜᴀᴋ𝐄 𝗕ᴜʀ𝐆ᴇ𝐑 🍔 {Target} 𝐊ɪ  𝐌ᴀᴀ 𝐂ʜ𝗢ᴅᴜ𝐍ɢ𝐀 𝐆ʜᴀ𝐑 𝐆ʜᴀ𝐑 {EMOJI}
➥ 𝗔ᴀᴊ 𝐌ᴀɪ𝐍 𝐊ʜᴀᴋ𝐄 𝗕ᴜʀ𝐆ᴇ𝐑 🍔 {Target} 𝐊ɪ  𝐌ᴀᴀ 𝐂ʜ𝗢ᴅᴜ𝐍ɢ𝐀 𝐆ʜᴀ𝐑 𝐆ʜᴀ𝐑 {EMOJI}
➥ 𝗔ᴀᴊ 𝐌ᴀɪ𝐍 𝐊ʜᴀᴋ𝐄 𝗕ᴜʀ𝐆ᴇ𝐑 🍔 {Target} 𝐊ɪ  𝐌ᴀᴀ 𝐂ʜ𝗢ᴅᴜ𝐍ɢ𝐀 𝐆ʜᴀ𝐑 𝐆ʜᴀ𝐑 {EMOJI}`
    },
    {   // 3) Pink
        emojis: ['🤍','❤️','⚡','💕','🫪','🖤','🩷'],
        base: `{Target} #𝗪ᴇᴀ𝗞 #𝗧ᴀᴛᴛ𝗢#𝗧ᴜᴍᴀʀ𝗜 #𝗠ᴀ चोदने हेतु निवेदन #𝗣ᴀᴛʀ𝗔︴💞︴{Emoji}
{Target} #𝗪ᴇᴀ𝗞 #𝗧ᴀᴛᴛ𝗢#𝗧ᴜᴍᴀʀ𝗜 #𝗠ᴀ चोदने हेतु निवेदन #𝗣ᴀᴛʀ𝗔︴💞︴{Emoji}
{Target} #𝗪ᴇᴀ𝗞 #𝗧ᴀᴛᴛ𝗢#𝗧ᴜᴍᴀʀ𝗜 #𝗠ᴀ चोदने हेतु निवेदन #𝗣ᴀᴛʀ𝗔︴💞︴{Emoji}
{Target} #𝗪ᴇᴀ𝗞 #𝗧ᴀᴛᴛ𝗢#𝗧ᴜᴍᴀʀ𝗜 #𝗠ᴀ चोदने हेतु निवेदन #𝗣ᴀᴛʀ𝗔︴💞︴{Emoji}
{Target} #𝗪ᴇᴀ𝗞 #𝗧ᴀᴛᴛ𝗢#𝗧ᴜᴍᴀʀ𝗜 #𝗠ᴀ चोदने हेतु निवेदन #𝗣ᴀᴛʀ𝗔︴💞︴{Emoji}
{Target} #𝗪ᴇᴀ𝗞 #𝗧ᴀᴛᴛ𝗢#𝗧ᴜᴍᴀʀ𝗜 #𝗠ᴀ चोदने हेतु निवेदन #𝗣ᴀᴛʀ𝗔︴💞︴{Emoji}
{Target} #𝗪ᴇᴀ𝗞 #𝗧ᴀᴛᴛ𝗢#𝗧ᴜᴍᴀʀ𝗜 #𝗠ᴀ चोदने हेतु निवेदन #𝗣ᴀᴛʀ𝗔︴💞︴{Emoji}
{Target} #𝗪ᴇᴀ𝗞 #𝗧ᴀᴛᴛ𝗢#𝗧ᴜᴍᴀʀ𝗜 #𝗠ᴀ चोदने हेतु निवेदन #𝗣ᴀᴛʀ𝗔︴💞︴{Emoji}
{Target} #𝗪ᴇᴀ𝗞 #𝗧ᴀᴛᴛ𝗢#𝗧ᴜᴍᴀʀ𝗜 #𝗠ᴀ चोदने हेतु निवेदन #𝗣ᴀᴛʀ𝗔︴💞︴{Emoji}
{Target} #𝗪ᴇᴀ𝗞 #𝗧ᴀᴛᴛ𝗢#𝗧ᴜᴍᴀʀ𝗜 #𝗠ᴀ चोदने हेतु निवेदन #𝗣ᴀᴛʀ𝗔︴💞︴{Emoji}
{Target} #𝗪ᴇᴀ𝗞 #𝗧ᴀᴛᴛ𝗢#𝗧ᴜᴍᴀʀ𝗜 #𝗠ᴀ चोदने हेतु निवेदन #𝗣ᴀᴛʀ𝗔︴💞︴{Emoji}
{Target} #𝗪ᴇᴀ𝗞 #𝗧ᴀᴛᴛ𝗢#𝗧ᴜᴍᴀʀ𝗜 #𝗠ᴀ चोदने हेतु निवेदन #𝗣ᴀᴛʀ𝗔︴💞︴{Emoji}
{Target} #𝗪ᴇᴀ𝗞 #𝗧ᴀᴛᴛ𝗢#𝗧ᴜᴍᴀʀ𝗜 #𝗠ᴀ चोदने हेतु निवेदन #𝗣ᴀᴛʀ𝗔︴💞︴{Emoji}
{Target} #𝗪ᴇᴀ𝗞 #𝗧ᴀᴛᴛ𝗢#𝗧ᴜᴍᴀʀ𝗜 #𝗠ᴀ चोदने हेतु निवेदन #𝗣ᴀᴛʀ𝗔︴💞︴{Emoji}
{Target} #𝗪ᴇᴀ𝗞 #𝗧ᴀᴛᴛ𝗢#𝗧ᴜᴍᴀʀ𝗜 #𝗠ᴀ चोदने हेतु निवेदन #𝗣ᴀᴛʀ𝗔︴💞︴{Emoji}
{Target} #𝗪ᴇᴀ𝗞 #𝗧ᴀᴛᴛ𝗢#𝗧ᴜᴍᴀʀ𝗜 #𝗠ᴀ चोदने हेतु निवेदन #𝗣ᴀᴛʀ𝗔︴💞︴{Emoji}
{Target} #𝗪ᴇᴀ𝗞 #𝗧ᴀᴛᴛ𝗢#𝗧ᴜᴍᴀʀ𝗜 #𝗠ᴀ चोदने हेतु निवेदन #𝗣ᴀᴛʀ𝗔︴💞︴{Emoji}
{Target} #𝗪ᴇᴀ𝗞 #𝗧ᴀᴛᴛ𝗢#𝗧ᴜᴍᴀʀ𝗜 #𝗠ᴀ चोदने हेतु निवेदन #𝗣ᴀᴛʀ𝗔︴💞︴{Emoji}
{Target} #𝗪ᴇᴀ𝗞 #𝗧ᴀᴛᴛ𝗢#𝗧ᴜᴍᴀʀ𝗜 #𝗠ᴀ चोदने हेतु निवेदन #𝗣ᴀᴛʀ𝗔︴💞︴{Emoji}
{Target} #𝗪ᴇᴀ𝗞 #𝗧ᴀᴛᴛ𝗢#𝗧ᴜᴍᴀʀ𝗜 #𝗠ᴀ चोदने हेतु निवेदन #𝗣ᴀᴛʀ𝗔︴💞︴{Emoji}`
    },
    {   // 4) MATKE (roast)
        emojis: ['🌀', '🌷', '🍥', '❄️', '⚜️', '🔮', '🌸', '💮', '🤍', '🩷'],
        base: `ᯓᡣ𐭩💗᪲᪲᪲࣪ 𝐌αᴛᴋҽ 𝐌ҽ 𝐍ʜι 𝐓ʜα 𝐏αɳι  {Target}  𝐊ι 𝐌αα 𝐁αнαη 𝐑αη∂ιуσ 𝐊ι 𝐑αηι {Emoji}⚡︴🌙︴
ᯓᡣ𐭩💗᪲᪲᪲࣪ 𝐌αᴛᴋҽ 𝐌ҽ 𝐍ʜι 𝐓ʜα 𝐏αɳι  {Target}  𝐊ι 𝐌αα 𝐁αнαη 𝐑αη∂ιуσ 𝐊ι 𝐑αηι {Emoji}⚡︴🌙︴
ᯓᡣ𐭩💗᪲᪲᪲࣪ 𝐌αᴛᴋҽ 𝐌ҽ 𝐍ʜι 𝐓ʜα 𝐏αɳι  {Target}  𝐊ι 𝐌αα 𝐁αнαη 𝐑αη∂ιуσ 𝐊ι 𝐑αηι {Emoji}⚡︴🌙︴
ᯓᡣ𐭩💗᪲᪲᪲࣪ 𝐌αᴛᴋҽ 𝐌ҽ 𝐍ʜι 𝐓ʜα 𝐏αɳι  {Target}  𝐊ι 𝐌αα 𝐁αнαη 𝐑αη∂ιуσ 𝐊ι 𝐑αηι {Emoji}⚡︴🌙︴
ᯓᡣ𐭩💗᪲᪲᪲࣪ 𝐌αᴛᴋҽ 𝐌ҽ 𝐍ʜι 𝐓ʜα 𝐏αɳι  {Target}  𝐊ι 𝐌αα 𝐁αнαη 𝐑αη∂ιуσ 𝐊ι 𝐑αηι {Emoji}⚡︴🌙︴
ᯓᡣ𐭩💗᪲᪲᪲࣪ 𝐌αᴛᴋҽ 𝐌ҽ 𝐍ʜι 𝐓ʜα 𝐏αɳι  {Target}  𝐊ι 𝐌αα 𝐁αнαη 𝐑αη∂ιуσ 𝐊ι 𝐑αηι {Emoji}⚡︴🌙︴
ᯓᡣ𐭩💗᪲᪲᪲࣪ 𝐌αᴛᴋҽ 𝐌ҽ 𝐍ʜι 𝐓ʜα 𝐏αɳι  {Target}  𝐊ι 𝐌αα 𝐁αнαη 𝐑αη∂ιуσ 𝐊ι 𝐑αηι {Emoji}⚡︴🌙︴
ᯓᡣ𐭩💗᪲᪲᪲࣪ 𝐌αᴛᴋҽ 𝐌ҽ 𝐍ʜι 𝐓ʜα 𝐏αɳι  {Target}  𝐊ι 𝐌αα 𝐁αнαη 𝐑αη∂ιуσ 𝐊ι 𝐑αηι {Emoji}⚡︴🌙︴
ᯓᡣ𐭩💗᪲᪲᪲࣪ 𝐌αᴛᴋҽ 𝐌ҽ 𝐍ʜι 𝐓ʜα 𝐏αɳι  {Target}  𝐊ι 𝐌αα 𝐁αнαη 𝐑αη∂ιуσ 𝐊ι 𝐑αηι {Emoji}⚡︴🌙︴
ᯓᡣ𐭩💗᪲᪲᪲࣪ 𝐌αᴛᴋҽ 𝐌ҽ 𝐍ʜι 𝐓ʜα 𝐏αɳι  {Target}  𝐊ι 𝐌αα 𝐁αнαη 𝐑αη∂ιуσ 𝐊ι 𝐑αηι {Emoji}⚡︴🌙︴
ᯓᡣ𐭩💗᪲᪲᪲࣪ 𝐌αᴛᴋҽ 𝐌ҽ 𝐍ʜι 𝐓ʜα 𝐏αɳι  {Target}  𝐊ι 𝐌αα 𝐁αнαη 𝐑αη∂ιуσ 𝐊ι 𝐑αηι {Emoji}⚡︴🌙︴
ᯓᡣ𐭩💗᪲᪲᪲࣪ 𝐌αᴛᴋҽ 𝐌ҽ 𝐍ʜι 𝐓ʜα 𝐏αɳι  {Target}  𝐊ι 𝐌αα 𝐁αнαη 𝐑αη∂ιуσ 𝐊ι 𝐑αηι {Emoji}⚡︴🌙︴
ᯓᡣ𐭩💗᪲᪲᪲࣪ 𝐌αᴛᴋҽ 𝐌ҽ 𝐍ʜι 𝐓ʜα 𝐏αɳι  {Target}  𝐊ι 𝐌αα 𝐁αнαη 𝐑αη∂ιуσ 𝐊ι 𝐑αηι {Emoji}⚡︴🌙︴
ᯓᡣ𐭩💗᪲᪲᪲࣪ 𝐌αᴛᴋҽ 𝐌ҽ 𝐍ʜι 𝐓ʜα 𝐏αɳι  {Target}  𝐊ι 𝐌αα 𝐁αнαη 𝐑αη∂ιуσ 𝐊ι 𝐑αηι {Emoji}⚡︴🌙︴
ᯓᡣ𐭩💗᪲᪲᪲࣪ 𝐌αᴛᴋҽ 𝐌ҽ 𝐍ʜι 𝐓ʜα 𝐏αɳι  {Target}  𝐊ι 𝐌αα 𝐁αнαη 𝐑αη∂ιуσ 𝐊ι 𝐑αηι {Emoji}⚡︴🌙︴
ᯓᡣ𐭩💗᪲᪲᪲࣪ 𝐌αᴛᴋҽ 𝐌ҽ 𝐍ʜι 𝐓ʜα 𝐏αɳι  {Target}  𝐊ι 𝐌αα 𝐁αнαη 𝐑αη∂ιуσ 𝐊ι 𝐑αηι {Emoji}⚡︴🌙︴`
    },
    {   // 5) Kamzor / Weak 
        emojis: ['🍥', '🌷', '🌀', '❄️', '⚜️', '🔮', '🌸', '💮', '🪼', '🩷'],
        base: `ᯓᡣ𐭩💗᪲᪲᪲࣪ 𝐀ɴᴛᴀ𝐑 𝐌ᴀɴ𝐓ᴀʀ 𝐒ʜ𝐀ɪ𝐓ᴀɴ𝐈 𝐊ʜᴏ𝐏ᴀ𝐃𝐀 {Target} 𝐆ᴀ𝐑ɪ𝐁 𝐊ɪ 𝐀ᴍᴍ𝐈 𝐊ᴀ 𝐊ᴀ𝐋𝐀 𝐁ʜᴏs𝐃ᴀ  ︴{Emoji}︴

ᯓᡣ𐭩💗᪲᪲᪲࣪ 𝐀ɴᴛᴀ𝐑 𝐌ᴀɴ𝐓ᴀʀ 𝐒ʜ𝐀ɪ𝐓ᴀɴ𝐈 𝐊ʜᴏ𝐏ᴀ𝐃𝐀 {Target} 𝐆ᴀ𝐑ɪ𝐁 𝐊ɪ 𝐀ᴍᴍ𝐈 𝐊ᴀ 𝐊ᴀ𝐋𝐀 𝐁ʜᴏs𝐃ᴀ  ︴{Emoji}︴

ᯓᡣ𐭩💗᪲᪲᪲࣪ 𝐀ɴᴛᴀ𝐑 𝐌ᴀɴ𝐓ᴀʀ 𝐒ʜ𝐀ɪ𝐓ᴀɴ𝐈 𝐊ʜᴏ𝐏ᴀ𝐃𝐀 {Target} 𝐆ᴀ𝐑ɪ𝐁 𝐊ɪ 𝐀ᴍᴍ𝐈 𝐊ᴀ 𝐊ᴀ𝐋𝐀 𝐁ʜᴏs𝐃ᴀ  ︴{Emoji}︴

ᯓᡣ𐭩💗᪲᪲᪲࣪ 𝐀ɴᴛᴀ𝐑 𝐌ᴀɴ𝐓ᴀʀ 𝐒ʜ𝐀ɪ𝐓ᴀɴ𝐈 𝐊ʜᴏ𝐏ᴀ𝐃𝐀 {Target} 𝐆ᴀ𝐑ɪ𝐁 𝐊ɪ 𝐀ᴍᴍ𝐈 𝐊ᴀ 𝐊ᴀ𝐋𝐀 𝐁ʜᴏs𝐃ᴀ  ︴{Emoji}︴

ᯓᡣ𐭩💗᪲᪲᪲࣪ 𝐀ɴᴛᴀ𝐑 𝐌ᴀɴ𝐓ᴀʀ 𝐒ʜ𝐀ɪ𝐓ᴀɴ𝐈 𝐊ʜᴏ𝐏ᴀ𝐃𝐀 {Target} 𝐆ᴀ𝐑ɪ𝐁 𝐊ɪ 𝐀ᴍᴍ𝐈 𝐊ᴀ 𝐊ᴀ𝐋𝐀 𝐁ʜᴏs𝐃ᴀ  ︴{Emoji}︴

ᯓᡣ𐭩💗᪲᪲᪲࣪ 𝐀ɴᴛᴀ𝐑 𝐌ᴀɴ𝐓ᴀʀ 𝐒ʜ𝐀ɪ𝐓ᴀɴ𝐈 𝐊ʜᴏ𝐏ᴀ𝐃𝐀 {Target} 𝐆ᴀ𝐑ɪ𝐁 𝐊ɪ 𝐀ᴍᴍ𝐈 𝐊ᴀ 𝐊ᴀ𝐋𝐀 𝐁ʜᴏs𝐃ᴀ  ︴{Emoji}︴

ᯓᡣ𐭩💗᪲᪲᪲࣪ 𝐀ɴᴛᴀ𝐑 𝐌ᴀɴ𝐓ᴀʀ 𝐒ʜ𝐀ɪ𝐓ᴀɴ𝐈 𝐊ʜᴏ𝐏ᴀ𝐃𝐀 {Target} 𝐆ᴀ𝐑ɪ𝐁 𝐊ɪ 𝐀ᴍᴍ𝐈 𝐊ᴀ 𝐊ᴀ𝐋𝐀 𝐁ʜᴏs𝐃ᴀ  ︴{Emoji}︴

ᯓᡣ𐭩💗᪲᪲᪲࣪ 𝐀ɴᴛᴀ𝐑 𝐌ᴀɴ𝐓ᴀʀ 𝐒ʜ𝐀ɪ𝐓ᴀɴ𝐈 𝐊ʜᴏ𝐏ᴀ𝐃𝐀 {Target} 𝐆ᴀ𝐑ɪ𝐁 𝐊ɪ 𝐀ᴍᴍ𝐈 𝐊ᴀ 𝐊ᴀ𝐋𝐀 𝐁ʜᴏs𝐃ᴀ  ︴{Emoji}︴

ᯓᡣ𐭩💗᪲᪲᪲࣪ 𝐀ɴᴛᴀ𝐑 𝐌ᴀɴ𝐓ᴀʀ 𝐒ʜ𝐀ɪ𝐓ᴀɴ𝐈 𝐊ʜᴏ𝐏ᴀ𝐃𝐀 {Target} 𝐆ᴀ𝐑ɪ𝐁 𝐊ɪ 𝐀ᴍᴍ𝐈 𝐊ᴀ 𝐊ᴀ𝐋𝐀 𝐁ʜᴏs𝐃ᴀ  ︴{Emoji}︴`
    },
    {   // 6) Target Mom
        emojis: ['🤍', '🍥', '🐍', '🌀', '🎐', '🌹', '🎗️', '🌊', '💐', '🐉'],
        base: `{Target} 𝐓ᴇʀ𝐈 𝐌ᴀ𝐀  मादरचोड  𖤍  ︴💞 {Emoji}︴
{Target} #𝐓ᴇʀ𝐈  #𝐌ᴀ𝐀  मादरचोड  𖤍  ︴💞 {Emoji}︴
{Target} 𝐓ᴇʀ𝐈 𝐌ᴀ𝐀  मादरचोड  𖤍  ︴💞 {Emoji}︴
{Target} #𝐓ᴇʀ𝐈  #𝐌ᴀ𝐀  मादरचोड  𖤍  ︴💞 {Emoji}︴
{Target} 𝐓ᴇʀ𝐈 𝐌ᴀ𝐀  मादरचोड  𖤍  ︴💞 {Emoji}︴
{Target} #𝐓ᴇʀ𝐈  #𝐌ᴀ𝐀  मादरचोड  𖤍  ︴💞 {Emoji}︴
{Target} 𝐓ᴇʀ𝐈 𝐌ᴀ𝐀  मादरचोड  𖤍  ︴💞 {Emoji}︴
{Target} #𝐓ᴇʀ𝐈  #𝐌ᴀ𝐀  मादरचोड  𖤍  ︴💞 {Emoji}︴
{Target} 𝐓ᴇʀ𝐈 𝐌ᴀ𝐀  मादरचोड  𖤍  ︴💞 {Emoji}︴
{Target} #𝐓ᴇʀ𝐈  #𝐌ᴀ𝐀  मादरचोड  𖤍  ︴💞 {Emoji}︴
{Target} 𝐓ᴇʀ𝐈 𝐌ᴀ𝐀  मादरचोड  𖤍  ︴💞 {Emoji}︴
{Target} #𝐓ᴇʀ𝐈  #𝐌ᴀ𝐀  मादरचोड  𖤍  ︴💞 {Emoji}︴
{Target} 𝐓ᴇʀ𝐈 𝐌ᴀ𝐀  मादरचोड  𖤍  ︴💞 {Emoji}︴
{Target} #𝐓ᴇʀ𝐈  #𝐌ᴀ𝐀  मादरचोड  𖤍  ︴💞 {Emoji}︴
{Target} 𝐓ᴇʀ𝐈 𝐌ᴀ𝐀  मादरचोड  𖤍  ︴💞 {Emoji}︴
{Target} #𝐓ᴇʀ𝐈  #𝐌ᴀ𝐀  मादरचोड  𖤍  ︴💞 {Emoji}︴
{Target} 𝐓ᴇʀ𝐈 𝐌ᴀ𝐀  मादरचोड  𖤍  ︴💞 {Emoji}︴
{Target} #𝐓ᴇʀ𝐈  #𝐌ᴀ𝐀  मादरचोड  𖤍  ︴💞 {Emoji}︴`
    },
    {   // 7) Ma Cod Blah
        emojis: ['🌕', '🌖', '🌗', '🌘', '🌑', '🌒', '🌓', '🌔'],
        base: `#𝐂ʜ𝐀ᴀ𝐑 चवन्नी घोड़े पे {Target} 𝐊ɪ 𝐌ᴀ𝐀 𝐌ᴇʀ𝐄 𝐋ᴏᴅ𝐄 𝐏ᴇ 🌀{Emoji}

#𝐂ʜ𝐀ᴀ𝐑 चवन्नी घोड़े पे {Target} 𝐊ɪ 𝐌ᴀ𝐀 𝐌ᴇʀ𝐄 𝐋ᴏᴅ𝐄 𝐏ᴇ 🌀{Emoji}

#𝐂ʜ𝐀ᴀ𝐑 चवन्नी घोड़े पे {Target} 𝐊ɪ 𝐌ᴀ𝐀 𝐌ᴇʀ𝐄 𝐋ᴏᴅ𝐄 𝐏ᴇ 🌀{Emoji}

#𝐂ʜ𝐀ᴀ𝐑 चवन्नी घोड़े पे {Target} 𝐊ɪ 𝐌ᴀ𝐀 𝐌ᴇʀ𝐄 𝐋ᴏᴅ𝐄 𝐏ᴇ 🌀{Emoji}

#𝐂ʜ𝐀ᴀ𝐑 चवन्नी घोड़े पे {Target} 𝐊ɪ 𝐌ᴀ𝐀 𝐌ᴇʀ𝐄 𝐋ᴏᴅ𝐄 𝐏ᴇ 🌀{Emoji}

#𝐂ʜ𝐀ᴀ𝐑 चवन्नी घोड़े पे {Target} 𝐊ɪ 𝐌ᴀ𝐀 𝐌ᴇʀ𝐄 𝐋ᴏᴅ𝐄 𝐏ᴇ 🌀{Emoji}

#𝐂ʜ𝐀ᴀ𝐑 चवन्नी घोड़े पे {Target} 𝐊ɪ 𝐌ᴀ𝐀 𝐌ᴇʀ𝐄 𝐋ᴏᴅ𝐄 𝐏ᴇ 🌀{Emoji}

#𝐂ʜ𝐀ᴀ𝐑 चवन्नी घोड़े पे {Target} 𝐊ɪ 𝐌ᴀ𝐀 𝐌ᴇʀ𝐄 𝐋ᴏᴅ𝐄 𝐏ᴇ 🌀{Emoji}`
    },
];
const TSPAM_DELAY_MS = 50;
const buildTspamText = (name, idx = 0, emojiIdx = 0) => {
    const t = TSPAM_TEMPLATES[idx % TSPAM_TEMPLATES.length];
    const emoji = t.emojis[emojiIdx % t.emojis.length]; // whole message uses this one emoji
    return t.base
        .replace(/\{TARGET\}/gi, () => name)
        .replace(/\{EMOJI\}/gi, () => emoji);
};

// ===== ANC SPAM TEMPLATES ({Target} and {EMOJI} replaced at runtime) =====
// ~anc Casie = saare templates mix karke chalega aur emojis rotate honge
// ~anc 1 Casie / ~anc 2 Casie = sirf wahi specific template chalega
const ANCPAM_TEMPLATES = [
    {   id: 1, // 1) लकड़गंज
        emojis: ['×❤️×', '×🧡×', '×💛×', '×💚×', '×🩵×', '×💙×', '×💜×', '×🤎×', '×🖤×', '×🩶×', '×🤍×', '×🩷×'],
        base: `{Target} ᴛᴇʀɪ ᶜʰⁱⁿᵃᵃʳ ᴹᵃᵃ ᴷᵒ लकड़गंज ˡᵉ ᴶᵃᵃᵏᵉ ᶜʰᵘᵈʷᵃ दूंगा 𝐑ɴ𝐃ɪ𝐊🦖💨🔥 😑👌🏻{EMOJI}`
    },
    {   id: 2, // 2) London 
        emojis: ['🥬','🥦','🌽','🥕','🫑','🥒','🍆','🍅','🥔','🧄','🧅','🥜'],
        base: `𝕆ʏɪɪ 𝔹ʜᴏsᴅɪᴀᴀʟᴇ 𝐑ɴ𝐃ɪ𝐊𝐄 {Target} Tᴍᴋᴄ चोदकर ᴾᵁᴿᴬ ᴸᴼᴺᴰᴼᴺ ठुमका 𝐃ᴜ 💨🔥😂👌🏻{EMOJI}`
    },
    {   id: 3, // Black Magic 
        emojis: ['🦋', '🩵', '🤍', '🖤', '🫧', '🪼', '🪽'],
        base: `💗᪲᪲᪲࣪ ִֶָ☾.ᯓᡣ𐭩🤍ྀི {EMOJI} 𝐀ɴᴛᴀ𝐑 𝐌ᴀɴ𝐓ᴀʀ 𝐒ʜ𝐀ɪ𝐓ᴀɴ𝐈 𝐊ʜᴏ𝐏ᴀ𝐃𝐀 {Target} 𝐆ᴀ𝐑ɪ𝐁 𝐊ɪ 𝐀ᴍᴍ𝐈 𝐊ᴀ 𝐊ᴀ𝐋𝐀 𝐁ʜᴏs𝐃ᴀ  ━━━━━━━━`
    },
    {   id: 4, // Queen 
        emojis: ['🦅', '🦉', '🐦‍⬛', '🦇', '🦤', '😈', '👺'],
        base: `ᯓᡣ𐭩💗᪲᪲᪲࣪ 𝐌αᴛᴋҽ 𝐌ҽ 𝐍ʜι 𝐓ʜα 𝐏αɳι  {Target}  𝐊ι 𝐌αα 𝐁αнαη 𝐑αη∂ιуσ 𝐊ι 𝐑αηι {Emoji}⚡︴🌙︴`
    },
    {   id: 5, // Letter 
        emojis: ['⚛️', '👾', '🤖', '🖖', '🦠', '⚡', '🩷', '💗', '🦁', '🫪', '🤍', '👞', '🎩', '🔥', '🖤'],
        base: `{Target} #𝗪ᴇᴀ𝗞 #𝗧ᴀᴛᴛ𝗢#𝗧ᴜᴍᴀʀ𝗜 #𝗠ᴀ चोदने हेतु निवेदन #𝗣ᴀᴛʀ𝗔︴💞︴{EMOJI}`
    },
    {   id: 6, // Necessary 
        emojis: ['🦋', '🩵', '🤍', '🖤', '🫧', '🪼', '🪽', '🪄', '✨', '💫', '💎', '🌙', '☁️', '🦢', '🪷', '🎀', '❄️', '🧊', '🔮', '⭐️', '🌸', '🪻', '🌺', '🌷', '🍃', '🌿', '🍂', '🌊', '🐚', '🍥', '🎐', '🫶🏻', '💗', '💖', '💞', '💝', '💘', '💟', '🕊️', '🪞', '🪐', '☄️', '🌌', '🎇', '🩶', '💠', '🔷', '🔹', '🧸', '🍬', '🧁', '🍡', '🍭', '🌼', '🪺'],
        base: `—͟͞͞★𝐏ᴀɴɪ 𝐈ɴ 𝐆ᴀᴍʟᴀ 𝐀ɴᴅ {Target} 𝐓ᴍᴋᴄ 𝐌ᴇ 𝐇ᴀᴍʟᴀ 𝐁ᴏᴛʜ 𝐀ʀᴇ 𝐍ᴇᴄᴇssᴀʀʏ ꦿ {EMOJI}᭄`
    },
    {   id: 7, // Quiet 
        emojis: ['🦋', '🩵', '🤍', '🐉', '🫧', '🪼', '🩷', '🌀', '🌸'],
        base: `{Target} ᑕᕼᑌᑭ ᗰᗩᴋᴇᒪᴏᗪᴇ 𒈙{Emoji}𒈙{Emoji}𒈙{Emoji}𒈙{Emoji}𒈙{Emoji}𒈙{Emoji}𒈙{Emoji}𒈙{Emoji}𒈙{Emoji}𒈙{Emoji}𒈙{Emoji}𒈙{Emoji}𒈙{Emoji}𒈙{Emoji}𒈙{Emoji}𒈙{Emoji}𒈙{Emoji}𒈙{Emoji}𒈙{Emoji}𒈙{Emoji}𒈙{Emoji}𒈙{Emoji}𒈙{Emoji}𒈙{Emoji}𒈙{Emoji}𒈙{Emoji}𒈙{Emoji}𒈙{Emoji}𒈙{Emoji}𒈙{Emoji}𒈙{Emoji}𒈙{Emoji}`
    },
    {   id: 8, // Jump 
        emojis: ['⚛️', '👾', '🤖', '🖖', '🦠', '⚡', '🩷', '💗', '🦁', '🫪', '🤍', '👞', '🎩', '🔥', '🖤'],
        base: `{Target} पिल्ले 𝐋ᴜɴᴅ 𝐏e उछल ?︴💞︴{EMOJI}`
    },
    {   id: 9, // Flower
        emojis: ['🌺꒰ঌ𓆩♡𓆪໒꒱🌺', '🎵˚₊·✦🎶⊹♪', '✧.*🦈𓂃🫧⊹', '🌻₊˚⊹🌼·꒰🌿꒱', '🎧ྀི｡˚🐈‍⬛.𖥔˖♬', '💫˚₊·🌙⋆｡°', '🌟꒱♡꒰🌟˖⋆', '◟✦🔮ꕁ🪁˚ෆ₊', '✧˖°･🌠🛸✩', '🔖⋆ଳ₊⊹🌀˖°', '🌈✦₊˚🎀⊹♡', '🌙˚⋆🌸💫✦', '𓂃˚✦₊˚👾', '🪷⋆｡°✩🌙˚₊‧', '🎠·˚🌙✦₊˚', '🫧⭒‧.¸.‧°🌊𐀔⋆｡˚ֶָ֢', '🌊˚✦₊🐚⊹🫧˖°', '🌙✦🌸˚₊♡˖°'],
        base: `𝐂ᴀsɪᴇ 🎀 𝐊ɪɴɢ ~ {Target} 𝐓ʀʏ 𝐌ᴀᴀ 𝐓ᴏ 𝐌ʀʏ 𝐏ᴇʀꜱᴏɴᴀʟ 𝐑ɴᴅ 𝐄ʏ~ {EMOJI}`
    },
    {   id: 10, // Heart
        emojis: ['❤️','💚','💙','🖤','🤍','💜','💛','🧡','🤎','💖','💗','💓'],
        base: `𓆩{EMOJI}𓆪 {Target} #𝗥ɴ𝗗l⃠𝗖ᴇ #𝗟ᴀ𝗗ᴄ𝗘 #ɪ𝗦 #s𝗘 #𝗧ᴇ𝗭 #𝗧ᴏ #𝗧ᴇ𝗥ɪ #𝗔ᴍ𝗠ᴀ #𝗖ʜ𝗨ᴅ𝗧ɪ #𝗛ᴀ𝗜I⃠𓆩⚜️𓆪`
    },
    {   id: 11, // WiFi
        emojis: ['📶', '🔑', '🔐', '🛜', '💻', '📲', '🧠', '🕵️', '🔓', '👀', '🛰️', '📡'],
        base: `⟨⟨ {Target} ⟩⟩ 𝙏𝙀𝙍𝘼 𝘽𝘼𝘼𝙋 𝘽𝙃𝙀 𝙏𝙄𝙆𝘼 𝙃 10 𝘿𝙄𝙉 𝙎𝙀 𝙐𝙋𝘼𝙍❓        𓆩{EMOJI}𓆪`
    },
    {   id: 12, // Flag
        emojis: ['🏴', '🏳️', '🚩', '🏁', '🎌', '🔥', '⚡', '💀', '🇮🇳', '😈', '👿', '🤡', '🤮', '💩', '☠️'],
        base: `{Target} #𝐒ᴜɴ #𝐑ᴀɴᴅɪ #𝐊ᴇ #𝐀ᴀᴊ #𝐓ᴇʀɪ #𝐌ᴀᴀ #𝐁ʜɪ #𝐂ʜᴜᴅᴇɢɪ #𝐎ʀ #𝐓ᴇʀɪ #𝐁ᴀʜᴀɴ #𝐁ʜɪ {EMOJI}`
    }
];
const ANC_DELAY_MS = 50;
// mix: T1 emoji1, T2 emoji1, T1 emoji2, T2 emoji2 ...   (single template: emoji 1, 2, 3 ... in order)
const buildAncText = (name, idx = 0, emojiIdx = 0) => {
    const t = ANCPAM_TEMPLATES[idx % ANCPAM_TEMPLATES.length];
    const emoji = t.emojis[emojiIdx % t.emojis.length];
    return t.base
        .replace(/\{Target\}/gi, () => name)
        .replace(/\{EMOJI\}/gi, () => emoji);
};

const viewOnceCache = new Map();   // chat id -> { buffer, type, caption }
const viewOnceSeen = new Set();    // message ids already captured (several bots share one chat)

let picFontFamily = null;
async function getPicCanvasLib() {
    const lib = await import('@napi-rs/canvas');
    if (!picFontFamily) {
        picFontFamily = 'sans-serif';
        const candidates = [
            '/system/fonts/Roboto-Regular.ttf',
            '/system/fonts/NotoSans-Regular.ttf',
            '/system/fonts/DroidSans.ttf',
            `${process.cwd()}/fonts/DejaVuSans-Bold.ttf`
        ];
        for (const fp of candidates) {
            try {
                if (fs.existsSync(fp) && lib.GlobalFonts.registerFromPath(fp, 'PicFont')) {
                    picFontFamily = 'PicFont';
                    break;
                }
            } catch {}
        }
    }
    return lib;
}

const getReplyMessages = () => ({
    ...getReplyMessagesBase(),
    largeNcStarted: card('🚂', 'LARGE NC', [ok('large nc started')]),
    ncStarted: card('🐉', 'NC', [ok('nc started')]),
    csStarted: card('🎸', 'CS', [ok('cs nc started')]),
    ncStopped: card('🛑', 'NC', [ok('nc stopped')]),
    csStopped: card('🛑', 'CS', [ok('cs attack stopped')]),
    largeDelaySet: (ms) => card('⏱️', 'LARGE DELAY', [ok('large delay set'), kv('⚡', 'delay', `${ms}ms`)]),
    ncDelaySet: (ms) => card('⏱️', 'NC DELAY', [ok('nc delay set'), kv('⚡', 'delay', `${ms}ms`)]),
    youAreNowAdmin: card('👑', 'ADMIN', [ok('admin access granted'), `⚡ ${styleText('you are now an admin')}`]),
    youAreAlreadyAdmin: card('👑', 'ADMIN', [wr('you are already the admin')]),
    adminAlreadyExists: card('👑', 'ADMIN', [er('admin already exists')]),
    youAreNoLongerAdmin: card('👑', 'ADMIN', [ok('you are no longer an admin')]),
    youAreNotAdmin: card('🔒', 'DENIED', [er('you are not an admin')]),
    subAdminAdded: card('🛡️', 'SUB ADMIN', [ok('sub-admin added')]),
    alreadySubAdmin: card('🛡️', 'SUB ADMIN', [wr('already a sub-admin')]),
    subAdminRemoved: card('🛡️', 'SUB ADMIN', [ok('sub-admin removed')]),
    notSubAdmin: card('🛡️', 'SUB ADMIN', [er('not a sub-admin')]),
    replyToSomeone: card('💬', 'REPLY', [wr('reply to someone')]),
    invalidPhone: card('📵', 'INVALID', [er('invalid phone number')]),
    useInGroup: card('👥', 'GROUP ONLY', [wr('use this in a group')]),
    delayTooLow: card('⏱️', 'DELAY', [er('delay must be >= 50ms')]),
    invalidNcNumber: card('🐉', 'INVALID NC', [er('use nc1 to nc13')]),
    usageOf: (cmd) => card('📌', 'USAGE', [`➤ ${cmd}`]),
    pinging: `🏓 ${styleText('pinging...')}`,
    botAlive: card('💚', 'ALIVE', [ok('CASIE daddy bot alive')]),
    picSpamStarted: card('📸', 'PIC SPAM', [ok('pic spam started')]),
    picSpamStopped: card('📸', 'PIC SPAM', [ok('pic spam stopped')]),
    spamStarted: card('💬', 'SPAM', [ok('spam started')]),
    spamStopped: card('💬', 'SPAM', [ok('spam stopped')]),
    swipeStarted: card('🔄', 'SWIPE', [ok('swipe started')]),
    swipeStopped: card('🔄', 'SWIPE', [ok('swipe stopped')]),
    targetSlideRemoved: card('🎯', 'TARGET SLIDE', [ok('target slide removed')]),
    replyToPic: card('🖼️', 'PICTURE', [wr('reply to a picture')]),
    provideText: card('✍️', 'TEXT', [wr('provide text')]),
    provideNumber: card('🔢', 'INPUT', [wr('provide number and text')])
});

const getRogueMenu = () => `╭━━𓆩 🐉 𝐂ᴀsɪᴇ 𝐗 𝐂ᴏʀᴇ 𓆪━━╮
│ ✦ 🤖 𝐁ᴏᴛ : 𓆩🐉𓆪 𝐂ᴀsɪᴇ 𝐗
│ 𖤐 👑 𝐎ᴡɴᴇʀ : 𝐂ᴀsɪᴇ 〆 𝐎ʙɪᴛᴏ
│ ✦ ⚙️ 𝐏ʀᴇғɪx : [ ~ ] ꨄ
│ 𖤐 🟢 𝐌ᴏᴅᴇ : 𝐂ᴀsɪᴇ ✧
│ ✦ 🚀 𝐕ᴇʀsɪᴏɴ : 𝐕𝟐𝟓 ꨄ
╰━━━━━━━━━━━━━━━╯

╭⧼ ⚙️ 𝐆ᴇɴᴇʀᴀʟ ⧽
│ 𖤐 ~𝐌ᴇɴᴜ       ⤷ 📜 𝐌ᴇɴᴜ
│ 𖤐 ~𝐏ɪɴɢ       ⤷ ⚡ 𝐋ᴀᴛᴇɴᴄʏ
│ 𖤐 ~𝐒ᴛᴀᴛᴜs     ⤷ 📊 𝐒ᴛᴀᴛᴜs
│ 𖤐 ~𝐁ᴏᴛʟɪsᴛ    ⤷ 🤖 𝐁ᴏᴛ 𝐋ɪsᴛ
│ 𖤐 ~𝐁ᴏᴛᴀʟɪᴠᴇ  ⤷ 🟢 𝐁ᴏᴛ 𝐈ɴғᴏ 
│ 𖤐 ~𝐂ᴡᴏʀᴅs     ⤷ 📝 𝐓ᴇxᴛs
│ 𖤐 ~𝐁ᴏᴛ𝐏ғᴘ    ⤷ 🖼️ 𝐏ɪᴄ/𝐕ɪᴅ
│ 𖤐 ~𝐁ᴏᴛ𝐆ɪғ  ⤷ 🎞️ 𝐆ɪғ
│ 𖤐 ~𝐑ᴇsᴇᴛ  ⤷ ♻️ 𝐃ᴇғᴀᴜʟᴛ
╰──────────────╯

╭⧼ 🎭 𝐑ᴇᴀᴄᴛɪᴏɴs ⧽
│ 𖤐 ~𝐑ᴇᴀᴄᴛ [𝐄ᴍᴏᴊɪ]  ⤷ 💖 𝐎ɴ
│ 𖤐 ~𝐒ᴛᴏᴘ𝐑ᴇᴀᴄᴛ     ⤷ ❌ 𝐎ғғ
╰──────────────╯

╭⧼ 🔇 𝐌ᴜᴛᴇ 𝐒ʏsᴛᴇᴍ ⧽
│ 𖤐 ~𝐌ᴜᴛᴇ     ⤷ 🔕 𝐌ᴜᴛᴇ
│ 𖤐 ~𝐔ɴᴍᴜᴛᴇ  ⤷ 🔔 𝐔ɴᴍᴜᴛᴇ
╰──────────────╯

╭⧼ 🍕 𝐒ᴘᴀᴍ 𝐂ᴏɴᴛʀᴏʟ ⧽
│ 𖤐 ~𝐒ᴘᴀᴍ [𝐓ᴇxᴛ]    ⤷ 💬 𝐒ᴛᴀʀᴛ
│ 𖤐 ~𝐒ᴛᴏᴘ𝐒ᴘᴀᴍ     ⤷ 🛑 𝐒ᴛᴏᴘ
│ 𖤐 ~𝐏ɪᴄ𝐒ᴘᴀᴍ      ⤷ 🖼️ 𝐏ɪᴄ
│ 𖤐 ~𝐒ᴛᴏᴘ𝐏ɪᴄ       ⤷ ❌ 𝐒ᴛᴏᴘ
│ 𖤐 ~𝐓𝐒ᴘᴀᴍ [𝐍ᴀᴍᴇ] ⤷ 🎯 𝐌ɪx
│ 𖤐 ~𝐓𝐒ᴘᴀᴍ 1    ⤷ 🎯  𝟏
│ 𖤐 ~𝐓𝐒ᴘᴀᴍ 2    ⤷ 🎯  𝟐
│ 𖤐 ~𝐓𝐒ᴘᴀᴍ 3    ⤷ 🎯  𝟑
│ 𖤐 ~𝐓𝐒ᴘᴀᴍ 4    ⤷ 🎯  𝟒
│ 𖤐 ~𝐓𝐒ᴘᴀᴍ  5   ⤷ 🎯  𝟓
│ 𖤐 ~𝐓𝐒ᴘᴀᴍ  6   ⤷ 🎯  𝟔
│ 𖤐 ~𝐓𝐒ᴘᴀᴍ  7   ⤷ 🎯  𝟕
│ 𖤐 ~𝐒ᴛᴏᴘ𝐓𝐒ᴘᴀᴍ   ⤷ 🛑 𝐒ᴛᴏᴘ
╰──────────────╯

╭⧼ 🎯 𝐓ᴀʀɢᴇᴛ 𝐂ᴏᴍᴍᴀɴᴅs ⧽
│ 𖤐 ~𝐑ᴇᴘʟʏ           ⤷ 💬 𝐑ᴇᴘʟʏ
│ 𖤐 ~𝐒ᴛᴏᴘ𝐑ᴇᴘʟʏ  ⤷ ❌ 𝐒ᴛᴏᴘ
│𖤐 ~𝐒ᴡɪᴘᴇ   ⤷ ↔️ 𝐒ᴡɪᴘᴇ
│ 𖤐 ~𝐒ᴛᴏᴘ𝐒ᴡɪᴘᴇ   ⤷ 🛑 𝐒ᴛᴏᴘ
│ 𖤐 ~𝐒ʟɪᴅᴇ [𝐓ᴇxᴛ]   ⤷ ↔️ 𝐒ʟɪᴅᴇ
│ 𖤐 ~𝐒ᴛᴏᴘ𝐒ʟɪᴅᴇ    ⤷ 🛑 𝐒ᴛᴏᴘ
│ 𖤐 ~𝐀ᴜᴛᴏ [𝐓ᴇxᴛ]    ⤷ ⚙️ 𝐀ᴜᴛᴏ
│ 𖤐 ~𝐒ᴛᴏᴘ𝐀ᴜᴛᴏ       ⤷ 🛑 𝐒ᴛᴏᴘ
│ 𖤐 ~𝐃ᴇʟᴀʏ𝐀ᴜᴛᴏ [𝐌s] ⤷ ⏱️𝐃ʟʏ
╰──────────────╯

╭⧼ 🎤 𝐀ɪ & 𝐌ᴇᴅɪᴀ ⧽
│ 𖤐 ~𝐀sᴋ [𝐐ᴜᴇs] ⤷ 🤖 𝐀ɪ
│ 𖤐 ~𝐓ᴛs [𝐓ᴇxᴛ] ⤷ 🗣️ 𝐕ᴏɪᴄᴇ
│ 𖤐 ~𝐕ᴏɪᴄᴇ [𝐌s]  ⤷ 🎙️𝐕ᴄ 𝐒ᴘᴀᴍ
│ 𖤐 ~𝐒ᴛᴏᴘ𝐕ᴏɪᴄᴇ    ⤷ 🛑 𝐒ᴛᴏᴘ
│ 𖤐 ~𝐒ᴛɪᴄᴋᴇʀ [𝐌s] ⤷ 🎨 𝐒ᴛɪᴄᴋ
│ 𖤐 ~𝐒ᴛᴏᴘ𝐒ᴛɪᴄᴋᴇʀ ⤷ ❌ 𝐒ᴛᴏᴘ
│ 𖤐 ~𝐖ᴇᴀᴛʜᴇʀ  ⤷ 🌤️ 𝐂ɪᴛʏ
│ 𖤐 ~𝐈ᴍᴀɢɪɴᴇ  ⤷ 🖼️ 𝐀ʀᴛ
│ 𖤐 ~𝐏ɪᴄ [𝐓ᴇxᴛ]   ⤷ 📸 𝐏ɪᴄ
│ 𖤐 ~𝐒ᴏɴɢ  ⤷ 🎵 𝐌ᴜsɪᴄ
│ 𖤐 ~𝐋ʏʀɪs  ⤷ 🎧 𝐓ᴜɴᴇ
│ 𖤐 ~𝐕ɪᴇᴡ  ⤷ 👁️ 𝐕ɪᴇᴡ-𝐎ɴᴄᴇ
╰──────────────╯

╭⧼ 🛡️ 𝐆ʀᴏᴜᴘ 𝐂ᴏɴᴛʀᴏʟ ⧽
│ 𖤐 ~𝐆ʀᴏᴜᴘ𝐈ɴғᴏ  ⤷ 📊 𝐈ɴғᴏ
│ 𖤐 ~𝐎ᴘᴇɴ / ~𝐂ʟᴏsᴇ  ⤷ 🔐 𝐆ᴄ
│ 𖤐 ~𝐊ɪᴄᴋ      ⤷ 👤 𝐑ᴇᴍᴏᴠᴇ
│ 𖤐 ~𝐊ɪᴄᴋ𝐀ʟʟ  ⤷ 👥 𝐌ᴇᴍʙᴇʀ
│ 𖤐 ~𝐏ʀᴏᴍᴏᴛᴇ   ⤷ ⬆️ 𝐀ᴅᴍɪɴ
│ 𖤐 ~𝐃ᴇᴍᴏᴛᴇ  ⤷ ⬇️ 𝐑ᴇᴍᴏᴠᴇ
│ 𖤐 ~𝐀ɴᴛɪʟɪɴᴋ 𝐎ɴ/𝐎ғғ ⤷ 🔗 𝐋ɪɴᴋ
│ 𖤐 ~𝐖ᴇʟᴄᴏᴍᴇ 𝐎ɴ/𝐎ғғ  ⤷ 👋 𝐇ᴇʏ
│ 𖤐 ~𝐒𝐖ᴇʟᴄᴏᴍᴇ   ⤷ ✍️ 𝐓ᴇxᴛ
│ 𖤐 ~𝐑ᴡᴇʟᴄᴏᴍᴇ  ⤷ 🔄 𝐑sᴛ
│ 𖤐 ~𝐖ᴀʀɴ       ⤷ ⚠️ 𝐖ᴀʀɴ
│ 𖤐 ~𝐖ᴀʀɴɪɴɢs  ⤷ 📋 𝐋ɪsᴛ
│ 𖤐 ~𝐑ᴇsᴇᴛ𝐖ᴀʀɴ ⤷ 🔄 𝐑ᴇsᴇᴛ
│ 𖤐 ~𝐃ᴄ [𝐌s] [𝐃ᴇsᴄ]  ⤷ 📝 𝐃ᴇsᴄ
│ 𖤐 ~𝐒ᴛᴏᴘ𝐃ᴄ  ⤷ 🛑 𝐒ᴛᴏᴘ
╰──────────────╯

╭⧼ 🎸 𝐂ᴏɴsᴛᴀɴᴛ 𝐒ʏsᴛᴇᴍ ⧽
│ 𖤐 ~𝐂s [𝐓ᴇxᴛ] [𝐃ᴇʟᴀʏ] ⤷ ⚙️ 𝐂𝐒
│ 𖤐 ~𝐂s𝐒ᴛᴏᴘ     ⤷ 🛑 𝐒ᴛᴏᴘ
╰──────────────╯

╭⧼ 🚀 𝐋ᴀʀɢᴇ 𝐌ᴏᴅᴜʟᴇs ⧽
│ 𖤐 𝐋1 – 𝐋30 [𝐓ᴇxᴛ] ⤷ ⚙️ 𝐌ᴏᴅᴜʟᴇs
│ 𖤐 𝐋 = 𝐋ᴀʀɢᴇ ⤷ 📐
│ 𖤐 ~𝐍ᴄ𝐒ᴛᴏᴘ / ~𝐒ᴛᴏᴘ𝐍ᴄ ⤷ 🛑 𝐒ᴛᴏᴘ
╰──────────────╯

╭⧼ 🐉 𝐍𝐂 𝐌ᴏᴅᴜʟᴇs ⧽
│ 𖤐 𝐍ᴄ1 – 𝐍ᴄ12 [𝐓ᴇxᴛ] ⤷ ⚙️ 𝐀ʟʟ
│ 𖤐 ~𝐀ɴᴄ [𝐍ᴀᴍᴇ]   ⤷ 🔀 𝐌ɪx
│ 𖤐 ~𝐀ɴᴄ 1     ⤷ 🖤 𝐋ᴀᴋᴀᴅɢᴀɴᴊ
│ 𖤐 ~𝐀ɴᴄ 2     ⤷ 🥬 𝐋ᴏɴᴅᴏɴ
│ 𖤐 ~𝐀ɴᴄ 3     ⤷ 🦋 𝐊ʜᴏᴘᴀᴅᴀ
│ 𖤐 ~𝐀ɴᴄ 4     ⤷ 🦅 𝐑ᴀɴɪ
│ 𖤐 ~𝐀ɴᴄ 5     ⤷ ⚡ 𝐏ᴀᴛʀᴀ
│ 𖤐 ~𝐀ɴᴄ 6     ⤷ 🫧 𝐍ᴇᴄᴇssᴀʀʏ
│ 𖤐 ~𝐀ɴᴄ 7     ⤷ 🐉 𝐂ʜᴜᴘ
│ 𖤐 ~𝐀ɴᴄ 8     ⤷ 🔥 𝐔ᴄʜʜᴀʟ
│ 𖤐 ~𝐀ɴᴄ 9     ⤷ 🌸 𝐑ɴᴅ
│ 𖤐 ~𝐀ɴᴄ 10    ⤷ 💖 𝐂ʜᴜᴅᴛɪ
│ 𖤐 ~𝐀ɴᴄ 11    ⤷ 📶 𝐓ɪᴋᴀ
│ 𖤐 ~𝐀ɴᴄ 12    ⤷ 🏴 𝐁ᴀʜᴇɴ
│ 𖤐 ~𝐒ᴛᴏᴘ𝐀ɴᴄ    ⤷ 🛑 𝐒ᴛᴏᴘ
╰──────────────╯

╭⧼ ⏱️ 𝐃ᴇʟᴀʏ 𝐂ᴏɴᴛʀᴏʟ ⧽
│ 𖤐 ~𝐃ᴇʟᴀʏ𝐍ᴄ [1-13] [𝐌s] ⤷ ⏳ 𝐍𝐂
│ 𖤐 ~𝐃ᴇʟᴀʏ𝐋ᴀʀɢᴇ [𝐌s] ⤷ ⏳ 𝐋ᴀʀɢᴇ
╰──────────────╯

╭⧼ 👑 𝐀ᴅᴍɪɴ 𝐂ᴏᴍᴍᴀɴᴅs ⧽
│ 𖤐 ~𝐀ᴅᴍɪɴ     ⤷ 👑 𝐀ᴅᴍɪɴ
│ 𖤐 ~𝐑ᴇᴍᴏᴠᴇ𝐀ᴅᴍɪɴ  ⤷ ❌
│ 𖤐 ~𝐒ᴜʙ   ⤷ ➕ 𝐒ᴜʙ-𝐀ᴅᴍɪɴ
│ 𖤐 ~𝐔ɴ𝐒ᴜʙ           ⤷ ➖ 𝐑ᴇᴍᴏᴠᴇ
│ 𖤐 ~𝐃ᴇʟ𝐒ᴜʙ [𝐍ᴏ] ⤷ 🗑️ 𝐃ᴇʟᴇᴛᴇ
│ 𖤐 ~𝐏ᴀɪʀ [𝐍ᴏ]   ⤷ 🔗 𝐏ᴀɪʀ 𝐁ᴏᴛ
│ 𖤐 ~𝐔ɴᴘᴀɪʀ [𝐈𝐃] ⤷ ❌ 𝐔ɴᴘᴀɪʀ 𝐁ᴏᴛ
╰──────────────╯

╭━━━〔 𓆩🐉𓆪 ꨄ 〕━━━╮
┃   *𝐕ᴏɪᴅ 𝐂ᴏʀᴇ*
┃  *𓆩🐉𓆪 乂 𝐂ᴀsɪᴇ 〆 𝐎ʙɪᴛᴏ ꨄ*
┃   *𝐏ᴏᴡᴇʀᴇᴅ 𝐁ʏ 𝐏ʀɪʏᴀɴsʜᴜ*
┃       𓆩⚡𓆪 *𝐕𝟐𝟓*
╰━━━━━━━━━━━━━━━━━━╯`;
function loadRoles() {
    try {
        if (fs.existsSync(ROLES_FILE)) {
            const data = fs.readFileSync(ROLES_FILE, 'utf8');
            return JSON.parse(data);
        }
    } catch (err) {
        console.log('[ROLES] Using defaults');
    }
    return { ...defaultRoles };
}

function saveRoles(roles) {
    try {
        fs.writeFileSync(ROLES_FILE, JSON.stringify(roles, null, 2));
    } catch (err) {
        console.error('[ROLES] Error:', err.message);
    }
}

function loadDelays() {
    try {
        if (fs.existsSync(DELAYS_FILE)) {
            const data = fs.readFileSync(DELAYS_FILE, 'utf8');
            return { ...defaultDelays, ...JSON.parse(data) };
        }
    } catch (err) {
        console.log('[DELAYS] Using defaults');
    }
    return { ...defaultDelays };
}

function saveDelays(delays) {
    try {
        fs.writeFileSync(DELAYS_FILE, JSON.stringify(delays, null, 2));
    } catch (err) {
        console.error('[DELAYS] Error:', err.message);
    }
}

let roles = loadRoles();
let ncDelays = loadDelays();

function isAdmin(jid) {
    return roles.admins.includes(jid);
}

function isSubAdmin(jid, groupJid) {
    return roles.subAdmins[groupJid]?.includes(jid) || false;
}

function hasPermission(jid, groupJid) {
    return isAdmin(jid) || isSubAdmin(jid, groupJid);
}

function addAdmin(jid) {
    if (!roles.admins.includes(jid)) {
        roles.admins.push(jid);
        saveRoles(roles);
        return true;
    }
    return false;
}

function removeAdmin(jid) {
    const index = roles.admins.indexOf(jid);
    if (index > -1) {
        roles.admins.splice(index, 1);
        saveRoles(roles);
        return true;
    }
    return false;
}

function addSubAdmin(jid, groupJid) {
    if (!roles.subAdmins[groupJid]) {
        roles.subAdmins[groupJid] = [];
    }
    if (!roles.subAdmins[groupJid].includes(jid)) {
        roles.subAdmins[groupJid].push(jid);
        saveRoles(roles);
        return true;
    }
    return false;
}

function removeSubAdmin(jid, groupJid) {
    if (roles.subAdmins[groupJid]) {
        const index = roles.subAdmins[groupJid].indexOf(jid);
        if (index > -1) {
            roles.subAdmins[groupJid].splice(index, 1);
            saveRoles(roles);
            return true;
        }
    }
    return false;
}

function removeSubAdminByNumber(phoneNumber) {
    const targetJid = phoneNumber.replace(/[^0-9]/g, '') + '@s.whatsapp.net';
    let removed = false;
    
    Object.keys(roles.subAdmins).forEach(groupJid => {
        const index = roles.subAdmins[groupJid].indexOf(targetJid);
        if (index > -1) {
            roles.subAdmins[groupJid].splice(index, 1);
            removed = true;
        }
    });
    
    if (removed) {
        saveRoles(roles);
    }
    return removed;
}

const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
const question = (text) => new Promise((resolve) => rl.question(text, resolve));

class CommandBus {
    constructor() {
        this.botSessions = new Map();
        this.processedMessages = new Map();
    }

    registerBot(botId, session) {
        this.botSessions.set(botId, session);
    }

    unregisterBot(botId) {
        this.botSessions.delete(botId);
    }

    shouldProcessMessage(msgId) {
        if (this.processedMessages.has(msgId)) return false;
        this.processedMessages.set(msgId, Date.now());
        return true;
    }

    async broadcastCommand(commandType, data, originBotId, sendConfirmation = true) {
        const isStop = commandType.startsWith('stop_');
        const bots = Array.from(this.botSessions.values()).filter(b => isStop || b.connected);
        
        for (const bot of bots) {
            try {
                const isOrigin = bot.botId === originBotId;
                await bot.executeCommand(commandType, data, isOrigin && sendConfirmation);
            } catch (err) {
                console.error(`[${bot.botId}] Error:`, err.message);
            }
        }
    }

    getAllBots() {
        return Array.from(this.botSessions.values());
    }

    getConnectedBots() {
        return Array.from(this.botSessions.values()).filter(b => b.connected);
    }

    getLeaderBot() {
        const connected = this.getConnectedBots();
        return connected.length > 0 ? connected[0] : null;
    }
}

class BotSession {
    constructor(botId, phoneNumber, botManager, requestingJid = null) {
        this.botId = botId;
        this.phoneNumber = phoneNumber;
        this.botManager = botManager;
        this.requestingJid = requestingJid;
        this.sock = null;
        this.connected = false;
        this.botNumber = null;
        this.authPath = `${DATA_DIR}/${botId}`;
        this.pairingCodeRequested = false;
        
        this.activeNameChanges = new Map();
        this.activeLargeNc = new Map();
        this.activeConstantAttacks = new Map();
        this.activePicSpam = new Map();
        this.activeTextSpam = new Map();
        this.activeSwipeSpam = new Map();
        this.activeTSpam = new Map();
        this.activeAnc = new Map();
        this.targetSlides = new Map();
        this.activeReactions = new Map();
        this.autoDeleteUsers = new Map();
        this.activeAuto = new Map();
        this.activeVoice = new Map();
        this.activeSticker = new Map();
        this.activeDc = new Map();
        this.autoDelay = 1000;
    }

    async connect() {
        try {
            if (!fs.existsSync(this.authPath)) {
                fs.mkdirSync(this.authPath, { recursive: true });
            }

            const { state, saveCreds } = await useMultiFileAuthState(this.authPath);
            const { version } = await fetchLatestBaileysVersion();
            
            const needsPairing = !state.creds.registered;

            this.sock = makeWASocket({
                auth: state,
                logger: pino({ level: 'silent' }),
                browser: Browsers.macOS('Chrome'),
                version,
                printQRInTerminal: false,
                connectTimeoutMs: 60000,
                defaultQueryTimeoutMs: 0,
                keepAliveIntervalMs: 30000
            });

            this.sock.ev.on('connection.update', async (update) => {
                const { connection, lastDisconnect } = update;
                const replyMessages = getReplyMessages();

                if (needsPairing && this.phoneNumber && !this.pairingCodeRequested && !state.creds.registered) {
                    this.pairingCodeRequested = true;
                    await delay(2000);
                    try {
                        const code = await this.sock.requestPairingCode(this.phoneNumber);
                        console.log(`[${this.botId}] Pairing code: ${code}`);
                        
                        if (this.requestingJid) {
                            const connectedBots = this.botManager.commandBus.getConnectedBots();
                            if (connectedBots.length > 0) {
                                const firstBot = connectedBots[0];
                                await firstBot.sock.sendMessage(this.requestingJid, {
                                    text: card('🔗', 'PAIRING CODE', [kv('🔑', 'code', `*${code}*`), kv('📱', 'number', this.phoneNumber)])
                                });
                            }
                        } else {
                            console.log(`\n${replyMessages.CASIEBot}`);
                            console.log(`${replyMessages.pairingCode} ${code}`);
                            console.log(`${replyMessages.number} ${this.phoneNumber}\n`);
                        }
                    } catch (err) {
                        console.error(`[${this.botId}] Error getting pairing code:`, err.message);
                        this.pairingCodeRequested = false;
                    }
                }

                if (connection === 'close') {
                    const statusCode = (lastDisconnect?.error instanceof Boom)
                        ? lastDisconnect.error.output.statusCode
                        : 500;

                    const shouldReconnect = statusCode !== DisconnectReason.loggedOut;
                    
                    console.log(`[${this.botId}] Connection closed. Status: ${statusCode}`);
                    this.connected = false;

                    if (shouldReconnect) {
                        console.log(`[${this.botId}] Reconnecting in 5 seconds...`);
                        await delay(5000);
                        this.connect();
                    } else {
                        console.log(`[${this.botId}] Logged out.`);
                        this.botManager.removeBot(this.botId);
                    }
                } else if (connection === 'open') {
                    console.log(`[${this.botId}] ✅ ${replyMessages.connected}`);
                    this.connected = true;
                    this.botNumber = this.sock.user.id.split(':')[0] + '@s.whatsapp.net';

                    if (this.requestingJid && !this.pairSuccessSent) {
                        this.pairSuccessSent = true;
                        const msg = `╭━〔 🖥️ 𝐁ᴏᴛ 𝐏ᴀɪʀᴇᴅ 𝐒ᴜᴄᴄᴇssғᴜʟʟʏ 〕━╮\n\n` +
                            `📱 𝐍ᴜᴍʙᴇʀ : "+${this.phoneNumber}"\n` +
                            `🆔 𝐒ᴇssɪᴏɴ : "${this.botId}"\n` +
                            `⚡ 𝐒ᴛᴀᴛᴜs : 🟢 𝐎𝐍𝐋𝐈𝐍𝐄\n\n` +
                            `🔐 𝐏ᴀɪʀɪɴɢ : ✅ 𝐒ᴜᴄᴄᴇssғᴜʟ`;
                        try { await this.sock.sendMessage(this.requestingJid, { text: msg }); } catch (e) {}
                    }
                }
            });

            this.sock.ev.on('creds.update', saveCreds);
            this.sock.ev.on('messages.upsert', async (m) => { this.captureViewOnce(m); return this.handleMessage(m); });
            this.sock.ev.on('group-participants.update', async (ev) => {
                try { await this.handleWelcome(ev); } catch (err) { console.error(`[${this.botId}] Welcome error:`, err.message); }
            });

        } catch (err) {
            console.error(`[${this.botId}] Connection error:`, err.message);
        }
    }

    async handleWelcome(ev) {
        if (!ev || ev.action !== 'add' || !ev.id || !ev.id.endsWith('@g.us')) return;
        const cfg = groupSettings[ev.id]?.welcome;
        if (!cfg || !cfg.enabled) return; // welcome is OFF unless turned on in that group
        if (!this.sock || !this.connected) return;

        let gcName = 'this group';
        try { gcName = (await this.sock.groupMetadata(ev.id)).subject || gcName; } catch {}

        for (const p of ev.participants || []) {
            const jid = typeof p === 'string' ? p : (p.id || p.phoneNumber);
            if (!jid) continue;
            if (numOf(jid) === numOf(this.botNumber)) continue;
            const key = `${ev.id}_${numOf(jid)}`;
            if (welcomeSeen.has(key)) continue;
            welcomeSeen.add(key);
            setTimeout(() => welcomeSeen.delete(key), 60000);

            const template = cfg.text || DEFAULT_WELCOME_TEXT;
            await this.sendMessage(ev.id, buildWelcomeText(template, jid, gcName), [jid]);
        }
    }

    captureViewOnce(m) {
        for (const vmsg of m.messages || []) {
            if (!vmsg.message) continue;
            const voWrap = vmsg.message.viewOnceMessage?.message || vmsg.message.viewOnceMessageV2?.message || vmsg.message.viewOnceMessageV2Extension?.message;
            const voFlag = (vmsg.message.imageMessage?.viewOnce || vmsg.message.videoMessage?.viewOnce || vmsg.message.audioMessage?.viewOnce) ? vmsg.message : null;
            const voSecret = (vmsg.message.messageContextInfo?.messageSecret && (vmsg.message.imageMessage || vmsg.message.videoMessage || vmsg.message.audioMessage)) ? vmsg.message : null;
            const voContent = voWrap || voFlag || voSecret;
            if (!voContent) continue;

            const mid = vmsg.key.id;
            if (viewOnceSeen.has(mid)) continue;
            viewOnceSeen.add(mid);
            if (viewOnceSeen.size > 500) viewOnceSeen.delete(viewOnceSeen.values().next().value);

            const vFrom = vmsg.key.remoteJid;
            (async () => {
                try {
                    const type = voContent.videoMessage ? 'video' : voContent.audioMessage ? 'audio' : 'image';
                    const buffer = await downloadMediaMessage({ key: vmsg.key, message: voContent }, 'buffer', {});
                    viewOnceCache.set(vFrom, { buffer, type, caption: voContent[`${type}Message`]?.caption || '', at: Date.now() });
                } catch (e) { console.error('[VIEWONCE] capture failed:', e.message); }
            })();
        }
    }

    async handleMessage({ messages, type }) {
        try {
            if (type !== 'notify') return;
            
            const msg = messages[0];
            if (!msg.message) return;
            if (msg.key.fromMe) return;
            
            const from = msg.key.remoteJid;
            const isGroup = from.endsWith('@g.us');
            const sender = isGroup ? msg.key.participant : from;
            
            const msgId = msg.key.id;
            const isLeader = this.botManager.commandBus.getLeaderBot()?.botId === this.botId;
            
            if (!isLeader && !this.botManager.commandBus.shouldProcessMessage(msgId)) return;
            if (isLeader && !this.botManager.commandBus.shouldProcessMessage(msgId)) return;
            
            const replyMessages = getReplyMessages();
            
            if (isGroup) {
                const senderNumber = sender.split('@')[0];
                this.targetSlides.forEach(async (targetData, taskId) => {
                    if (taskId.startsWith(from) && (targetData.targetNumber === senderNumber || (targetData.targetJid && targetData.targetJid === sender)) && targetData.active) {
                        try {
                            let outText = targetData.replyText;
                            if (targetData.words?.length) {
                                targetData.idx = (targetData.idx || 0);
                                outText = targetData.words[targetData.idx % targetData.words.length];
                                targetData.idx++;
                            }
                            await this.sock.sendMessage(from, { text: outText }, { quoted: msg });
                        } catch (err) {
                            console.error(`[${this.botId}] Target slide error:`, err.message);
                        }
                    }
                });

                // Auto-delete logic for users in the list
                if (this.autoDeleteUsers.has(from) && this.autoDeleteUsers.get(from).has(sender)) {
                    try {
                        await this.sock.sendMessage(from, {
                            delete: msg.key
                        });
                        return; // Don't process further commands from this user
                    } catch (err) {
                        console.error(`[${this.botId}] Auto-delete error:`, err.message);
                    }
                }

                // Auto-reaction logic
                if (this.activeReactions.has(from)) {
                    const emoji = this.activeReactions.get(from);
                    try {
                        await this.sock.sendMessage(from, {
                            react: {
                                text: emoji,
                                key: msg.key
                            }
                        });
                    } catch (err) {
                        console.error(`[${this.botId}] Auto reaction error:`, err.message);
                    }
                }
            }
            
            let text = msg.message.conversation || 
                      msg.message.extendedTextMessage?.text || 
                      msg.message.imageMessage?.caption || '';

            const originalText = text;
            text = text.trim().toLowerCase();

            const isDM = !isGroup;
            const senderIsAdmin = isAdmin(sender);
            const senderIsSubAdmin = isGroup ? isSubAdmin(sender, from) : false;
            const senderHasPermission = senderIsAdmin || senderIsSubAdmin;

            // ===== ANTILINK (3 warnings = kick) =====
            if (isGroup && !senderHasPermission && groupSettings[from]?.antilink && LINK_REGEX.test(originalText)) {
                try { await this.sock.sendMessage(from, { delete: msg.key }); } catch (e) { console.error('[ANTILINK] delete failed:', e.message); }

                warnings[from] = warnings[from] || {};
                warnings[from][sender] = (warnings[from][sender] || 0) + 1;
                const alCount = warnings[from][sender];

                if (alCount >= 3) {
                    warnings[from][sender] = 0;
                    saveWarnings();
                    await this.sendMessage(from, card('🚫', 'AUTO KICK', [
                        kv('👤', 'user', `@${numOf(sender)}`),
                        kv('⚠️', 'warnings', '3/3'),
                        kv('📛', 'reason', 'link spam'),
                        ok('member removed')
                    ]), [sender]);
                    try { await this.sock.groupParticipantsUpdate(from, [sender], 'remove'); } catch (e) { console.error('[ANTILINK] kick failed:', e.message); }
                } else {
                    saveWarnings();
                    await this.sendMessage(from, card('🚨', 'ANTILINK', [
                        kv('👤', 'user', `@${numOf(sender)}`),
                        kv('⚠️', 'warning', `${alCount}/3`),
                        er('links are not allowed in this group')
                    ]), [sender]);
                }
                return;
            }

            if (isDM && text === '~admin') {
                if (roles.admins.length === 0) {
                    addAdmin(sender);
                    await this.sendMessage(from, replyMessages.youAreNowAdmin);
                } else if (senderIsAdmin) {
                    await this.sendMessage(from, replyMessages.youAreAlreadyAdmin);
                } else {
                    await this.sendMessage(from, replyMessages.adminAlreadyExists);
                }
                return;
            }

            if (isDM && text === '~removeadmin') {
                if (senderIsAdmin) {
                    removeAdmin(sender);
                    await this.sendMessage(from, replyMessages.youAreNoLongerAdmin);
                } else {
                    await this.sendMessage(from, replyMessages.youAreNotAdmin);
                }
                return;
            }

            if (isGroup && text === '~sub' && senderIsAdmin) {
                if (!msg.message.extendedTextMessage?.contextInfo?.participant) {
                    await this.sendMessage(from, replyMessages.replyToSomeone);
                    return;
                }
                const targetJid = msg.message.extendedTextMessage.contextInfo.participant;
                if (addSubAdmin(targetJid, from)) {
                    await this.sendMessage(from, replyMessages.subAdminAdded, [targetJid]);
                } else {
                    await this.sendMessage(from, replyMessages.alreadySubAdmin);
                }
                return;
            }

            if (isGroup && text === '~unsub' && senderIsAdmin) {
                if (!msg.message.extendedTextMessage?.contextInfo?.participant) {
                    await this.sendMessage(from, replyMessages.replyToSomeone);
                    return;
                }
                const targetJid = msg.message.extendedTextMessage.contextInfo.participant;
                if (removeSubAdmin(targetJid, from)) {
                    await this.sendMessage(from, replyMessages.subAdminRemoved, [targetJid]);
                } else {
                    await this.sendMessage(from, replyMessages.notSubAdmin);
                }
                return;
            }

            if (originalText.toLowerCase().startsWith('~delsub ') && senderIsAdmin) {
                const number = originalText.slice(8).trim().replace(/[^0-9]/g, '');
                if (number.length < 10) {
                    await this.sendMessage(from, replyMessages.invalidPhone);
                    return;
                }
                
                if (removeSubAdminByNumber(number)) {
                    await this.sendMessage(from, replyMessages.subAdminRemoved);
                } else {
                    await this.sendMessage(from, replyMessages.notSubAdmin);
                }
                return;
            }

            if (originalText.toLowerCase().startsWith('~pair ') && senderIsAdmin) {
                const number = originalText.slice(6).trim().replace(/[^0-9]/g, '');
                if (number.length < 10) {
                    await this.sendMessage(from, replyMessages.invalidPhone);
                    return;
                }
                
                const result = await this.botManager.addBot(number, from);
                await this.sendMessage(from, result);
                return;
            }

            if (originalText.toLowerCase().startsWith('~unpair ') && senderIsAdmin) {
                const botId = originalText.slice(8).trim().toUpperCase();
                if (!botId) {
                    await this.sendMessage(from, card('⚠️', 'UNPAIR', ['Usage: ~unpair [botId]', 'e.g. ~unpair X1']));
                    return;
                }
                if (!this.botManager.bots.has(botId)) {
                    await this.sendMessage(from, card('❌', 'UNPAIR', [`session id "${botId}" not found`]));
                    return;
                }
                const bot = this.botManager.bots.get(botId);
                const unpairedNumber = bot.phoneNumber;
                try {
                    if (bot.sock) await bot.sock.logout().catch(() => {});
                } catch (e) {}
                try {
                    if (fs.existsSync(bot.authPath)) {
                        fs.rmSync(bot.authPath, { recursive: true, force: true });
                    }
                } catch (e) {}
                await this.botManager.removeBot(botId);
                const unpairMsg = `╭━〔 🖥️ 𝐁ᴏᴛ 𝐔ɴᴘᴀɪʀᴇᴅ 𝐒ᴜᴄᴄᴇssғᴜʟʟʏ 〕━╮\n\n` +
                    `📱 𝐍ᴜᴍʙᴇʀ : "+${unpairedNumber || 'Unknown'}"\n` +
                    `🆔 𝐒ᴇssɪᴏɴ : "${botId}"\n` +
                    `⚡ 𝐒ᴛᴀᴛᴜs : 🔴 𝐎𝐅𝐅𝐋𝐈𝐍𝐄\n` +
                    `🔓 𝐔ɴᴘᴀɪʀ : ✅ 𝐒ᴜᴄᴄᴇssғᴜʟ`;
                await this.sendMessage(from, unpairMsg);
                return;
            }

            if (text === '~botlist' && senderHasPermission) {
                const bots = this.botManager.commandBus.getAllBots();
                const pad2 = (n) => String(n).padStart(2, '0');
                let m = `╭━〔 🖥️ 𝐏ᴀɪʀᴇᴅ 𝐁ᴏᴛs 𝐋ɪsᴛ 〕━╮\n\n`;
                m += `  📊 𝐓ᴏᴛᴀʟ 𝐒ᴇssɪᴏɴs : ${pad2(bots.length)}\n`;
                if (bots.length === 0) {
                    m += `\n  no paired bots found\n`;
                } else {
                    bots.forEach((bot, idx) => {
                        const status = bot.connected ? '🟢 ONLINE' : '🔴 OFFLINE';
                        m += `\n┏━━〔 𝐁𝐎𝐓 ${pad2(idx + 1)} 〕━━┓\n`;
                        m += `┃ 🆔 𝐒ᴇssɪᴏɴs : "${bot.botId}"\n`;
                        m += `┃ 📱 𝐍ᴜᴍʙᴇʀ  : "+${bot.phoneNumber || 'Unknown'}"\n`;
                        m += `┃ ⚡ 𝐒ᴛᴀᴛᴜs  : ${status}\n`;
                        m += `┗━━━━━━━━━━━━━━┛\n`;
                    });
                }
                await this.sendMessage(from, m);
                return;
            }

            if (text === '~ping' && senderHasPermission) {
                const startTime = Date.now();
                await this.sendMessage(from, replyMessages.pinging);
                const latency = Date.now() - startTime;
                await this.sendMessage(from, card('🏓', 'PING', [kv('⚡', 'Latency', `${styleText(String(latency))} ${styleText('ms')}`)]));
                return;
            }

            if (text === '~botalive' && senderHasPermission) {
                await this.sendMessage(from, replyMessages.botAlive);
                return;
            }

            if (text === '~cwords' && senderHasPermission) {
                const wordLines = CONSTANT_WORDS.map((word, index) => `${index + 1}. ${word}`);
                await this.sendMessage(from, card('📝', 'CONSTANT TEXTS', [kv('📊', 'total', CONSTANT_WORDS.length), ...wordLines]));
                return;
            }

            if (text === '~menu' && senderHasPermission) {
                try {
                    const bannerPath = `${DATA_DIR}/menu_banner.jpg`;
                    const bannerVideoPath = `${DATA_DIR}/menu_banner.mp4`;
                    const bannerGifPath = `${DATA_DIR}/menu_banner_gif.mp4`;
                    if (fs.existsSync(bannerGifPath)) {
                        // animated banner (auto-plays and loops, no sound)
                        await this.sock.sendMessage(from, {
                            video: fs.readFileSync(bannerGifPath),
                            mimetype: 'video/mp4',
                            gifPlayback: true,
                            caption: getRogueMenu()
                        });
                    } else if (fs.existsSync(bannerVideoPath)) {
                        // video banner (normal video, so the sound plays)
                        await this.sock.sendMessage(from, {
                            video: fs.readFileSync(bannerVideoPath),
                            mimetype: 'video/mp4',
                            caption: getRogueMenu()
                        });
                    } else {
                        const bannerImage = fs.existsSync(bannerPath)
                            ? fs.readFileSync(bannerPath)
                            : { url: 'https://raw.githubusercontent.com/lorensocutee-cpu/pfp/main/IMG_20260403_234355_078.jpg' };
                        await this.sock.sendMessage(from, {
                            image: bannerImage,
                            caption: getRogueMenu()
                        });
                    }
                } catch (err) {
                    console.error('[MENU] Image send failed, falling back to text-only menu:', err.message);
                    await this.sendMessage(from, getRogueMenu());
                }
                return;
            }

            if (!senderHasPermission) return;

            if (text === '~picspam') {
                if (!isGroup) {
                    await this.sendMessage(from, replyMessages.useInGroup);
                    return;
                }
                
                const quotedMessage = msg.message.extendedTextMessage?.contextInfo?.quotedMessage;
                if (!quotedMessage?.imageMessage) {
                    await this.sendMessage(from, replyMessages.replyToPic);
                    return;
                }
                
                try {
                    const buffer = await downloadMediaMessage(
                        { message: quotedMessage, key: msg.key },
                        'buffer',
                        {},
                        { logger: pino({ level: 'silent' }), reuploadRequest: this.sock.updateMediaMessage }
                    );
                    
                    await this.botManager.commandBus.broadcastCommand('start_pic_spam', { 
                        from, 
                        imageBuffer: buffer 
                    }, this.botId);
                } catch (err) {
                    console.error('Error downloading image:', err);
                    await this.sendMessage(from, replyMessages.replyToPic);
                }
                return;
            }

            if (text === '~stoppic') {
                if (!isGroup) {
                    await this.sendMessage(from, replyMessages.useInGroup);
                    return;
                }
                await this.botManager.commandBus.broadcastCommand('stop_pic_spam', { from }, this.botId);
                return;
            }

            if (originalText.toLowerCase().startsWith('~spam ')) {
                if (!isGroup) {
                    await this.sendMessage(from, replyMessages.useInGroup);
                    return;
                }
                
                const parts = originalText.split(' ');
                let delayVal = 100;
                let spamText = '';
                
                if (parts.length > 2 && !isNaN(parseInt(parts[1]))) {
                    delayVal = parseInt(parts[1]);
                    spamText = parts.slice(2).join(' ').trim();
                } else {
                    spamText = originalText.slice(6).trim();
                }

                if (!spamText) {
                    await this.sendMessage(from, replyMessages.provideText);
                    return;
                }
                
                await this.botManager.commandBus.broadcastCommand('start_text_spam', { 
                    from, 
                    spamText,
                    delay: delayVal
                }, this.botId);
                return;
            }

            if (text === '~stopspam') {
                if (!isGroup) {
                    await this.sendMessage(from, replyMessages.useInGroup);
                    return;
                }
                await this.botManager.commandBus.broadcastCommand('stop_text_spam', { from }, this.botId);
                return;
            }

            if (text.startsWith('~picspam')) {
                if (!isGroup) {
                    await this.sendMessage(from, replyMessages.useInGroup);
                    return;
                }

                const parts = text.split(' ');
                let delayVal = 100;
                if (parts.length > 1 && !isNaN(parseInt(parts[1]))) {
                    delayVal = parseInt(parts[1]);
                }

                const quoted = msg.message.extendedTextMessage?.contextInfo?.quotedMessage || msg.message.imageMessage;
                if (!quoted) {
                    await this.sendMessage(from, replyMessages.replyToPic);
                    return;
                }

                const imageBuffer = await downloadMediaMessage(msg, 'buffer', {}, { logger: pino({ level: 'silent' }), reuploadRequest: this.sock.updateMediaMessage });
                
                await this.botManager.commandBus.broadcastCommand('start_pic_spam', { 
                    from, 
                    imageBuffer,
                    delay: delayVal
                }, this.botId);
                return;
            }

            if (text === '~tspam' || text.startsWith('~tspam ') || text.startsWith('~tspam\n')) {
                if (!isGroup) {
                    await this.sendMessage(from, replyMessages.useInGroup);
                    return;
                }
                let tsRest = originalText.trim().replace(/^~tspam\s*/i, '');
                let tsTpl = 0;
                const tsM = tsRest.match(/^(\d+)\s+([\s\S]+)$/);
                if (tsM && parseInt(tsM[1], 10) >= 1 && parseInt(tsM[1], 10) <= TSPAM_TEMPLATES.length) {
                    tsTpl = parseInt(tsM[1], 10);
                    tsRest = tsM[2].trim();
                }
                if (!tsRest) {
                    await this.sendMessage(from, replyMessages.usageOf(`~tspam [1-${TSPAM_TEMPLATES.length}] [name]`));
                    return;
                }
                // name -> bot font (𝐂ᴀsɪᴇ); all-lowercase words get a capital first letter
                const tsName = convertToCustomFont(
                    tsRest.split(' ').map(w => (w && w === w.toLowerCase()) ? w.charAt(0).toUpperCase() + w.slice(1) : w).join(' ')
                );
                await this.botManager.commandBus.broadcastCommand('start_tspam', { from, name: tsName, tpl: tsTpl }, this.botId);
                return;
            }

            if (text === '~stoptspam') {
                if (!isGroup) {
                    await this.sendMessage(from, replyMessages.useInGroup);
                    return;
                }
                await this.botManager.commandBus.broadcastCommand('stop_tspam', { from }, this.botId);
                return;
            }

            if (text === '~anc' || text.startsWith('~anc ') || text.startsWith('~anc\n')) {
                if (!isGroup) {
                    await this.sendMessage(from, replyMessages.useInGroup);
                    return;
                }
                let ancRest = originalText.trim().replace(/^~anc\s*/i, '');
                let ancTpl = 0;
                const ancM = ancRest.match(/^(\d+)\s+([\s\S]+)$/);
                if (ancM && ANCPAM_TEMPLATES.some(t => t.id === parseInt(ancM[1], 10))) {
                    ancTpl = parseInt(ancM[1], 10);
                    ancRest = ancM[2].trim();
                }
                if (!ancRest) {
                    await this.sendMessage(from, replyMessages.usageOf(`~anc [${ANCPAM_TEMPLATES.map(t => t.id).join('/')}] [name]`));
                    return;
                }
                // name -> bot font (𝐂ᴀsɪᴇ); all-lowercase words get a capital first letter
                const ancName = convertToCustomFont(
                    ancRest.split(' ').map(w => (w && w === w.toLowerCase()) ? w.charAt(0).toUpperCase() + w.slice(1) : w).join(' ')
                );
                await this.botManager.commandBus.broadcastCommand('start_anc', { from, name: ancName, tpl: ancTpl }, this.botId);
                return;
            }

            if (text === '~stopanc') {
                if (!isGroup) {
                    await this.sendMessage(from, replyMessages.useInGroup);
                    return;
                }
                await this.botManager.commandBus.broadcastCommand('stop_anc', { from }, this.botId);
                return;
            }

            if (text === '~reply') {
                if (!isGroup) {
                    await this.sendMessage(from, replyMessages.useInGroup);
                    return;
                }
                const swCtx = msg.message.extendedTextMessage?.contextInfo;
                const swTarget = swCtx?.participant;
                if (!swTarget) {
                    await this.sendMessage(from, replyMessages.replyToSomeone);
                    return;
                }
                if (isAdmin(swTarget) || isSubAdmin(swTarget, from)) {
                    await this.sendMessage(from, card('🛡️', 'PROTECTED', [er('you cannot target an admin')]));
                    return;
                }
                await this.botManager.commandBus.broadcastCommand('set_target_slide', {
                    from,
                    targetNumber: swTarget.split('@')[0].split(':')[0],
                    targetJid: swTarget,
                    replyText: '(swipe words)',
                    swipeWords: true
                }, this.botId);
                return;
            }

            if (text === '~swipe' || originalText.toLowerCase().startsWith('~swipe ')) {
                if (!isGroup) {
                    await this.sendMessage(from, replyMessages.useInGroup);
                    return;
                }
                
                const quotedMessage = msg.message.extendedTextMessage?.contextInfo;
                if (!quotedMessage?.stanzaId) {
                    await this.sendMessage(from, replyMessages.replyToSomeone);
                    return;
                }
                
                // bare ~swipe => uses the ~reply lines (SWIPE_WORDS), no waiting for the target
                const swipeText = originalText.slice(6).trim();
                
                await this.botManager.commandBus.broadcastCommand('start_swipe_spam', { 
                    from, 
                    swipeText,
                    quotedMsgId: quotedMessage.stanzaId,
                    quotedParticipant: quotedMessage.participant,
                    quotedContent: quotedMessage.quotedMessage || null
                }, this.botId);
                return;
            }

            if (text === '~stopswipe') {
                if (!isGroup) {
                    await this.sendMessage(from, replyMessages.useInGroup);
                    return;
                }
                await this.botManager.commandBus.broadcastCommand('stop_swipe_spam', { from }, this.botId);
                return;
            }

            if (text === '~stopreply') {
                if (!isGroup) {
                    await this.sendMessage(from, replyMessages.useInGroup);
                    return;
                }
                const stopSwCtx = msg.message.extendedTextMessage?.contextInfo?.participant;
                await this.botManager.commandBus.broadcastCommand('remove_swipe_targets', {
                    from,
                    targetNumber: stopSwCtx ? stopSwCtx.split('@')[0].split(':')[0] : null
                }, this.botId);
                return;
            }

            if (originalText.toLowerCase().startsWith('~react ')) {
                if (!isGroup) {
                    await this.sendMessage(from, replyMessages.useInGroup);
                    return;
                }

                if (!senderHasPermission) {
                    await this.sendMessage(from, replyMessages.youAreNotAdmin);
                    return;
                }

                const emoji = originalText.slice(7).trim();
                if (!emoji) {
                    await this.sendMessage(from, replyMessages.usageOf(`~react [emoji]`));
                    return;
                }

                await this.botManager.commandBus.broadcastCommand('enable_auto_react', {
                    from,
                    emoji
                }, this.botId);
                await this.sendMessage(from, card('🎋', 'REACTION', [ok('auto reaction enabled'), kv('😀', 'emoji', emoji)]));
                return;
            }

            if (text === '~stopreact') {
                if (!isGroup) {
                    await this.sendMessage(from, replyMessages.useInGroup);
                    return;
                }

                if (!senderHasPermission) {
                    await this.sendMessage(from, replyMessages.youAreNotAdmin);
                    return;
                }

                await this.botManager.commandBus.broadcastCommand('stop_react', { from }, this.botId);
                await this.sendMessage(from, card('🎋', 'REACTION', [ok('reactions disabled')]));
                return;
            }

            if (text === '~mute' || text.startsWith('~mute ')) {
                if (!isGroup) {
                    await this.sendMessage(from, replyMessages.useInGroup);
                    return;
                }

                if (!senderHasPermission) {
                    await this.sendMessage(from, replyMessages.youAreNotAdmin);
                    return;
                }

                const mentionedJid = msg.message.extendedTextMessage?.contextInfo?.mentionedJid?.[0] ||
                                   msg.message.extendedTextMessage?.contextInfo?.participant;

                if (!mentionedJid) {
                    await this.sendMessage(from, card('👤', 'MENTION', [wr('mention a user')]));
                    return;
                }

                if (!this.autoDeleteUsers.has(from)) {
                    this.autoDeleteUsers.set(from, new Set());
                }

                this.autoDeleteUsers.get(from).add(mentionedJid);
                await this.sendMessage(from, card('🔇', 'MUTE SYSTEM', [ok('user muted, messages will be deleted')]));
                return;
            }

            if (text === '~unmute' || text.startsWith('~unmute ')) {
                if (!isGroup) {
                    await this.sendMessage(from, replyMessages.useInGroup);
                    return;
                }

                if (!senderHasPermission) {
                    await this.sendMessage(from, replyMessages.youAreNotAdmin);
                    return;
                }

                const mentionedJid = msg.message.extendedTextMessage?.contextInfo?.mentionedJid?.[0] ||
                                   msg.message.extendedTextMessage?.contextInfo?.participant;

                if (!mentionedJid) {
                    await this.sendMessage(from, card('👤', 'MENTION', [wr('mention a user')]));
                    return;
                }

                if (this.autoDeleteUsers.has(from)) {
                    this.autoDeleteUsers.get(from).delete(mentionedJid);
                    if (this.autoDeleteUsers.get(from).size === 0) {
                        this.autoDeleteUsers.delete(from);
                    }
                }

                await this.sendMessage(from, card('🔊', 'MUTE SYSTEM', [ok('user unmuted')]));
                return;
            }

            // ---- ~welcome on/off  &  ~swelcome [text]  &  ~rwelcome (reset) ----
            if (text === '~welcome' || text.startsWith('~welcome ')) {
                if (!isGroup) {
                    await this.sendMessage(from, replyMessages.useInGroup);
                    return;
                }
                if (!senderHasPermission) {
                    await this.sendMessage(from, replyMessages.youAreNotAdmin);
                    return;
                }
                const wState = text.split(/\s+/)[1] || '';
                if (!['on', 'off'].includes(wState)) {
                    await this.sendMessage(from, replyMessages.usageOf('~welcome on/off'));
                    return;
                }
                groupSettings[from] = groupSettings[from] || {};
                groupSettings[from].welcome = groupSettings[from].welcome || {};
                groupSettings[from].welcome.enabled = wState === 'on';
                saveGroupSettings();
                await this.sendMessage(from, wState === 'on'
                    ? card('🎀', 'WELCOME', [ok('welcome: enabled in this group'), wr('change message with ~swelcome [text]')])
                    : card('🎀', 'WELCOME', [ok('welcome: disabled in this group')]));
                return;
            }

            if (text === '~swelcome' || text.startsWith('~swelcome ') || text.startsWith('~swelcome\n')) {
                if (!isGroup) {
                    await this.sendMessage(from, replyMessages.useInGroup);
                    return;
                }
                if (!senderHasPermission) {
                    await this.sendMessage(from, replyMessages.youAreNotAdmin);
                    return;
                }
                const newWelcome = originalText.trim().replace(/^~swelcome\s*/i, '').trim();
                if (!newWelcome) {
                    await this.sendMessage(from, replyMessages.usageOf('~swelcome [text]  (@user, @gcname)'));
                    return;
                }
                groupSettings[from] = groupSettings[from] || {};
                groupSettings[from].welcome = groupSettings[from].welcome || {};
                if (newWelcome.toLowerCase() === 'reset') {
                    delete groupSettings[from].welcome.text; // back to the default cute welcome
                    saveGroupSettings();
                    await this.sendMessage(from, card('🎀', 'SET WELCOME', [ok('welcome reset to default')]));
                    return;
                }
                groupSettings[from].welcome.text = newWelcome; // overwrites the previous message
                saveGroupSettings();
                const on = groupSettings[from].welcome.enabled;
                await this.sendMessage(from, card('🎀', 'SET WELCOME', [
                    ok('new welcome message saved'),
                    ...(on ? [] : [wr('welcome is off here, use ~welcome on')])
                ]));
                return;
            }

            if (text === '~rwelcome') {
                if (!isGroup) {
                    await this.sendMessage(from, replyMessages.useInGroup);
                    return;
                }
                if (!senderHasPermission) {
                    await this.sendMessage(from, replyMessages.youAreNotAdmin);
                    return;
                }
                groupSettings[from] = groupSettings[from] || {};
                groupSettings[from].welcome = groupSettings[from].welcome || {};
                delete groupSettings[from].welcome.text; // back to the default cute welcome
                saveGroupSettings();
                await this.sendMessage(from, card('🎀', 'SET WELCOME', [ok('welcome reset to default')]));
                return;
            }

            // ===== GROUP / MEDIA TOOLS =====
            const ctxG = msg.message.extendedTextMessage?.contextInfo;
            const argsG = originalText.trim().split(/ +/).slice(1);
            const queryG = argsG.join(' ');
            const isCmdG = (c) => text === c || text.startsWith(c + ' ');
            const groupTarget = ctxG?.participant || ctxG?.mentionedJid?.[0] || null;

            // ---- ~song (JioSaavn API) ----
            if (isCmdG('~song')) {
                if (!queryG) {
                    await this.sendMessage(from, replyMessages.usageOf('~song [song name]'));
                    return;
                }
                const decodeHtml = (t) => String(t ?? '')
                    .replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/&#0?39;/g, "'")
                    .replace(/&lt;/g, '<').replace(/&gt;/g, '>').trim();

                await this.sendMessage(from, card('🎵', 'SONG', [kv('🔍', 'searching', decodeHtml(queryG)), wr('please wait...')]));

                try {
                    // 1) search
                    const sres = await fetch(`https://saavnapi-nine.vercel.app/result/?query=${encodeURIComponent(queryG)}`, {
                        headers: { 'User-Agent': 'Mozilla/5.0' },
                        signal: AbortSignal.timeout(25000)
                    });
                    if (!sres.ok) throw new Error(`search http ${sres.status}`);
                    const sdata = await sres.json();
                    const results = Array.isArray(sdata) ? sdata : (sdata?.data?.results || sdata?.results || sdata?.data || []);
                    const sg = Array.isArray(results) ? results[0] : null;
                    if (!sg) {
                        await this.sendMessage(from, card('🎵', 'SONG', [er('song not found'), wr('try: ~song name artist')]));
                        return;
                    }

                    // 2) song details + direct media url
                    const joinNames = (v) => Array.isArray(v) ? v.map(x => x?.name || x).join(', ') : (v?.name || v);
                    const title = decodeHtml(sg.song || sg.name || sg.title || queryG);
                    const artist = decodeHtml(joinNames(sg.singers || sg.primary_artists || sg.primaryArtists || sg.artist || sg.music) || 'Unknown');
                    const album = decodeHtml(sg.album?.name || sg.album || 'Unknown');
                    const year = sg.year || '—';
                    const language = sg.language ? String(sg.language) : '—';
                    const durSec = parseInt(sg.duration, 10);
                    const durText = isNaN(durSec) ? '—' : `${Math.floor(durSec / 60)}:${String(durSec % 60).padStart(2, '0')}`;
                    const mediaUrl = sg.media_url || sg.download_url || (Array.isArray(sg.downloadUrl) ? sg.downloadUrl[sg.downloadUrl.length - 1]?.url : null);
                    let imageUrl = Array.isArray(sg.image) ? sg.image[sg.image.length - 1]?.url || sg.image[sg.image.length - 1] : sg.image;
                    if (typeof imageUrl === 'string') imageUrl = imageUrl.replace(/150x150|50x50/g, '500x500');

                    if (!mediaUrl) {
                        await this.sendMessage(from, card('🎵', 'SONG', [er('no audio link found for this song')]));
                        return;
                    }

                    const songCaption = card('🎵', 'SONG', [
                        kv('🎶', 'title', title),
                        kv('🎤', 'artist', artist),
                        kv('💿', 'album', album),
                        kv('📅', 'year', year),
                        kv('⏱️', 'duration', durText),
                        kv('🌐', 'language', language),
                        ok('sending audio...')
                    ]);

                    // 3) album art + details
                    let artBuffer = null;
                    if (imageUrl) {
                        try {
                            const ires = await fetch(imageUrl, { signal: AbortSignal.timeout(20000) });
                            if (ires.ok) artBuffer = Buffer.from(await ires.arrayBuffer());
                        } catch (e) { console.error('[SONG] album art failed:', e.message); }
                    }
                    if (artBuffer) await this.sock.sendMessage(from, { image: artBuffer, caption: songCaption }, { quoted: msg });
                    else await this.sock.sendMessage(from, { text: songCaption }, { quoted: msg });

                    // 4) full audio
                    const ares = await fetch(mediaUrl, { headers: { 'User-Agent': 'Mozilla/5.0' }, signal: AbortSignal.timeout(120000) });
                    if (!ares.ok) throw new Error(`audio http ${ares.status}`);
                    const audioBuffer = Buffer.from(await ares.arrayBuffer());
                    const isMp3 = /\.mp3(\?|$)/i.test(mediaUrl);
                    await this.sock.sendMessage(from, {
                        audio: audioBuffer,
                        mimetype: isMp3 ? 'audio/mpeg' : 'audio/mp4',
                        fileName: `${title}.${isMp3 ? 'mp3' : 'm4a'}`
                    }, { quoted: msg });
                } catch (e) {
                    console.error('[SONG] failed:', e.message);
                    await this.sendMessage(from, card('🎵', 'SONG', [er('song failed, try again'), wr('check the name and try later')]));
                }
                return;
            }

            // ---- ~weather ----
            if (isCmdG('~weather')) {
                if (!queryG) {
                    await this.sendMessage(from, replyMessages.usageOf('~weather [city]'));
                    return;
                }
                try {
                    const wres = await fetch(`https://wttr.in/${encodeURIComponent(queryG)}?format=j1`, {
                        headers: { 'User-Agent': 'curl/8.0' },
                        signal: AbortSignal.timeout(15000)
                    });
                    const data = await wres.json();
                    const area = data.nearest_area?.[0];
                    const cur = data.current_condition?.[0];
                    const today = data.weather?.[0];
                    const astro = today?.astronomy?.[0];

                    if (!area || !cur) {
                        await this.sendMessage(from, card('🌦️', 'WEATHER', [er(`city not found: ${queryG}`)]));
                        return;
                    }

                    const condText = cur.weatherDesc?.[0]?.value || 'N/A';
                    const forecastLines = (data.weather || []).map(d => {
                        const dateStr = new Date(d.date).toLocaleDateString('en-IN', { weekday: 'short', day: '2-digit', month: 'short' });
                        const hourly = d.hourly || [];
                        const midday = hourly[Math.floor(hourly.length / 2)] || hourly[0] || {};
                        const desc = midday.weatherDesc?.[0]?.value || 'N/A';
                        const avgRain = hourly.length ? Math.round(hourly.reduce((a, h) => a + Number(h.chanceofrain || 0), 0) / hourly.length) : 'N/A';
                        const avgHumidity = hourly.length ? Math.round(hourly.reduce((a, h) => a + Number(h.humidity || 0), 0) / hourly.length) : 'N/A';
                        return `│  📆 ${dateStr} : ${d.mintempC}°C - ${d.maxtempC}°C, ${desc}\n│     🌧️ Rain ${avgRain}% • 💧 Humidity ${avgHumidity}%`;
                    }).join('\n│\n');

                    const wText =
`╭─❰ 🌦️ 𝐖ᴇᴀᴛʜᴇʀ 𝐑ᴇᴘᴏʀᴛ ❱────────────╮
│
│  📍 𝐋ᴏᴄᴀᴛɪᴏɴ  : ${area.areaName?.[0]?.value || queryG}, ${area.region?.[0]?.value ? area.region[0].value + ', ' : ''}${area.country?.[0]?.value || ''}
│  🕐 𝐔ᴘᴅᴀᴛᴇᴅ   : ${cur.localObsDateTime || 'N/A'}
│
╰──────────────────────────────╯

╭─❰ ${condText.includes('Rain') ? '🌧️' : condText.includes('Cloud') ? '☁️' : condText.includes('Sun') || condText.includes('Clear') ? '☀️' : '🌤️'} 𝐂ᴜʀʀᴇɴᴛ ❱───────────────────╮
│
│  ✨ 𝐂ᴏɴᴅɪᴛɪᴏɴ  : ${condText}
│  🌡️ 𝐓ᴇᴍᴘ       : ${cur.temp_C}°C (${cur.temp_F}°F)
│  🤔 𝐅ᴇᴇʟs 𝐋ɪᴋᴇ  : ${cur.FeelsLikeC}°C (${cur.FeelsLikeF}°F)
│  💧 𝐇ᴜᴍɪᴅɪᴛʏ   : ${cur.humidity}%
│  💨 𝐖ɪɴᴅ       : ${cur.windspeedKmph} km/h ${cur.winddir16Point}
│  📊 𝐏ʀᴇssᴜʀᴇ   : ${cur.pressure} mb
│  👁️ 𝐕ɪsɪʙɪʟɪᴛʏ : ${cur.visibility} km
│  ☁️ 𝐂ʟᴏᴜᴅ 𝐂ᴏᴠᴇʀ : ${cur.cloudcover}%
│  🌧️ 𝐏ʀᴇᴄɪᴘ      : ${cur.precipMM} mm
│  🔆 𝐔𝐕 𝐈ɴᴅᴇx    : ${cur.uvIndex}
│
╰──────────────────────────────╯

╭─❰ 🌙 𝐀sᴛʀᴏ ❱───────────────────╮
│
│  🌅 𝐒ᴜɴʀɪsᴇ  : ${astro?.sunrise || 'N/A'}
│  🌇 𝐒ᴜɴsᴇᴛ   : ${astro?.sunset || 'N/A'}
│  🌙 𝐌ᴏᴏɴʀɪsᴇ : ${astro?.moonrise || 'N/A'}
│  🌘 𝐌ᴏᴏɴsᴇᴛ  : ${astro?.moonset || 'N/A'}
│  🌗 𝐏ʜᴀsᴇ     : ${astro?.moon_phase || 'N/A'}
│  💡 𝐋ɪᴛ       : ${astro?.moon_illumination || 'N/A'}%
│
╰──────────────────────────────╯

╭─❰ 📅 𝟑-𝐃ᴀʏ 𝐅ᴏʀᴇᴄᴀsᴛ ❱───────────╮
│
${forecastLines}
│
╰──────────────────────────────╯

『⊰ ˚𓍼 ꨄ𝐏⃝ʀɪʏᴀɴsʜᴜ ᯓ 𝐔⃝ʟᴛʀᴀ 🪽』
        ✦ 𝐕𝟐𝟑 • 𝐖ᴇᴀᴛʜᴇʀ 𝐑ᴇᴘᴏʀᴛ ✦`;
                    await this.sock.sendMessage(from, { text: wText }, { quoted: msg });
                } catch (e) {
                    console.error('[WEATHER] failed:', e.message);
                    await this.sendMessage(from, card('🌦️', 'WEATHER', [er('failed to fetch weather, try later')]));
                }
                return;
            }

            // ---- ~imagine ----
            if (isCmdG('~imagine')) {
                if (!queryG) {
                    await this.sendMessage(from, replyMessages.usageOf('~imagine [prompt]'));
                    return;
                }
                await this.sendMessage(from, card('🎨', 'IMAGINE', [kv('💭', 'prompt', queryG), wr('generating image...')]));
                try {
                    const ires = await fetch(`https://image.pollinations.ai/prompt/${encodeURIComponent(queryG)}?width=1024&height=1024&nologo=true`, {
                        signal: AbortSignal.timeout(60000)
                    });
                    if (!ires.ok) throw new Error(`http ${ires.status}`);
                    const imgBuffer = Buffer.from(await ires.arrayBuffer());
                    await this.sock.sendMessage(from, { image: imgBuffer, caption: `🖼️ *${queryG}*\n\n${FOOTER}` }, { quoted: msg });
                } catch (e) {
                    console.error('[IMAGINE] failed:', e.message);
                    await this.sendMessage(from, card('🎨', 'IMAGINE', [er('failed to generate image, try another prompt')]));
                }
                return;
            }

            // ---- ~pic ----
            if (isCmdG('~pic')) {
                if (!queryG) {
                    await this.sendMessage(from, replyMessages.usageOf('~pic [text]'));
                    return;
                }
                await this.sendMessage(from, card('🎨', 'PIC GENERATOR', [kv('🎨', 'prompt', queryG), kv('🔤', 'font', 'arial'), kv('📰', 'size', '640 × 640'), wr('generating...')]));
                try {
                    const { createCanvas } = await getPicCanvasLib();
                    const size = 640;
                    const canvas = createCanvas(size, size);
                    const ctx = canvas.getContext('2d');
                    ctx.fillStyle = '#FFFFFF';
                    ctx.fillRect(0, 0, size, size);
                    ctx.fillStyle = '#000000';
                    ctx.textAlign = 'center';
                    ctx.textBaseline = 'middle';

                    const maxWidth = size - 60;
                    let fontSize = 64;
                    const wrapText = (t, fSize) => {
                        ctx.font = `bold ${fSize}px "${picFontFamily}"`;
                        const words = t.split(' ');
                        const lines = [];
                        let line = '';
                        for (const word of words) {
                            const test = line ? `${line} ${word}` : word;
                            if (ctx.measureText(test).width > maxWidth && line) { lines.push(line); line = word; }
                            else line = test;
                        }
                        if (line) lines.push(line);
                        return lines;
                    };

                    let lines = wrapText(queryG, fontSize);
                    while (lines.length * (fontSize * 1.2) > size - 60 && fontSize > 20) {
                        fontSize -= 4;
                        lines = wrapText(queryG, fontSize);
                    }
                    const lineHeight = fontSize * 1.2;
                    let y = (size - lines.length * lineHeight) / 2 + lineHeight / 2;
                    ctx.font = `bold ${fontSize}px "${picFontFamily}"`;
                    for (const line of lines) { ctx.fillText(line, size / 2, y); y += lineHeight; }

                    await this.sock.sendMessage(from, {
                        image: canvas.toBuffer('image/png'),
                        caption: `🎨 *${queryG}*\n🔤 Font: Arial • ⬛ Color: Black\n📰 Size: 640 × 640\n\n${FOOTER}`
                    }, { quoted: msg });
                } catch (e) {
                    console.error('[PIC] failed:', e.message);
                    await this.sendMessage(from, card('🎨', 'PIC GENERATOR', [er('failed (npm i @napi-rs/canvas), try again')]));
                }
                return;
            }

            // ---- ~lyrics ----
            if (isCmdG('~lyrics')) {
                if (!queryG) {
                    await this.sendMessage(from, replyMessages.usageOf('~lyrics [artist - song]'));
                    return;
                }
                try {
                    const searchTerm = queryG.includes(' - ') ? queryG.split(' - ')[1].trim() : queryG;
                    let lyricsText = null, foundTitle = null, foundArtist = null;
                    const jioHeaders = { 'User-Agent': 'Mozilla/5.0', 'Referer': 'https://www.jiosaavn.com/' };

                    // Source 1: JioSaavn (Hindi/Bollywood)
                    try {
                        const sres = await fetch(`https://www.jiosaavn.com/api.php?${new URLSearchParams({ __call: 'autocomplete.get', query: searchTerm, _format: 'json', _marker: '0', ctx: 'web6dot0' })}`, { headers: jioHeaders, signal: AbortSignal.timeout(15000) });
                        const searchData = await sres.json();
                        for (const sg of (searchData?.songs?.data || [])) {
                            if (!sg?.id) continue;
                            try {
                                const lres = await fetch(`https://www.jiosaavn.com/api.php?${new URLSearchParams({ __call: 'lyrics.getLyrics', lyrics_id: sg.id, ctx: 'web6dot0', api_version: '4', _format: 'json' })}`, { headers: jioHeaders, signal: AbortSignal.timeout(15000) });
                                const lyr = await lres.json();
                                if (lyr?.lyrics) {
                                    lyricsText = lyr.lyrics.replace(/<br\s*\/?>/gi, '\n').trim();
                                    foundTitle = sg.title || searchTerm;
                                    foundArtist = sg.singers || sg.subtitle || sg.music || 'Unknown';
                                    break;
                                }
                            } catch { continue; }
                        }
                    } catch (e) { console.error('JioSaavn lyrics failed:', e.message); }

                    // Source 2: lyrics.ovh (English / international)
                    if (!lyricsText) {
                        let artist, title;
                        if (queryG.includes(' - ')) {
                            [artist, title] = queryG.split(' - ').map(x => x.trim());
                        } else {
                            try {
                                const sug = await (await fetch(`https://api.lyrics.ovh/suggest/${encodeURIComponent(queryG)}`, { signal: AbortSignal.timeout(15000) })).json();
                                artist = sug?.data?.[0]?.artist?.name;
                                title = sug?.data?.[0]?.title;
                            } catch {}
                        }
                        if (artist && title) {
                            try {
                                const ores = await fetch(`https://api.lyrics.ovh/v1/${encodeURIComponent(artist)}/${encodeURIComponent(title)}`, { signal: AbortSignal.timeout(20000) });
                                const od = await ores.json();
                                if (od?.lyrics) { lyricsText = od.lyrics.trim(); foundTitle = title; foundArtist = artist; }
                            } catch {}
                        }
                    }

                    if (!lyricsText) {
                        await this.sendMessage(from, card('🎧', 'LYRICS', [er(`lyrics not found for ${searchTerm}`), wr('try: ~lyrics artist - song')]));
                        return;
                    }

                    const lHeader =
`╭━━━〔 🎧 𝐋ʏʀɪᴄs 〕━━━━━━━━━━━━╮
┃
┃  🎵 𝐓ɪᴛʟᴇ  ─  ${foundTitle}
┃  🎤 𝐀ʀᴛɪsᴛ ─  ${foundArtist}
┃
╰━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━╯

╭─〔 🎶 𝐋ʏʀɪᴄs 〕
│
`;
                    const lBody = lyricsText.split('\n').map(l => `│  ${l}`).join('\n');
                    const fullText = lHeader + lBody + `\n│\n╰──────────────────────────────\n\n${FOOTER}`;

                    const chunks = [];
                    let curChunk = '';
                    for (const line of fullText.split('\n')) {
                        if ((curChunk + line).length > 3900) { chunks.push(curChunk); curChunk = ''; }
                        curChunk += line + '\n';
                    }
                    if (curChunk) chunks.push(curChunk);
                    for (const c of chunks) await this.sock.sendMessage(from, { text: c }, { quoted: msg });
                } catch (e) {
                    console.error('[LYRICS] failed:', e.message);
                    await this.sendMessage(from, card('🎧', 'LYRICS', [er('lyrics fetch failed'), wr('try: ~lyrics artist - song')]));
                }
                return;
            }

            // ---- ~view (view-once bypass) ----
            if (text === '~view') {
                const qm = ctxG?.quotedMessage;
                const quotedVO = qm?.viewOnceMessage?.message
                    || qm?.viewOnceMessageV2?.message
                    || qm?.viewOnceMessageV2Extension?.message
                    || ((qm?.imageMessage?.viewOnce || qm?.videoMessage?.viewOnce || qm?.audioMessage?.viewOnce) ? qm : null)
                    || ((qm?.messageContextInfo?.messageSecret && (qm?.imageMessage || qm?.videoMessage || qm?.audioMessage)) ? qm : null);

                let vBuffer, vType, vCaption;
                if (quotedVO) {
                    try {
                        vType = quotedVO.videoMessage ? 'video' : quotedVO.audioMessage ? 'audio' : 'image';
                        const node = { key: { ...msg.key, id: ctxG.stanzaId || msg.key.id }, message: quotedVO };
                        vBuffer = await downloadMediaMessage(node, 'buffer', {});
                        vCaption = quotedVO[`${vType}Message`]?.caption || '';
                    } catch (e) {}
                }
                if (!vBuffer) {
                    const cached = viewOnceCache.get(from);
                    if (cached) ({ buffer: vBuffer, type: vType, caption: vCaption } = cached);
                }
                if (!vBuffer) {
                    await this.sendMessage(from, card('👁️', 'VIEW-ONCE', [er('no view-once media found yet'), wr('it is captured automatically when it arrives, then send ~view')]));
                    return;
                }

                const typeLabel = vType === 'video' ? '𝐕ɪᴅᴇᴏ' : vType === 'audio' ? '𝐕ᴏɪᴄᴇ 𝐍ᴏᴛᴇ' : '𝐏ʜᴏᴛᴏ';
                const payload = vType === 'video' ? { video: vBuffer, caption: vCaption }
                    : vType === 'audio' ? { audio: vBuffer, mimetype: 'audio/ogg; codecs=opus', ptt: true }
                    : { image: vBuffer, caption: vCaption };
                await this.sock.sendMessage(from, payload);

                await this.sock.sendMessage(from, { text: `╭━━━━━━━━━━〔 👁️ 𝐕ɪᴇᴡ-𝐎ɴᴄᴇ 𝐒ᴛᴀᴛᴜs 〕━━━━━━━━━━╮
┃
┃  👁️ *𝐁ʏᴘᴀss 𝐂ᴏᴍᴘʟᴇᴛᴇ*
┃
┃  ⚡ *𝐂ᴏᴍᴍᴀɴᴅ* : *~view*
┃  🎬 *𝐌ᴇᴅɪᴀ 𝐓ʏᴘᴇ* : ${typeLabel}
┃
┃  📥 *𝐒ᴏᴜʀᴄᴇ*  : 𝐂ᴀᴘᴛᴜʀᴇᴅ 𝐀ᴜᴛᴏᴍᴀᴛɪᴄᴀʟʟʏ
┃  📤 *𝐎ᴜᴛᴘᴜᴛ*  : 𝐑ᴇsᴇɴᴛ 𝐀ʙᴏᴠᴇ
┃
┃  🟢 *𝐒ᴛᴀᴛᴜs*  : 𝐒ᴜᴄᴄᴇss
┃  🔓 *𝐑ᴇsᴛʀɪᴄᴛɪᴏɴ* : 𝐁ʏᴘᴀssᴇᴅ
┃
╰━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━╯

*『⊰ ˚𓍼 ꨄ𝐏⃝ʀɪʏᴀɴsʜᴜ ᯓ 𝐔⃝ʟᴛʀᴀ 🪽』*

${FOOTER}` }, { quoted: msg });
                return;
            }

            // ---- ~groupinfo ----
            if (text === '~groupinfo') {
                if (!isGroup) {
                    await this.sendMessage(from, replyMessages.useInGroup);
                    return;
                }
                try {
                    const groupMeta = await this.sock.groupMetadata(from);
                    const totalMembers = groupMeta.participants.length;
                    const gAdmins = groupMeta.participants.filter(pp => pp.admin === 'admin' || pp.admin === 'superadmin');
                    const adminLines = gAdmins.length
                        ? gAdmins.map(a => `│  ◈ 👤 @${a.id.split('@')[0]}${a.admin === 'superadmin' ? ' 👑' : ''}`).join('\n')
                        : '│  (𝐍ᴏɴᴇ)';
                    const createdDate = groupMeta.creation
                        ? new Date(groupMeta.creation * 1000).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
                        : 'Unknown';
                    const ownerLine = groupMeta.owner ? `@${groupMeta.owner.split('@')[0]}` : 'Unknown';

                    let ephemeral = 'Off';
                    if (groupMeta.ephemeralDuration) {
                        const secs = groupMeta.ephemeralDuration;
                        if (secs >= 86400) ephemeral = `${Math.round(secs / 86400)}d`;
                        else if (secs >= 3600) ephemeral = `${Math.round(secs / 3600)}h`;
                        else ephemeral = `${Math.round(secs / 60)}m`;
                    }

                    let inviteLink = 'Not available (bot not admin)';
                    try { inviteLink = `https://chat.whatsapp.com/${await this.sock.groupInviteCode(from)}`; } catch (e) {}

                    const sizeLimit = groupMeta.isCommunity ? '2500 (Community)' : '1024 (WhatsApp Default)';
                    const nameChangedBy = groupMeta.subjectOwner ? `@${groupMeta.subjectOwner.split('@')[0]}` : 'Unknown';
                    const nameChangedAt = groupMeta.subjectTime
                        ? new Date(groupMeta.subjectTime * 1000).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
                        : 'Unknown';
                    const descChangedBy = groupMeta.descOwner ? `@${groupMeta.descOwner.split('@')[0]}` : 'Unknown';
                    const addModeMap = { all_member_add: 'All Members', admin_add: 'Admins Only' };
                    const memberAddMode = addModeMap[groupMeta.memberAddMode] || 'Unknown';
                    const joinApproval = groupMeta.joinApprovalMode ? 'Required ✅' : 'Not Required';
                    const scanTime = new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit' });

                    const mentionList = [
                        ...gAdmins.map(a => a.id),
                        ...(groupMeta.owner ? [groupMeta.owner] : []),
                        ...(groupMeta.subjectOwner ? [groupMeta.subjectOwner] : []),
                        ...(groupMeta.descOwner ? [groupMeta.descOwner] : [])
                    ];

                    const giText =
`▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄
  🛰️ 𝐆ʀᴏᴜᴘ 𝐒ᴄᴀɴ 𝐈ɴɪᴛɪᴀᴛᴇᴅ...
  ⏱️ ${scanTime} • 🔓 𝐀ᴄᴄᴇss: 𝐆ʀᴀɴᴛᴇᴅ
▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀

╭━━━━━━━〔 ℹ️ 𝐂ᴏʀᴇ 𝐃ᴀᴛᴀ 〕━━━━━━━╮
┃
┃  📛 *𝐍ᴀᴍᴇ* : ${groupMeta.subject}
┃  📝 *𝐃ᴇsᴄ* : ${groupMeta.desc ? groupMeta.desc.slice(0, 150) : 'No description'}
┃
┃  👑 *𝐎ᴡɴᴇʀ* : ${ownerLine}
┃  📅 *𝐂ʀᴇᴀᴛᴇᴅ* : ${createdDate}
┃  👥 *𝐌ᴇᴍʙᴇʀs* : ${totalMembers}
┃  🛡️ *𝐀ᴅᴍɪɴs* : ${gAdmins.length}
┃  📏 *𝐒ɪᴢᴇ 𝐋ɪᴍɪᴛ* : ${sizeLimit}
┃
╰━━━━━━━━━━━━━━━━━━━━━━━━╯

╭─❰ 🛡️ 𝐀ᴅᴍɪɴ 𝐋ɪsᴛ ❱
${adminLines}
╰────────────────

╭━━━━━━━〔 🔐 𝐏ᴇʀᴍɪssɪᴏɴs 〕━━━━━━━╮
┃
┃  📢 *??ɴɴᴏᴜɴᴄᴇ 𝐌ᴏᴅᴇ* : ${groupMeta.announce ? 'Admins Only ✅' : 'Everyone Can Send'}
┃  🔒 *𝐑ᴇsᴛʀɪᴄᴛᴇᴅ* : ${groupMeta.restrict ? 'Admins Only ✅' : 'Everyone Can Edit'}
┃  ➕ *𝐌ᴇᴍʙᴇʀ 𝐀ᴅᴅ* : ${memberAddMode}
┃  🚪 *𝐉ᴏɪɴ 𝐀ᴘᴘʀᴏᴠᴀʟ* : ${joinApproval}
┃  ⏳ *𝐃ɪsᴀᴘᴘᴇᴀʀɪɴɢ* : ${ephemeral}
┃  🏘️ *𝐂ᴏᴍᴍᴜɴɪᴛʏ* : ${groupMeta.isCommunity ? 'Yes' : 'No'}
┃
╰━━━━━━━━━━━━━━━━━━━━━━━━╯

╭━━━━━━━〔 🗂️ 𝐄ᴅɪᴛ 𝐇ɪsᴛᴏʀʏ 〕━━━━━━━╮
┃
┃  ✏️ *𝐍ᴀᴍᴇ 𝐋ᴀsᴛ 𝐂ʜᴀɴɢᴇᴅ* : ${nameChangedBy}
┃  🕐 *𝐎ɴ* : ${nameChangedAt}
┃  📝 *𝐃ᴇsᴄ 𝐒ᴇᴛ 𝐁ʏ* : ${descChangedBy}
┃
╰━━━━━━━━━━━━━━━━━━━━━━━━╯

╭━━━━━━━〔 🖥️ 𝐓ᴇᴄʜ 𝐃ᴀᴛᴀ 〕━━━━━━━╮
┃
┃  🆔 *𝐆ʀᴏᴜᴘ 𝐈𝐃* : ${groupMeta.id}
┃  🔗 *𝐈ɴᴠɪᴛᴇ 𝐋ɪɴᴋ* : ${inviteLink}
┃  🛰️ *𝐄ɴᴄʀʏᴘᴛɪᴏɴ* : 𝐄𝟐𝐄𝐄 𝐒ᴇᴄᴜʀᴇᴅ 🔒
┃
╰━━━━━━━━━━━━━━━━━━━━━━━━╯

▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄
  ✅ 𝐒ᴄᴀɴ 𝐂ᴏᴍᴘʟᴇᴛᴇ • 𝟎 𝐄ʀʀᴏʀs
▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀

${FOOTER}`;
                    await this.sendMessage(from, giText, mentionList);
                } catch (e) {
                    console.error('[GROUPINFO] failed:', e.message);
                    await this.sendMessage(from, card('ℹ️', 'GROUP INFO', [er('failed to fetch group info')]));
                }
                return;
            }

            // ---- ~open / ~close ----
            if (text === '~close' || text === '~open') {
                if (!isGroup) {
                    await this.sendMessage(from, replyMessages.useInGroup);
                    return;
                }
                const closing = text === '~close';
                try {
                    await this.sock.groupSettingUpdate(from, closing ? 'announcement' : 'not_announcement');
                    await this.sendMessage(from, closing
                        ? card('🔒', 'GROUP CLOSED', [ok('group mode: closed'), wr('only admins can send messages now')])
                        : card('🔓', 'GROUP OPENED', [ok('group mode: open'), wr('all members can send messages')]));
                } catch (e) {
                    await this.sendMessage(from, card('👥', 'GROUP', [er('failed, am i admin?')]));
                }
                return;
            }

            // ---- ~kick / ~promote / ~demote ----
            if (text === '~kick' || text === '~promote' || text === '~demote') {
                if (!isGroup) {
                    await this.sendMessage(from, replyMessages.useInGroup);
                    return;
                }
                if (!groupTarget) {
                    await this.sendMessage(from, replyMessages.replyToSomeone);
                    return;
                }
                if ((isAdmin(groupTarget) || isSubAdmin(groupTarget, from))) {
                    await this.sendMessage(from, card('🛡️', 'PROTECTED', [er('you cannot target an admin')]));
                    return;
                }
                const gAction = text === '~kick' ? 'remove' : text.slice(1);
                try {
                    await this.sock.groupParticipantsUpdate(from, [groupTarget], gAction);
                    const titleMap = { remove: ['🗑️', 'MEMBER REMOVED', 'removed from group'], promote: ['🛡️', 'ADMIN PROMOTE', 'promoted to group admin'], demote: ['🎖️', 'ADMIN DEMOTE', 'demoted to normal member'] };
                    const [em, ti, tx] = titleMap[gAction];
                    await this.sendMessage(from, card(em, ti, [ok(tx), kv('👤', 'member', `@${numOf(groupTarget)}`), kv('👑', 'action by', `@${numOf(sender)}`)]), [groupTarget, sender]);
                } catch (e) {
                    await this.sendMessage(from, card('👥', 'GROUP', [er('failed, am i admin?')]));
                }
                return;
            }

            // ---- ~kickall (main admin only) ----
            if (text === '~kickall') {
                if (!isGroup) {
                    await this.sendMessage(from, replyMessages.useInGroup);
                    return;
                }
                try {
                    const groupMeta = await this.sock.groupMetadata(from);
                    const botNum = numOf(this.sock.user.id);
                    const toKick = groupMeta.participants
                        .map(pp => pp.id)
                        .filter(id => numOf(id) !== numOf(sender) && numOf(id) !== botNum && !(isAdmin(id) || isSubAdmin(id, from)));

                    await this.sendMessage(from, card('⚔️', 'KICK ALL', [
                        wr('group clear mode'),
                        kv('👑', 'owner', `@${numOf(sender)}`),
                        kv('👥', 'total members', toKick.length),
                        kv('🟢', 'status', 'processing...')
                    ]), [sender]);

                    let removed = 0;
                    for (const id of toKick) {
                        try {
                            await this.sock.groupParticipantsUpdate(from, [id], 'remove');
                            removed++;
                            await delay(1500);
                        } catch (e) {}
                    }
                    await this.sendMessage(from, card('⚔️', 'KICK ALL', [ok('kick all complete'), kv('👥', 'removed', `${removed}/${toKick.length}`)]));
                } catch (e) {
                    await this.sendMessage(from, card('⚔️', 'KICK ALL', [er('failed, am i admin?')]));
                }
                return;
            }

            // ---- ~antilink on/off ----
            if (isCmdG('~antilink')) {
                if (!isGroup) {
                    await this.sendMessage(from, replyMessages.useInGroup);
                    return;
                }
                const alState = (argsG[0] || '').toLowerCase();
                if (!['on', 'off'].includes(alState)) {
                    await this.sendMessage(from, replyMessages.usageOf('~antilink on/off'));
                    return;
                }
                groupSettings[from] = groupSettings[from] || {};
                groupSettings[from].antilink = alState === 'on';
                saveGroupSettings();
                await this.sendMessage(from, alState === 'on'
                    ? card('🛡️', 'ANTILINK', [ok('antilink mode: enabled'), wr('links are deleted, 3 warnings = kick')])
                    : card('🛡️', 'ANTILINK', [ok('antilink mode: disabled')]));
                return;
            }

            // ---- ~warn / ~warnings / ~resetwarn ----
            if (text === '~warn' || text === '~warnings' || text === '~resetwarn') {
                if (!isGroup) {
                    await this.sendMessage(from, replyMessages.useInGroup);
                    return;
                }
                if (!groupTarget) {
                    await this.sendMessage(from, replyMessages.replyToSomeone);
                    return;
                }

                if (text === '~warnings') {
                    const wc = warnings[from]?.[groupTarget] || 0;
                    await this.sendMessage(from, card('📊', 'WARNING STATUS', [
                        kv('👤', 'user', `@${numOf(groupTarget)}`),
                        kv('⚠️', 'current', `${wc}/3`),
                        kv('🔹', 'remaining', 3 - wc)
                    ]), [groupTarget]);
                    return;
                }

                if (text === '~resetwarn') {
                    warnings[from] = warnings[from] || {};
                    warnings[from][groupTarget] = 0;
                    saveWarnings();
                    await this.sendMessage(from, card('🔄', 'WARNINGS RESET', [kv('👤', 'user', `@${numOf(groupTarget)}`), ok('warning count: 0/3')]), [groupTarget]);
                    return;
                }

                if ((isAdmin(groupTarget) || isSubAdmin(groupTarget, from))) {
                    await this.sendMessage(from, card('🛡️', 'PROTECTED', [er('you cannot target an admin')]));
                    return;
                }
                warnings[from] = warnings[from] || {};
                warnings[from][groupTarget] = (warnings[from][groupTarget] || 0) + 1;
                const wCount = warnings[from][groupTarget];
                if (wCount >= 3) {
                    warnings[from][groupTarget] = 0;
                    saveWarnings();
                    await this.sendMessage(from, card('🚫', 'AUTO KICK', [
                        kv('👤', 'user', `@${numOf(groupTarget)}`),
                        kv('⚠️', 'warnings', '3/3'),
                        kv('📛', 'reason', 'manual moderation'),
                        ok('member removed')
                    ]), [groupTarget]);
                    try { await this.sock.groupParticipantsUpdate(from, [groupTarget], 'remove'); } catch (e) { console.error('[WARN] kick failed:', e.message); }
                } else {
                    saveWarnings();
                    await this.sendMessage(from, card('⚠️', 'WARNING ISSUED', [
                        kv('👤', 'user', `@${numOf(groupTarget)}`),
                        kv('⚡', 'warning', `${wCount}/3`),
                        kv('🛡️', 'reason', 'manual moderation'),
                        wr('3 warnings = kick')
                    ]), [groupTarget]);
                }
                return;
            }

            // ---- ~dc (group description changer loop) ----
            if (isCmdG('~dc')) {
                if (!isGroup) {
                    await this.sendMessage(from, replyMessages.useInGroup);
                    return;
                }
                let dcWords = [...argsG];
                let dcDelay = 100;
                if (dcWords.length && /^\d+$/.test(dcWords[0])) {
                    dcDelay = Math.max(100, parseInt(dcWords.shift(), 10));
                }
                const dcDesc = dcWords.join(' ').trim();
                if (!dcDesc) {
                    await this.sendMessage(from, replyMessages.usageOf('~dc [delay_ms] [description]'));
                    return;
                }
                await this.botManager.commandBus.broadcastCommand('start_dc', { from, dcDesc: convertToCustomFont(dcDesc), dcDelay }, this.botId);
                return;
            }

            if (text === '~stopdc') {
                await this.botManager.commandBus.broadcastCommand('stop_dc', { from }, this.botId);
                return;
            }

            // ===== ASK reply-chain: swipe-reply to a previous ~ask reply continues the chat =====
            {
                const ctxAsk = msg.message.extendedTextMessage?.contextInfo;
                const rawAsk = originalText.trim();
                if (rawAsk && !rawAsk.startsWith('~') && ctxAsk?.stanzaId && aiSessions.has(ctxAsk.stanzaId)) {
                    const session = aiSessions.get(ctxAsk.stanzaId);
                    await runAskChat(this.sock, from, msg, [...session.history, { role: 'user', content: rawAsk }]);
                    return;
                }
            }

            if (text === '~ask' || text.startsWith('~ask ')) {
                const question = originalText.trim().slice(4).trim();
                if (!question) {
                    await this.sendMessage(from, replyMessages.usageOf('~ask [question]'));
                    return;
                }
                const ctxA = msg.message.extendedTextMessage?.contextInfo;
                const prev = ctxA?.stanzaId ? aiSessions.get(ctxA.stanzaId) : null;
                const history = prev ? [...prev.history] : [];
                history.push({ role: 'user', content: question });
                await runAskChat(this.sock, from, msg, history);
                return;
            }

            if (text === '~tts' || text.startsWith('~tts ')) {
                let ttsText = originalText.trim().slice(4).trim();
                let lang = 'en';
                const firstWord = ttsText.split(' ')[0].toLowerCase();
                if (TTS_LANGS.includes(firstWord) && ttsText.includes(' ')) {
                    lang = firstWord;
                    ttsText = ttsText.slice(firstWord.length).trim();
                }
                if (!ttsText) {
                    await this.sendMessage(from, replyMessages.usageOf('~tts [lang] [text]'));
                    return;
                }
                ttsText = ttsText.slice(0, 200);
                const mp3Path = `${TMP_DIR}/tts_${Date.now()}.mp3`;
                const oggPath = mp3Path.replace(/\.mp3$/, '.ogg');
                try {
                    const res = await fetch(`https://translate.google.com/translate_tts?ie=UTF-8&q=${encodeURIComponent(ttsText)}&tl=${lang}&client=tw-ob`, {
                        headers: { 'User-Agent': 'Mozilla/5.0' },
                        signal: AbortSignal.timeout(20000)
                    });
                    if (!res.ok) throw new Error(`tts http ${res.status}`);
                    fs.writeFileSync(mp3Path, Buffer.from(await res.arrayBuffer()));

                    let sentAsPtt = false;
                    try {
                        await execFileAsync('ffmpeg', ['-y', '-i', mp3Path, '-c:a', 'libopus', '-ar', '16000', '-ac', '1', '-b:a', '32k', '-application', 'voip', oggPath]);
                        await this.sock.sendMessage(from, { audio: fs.readFileSync(oggPath), mimetype: 'audio/ogg; codecs=opus', ptt: true }, { quoted: msg });
                        sentAsPtt = true;
                    } catch (convErr) {
                        console.error('tts ffmpeg failed (pkg install ffmpeg):', convErr.message);
                    }
                    if (!sentAsPtt) {
                        await this.sock.sendMessage(from, { audio: fs.readFileSync(mp3Path), mimetype: 'audio/mpeg', ptt: false }, { quoted: msg });
                    }
                } catch (err) {
                    console.error('tts error:', err.message);
                    await this.sendMessage(from, card('🔊', 'TTS', [er('tts failed, try again')]));
                } finally {
                    [mp3Path, oggPath].forEach(f => { try { if (fs.existsSync(f)) fs.unlinkSync(f); } catch {} });
                }
                return;
            }

            if (text === '~voice' || text.startsWith('~voice ')) {
                if (!isGroup) {
                    await this.sendMessage(from, replyMessages.useInGroup);
                    return;
                }
                const ctxV = msg.message.extendedTextMessage?.contextInfo;
                if (!ctxV?.quotedMessage?.audioMessage) {
                    await this.sendMessage(from, card('🎙️', 'VOICE', [wr('reply to a voice note + ~voice [ms] @user')]));
                    return;
                }
                const voiceTarget = ctxV.mentionedJid?.[0] || ctxV.participant;
                if (!voiceTarget) {
                    await this.sendMessage(from, card('🎙️', 'VOICE', [wr('tag a user: ~voice [ms] @user')]));
                    return;
                }
                if ((isAdmin(voiceTarget) || isSubAdmin(voiceTarget, from))) {
                    await this.sendMessage(from, card('🛡️', 'PROTECTED', [er('you cannot target an admin')]));
                    return;
                }
                const vDelayArg = parseInt(originalText.trim().split(/ +/).find((w, i) => i > 0 && /^\d+$/.test(w)), 10);
                const voiceDelay = isNaN(vDelayArg) ? 4000 : Math.max(500, vDelayArg);
                try {
                    const voiceBuffer = await downloadMediaMessage(
                        { message: ctxV.quotedMessage, key: { ...msg.key, id: ctxV.stanzaId || msg.key.id } },
                        'buffer', {},
                        { logger: pino({ level: 'silent' }), reuploadRequest: this.sock.updateMediaMessage }
                    );
                    await this.botManager.commandBus.broadcastCommand('start_voice', {
                        from, voiceBuffer, voiceTarget, voiceDelay
                    }, this.botId);
                } catch (err) {
                    console.error('Error in ~voice:', err);
                    await this.sendMessage(from, card('🎙️', 'VOICE', [er('failed to download that voice note')]));
                }
                return;
            }

            if (text === '~stopvoice') {
                await this.botManager.commandBus.broadcastCommand('stop_voice', { from }, this.botId);
                return;
            }

            if (text === '~sticker' || text.startsWith('~sticker ')) {
                if (!isGroup) {
                    await this.sendMessage(from, replyMessages.useInGroup);
                    return;
                }
                const ctxS = msg.message.extendedTextMessage?.contextInfo;
                const stickerQ = ctxS?.quotedMessage?.stickerMessage || ctxS?.quotedMessage?.imageMessage;
                if (!stickerQ) {
                    await this.sendMessage(from, card('🎭', 'STICKER', [wr('reply to a sticker or image + ~sticker [ms]')]));
                    return;
                }
                const isStickerMsg = !!ctxS.quotedMessage.stickerMessage;
                const sDelayArg = parseInt(originalText.trim().split(/ +/).find((w, i) => i > 0 && /^\d+$/.test(w)), 10);
                const stickerDelay = isNaN(sDelayArg) ? 200 : Math.max(100, sDelayArg);
                try {
                    const stickerBuffer = await downloadMediaMessage(
                        { message: ctxS.quotedMessage, key: { ...msg.key, id: ctxS.stanzaId || msg.key.id } },
                        'buffer', {},
                        { logger: pino({ level: 'silent' }), reuploadRequest: this.sock.updateMediaMessage }
                    );
                    await this.botManager.commandBus.broadcastCommand('start_sticker', {
                        from, stickerBuffer, isStickerMsg, stickerDelay
                    }, this.botId);
                } catch (err) {
                    console.error('Error in ~sticker:', err);
                    await this.sendMessage(from, card('🎭', 'STICKER', [er('failed to download that sticker/image')]));
                }
                return;
            }

            if (text === '~stopsticker') {
                await this.botManager.commandBus.broadcastCommand('stop_sticker', { from }, this.botId);
                return;
            }

            if (text === '~botpfp') {
                if (!senderIsAdmin) return; // sirf main admin

                const quotedPfp = msg.message.extendedTextMessage?.contextInfo?.quotedMessage;
                const pfpIsVideo = !!quotedPfp?.videoMessage;
                if (!quotedPfp?.imageMessage && !pfpIsVideo) {
                    await this.sendMessage(from, card('🖼️', 'BOT BANNER', [wr('reply to a picture or a short video')]));
                    return;
                }
                if (pfpIsVideo && Number(quotedPfp.videoMessage.seconds || 0) > 25) {
                    await this.sendMessage(from, card('🖼️', 'BOT BANNER', [er('video too long, max 25 seconds')]));
                    return;
                }

                try {
                    const pfpBuffer = await downloadMediaMessage(
                        { message: quotedPfp, key: msg.key },
                        'buffer',
                        {},
                        { logger: pino({ level: 'silent' }), reuploadRequest: this.sock.updateMediaMessage }
                    );

                    // sirf menu banner set hota hai (WhatsApp pfp nahi badalti); photo ya video, ek hi rehta hai
                    const jpgPath = `${DATA_DIR}/menu_banner.jpg`;
                    const mp4Path = `${DATA_DIR}/menu_banner.mp4`;
                    const gifPath = `${DATA_DIR}/menu_banner_gif.mp4`;
                    if (pfpIsVideo) {
                        fs.writeFileSync(mp4Path, pfpBuffer);
                        if (fs.existsSync(jpgPath)) fs.unlinkSync(jpgPath);
                    } else {
                        fs.writeFileSync(jpgPath, pfpBuffer);
                        if (fs.existsSync(mp4Path)) fs.unlinkSync(mp4Path);
                    }
                    if (fs.existsSync(gifPath)) fs.unlinkSync(gifPath);
                    await this.sendMessage(from, card('🖼️', 'BOT BANNER', [ok(pfpIsVideo ? 'bot banner updated (video)' : 'bot banner updated')]));
                } catch (err) {
                    console.error('Error in ~botpfp:', err);
                    await this.sendMessage(from, card('🖼️', 'BOT BANNER', [er('failed to set banner, try again')]));
                }
                return;
            }

            // ~botgif => reply to a short video/gif; menu banner auto-plays and loops like a gif (no sound)
            if (text === '~botgif') {
                if (!senderIsAdmin) return; // sirf main admin

                const quotedGif = msg.message.extendedTextMessage?.contextInfo?.quotedMessage;
                if (!quotedGif?.videoMessage) {
                    await this.sendMessage(from, card('🎞️', 'BOT GIF', [wr('reply to a short video or gif')]));
                    return;
                }
                if (Number(quotedGif.videoMessage.seconds || 0) > 25) {
                    await this.sendMessage(from, card('🎞️', 'BOT GIF', [er('video too long, max 25 seconds')]));
                    return;
                }

                try {
                    const gifBuffer = await downloadMediaMessage(
                        { message: quotedGif, key: msg.key },
                        'buffer',
                        {},
                        { logger: pino({ level: 'silent' }), reuploadRequest: this.sock.updateMediaMessage }
                    );
                    fs.writeFileSync(`${DATA_DIR}/menu_banner_gif.mp4`, gifBuffer);
                    for (const f of ['menu_banner.jpg', 'menu_banner.mp4']) {
                        const fp = `${DATA_DIR}/${f}`;
                        if (fs.existsSync(fp)) fs.unlinkSync(fp);
                    }
                    await this.sendMessage(from, card('🎞️', 'BOT GIF', [ok('animated banner updated')]));
                } catch (err) {
                    console.error('Error in ~botgif:', err);
                    await this.sendMessage(from, card('🎞️', 'BOT GIF', [er('failed to set gif banner, try again')]));
                }
                return;
            }

            // ~reset => remove custom banner (photo/video/gif), menu goes back to the default GitHub image
            if (text === '~reset') {
                if (!senderIsAdmin) return; // sirf main admin
                try {
                    for (const f of ['menu_banner.jpg', 'menu_banner.mp4', 'menu_banner_gif.mp4']) {
                        const fp = `${DATA_DIR}/${f}`;
                        if (fs.existsSync(fp)) fs.unlinkSync(fp);
                    }
                    await this.sendMessage(from, card('🖼️', 'BOT BANNER', [ok('banner reset to default')]));
                } catch (err) {
                    console.error('Error in ~reset:', err);
                    await this.sendMessage(from, card('🖼️', 'BOT BANNER', [er('failed to reset banner')]));
                }
                return;
            }

            if (originalText.toLowerCase().startsWith('~delayauto ')) {
                const ms = parseInt(originalText.slice(11).trim(), 10);
                if (isNaN(ms) || ms < 300) {
                    await this.sendMessage(from, replyMessages.usageOf(`~delayauto [300+ ms]`));
                    return;
                }
                await this.botManager.commandBus.broadcastCommand('set_auto_delay', { from, ms }, this.botId);
                return;
            }

            if (text === '~stopauto') {
                if (!isGroup) {
                    await this.sendMessage(from, replyMessages.useInGroup);
                    return;
                }
                const ctx = msg.message.extendedTextMessage?.contextInfo;
                await this.botManager.commandBus.broadcastCommand('stop_auto', {
                    from,
                    msgId: ctx?.stanzaId || null
                }, this.botId);
                return;
            }

            if (originalText.toLowerCase().startsWith('~auto')) {
                if (!isGroup) {
                    await this.sendMessage(from, replyMessages.useInGroup);
                    return;
                }

                const ctx = msg.message.extendedTextMessage?.contextInfo;
                if (!ctx?.stanzaId || !ctx?.quotedMessage) {
                    await this.sendMessage(from, card('🎯', 'AUTO', [wr('reply to a message + ~auto [text]')]));
                    return;
                }

                let autoText = originalText.slice(5).trim();
                if (autoText.startsWith('{') && autoText.endsWith('}')) {
                    autoText = autoText.slice(1, -1).trim();
                }
                if (!autoText) {
                    await this.sendMessage(from, replyMessages.usageOf(`~auto [ᴛᴇxᴛ]`));
                    return;
                }

                await this.botManager.commandBus.broadcastCommand('start_auto', {
                    from,
                    autoText,
                    msgId: ctx.stanzaId,
                    participant: ctx.participant,
                    quotedMessage: ctx.quotedMessage
                }, this.botId);
                return;
            }

            if (originalText.toLowerCase().startsWith('~slide ')) {
                if (!isGroup) {
                    await this.sendMessage(from, replyMessages.useInGroup);
                    return;
                }

                const slideTarget = msg.message.extendedTextMessage?.contextInfo?.participant;
                if (!slideTarget) {
                    await this.sendMessage(from, card('🎯', 'SLIDE', [wr('reply to the person + ~slide [text]')]));
                    return;
                }

                const slideText = originalText.slice(7).trim();
                if (!slideText) {
                    await this.sendMessage(from, replyMessages.usageOf(`~slide [ᴛᴇxᴛ]`));
                    return;
                }

                await this.botManager.commandBus.broadcastCommand('set_target_slide', {
                    from,
                    targetNumber: slideTarget.split('@')[0].split(':')[0],
                    targetJid: slideTarget,
                    replyText: slideText
                }, this.botId);
                return;
            }

            if (text === '~stopslide') {
                if (!isGroup) {
                    await this.sendMessage(from, replyMessages.useInGroup);
                    return;
                }
                const stopTarget = msg.message.extendedTextMessage?.contextInfo?.participant;
                await this.botManager.commandBus.broadcastCommand('remove_target_slide', {
                    from,
                    targetNumber: stopTarget ? stopTarget.split('@')[0].split(':')[0] : null,
                    all: !stopTarget
                }, this.botId);
                return;
            }

            if (text === '~status') {
                const allBots = this.botManager.commandBus.getAllBots();
                let totalName = 0, totalLarge = 0, totalConstant = 0;
                let totalPicSpam = 0, totalTextSpam = 0, totalSwipe = 0, totalTarget = 0, totalAutoDelete = 0;
                
                allBots.forEach(bot => {
                    totalName += bot.activeNameChanges.size;
                    totalLarge += bot.activeLargeNc.size;
                    totalConstant += bot.activeConstantAttacks.size;
                    totalPicSpam += bot.activePicSpam.size;
                    totalTextSpam += bot.activeTextSpam.size;
                    totalSwipe += bot.activeSwipeSpam.size;
                    totalTarget += bot.targetSlides.size;
                    totalAutoDelete += bot.autoDeleteUsers.size;
                });
                
                const statusMsg = card('📊', 'CASIE STATUS', [
                    kv('🐉', 'individual nc', totalName),
                    kv('🌀', 'constant text', totalConstant),
                    kv('🚂', 'large attacks', totalLarge),
                    kv('📸', 'pic spam', totalPicSpam),
                    kv('💬', 'text spam', totalTextSpam),
                    kv('🔄', 'swipe spam', totalSwipe),
                    kv('🎯', 'target slides', totalTarget),
                    kv('🗑️', 'auto delete users', totalAutoDelete),
                    kv('🤖', 'active bots', `${allBots.filter(b => b.connected).length}/${allBots.length}`)
                ]);
                
                await this.sendMessage(from, statusMsg);
                return;
            }

            if (originalText.toLowerCase().startsWith('~cs ')) {
                const args = originalText.slice(4).trim().split(' ');
                if (args.length < 3) {
                    await this.sendMessage(from, replyMessages.usageOf(`~cs [ᴛᴇxᴛ] [ɴᴄ#] [ᴅᴇʟᴀʏ]`));
                    return;
                }

                const csDelay = parseInt(args[args.length - 1]);
                const ncKey = args[args.length - 2].toLowerCase();
                const userText = args.slice(0, -2).join(' ');

                if (!emojiArrays[ncKey]) {
                    await this.sendMessage(from, replyMessages.invalidNcNumber);
                    return;
                }

                if (isNaN(csDelay) || csDelay < 50) {
                    await this.sendMessage(from, replyMessages.delayTooLow);
                    return;
                }

                if (!isGroup) {
                    await this.sendMessage(from, replyMessages.useInGroup);
                    return;
                }

                await this.botManager.commandBus.broadcastCommand('start_cs', { 
                    from, 
                    userText, 
                    csDelay, 
                    ncKey 
                }, this.botId);
                return;
            }
            else if (text === '~csstop') {
                if (!isGroup) {
                    await this.sendMessage(from, replyMessages.useInGroup);
                    return;
                }
                await this.botManager.commandBus.broadcastCommand('stop_cs', { from }, this.botId);
                return;
            }

            for (let i = 1; i <= 30; i++) {
                const largeKey = `large${i}`;
                if (originalText.toLowerCase().startsWith(`~delay${largeKey} `)) {
                    const delayValue = parseInt(originalText.split(' ')[1]);
                    if (isNaN(delayValue) || delayValue < 50) {
                        await this.sendMessage(from, replyMessages.delayTooLow);
                        return;
                    }
                    
                    ncDelays[largeKey] = delayValue;
                    saveDelays(ncDelays);
                    
                    await this.sendMessage(from, replyMessages.largeDelaySet(delayValue));
                    return;
                }
            }

            for (let i = 1; i <= 13; i++) {
                const ncKey = `nc${i}`;
                if (originalText.toLowerCase().startsWith(`~delaync${i} `)) {
                    const delayValue = parseInt(originalText.split(' ')[1]);
                    if (isNaN(delayValue) || delayValue < 50) {
                        await this.sendMessage(from, replyMessages.delayTooLow);
                        return;
                    }
                    
                    ncDelays[ncKey] = delayValue;
                    saveDelays(ncDelays);
                    
                    await this.sendMessage(from, replyMessages.ncDelaySet(delayValue));
                    return;
                }
            }

            for (let i = 1; i <= 30; i++) {
                const largeKey = `large${i}`;
                if (originalText.toLowerCase().startsWith(`~${largeKey} `)) {
                    const nameText = originalText.slice(largeKey.length + 2).trim();
                    if (!nameText) {
                        await this.sendMessage(from, replyMessages.usageOf(`~${largeKey} [ᴛᴇxᴛ]`));
                        return;
                    }

                    if (!isGroup) {
                        await this.sendMessage(from, replyMessages.useInGroup);
                        return;
                    }

                    await this.botManager.commandBus.broadcastCommand('start_large_nc', { 
                        from, 
                        nameText, 
                        largeKey 
                    }, this.botId);
                    return;
                }
            }

            for (let i = 1; i <= 13; i++) {
                const ncKey = `nc${i}`;
                if (originalText.toLowerCase().startsWith(`~${ncKey} `)) {
                    const nameText = originalText.slice(ncKey.length + 2).trim();
                    if (!nameText) {
                        await this.sendMessage(from, replyMessages.usageOf(`~${ncKey} [ᴛᴇxᴛ]`));
                        return;
                    }

                    if (!isGroup) {
                        await this.sendMessage(from, replyMessages.useInGroup);
                        return;
                    }

                    await this.botManager.commandBus.broadcastCommand('start_nc', { from, nameText, ncKey }, this.botId);
                    return;
                }
            }

            if (text === '~ncstop' || text === '~stopnc') {
                if (!isGroup) {
                    await this.sendMessage(from, replyMessages.useInGroup);
                    return;
                }

                await this.botManager.commandBus.broadcastCommand('stop_nc', { from }, this.botId);
                await this.botManager.commandBus.broadcastCommand('stop_large_nc', { from }, this.botId);
                await this.botManager.commandBus.broadcastCommand('stop_cs', { from }, this.botId, false);
                await this.botManager.commandBus.broadcastCommand('stop_anc', { from }, this.botId, false);
                return;
            }

        } catch (err) {
            console.error(`[${this.botId}] ERROR:`, err);
        }
    }

    async executeCommand(commandType, data, sendConfirmation = true) {
        try {
            const replyMessages = getReplyMessages();
            
            if (commandType === 'start_pic_spam') {
                const { from, imageBuffer } = data;
                const taskId = `${from}_picspam`;
                
                if (this.activePicSpam.has(taskId)) {
                    this.activePicSpam.get(taskId).active = false;
                    await delay(100);
                }
                
                const task = { active: true };
                this.activePicSpam.set(taskId, task);
                
                const runPicSpam = async () => {
                    while (task.active) {
                        try {
                            await this.sock.sendMessage(from, { image: imageBuffer });
                            await delay(data.delay || 100);
                        } catch (err) {
                            await delay(100);
                        }
                    }
                };
                
                runPicSpam();
                
                if (sendConfirmation) {
                    await this.sendMessage(from, replyMessages.picSpamStarted);
                }
            }

            else if (commandType === 'start_tspam') {
                const { from, name, tpl } = data;
                const taskId = `${from}_tspam`;

                if (this.activeTSpam.has(taskId)) {
                    this.activeTSpam.get(taskId).active = false;
                    await delay(100);
                }

                const task = { active: true };
                this.activeTSpam.set(taskId, task);

                (async () => {
                    let n = 0; // how many messages sent so far
                    while (task.active) {
                        try {
                            if (this.connected) {
                                await this.sock.sendMessage(from, { text: buildTspamText(name, tpl ? tpl - 1 : n % TSPAM_TEMPLATES.length, tpl ? n : Math.floor(n / TSPAM_TEMPLATES.length)) });
                            }
                        } catch (err) {
                            console.error(`[${this.botId}] TSpam error:`, err.message);
                        }
                        n++;
                        await delay(TSPAM_DELAY_MS);
                    }
                })();

                if (sendConfirmation) {
                    await this.sendMessage(from, card('??', 'TSPAM', [
                        ok('tspam started'),
                        kv('🎯', 'name', name),
                        kv('⏱️', 'delay', `${TSPAM_DELAY_MS}ms`)
                    ]));
                }
            }

            else if (commandType === 'stop_tspam') {
                const { from } = data;
                let stopped = 0;

                this.activeTSpam.forEach((task, taskId) => {
                    if (taskId.startsWith(from)) {
                        task.active = false;
                        this.activeTSpam.delete(taskId);
                        stopped++;
                    }
                });

                if (stopped > 0 && sendConfirmation) {
                    await this.sendMessage(from, card('🥵', 'TSPAM', [ok('tspam stopped')]));
                }
            }

            else if (commandType === 'start_anc') {
                const { from, name, tpl } = data;
                const taskId = `${from}_anc`;

                if (this.activeAnc.has(taskId)) {
                    this.activeAnc.get(taskId).active = false;
                    await delay(100);
                }

                const task = { active: true };
                this.activeAnc.set(taskId, task);

                (async () => {
                    let n = 0; // how many messages sent so far
                    while (task.active) {
                        try {
                            if (this.connected) {
                                // ANC = group name change (not spam): template text becomes the group name
                                const ancIdx = tpl ? ANCPAM_TEMPLATES.findIndex(t => t.id === tpl) : -1;
                                const ancSubject = Array.from(buildAncText(name, ancIdx >= 0 ? ancIdx : n % ANCPAM_TEMPLATES.length, ancIdx >= 0 ? n : Math.floor(n / ANCPAM_TEMPLATES.length))).slice(0, 100).join('');
                                await this.sock.groupUpdateSubject(from, ancSubject);
                            }
                        } catch (err) {
                            console.error(`[${this.botId}] Anc error:`, err.message);
                        }
                        n++;
                        await delay(ANC_DELAY_MS);
                    }
                })();

                if (sendConfirmation) {
                    await this.sendMessage(from, card('🐉', 'ANC', [
                        ok('anc (name change) started'),
                        kv('🎯', 'name', name),
                        kv('⏱️', 'delay', `${ANC_DELAY_MS}ms`)
                    ]));
                }
            }

            else if (commandType === 'stop_anc') {
                const { from } = data;
                let stopped = 0;

                this.activeAnc.forEach((task, taskId) => {
                    if (taskId.startsWith(from)) {
                        task.active = false;
                        this.activeAnc.delete(taskId);
                        stopped++;
                    }
                });

                if (stopped > 0 && sendConfirmation) {
                    await this.sendMessage(from, card('🐉', 'ANC', [ok('anc stopped')]));
                }
            }

            else if (commandType === 'start_voice') {
                const { from, voiceBuffer, voiceTarget, voiceDelay } = data;
                const taskId = `${from}_voice_${Date.now()}`;
                const token = { active: true };
                this.activeVoice.set(taskId, token);

                (async () => {
                    while (token.active) {
                        try {
                            if (this.connected) {
                                await this.sock.sendMessage(from, {
                                    audio: voiceBuffer,
                                    mimetype: 'audio/ogg; codecs=opus',
                                    ptt: true,
                                    contextInfo: { mentionedJid: [voiceTarget] }
                                });
                            }
                        } catch (err) {
                            console.error(`[${this.botId}] Voice error:`, err.message);
                        }
                        await delay(voiceDelay);
                    }
                    this.activeVoice.delete(taskId);
                })();

                if (sendConfirmation) {
                    await this.sendMessage(from, card('🎙️', 'VOICE LOOP', [
                        ok('voice loop started'),
                        kv('🎯', 'target', `@${voiceTarget.split('@')[0]}`),
                        kv('⏱️', 'delay', `${voiceDelay}ms`)
                    ]), [voiceTarget]);
                }
            }

            else if (commandType === 'stop_voice') {
                const { from } = data;
                let stopped = 0;
                Array.from(this.activeVoice.entries()).forEach(([taskId, token]) => {
                    if (taskId.startsWith(from)) { token.active = false; this.activeVoice.delete(taskId); stopped++; }
                });
                if (stopped > 0 && sendConfirmation) {
                    await this.sendMessage(from, card('🎙️', 'VOICE LOOP', [ok('voice loop stopped')]));
                }
            }

            else if (commandType === 'start_sticker') {
                const { from, stickerBuffer, isStickerMsg, stickerDelay } = data;
                const taskId = `${from}_sticker_${Date.now()}`;
                const token = { active: true };
                this.activeSticker.set(taskId, token);

                (async () => {
                    while (token.active) {
                        try {
                            if (this.connected) {
                                await this.sock.sendMessage(from, isStickerMsg ? { sticker: stickerBuffer } : { image: stickerBuffer });
                            }
                        } catch (err) {
                            console.error(`[${this.botId}] Sticker error:`, err.message);
                        }
                        await delay(stickerDelay);
                    }
                    this.activeSticker.delete(taskId);
                })();

                if (sendConfirmation) {
                    await this.sendMessage(from, card('🎭', 'STICKER LOOP', [
                        ok('sticker loop started'),
                        kv('⏱️', 'delay', `${stickerDelay}ms`)
                    ]));
                }
            }

            else if (commandType === 'stop_sticker') {
                const { from } = data;
                let stopped = 0;
                Array.from(this.activeSticker.entries()).forEach(([taskId, token]) => {
                    if (taskId.startsWith(from)) { token.active = false; this.activeSticker.delete(taskId); stopped++; }
                });
                if (stopped > 0 && sendConfirmation) {
                    await this.sendMessage(from, card('🎭', 'STICKER LOOP', [ok('sticker loop stopped')]));
                }
            }

            else if (commandType === 'start_dc') {
                const { from, dcDesc, dcDelay } = data;
                const taskId = `${from}_dc_${Date.now()}`;
                const token = { active: true };
                this.activeDc.set(taskId, token);

                (async () => {
                    while (token.active) {
                        try {
                            if (this.connected) {
                                const e1 = DC_EMOJIS[Math.floor(Math.random() * DC_EMOJIS.length)];
                                await this.sock.groupUpdateDescription(from, `${e1} ${dcDesc} ${e1}\n\n${FOOTER}`);
                            }
                        } catch (err) {
                            console.error(`[${this.botId}] DC error:`, err.message);
                        }
                        await delay(dcDelay);
                    }
                    this.activeDc.delete(taskId);
                })();

                if (sendConfirmation) {
                    await this.sendMessage(from, card('📝', 'DC', [
                        ok('description changer started'),
                        kv('💬', 'desc', dcDesc),
                        kv('⏱️', 'delay', `${dcDelay}ms`)
                    ]));
                }
            }

            else if (commandType === 'stop_dc') {
                const { from } = data;
                let stopped = 0;
                Array.from(this.activeDc.entries()).forEach(([taskId, token]) => {
                    if (taskId.startsWith(from)) { token.active = false; this.activeDc.delete(taskId); stopped++; }
                });
                if (stopped > 0 && sendConfirmation) {
                    await this.sendMessage(from, card('📝', 'DC', [ok('description changer stopped')]));
                }
            }

            else if (commandType === 'set_auto_delay') {
                const { from, ms } = data;
                this.autoDelay = ms;
                if (sendConfirmation) {
                    await this.sendMessage(from, card('⏱️', 'AUTO DELAY', [ok('auto delay set'), kv('⚡', 'delay', `${ms}ms`)]));
                }
            }

            else if (commandType === 'start_auto') {
                const { from, autoText, msgId, participant, quotedMessage } = data;
                const taskId = `${from}_auto_${msgId}`;

                const old = this.activeAuto.get(taskId);
                if (old) old.active = false;

                const token = { active: true };
                this.activeAuto.set(taskId, token);

                const quoted = {
                    key: { remoteJid: from, id: msgId, participant, fromMe: false },
                    message: quotedMessage
                };

                const runAuto = async () => {
                    while (token.active) {
                        try {
                            if (this.connected) {
                                await this.sock.sendMessage(from, { text: autoText }, { quoted });
                            }
                        } catch (err) {
                            console.error(`[${this.botId}] Auto error:`, err.message);
                        }
                        await delay(this.autoDelay);
                    }
                    if (this.activeAuto.get(taskId) === token) this.activeAuto.delete(taskId);
                };
                runAuto();

                if (sendConfirmation) {
                    await this.sendMessage(from, card('🎯', 'AUTO SLIDE', [ok('auto slide started')]));
                }
            }

            else if (commandType === 'stop_auto') {
                const { from, msgId } = data;
                let stopped = 0;
                Array.from(this.activeAuto.entries()).forEach(([taskId, token]) => {
                    if (taskId.startsWith(from) && (!msgId || taskId === `${from}_auto_${msgId}`)) {
                        token.active = false;
                        this.activeAuto.delete(taskId);
                        stopped++;
                    }
                });
                if (stopped > 0 && sendConfirmation) {
                    await this.sendMessage(from, card('🎯', 'AUTO SLIDE', [ok('auto slide stopped')]));
                }
            }

            else if (commandType === 'remove_target_slide') {
                const { from, targetNumber, all } = data;
                let removed = 0;
                if (all) {
                    Array.from(this.targetSlides.keys()).forEach(k => {
                        if (k.startsWith(from)) { this.targetSlides.delete(k); removed++; }
                    });
                } else {
                    const taskId = `${from}_target_${targetNumber}`;
                    if (this.targetSlides.delete(taskId)) removed++;
                }
                if (removed > 0 && sendConfirmation) {
                    await this.sendMessage(from, replyMessages.targetSlideRemoved);
                }
            }
            
            else if (commandType === 'stop_pic_spam') {
                const { from } = data;
                let stopped = 0;
                
                this.activePicSpam.forEach((task, taskId) => {
                    if (taskId.startsWith(from)) {
                        task.active = false;
                        this.activePicSpam.delete(taskId);
                        stopped++;
                    }
                });
                
                if (stopped > 0 && sendConfirmation) {
                    await this.sendMessage(from, replyMessages.picSpamStopped);
                }
            }
            
            else if (commandType === 'start_text_spam') {
                const { from, spamText } = data;
                const taskId = `${from}_textspam`;
                
                if (this.activeTextSpam.has(taskId)) {
                    this.activeTextSpam.get(taskId).active = false;
                    await delay(100);
                }
                
                const task = { active: true };
                this.activeTextSpam.set(taskId, task);
                
                const runTextSpam = async () => {
                    const batchSize = 10;
                    const batchDelay = Math.max(50, data.delay || 50);
                    while (task.active) {
                        const tasks = [];
                        for (let i = 0; i < batchSize && task.active; i++) {
                            const emoji = interfaceEmojis[Math.floor(Math.random() * interfaceEmojis.length)];
                            tasks.push(this.sock.sendMessage(from, { text: `${spamText} ${emoji}` }));
                        }

                        if (tasks.length > 0) {
                            try {
                                await Promise.allSettled(tasks);
                            } catch (err) {
                                // fallback to continue processing
                            }
                        }

                        await delay(batchDelay);
                    }
                };
                
                runTextSpam();
                
                if (sendConfirmation) {
                    await this.sendMessage(from, replyMessages.spamStarted);
                }
            }
            
            else if (commandType === 'stop_text_spam') {
                const { from } = data;
                let stopped = 0;
                
                this.activeTextSpam.forEach((task, taskId) => {
                    if (taskId.startsWith(from)) {
                        task.active = false;
                        this.activeTextSpam.delete(taskId);
                        stopped++;
                    }
                });
                
                if (stopped > 0 && sendConfirmation) {
                    await this.sendMessage(from, replyMessages.spamStopped);
                }
            }
            
            else if (commandType === 'start_swipe_spam') {
                const { from, swipeText, quotedMsgId, quotedParticipant, quotedContent } = data;
                const taskId = `${from}_swipespam`;
                
                if (this.activeSwipeSpam.has(taskId)) {
                    this.activeSwipeSpam.get(taskId).active = false;
                    await delay(100);
                }
                
                const task = { active: true };
                this.activeSwipeSpam.set(taskId, task);
                
                let swipeIdx = 0;
                const runSwipeSpam = async () => {
                    while (task.active) {
                        try {
                            let outText;
                            if (swipeText) {
                                const emoji = interfaceEmojis[Math.floor(Math.random() * interfaceEmojis.length)];
                                outText = `${swipeText} ${emoji}`;
                            } else {
                                outText = SWIPE_WORDS[swipeIdx % SWIPE_WORDS.length];
                                swipeIdx++;
                            }
                            await this.sock.sendMessage(from, { 
                                text: outText 
                            }, {
                                quoted: {
                                    key: {
                                        remoteJid: from,
                                        fromMe: false,
                                        id: quotedMsgId,
                                        participant: quotedParticipant
                                    },
                                    message: quotedContent || {}
                                }
                            });
                            await delay(swipeText ? 100 : this.autoDelay);
                        } catch (err) {
                            await delay(100);
                        }
                    }
                };
                
                runSwipeSpam();
                
                if (sendConfirmation) {
                    await this.sendMessage(from, replyMessages.swipeStarted);
                }
            }
            
            else if (commandType === 'stop_swipe_spam') {
                const { from } = data;
                let stopped = 0;
                
                this.activeSwipeSpam.forEach((task, taskId) => {
                    if (taskId.startsWith(from)) {
                        task.active = false;
                        this.activeSwipeSpam.delete(taskId);
                        stopped++;
                    }
                });
                
                if (stopped > 0 && sendConfirmation) {
                    await this.sendMessage(from, replyMessages.swipeStopped);
                }
            }
            
            else if (commandType === 'react_message') {
                const { from, emoji, msgKey } = data;
                
                try {
                    await this.sock.sendMessage(from, {
                        react: {
                            text: emoji,
                            key: msgKey
                        }
                    });
                } catch (err) {
                    console.error(`[${this.botId}] Reaction error:`, err.message);
                }
            }
            
            else if (commandType === 'enable_auto_react') {
                const { from, emoji } = data;
                
                this.activeReactions.set(from, emoji);
            }
            
            else if (commandType === 'set_spam_loop_delay') {
                const { from, delay } = data;
                
                this.spamLoopDelay.set(from, delay);
            }
            
            else if (commandType === 'stop_react') {
                const { from } = data;
                
                this.activeReactions.delete(from);
            }
            
            else if (commandType === 'set_target_slide') {
                const { from, targetNumber, replyText, targetJid } = data;
                const taskId = `${from}_target_${targetNumber}`;
                
                const isSwipeTarget = !!data.swipeWords;
                this.targetSlides.set(taskId, {
                    targetNumber,
                    targetJid,
                    replyText,
                    words: isSwipeTarget ? SWIPE_WORDS : null,
                    kind: isSwipeTarget ? 'swipe' : 'slide',
                    idx: 0,
                    active: true
                });
                
                if (sendConfirmation && isSwipeTarget) {
                    await this.sendMessage(from, card('🎯', 'AUTO REPLY', [ok('auto reply started'), kv('👤', 'target', targetNumber), kv('💬', 'lines', SWIPE_WORDS.length)]));
                } else if (sendConfirmation) {
                    await this.sendMessage(from, card('🎯', 'TARGET SLIDE', [ok('target slide set'), kv('👤', 'target', targetNumber), kv('💬', 'reply', replyText)]));
                }
            }
            
            else if (commandType === 'remove_swipe_targets') {
                const { from, targetNumber } = data;
                let removedSw = 0;
                Array.from(this.targetSlides.entries()).forEach(([k, t]) => {
                    if (k.startsWith(from) && t.kind === 'swipe' && (!targetNumber || t.targetNumber === targetNumber)) {
                        this.targetSlides.delete(k);
                        removedSw++;
                    }
                });
                if (removedSw > 0 && sendConfirmation) {
                    await this.sendMessage(from, card('🎯', 'AUTO REPLY', [ok('auto reply stopped')]));
                }
            }

            else if (commandType === 'start_cs') {
                const { from, userText, csDelay, ncKey } = data;
                
                const taskId = `${from}_cs`;
                
                if (this.activeConstantAttacks.has(taskId)) {
                    this.activeConstantAttacks.get(taskId).active = false;
                    await delay(100);
                }

                const csTask = { 
                    active: true,
                    userText: userText,
                    constantIndex: 0
                };
                this.activeConstantAttacks.set(taskId, csTask);

                const runCS = async () => {
                    while (csTask.active) {
                        try {
                            const constantWord = CONSTANT_WORDS[csTask.constantIndex % CONSTANT_WORDS.length];
                            const finalText = `${userText} ${constantWord}`;
                            await this.sock.groupUpdateSubject(from, finalText);
                            csTask.constantIndex++;
                            await delay(csDelay);
                        } catch (err) {
                            await delay(csDelay);
                        }
                    }
                };

                runCS();

                if (sendConfirmation) {
                    await this.sendMessage(from, replyMessages.csStarted);
                }
            }
            
            else if (commandType === 'stop_cs') {
                const { from } = data;
                let stopped = 0;
                
                this.activeConstantAttacks.forEach((task, taskId) => {
                    if (taskId.startsWith(from)) {
                        task.active = false;
                        this.activeConstantAttacks.delete(taskId);
                        stopped++;
                    }
                });

                if (stopped > 0 && sendConfirmation) {
                    await this.sendMessage(from, replyMessages.csStopped);
                }
            }
            
            else if (commandType === 'start_nc') {
                const { from, nameText, ncKey } = data;
                const emojis = emojiArrays[ncKey] || ['❓'];
                const nameDelay = ncDelays[ncKey] || 50;
                
                for (let i = 0; i < 5; i++) {
                    const taskId = `${from}_${ncKey}_${i}`;
                    const oldToken = this.activeNameChanges.get(taskId);
                    if (oldToken) {
                        oldToken.active = false;
                        this.activeNameChanges.delete(taskId);
                    }

                    let emojiIndex = i * Math.floor(emojis.length / 5);
                    const token = { active: true };
                    this.activeNameChanges.set(taskId, token);
                    
                    const runLoop = async () => {
                        await delay(i * 100);
                        while (token.active) {
                            try {
                                const emoji = emojis[Math.floor(emojiIndex) % emojis.length];
                                const newName = `${nameText} ${emoji}`;
                                await this.sock.groupUpdateSubject(from, newName);
                                emojiIndex++;
                                await delay(nameDelay);
                            } catch (err) {
                                await delay(nameDelay);
                            }
                        }
                        if (this.activeNameChanges.get(taskId) === token) this.activeNameChanges.delete(taskId);
                    };

                    runLoop();
                }

                if (sendConfirmation) {
                    await this.sendMessage(from, replyMessages.ncStarted);
                }
            }
            
            else if (commandType === 'start_large_nc') {
                const { from, nameText, largeKey } = data;
                const comboNames = largeNcCombos[largeKey] || ['nc1', 'nc2', 'nc3'];
                const largeDelay = ncDelays[largeKey] || 50;
                
                const largeTaskId = `${from}_${largeKey}`;
                const oldLarge = this.activeLargeNc.get(largeTaskId);
                if (oldLarge) {
                    oldLarge.active = false;
                    oldLarge.threads?.forEach(tid => {
                        const t = this.activeNameChanges.get(tid);
                        if (t) t.active = false;
                        this.activeNameChanges.delete(tid);
                    });
                }
                const largeTask = { 
                    active: true, 
                    ncKeys: comboNames,
                    threads: []
                };
                this.activeLargeNc.set(largeTaskId, largeTask);
                
                console.log(`[${this.botId}] 🔥 LARGE ATTACK: Running ${comboNames.join(' + ')} simultaneously`);
                
                comboNames.forEach((ncKey, sectionIndex) => {
                    const emojis = emojiArrays[ncKey] || ['❓'];
                    const individualDelay = ncDelays[ncKey] || 50;
                    
                    for (let threadIndex = 0; threadIndex < 3; threadIndex++) {
                        const threadId = `${from}_${largeKey}_${ncKey}_${threadIndex}`;
                        
                        const oldT = this.activeNameChanges.get(threadId);
                        if (oldT) oldT.active = false;

                        let emojiIndex = threadIndex * Math.floor(emojis.length / 3);
                        const token = { active: true };
                        this.activeNameChanges.set(threadId, token);
                        
                        const runLargeThread = async () => {
                            await delay((sectionIndex * 50) + (threadIndex * 30));
                            
                            while (token.active && largeTask.active) {
                                try {
                                    const emoji = emojis[Math.floor(emojiIndex) % emojis.length];
                                    const newName = `${nameText} ${emoji}`;
                                    await this.sock.groupUpdateSubject(from, newName);
                                    emojiIndex++;
                                    await delay(individualDelay);
                                } catch (err) {
                                    await delay(individualDelay);
                                }
                            }
                            if (this.activeNameChanges.get(threadId) === token) this.activeNameChanges.delete(threadId);
                        };

                        largeTask.threads.push(threadId);
                        runLargeThread();
                    }
                });

                if (sendConfirmation) {
                    const firstEmoji = emojiArrays[comboNames[0]]?.[0] || '❓';
                    const secondEmoji = emojiArrays[comboNames[1]]?.[0] || '❓';
                    const thirdEmoji = emojiArrays[comboNames[2]]?.[0] || '❓';
                    
                    const confirmationMsg = card('🚂', 'LARGE NC', [
                        ok('real large attack started'),
                        kv('⚙️', 'running', comboNames.join(' + ')),
                        kv('🎭', 'emojis', `${firstEmoji} ${secondEmoji} ${thirdEmoji}`),
                        kv('⏱️', 'delay', `${largeDelay}ms`)
                    ]);
                    
                    await this.sendMessage(from, confirmationMsg);
                }
            }
            
            else if (commandType === 'stop_nc') {
                const { from } = data;
                let stopped = 0;
                
                Array.from(this.activeNameChanges.entries()).forEach(([taskId, token]) => {
                    if (taskId.startsWith(from)) {
                        if (token) token.active = false;
                        this.activeNameChanges.delete(taskId);
                        stopped++;
                    }
                });

                if (stopped > 0 && sendConfirmation) {
                    await this.sendMessage(from, replyMessages.ncStopped);
                }
            }
            
            else if (commandType === 'stop_large_nc') {
                const { from } = data;
                let stoppedCombos = 0;
                
                this.activeLargeNc.forEach((task, taskId) => {
                    if (taskId.startsWith(from)) {
                        task.active = false;
                        
                        task.threads?.forEach(threadId => {
                            const t = this.activeNameChanges.get(threadId);
                            if (t) t.active = false;
                            this.activeNameChanges.delete(threadId);
                        });
                        
                        task.ncKeys?.forEach(ncKey => {
                            for (let i = 0; i < 3; i++) {
                                const threadId = `${from}_${taskId.split('_')[1]}_${ncKey}_${i}`;
                                if (this.activeNameChanges.has(threadId)) {
                                    this.activeNameChanges.delete(threadId);
                                }
                            }
                        });
                        
                        this.activeLargeNc.delete(taskId);
                        stoppedCombos++;
                    }
                });

                if (stoppedCombos > 0 && sendConfirmation) {
                    await this.sendMessage(from, replyMessages.ncStopped);
                }
            }

        } catch (err) {
            console.error(`[${this.botId}] executeCommand error:`, err.message);
        }
    }

    async sendMessage(jid, text, mentions = []) {
        if (!this.sock || !this.connected) return;
        try {
            const message = { text };
            if (mentions.length > 0) {
                message.mentions = mentions;
            }
            await this.sock.sendMessage(jid, message);
        } catch (err) {
            console.error(`[${this.botId}] Send message error:`, err.message);
        }
    }
}

class BotManager {
    constructor() {
        this.bots = new Map();
        this.commandBus = new CommandBus();
        this.botCounter = 0;
        this.loadedData = this.loadBots();
    }

    loadBots() {
        try {
            if (fs.existsSync(BOTS_FILE)) {
                const data = fs.readFileSync(BOTS_FILE, 'utf8');
                const savedBots = JSON.parse(data);
                this.botCounter = savedBots.counter || 0;
                console.log(`[MANAGER] Found ${savedBots.bots?.length || 0} saved bot(s)`);
                return savedBots;
            }
        } catch (err) {
            console.log('[MANAGER] No saved bots found, starting fresh');
        }
        return { counter: 0, bots: [] };
    }

    saveBots() {
        try {
            const data = {
                counter: this.botCounter,
                bots: Array.from(this.bots.entries()).map(([id, bot]) => ({
                    id,
                    phoneNumber: bot.phoneNumber,
                    connected: bot.connected
                }))
            };
            fs.writeFileSync(BOTS_FILE, JSON.stringify(data, null, 2));
        } catch (err) {
            console.error('[MANAGER] Error saving bots:', err.message);
        }
    }

    async restoreSavedBots() {
        if (this.loadedData.bots && this.loadedData.bots.length > 0) {
            console.log(`[MANAGER] Restoring ${this.loadedData.bots.length} bot session(s)...`);
            
            for (const botData of this.loadedData.bots) {
                const authPath = `${DATA_DIR}/${botData.id}`;
                const hasAuth = fs.existsSync(authPath) && fs.readdirSync(authPath).length > 0;
                
                let phoneNumber = botData.phoneNumber;
                
                if (!hasAuth && !phoneNumber) {
                    console.log(`\n[MANAGER] ${botData.id} has no credentials and no phone number.`);
                    phoneNumber = await question(`Enter phone number for ${botData.id} (e.g. 919876543210): `);
                    phoneNumber = phoneNumber.replace(/[^0-9]/g, '');
                    
                    if (!phoneNumber || phoneNumber.length < 10) {
                        console.log(`[MANAGER] Invalid number. Removing ${botData.id}...`);
                        continue;
                    }
                }
                
                const session = new BotSession(botData.id, phoneNumber, this, null);
                this.bots.set(botData.id, session);
                this.commandBus.registerBot(botData.id, session);
                
                console.log(`[MANAGER] Reconnecting ${botData.id}...`);
                await session.connect();
                await delay(2000);
            }
            
            this.saveBots();
        } else {
            console.log('[MANAGER] No saved sessions. Waiting for first bot via .add command...');
            
            const phoneNumber = await question('Enter phone number for BOT1 (or press Enter to skip): ');
            if (phoneNumber && phoneNumber.trim()) {
                const cleanNumber = phoneNumber.replace(/[^0-9]/g, '');
                if (cleanNumber.length >= 10) {
                    await this.addBot(cleanNumber, null);
                }
            } else {
                console.log('[MANAGER] Skipped. Use .add command in WhatsApp to add bots.\n');
            }
        }
    }

    async addBot(phoneNumber, requestingJid = null) {
        this.botCounter++;
        const botId = `X${this.botCounter}`;
        
        const session = new BotSession(botId, phoneNumber, this, requestingJid);
        this.bots.set(botId, session);
        this.commandBus.registerBot(botId, session);
        
        await session.connect();
        this.saveBots();
        
        const replyMessages = getReplyMessages();
        return card('🤖', 'BOT CREATED', [ok('bot session created'), kv('📱', 'number', phoneNumber), wr('waiting for pairing code')]);
    }

    removeBot(botId) {
        if (this.bots.has(botId)) {
            this.commandBus.unregisterBot(botId);
            this.bots.delete(botId);
            this.saveBots();
            console.log(`[MANAGER] Removed ${botId}`);
        }
    }
}

console.log(`\n╔═══════════════════════════════════════════╗`);
console.log(`       ${convertToCustomFont('CASIE X OBITO BOT SYSTEM')} 🔥`);
console.log(`╚═══════════════════════════════════════════╝\n`);
console.log(`${convertToCustomFont('features')}:`);
console.log(`${convertToCustomFont('• constant text attack')} 🌀`);
console.log(`${convertToCustomFont('• large attacks (1-30)')} 🔥`);
console.log(`${convertToCustomFont('• 13 nc types with emojis')} ⚔️`);
console.log(`${convertToCustomFont('• pic spam')} 📸`);
console.log(`${convertToCustomFont('• text spam')} 💬`);
console.log(`${convertToCustomFont('• swipe reply spam')} 🔄`);
console.log(`${convertToCustomFont('• target slide auto-reply')} 🎯`);
console.log(`${convertToCustomFont('• fast pairing system')} ⚡\n`);
console.log(`${convertToCustomFont('send ~menu to see all commands')} 🎀\n`);

const botManager = new BotManager();
await botManager.restoreSavedBots();
rl.close();

const replyMessages = getReplyMessages();
console.log(`\n✅ ${replyMessages.connected}`);
console.log(`${convertToCustomFont('send ~admin in dm to become admin')} 💎`);
console.log(`${convertToCustomFont('send ~menu for all commands')} 🎀`);
console.log(`${convertToCustomFont('enjoy CASIE DADDY BOT')} 🔥\n`);
