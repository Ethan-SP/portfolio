export const profile = {
  name: 'Ethan Patel',
  avatar: '/media/ethan-portrait.jpg',
  title: 'Ethan Patel — Desktop Portfolio',
  subtitle: 'Apple Account',
  familyLabel: 'Family',
  coverageLabel: 'Eligible to Add AppleCare',
  coverageDetail: '57 days left to protect your Mac.',
};

export const sidebarGroups = [
  [
    ['wifi', 'Wi-Fi', 'Wifi', 'blue', 'Your connection is managed by your device. This portfolio works without access to Wi-Fi settings.'],
    ['bluetooth', 'Bluetooth', 'Bluetooth', 'blue', 'This portfolio does not pair with or scan for Bluetooth devices.'],
    ['network', 'Network', 'Network', 'blue', 'The site uses your browser’s network connection to load portfolio content.'],
    ['vpn', 'VPN', 'Shield', 'blue', 'VPN connections are managed outside the portfolio.'],
    ['battery', 'Battery', 'BatteryFull', 'green', 'The portfolio respects your device’s reduced-motion preference and loads gallery images as needed.'],
  ],
  [
    ['general', 'General', 'Settings', 'gray', 'Manage the desktop and browse information about this portfolio.'],
    ['accessibility', 'Accessibility', 'Accessibility', 'blue', 'Windows and settings support keyboard navigation, visible focus, and reduced motion.'],
    ['appearance', 'Appearance', 'Contrast', 'gray', 'Personalize the accent color used on this site.'],
    ['dock', 'Desktop & Dock', 'PanelBottom', 'gray', 'Adjust how the Dock responds to your pointer.'],
    ['displays', 'Displays', 'Sun', 'blue', 'The workspace adapts to your screen. Smaller displays use stacked windows.'],
    ['menu-bar', 'Menu Bar', 'PanelTop', 'gray', 'Find portfolio menus, search, settings, and Arizona time in the menu bar.'],
    ['siri', 'Siri', 'AudioWaveform', 'siri', 'Voice assistants are managed on your device.'],
    ['spotlight', 'Spotlight', 'Search', 'gray', 'Search for portfolio apps and projects from the magnifying glass in the menu bar.'],
    ['wallpaper', 'Wallpaper', 'Flower', 'wallpaper', 'The desktop uses the portfolio’s graphite wallpaper.'],
  ],
  [
    ['notifications', 'Notifications', 'Bell', 'red', 'This site does not send push notifications.'],
    ['sound', 'Sound', 'Volume2', 'red', 'The portfolio does not play audio automatically.'],
    ['focus', 'Focus', 'Moon', 'purple', 'Manage Do Not Disturb and Focus modes on your device.'],
    ['screen-time', 'Screen Time', 'Hourglass', 'purple', 'This portfolio does not collect device usage or screen-time data.'],
  ],
  [
    ['lock-screen', 'Lock Screen', 'LockKeyhole', 'gray', 'Your device controls its lock screen and sign-in.'],
    ['privacy', 'Privacy & Security', 'Hand', 'blue', 'Accent color and Dock preferences are stored in this browser.'],
  ],
];

export const generalGroups = [
  [
    ['about', 'About', 'Laptop', 'gray', 'A portfolio about electrical engineering, software projects, and photography.'],
    ['update', 'Software Update', 'Settings', 'gray', 'See the source history for updates to the portfolio.'],
    ['storage', 'Storage', 'HardDrive', 'gray', 'The site stores only its preferences in your browser. It cannot inspect your disk.'],
  ],
  [['warranty', 'AppleCare & Warranty', 'ShieldCheck', 'red', 'The AppleCare message is sample text for the interface. It does not reflect actual coverage.']],
  [['airdrop', 'AirDrop & Continuity', 'Radio', 'blue', 'AirDrop is managed on your device. You can share this portfolio with its page link.']],
  [
    ['passwords', 'AutoFill & Passwords', 'KeyRound', 'gray', 'The portfolio does not ask for or store passwords.'],
    ['date-time', 'Date & Time', 'CalendarClock', 'blue', 'The menu bar clock uses Arizona time (MST).'],
    ['language', 'Language & Region', 'Globe', 'blue', 'The portfolio is written in English. The clock uses the America/Phoenix time zone.'],
    ['extensions', 'Login Items & Extensions', 'List', 'gray', 'The portfolio does not install login items or browser extensions.'],
    ['sharing', 'Sharing', 'Share2', 'gray', 'Share this portfolio by copying its URL.'],
    ['startup', 'Startup Disk', 'HardDrive', 'gray', 'This website cannot change your startup disk.'],
    ['time-machine', 'Time Machine', 'History', 'teal', 'The portfolio’s version history is tracked in Git.'],
  ],
  [['management', 'Device Management', 'ShieldCheck', 'gray', 'This portfolio does not configure or manage your device.']],
  [['reset', 'Transfer or Reset', 'RotateCcw', 'gray', 'Restore the default accent and Dock settings for this browser.']],
];

export const extraPanes = [
  ['account', profile.name, 'UserRound', 'blue', 'This is the portfolio profile. It is not connected to an Apple Account.'],
  ['family', profile.familyLabel, 'UsersRound', 'blue', 'This sample does not access Family Sharing or your contacts.'],
];

export const accentPresets = [
  ['Graphite', '#a1a5ac'], ['Blue', '#70aaff'], ['Purple', '#ad92ff'],
  ['Pink', '#f38bbb'], ['Red', '#ff827c'], ['Orange', '#efad64'],
  ['Yellow', '#ebd16e'], ['Green', '#85cb99'],
];
