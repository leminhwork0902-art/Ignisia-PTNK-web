// English content of "Legal & data rights". Keep it in step with vi.js and zh.js.
// Markup:  **bold**   __code style__ (account numbers, IGN codes...).

import { LEGAL_UPDATED } from './constants';

export default (c) => ({
  ui: {
    title: 'Legal & data rights',
    close: 'Close',
    updated: `Last updated: ${LEGAL_UPDATED.en}`,
    disclaimer:
      'This page explains things in plain words and does not replace the law. If anything differs, the law prevails.',
    email: 'Email the club',
    fanpage: 'Message our Fanpage',
    tabs: {
      summary: 'Summary',
      privacy: 'Privacy',
      rights: 'Your rights',
      minors: 'Under 18',
      terms: 'Terms & fund',
      faq: 'Q&A',
    },
  },
  tabs: {
    summary: [
      {
        t: 'note',
        text: 'One-minute read: we collect as little as possible, keep things private by default, and you always decide.',
      },
      { t: 'h', text: 'What matters most' },
      {
        t: 'ul',
        items: [
          '**Only your email and full name** are needed for an account. Date of birth, phone number, address and so on are optional and visible only to you.',
          '**Your public profile** only shows what you choose to fill in: display name, photo, bio and social links.',
          '**We do not sell data or run ads**, and we do not use third-party tracking tools.',
          '**Contribution points:** your name stays hidden on the leaderboard until you choose to make it public.',
          '**The fund statement is public** (sender name, amount, transfer note). If you want to stay anonymous, just message us.',
          '**You have the right** to view, correct, download or delete your data, or withdraw your consent, at any time.',
          '**Under 16?** Please ask a parent or guardian before signing up.',
        ],
      },
      { t: 'h', text: 'Need help?' },
      {
        t: 'p',
        text: `Email us or message our Fanpage and we will reply within ${c.sla.replyDays} working days.`,
      },
      { t: 'contact' },
      { t: 'goto', tab: 'faq', text: 'See the frequently asked questions' },
    ],

    privacy: [
      { t: 'p', text: 'This part explains what we keep about you, why, and who helps us keep it.' },
      { t: 'h', text: '1. What do we collect?' },
      {
        t: 'cards',
        items: [
          {
            title: 'Account',
            text: 'Email, full name and password. The password is stored in one-way encrypted form, so we cannot read it. If you sign in with Google, Google sends us your name, email and public profile photo. Used to create your account, send OTP codes and protect your account. If you arrive through a member’s invite link (with ?ref=), the inviting member’s public username is remembered in your browser for 30 days and, if you create an account, saved with your profile so the club knows who invited you. No reward is tied to this.',
          },
          {
            title: 'Public profile',
            text: 'Display name, username, avatar, cover photo, bio and social links that you fill in yourself. Anyone who opens your profile can see them.',
          },
          {
            title: 'Private profile (optional)',
            text: 'Gender, date of birth, phone number, contact email, address and donor nickname. You can leave them blank. They are never shown publicly.',
          },
          {
            title: 'Activity on the Feed',
            text: 'Your posts, comments, likes and follows.',
          },
          {
            title: 'Contribution points',
            text: 'The days you logged in (Vietnam time), points from donations that carry your donor code, and points adjusted by an admin. The donor code (__IGN…__) is a random code used to match a transfer to the right account.',
          },
          {
            title: 'Fund statement',
            text: 'Sender name, transfer note, amount and time provided by the bank or e-wallet, entered into the club’s Google Sheets and then shown publicly. We do not collect your balance, passwords or card details.',
          },
          {
            title: 'Chatting with Little Flame',
            text: 'Your question is sent through the website’s server to an AI service (Groq) to produce an answer. The website does not save chats in the club’s database. Only if you press the thumbs-up or thumbs-down button is that question and answer saved anonymously (with emails, phone numbers and passwords masked) so the club can fix Little Flame. The daily question count is kept per account, or per a hash of your IP address and browser; the raw IP is not stored. So please do not type passwords, OTP codes or personal details into the chat.',
          },
          {
            title: 'Questions sent to the club',
            text: 'When Little Flame cannot answer, you can press “Send a question to the club”. The question has emails, phone numbers and passwords masked, then is saved for the Executive Board to read. Contact details (an email or phone number) are optional and only saved if you tick the consent box. Only the Executive Board and the Dev department can read them.',
          },
          {
            title: 'Work log (club members only)',
            text: 'When a club member opens the "Work on task / Submit task" window, the system records when you opened and left it, how long you worked, your "finished / not yet" choice with an optional one-line note, submissions, review results and changes to document links. It does not record what you type inside Google Docs or Sheets. Members see only their own log; department heads, the Executive Board and the Web Developer team see the logs of the tasks they manage. Individual log lines cannot be edited or deleted from the website.',
          },
          {
            title: 'Technical data and anti-bot',
            text: 'Cloudflare Turnstile checks that you are a real person. Infrastructure providers may keep technical logs (IP address, access time) to run the service and prevent abuse. When a page breaks, your browser sends an error record with personal details removed (the error message, the page and the site version) so the Dev department can fix it. Your browser remembers your language, your sign-in session and which notifications you have read.',
          },
        ],
      },
      { t: 'h', text: '2. Who helps us process data?' },
      { t: 'p', text: 'We use the services below, each for one job only:' },
      {
        t: 'cards',
        compact: true,
        items: [
          { title: 'Supabase', text: 'Database and sign-in.' },
          { title: 'Vercel', text: 'Website hosting and server functions.' },
          { title: 'Cloudinary', text: 'Stores images you upload.' },
          { title: 'Brevo', text: 'Sends emails with OTP codes.' },
          { title: 'Cloudflare Turnstile', text: 'Anti-bot check.' },
          {
            title: 'Google',
            text: 'Sign in with Google (if you choose it), Google Sheets and Apps Script for the statement, embedded maps and documents.',
          },
          { title: 'Groq', text: 'Generates answers for Little Flame.' },
          {
            title: 'Facebook, TikTok',
            text: 'Only if you view embedded content or follow a link there. They have their own policies.',
          },
        ],
      },
      {
        t: 'note',
        text: 'Some providers may host servers outside Vietnam. We do not sell or share your data for advertising.',
      },
      { t: 'h', text: '3. How long do we keep it?' },
      {
        t: 'p',
        text: 'Account data is kept until you delete your account or ask us to. The income and expense statement is the fund’s record, so transaction lines (amount, date, campaign) are kept for transparency, but you can ask us to hide your name. Technical logs are deleted by the infrastructure providers under their own policies. Thumbs-up or thumbs-down feedback on Little Flame is kept for up to 90 days, questions sent to the club for up to 180 days and browser error records for up to 60 days; the question counters are kept for only a few days. After that the system deletes them automatically.',
      },
      { t: 'h', text: '4. How we protect data' },
      {
        t: 'ul',
        items: [
          'Connections are encrypted with HTTPS.',
          'Email sign-in has an extra OTP step sent to your inbox. Admin accounts have a further authenticator-app step.',
          'Data has three access levels: guest, club member and admin. Data tables are locked and can only be reached through functions that check permissions.',
          'Only a very small number of admins and infrastructure managers can reach private data, and only to run the service, keep it secure or handle your request.',
          'If an incident affects your data, we will tell you and the competent authority as required by law.',
        ],
      },
      { t: 'goto', tab: 'rights', text: 'See your rights and how to make a request' },
    ],

    rights: [
      {
        t: 'p',
        text: 'Under the **Law on Personal Data Protection No. 91/2025/QH15** (in force since 1 January 2026), your data is yours. Your rights (Article 4) include:',
      },
      {
        t: 'ul',
        items: [
          'To know how your data is processed.',
          'To consent, refuse, or withdraw your consent.',
          'To view and correct your data, or ask for it to be corrected.',
          'To ask for a copy of your data.',
          'To ask for deletion, restriction or objection to processing.',
          'To complain, report, sue and claim compensation if your rights are violated.',
        ],
      },
      { t: 'h', text: 'Do it yourself on the website' },
      {
        t: 'ul',
        items: [
          'Open your **Profile** to view and edit your information.',
          'In your Profile, turn off **Make my points public** to hide your name from the leaderboard (off by default).',
          'Sign out at any time. Your sign-in session data on that device is cleared.',
        ],
      },
      { t: 'h', text: 'Ask us for help' },
      {
        t: 'ol',
        items: [
          'Email us or message our Fanpage and say what you want (view, correct, download, delete, anonymize, withdraw consent…).',
          'Include your account email. For statement matters, add the transfer time and amount (or transaction code).',
          'We may ask a few questions to make sure it is really you, so nobody can impersonate you to delete your data.',
          `We reply within ${c.sla.replyDays} working days.`,
        ],
      },
      { t: 'contact' },
      { t: 'h', text: 'Our processing times' },
      {
        t: 'cards',
        compact: true,
        items: [
          { title: 'Hide your name on the statement', text: `Within ${c.sla.anonymizeDays} working days.` },
          {
            title: 'Delete your account and personal data',
            text: `Within ${c.sla.deleteDays} working days.`,
          },
          {
            title: 'Other requests',
            text: 'Within the time the law allows, and faster when we can.',
          },
        ],
      },
      {
        t: 'small',
        text: 'Under Decree 356/2025/ND-CP (Article 5) the legal maximums are: view, correct or copy 10 days; withdraw consent, restrict or object 15 days; delete 20 days. If a data processor or third party is involved these become 15, 20 and 30 days, and the time can be extended once if needed. We commit to being faster than these limits.',
      },
      { t: 'h', text: 'Anonymity on the statement' },
      {
        t: 'p',
        text: 'The statement is the fund’s public record, so we do not delete the transaction line (amount, date, campaign). But we can change the sender to “Anonymous Donor” and mask identifying parts of the transfer note. The original transaction record stays with your bank or e-wallet, which we do not control.',
      },
      { t: 'h', text: 'When you delete your account' },
      {
        t: 'p',
        text: 'Your profile, images and activity data linked to the account are deleted or de-identified. Backups and technical logs at infrastructure providers expire under their own policies.',
      },
      {
        t: 'note',
        text: 'Not happy with how we handled it? You have the right to complain to the competent state authority for personal data protection.',
      },
      { t: 'goto', tab: 'faq', text: 'See the frequently asked questions' },
    ],

    minors: [
      { t: 'p', text: 'Many people who use this website are students. We want you to use it safely.' },
      {
        t: 'cards',
        items: [
          {
            title: 'Under 16',
            text: 'Under the 2016 Law on Children, a child is a person under 16. The Law on Personal Data Protection has special rules for children’s data (Article 24), including the consent of a parent or guardian. So please ask permission before signing up. By ticking the consent box when you register, you confirm that you have.',
          },
          {
            title: '16 to under 18',
            text: 'Under the Civil Code you are still a minor. We recommend letting a parent know and reading this page together.',
          },
        ],
      },
      { t: 'h', text: 'Protected by default' },
      {
        t: 'ul',
        items: [
          'Private details (date of birth, phone number, address…) are never shown publicly.',
          'Your name and photo on the leaderboard stay hidden until you switch them on.',
          'You can delete your account at any time.',
        ],
      },
      { t: 'h', text: 'A few safety tips' },
      {
        t: 'ul',
        items: [
          'Do not post photos of ID documents, phone numbers, home addresses or travel plans, yours or anyone else’s.',
          'Nobody in the club will ever ask for your password or OTP code. If someone does, it is a scam. Tell us.',
          'Saw something that makes you uncomfortable, or found your photo or details posted without your consent? Tell us right away and we will take it down.',
        ],
      },
      { t: 'h', text: 'For parents and guardians' },
      {
        t: 'p',
        text: 'You have the right to ask to view, correct or delete your child’s data. Email us and we will verify and handle it.',
      },
      { t: 'contact' },
    ],

    terms: [
      { t: 'h', text: '1. Who we are' },
      {
        t: 'p',
        text: `**${c.name}** is the charity club of students at the VNU-HCM High School for the Gifted (PTNK). This website helps us raise funds, publish income and expenses openly, and connect with the community.`,
      },
      { t: 'h', text: '2. Using the website' },
      {
        t: 'ul',
        items: [
          'Be respectful. Do not post abusive, discriminatory, spam or scam content.',
          'Do not post other people’s personal information without their consent.',
          'Do not impersonate others, and do not try to attack, scan or get around the security.',
          'What you post is yours and you are responsible for it. By posting, you allow the club to display it on this website.',
          'We may hide content that breaks these rules, and suspend accounts for serious or repeated violations.',
        ],
      },
      { t: 'h', text: '3. The charity fund' },
      {
        t: 'p',
        text: `Every contribution to the official account __${c.account}__ (${c.owner}) is recorded in the public statement and used for the purpose of the campaign it belongs to.`,
      },
      {
        t: 'ul',
        items: [
          `Please put the campaign code in the transfer note (for example __${c.syntax}__). If there is no code, the contribution goes to the IGNISIA General Fund to support ongoing projects.`,
          'Only transfer to the account published on this website. The club never asks you to send money to another personal account.',
          'The statement refreshes about every 15 minutes.',
          'After each project, the Executive Board publishes disbursement invoices, handover photos and thank-you letters on the matching campaign card.',
        ],
      },
      { t: 'h', text: '4. Transfers made by mistake' },
      {
        t: 'p',
        text: `If you sent money by mistake, tell us as soon as you can and attach the receipt. We will check and refund when there are sufficient grounds, within ${c.sla.wrongTransferDays} working days after receiving everything we need. If the money has already been disbursed to a campaign, we will talk with you directly to find a fair solution.`,
      },
      { t: 'h', text: '5. Contribution points' },
      {
        t: 'ul',
        items: [
          '1 point for each day you sign in (Vietnam time).',
          `1 point for every ${c.perPoint} donated, up to ${c.maxPts} points per donation, and only when the transfer note contains your donor code __IGN…__.`,
          'Points are a way to say thanks and encourage you. They cannot be exchanged for money or gifts. Admins may adjust them if a mistake or abuse is found.',
        ],
      },
      { t: 'h', text: '6. Photos and details of the people we help' },
      {
        t: 'p',
        text: 'Photos and details of beneficiaries, especially children, are only published with their consent or that of their parent or guardian, and we avoid identifying details such as home addresses or phone numbers.',
      },
      { t: 'h', text: '7. Changes' },
      {
        t: 'p',
        text: `When these terms change significantly, we will update this page and announce it on the website. Current version: ${LEGAL_UPDATED.en}.`,
      },
    ],

    faq: [
      {
        t: 'faq',
        items: [
          {
            q: 'Do I have to give my date of birth, phone number or address?',
            a: 'No. Only your email and full name are needed for an account. Everything else is optional, and if you fill it in, only you can see it.',
          },
          {
            q: 'Who can see what is on my profile?',
            a: 'Others only see your display name, username, avatar, cover photo, bio and the social links you added. Your date of birth, phone number, address and contact email are never public.',
          },
          {
            q: 'Does my name appear on the leaderboard?',
            a: 'No, unless you switch on “Make my points public” in your Profile. By default you only appear as “Anonymous warrior” with your rank and points.',
          },
          {
            q: 'I donated but do not want my name shown. What can I do?',
            a: `Message our Fanpage or email us with the time and amount of your transfer. We will change the displayed name to “Anonymous Donor” within ${c.sla.anonymizeDays} working days.`,
          },
          {
            q: 'What is the IGN… code in the transfer note? Does it reveal who I am?',
            a: 'It is a random code that lets the system give points to the right account. It shows on the public statement, but outsiders cannot tell whose code it is. Using it is optional; without it you simply do not get points.',
          },
          {
            q: 'Can I sign up if I am under 16?',
            a: 'Yes, with the consent of a parent or guardian. Please ask permission first and read this page together.',
          },
          {
            q: 'How do I delete my account, and how long does it take?',
            a: `Email us or message our Fanpage and include your account email. We handle it within ${c.sla.deleteDays} working days (the law allows up to 20 days) and tell you when it is done.`,
          },
          {
            q: 'Does Little Flame save my conversation?',
            a: 'The website does not save chats in the club’s database, unless you press the thumbs-up or thumbs-down button (then only that question and answer are saved anonymously for up to 90 days) or send a question to the club yourself. Your question is still sent to an AI service to generate the answer, so please do not type personal details, passwords or OTP codes.',
          },
          {
            q: 'Is my data sold or used for advertising?',
            a: 'No. We do not sell data, run ads or use third-party tracking tools.',
          },
          {
            q: 'Where is my data stored? Is it abroad?',
            a: 'On the infrastructure of Supabase, Vercel, Cloudinary and a few other services. Their servers may be outside Vietnam. The full list is in the Privacy tab.',
          },
          {
            q: 'Who in the club can see my private data?',
            a: 'Only a very small number of admins and infrastructure managers, when needed to run the service, keep it secure or handle your request. Nobody may use it for anything else.',
          },
          {
            q: 'Can contribution points be exchanged for money or gifts?',
            a: 'No. Points are just a way to recognise and encourage you.',
          },
          {
            q: 'Will an admin ever ask for my password or OTP code?',
            a: 'Never. If anyone claiming to be from the club asks for them, it is a scam. Do not send them and tell us.',
          },
          {
            q: 'What if my photo or details were posted without my consent?',
            a: `Tell us right away by email or Fanpage with the link. We will take it down as fast as we can and reply within ${c.sla.replyDays} working days.`,
          },
          {
            q: 'I found a security problem. Where do I report it?',
            a: 'Thank you! Please email us a description. We ask that you do not publish or exploit the problem before we have had the chance to fix it.',
          },
        ],
      },
      { t: 'contact' },
    ],
  },
});