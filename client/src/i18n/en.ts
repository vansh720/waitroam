import { timesText } from '@/lib/format';

export const en = {
  otherLanguage: 'हिंदी',
  slow: 'This is taking long. The server may be starting, which needs up to a minute.',

  join: {
    title: ['Take a token.', 'Wait wherever you like.'],
    chooseDoctor: 'Choose a doctor',
    waiting: (count: number) => (count === 0 ? 'No one waiting' : `${count} waiting`),
    wait: (minutes: number) => (minutes === 0 ? 'no wait' : `about ${minutes} min`),
    name: 'Your name',
    phone: 'Mobile number',
    phoneNote: 'Only the clinic can see this. It is deleted after the day ends.',
    submit: 'Get my token',
    submitting: 'Getting your token',
    noDoctors: 'No doctor is taking patients right now. Please ask at the desk.',
    openToken: (code: string) => `Your token ${code} is still open`,
    openTokenAction: 'Open it',
  },

  token: {
    yours: 'Your token',
    live: 'Live',
    savedCopy: 'Saved copy',
    peopleAhead: (count: number): string =>
      count === 1 ? 'person before you' : 'people before you',
    minutes: 'min to go',
    minutesAsOf: (time: string) => `min, as of ${time}`,
    inside: 'In room now',
    next: 'Next',
    you: 'You',
    more: (count: number) => `${count} more`,
    onBreak: (doctor: string, time: string) => `${doctor} is on a break until ${time}.`,
    freeUntil: (time: string) => `You are free until about ${time}.`,
    stayNear: 'Stay close to the clinic.',
    comeBack: 'Head back to the clinic now.',
    youAreNext: 'You are next. Please be at the clinic.',
    backBy: (time: string) => `Be back by ${time}, even if you stay offline.`,
    directions: 'Directions to clinic',
    expectedAt: 'Expected at',
    cancel: 'Cancel my token',
  },

  alerts: {
    label: 'Notifications',
    off: 'Get a notification when it is time.',
    turnOn: 'Turn on',
    on: 'We will notify you on this phone.',
    failed: 'Notifications could not be turned on. Keep this page open and it will ring.',
    blocked: 'Notifications are blocked for this site. Keep this page open and it will ring.',
    unavailable: 'Keep this page open. It rings when it is your turn.',
    needsHomeScreen:
      'To get a notification, tap Share, then "Add to Home Screen", and open Waitroam from there.',
    install: 'Add to home screen',
    welcomeTitle: 'You are in the queue',
    welcomeText: (code: string) => `Token ${code}. We will alert you when it is close.`,
  },

  cancel: {
    title: (code: string) => `Cancel token ${code}?`,
    text: 'You will lose your place in line.',
    confirm: 'Yes, cancel it',
    keep: 'Keep my token',
  },

  turn: {
    title: "It's your turn",
    text: (doctor: string) => `${doctor} is ready for you.`,
    goTo: 'Go to',
    show: 'Show this at the door',
    delay: 'I need a few more minutes',
    delayNote: 'Up to two people will go first. You can do this once.',
  },

  missed: {
    title: 'You missed your turn',
    text: (code: string, times: number) =>
      `${code} was called ${timesText(times)}. Your token still works.`,
    ifRejoin: 'If you rejoin now',
    note: 'Rejoin once you are at the clinic.',
    rejoin: "I'm here, rejoin the queue",
  },

  done: { title: 'Your visit is done', text: 'We hope you feel better soon.' },
  cancelled: {
    title: 'Your token is cancelled',
    text: 'You can take a new one any time today.',
  },
  expired: {
    title: 'This token has ended',
    text: 'A token works only on the day you take it.',
  },
  newToken: 'Take a new token',

  offline: {
    title: 'You are offline',
    text: (time: string) => `Last updated ${time}. We will refresh once you are back.`,
  },

  loading: 'Loading',
  tryAgain: 'Try again',

  errors: {
    doctorId: 'Choose a doctor',
    name: 'Enter your name',
    phone: 'Enter a 10 digit mobile number',
    TOO_MANY_TOKENS: 'This number already has three tokens today. Please ask at the desk.',
    TOO_MANY_TRIES: 'Too many tokens from here. Please ask at the desk.',
    ALREADY_DELAYED: 'You can only ask for more time once.',
    QUEUE_CHANGED: 'The queue has just moved. Please check your token.',
    TOKEN_EXPIRED: 'This token is from another day.',
    network: "We can't reach the clinic. Check your internet connection.",
    other: 'Something went wrong. Please try again.',
    clinicTitle: "We can't find this clinic",
    clinicText: 'Scan the code again, or ask at the clinic desk.',
    tokenTitle: "We can't find this token",
    tokenText: 'Check the link, or ask at the clinic desk.',
    loadTitle: "We can't load this page",
  },
};

export type Dictionary = typeof en;
