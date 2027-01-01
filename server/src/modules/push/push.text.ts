import type { PushPhone } from './push.model.js';

/** `turn` is go in, `soon` is come back. The phone shows an icon in the matching colour. */
export type News =
  | { kind: 'turn'; code: string; doctor: string; room: string }
  | { kind: 'soon'; code: string; ahead: number; expectedAt: Date }
  | { kind: 'missed'; code: string };

/** A notification is read at a glance, so the title alone says what to do or what happened. */
export function newsText(news: News, language: PushPhone['language'], timezone: string) {
  return language === 'hi' ? hindi(news, timezone) : english(news, timezone);
}

const clock = (date: Date, locale: string, timeZone: string) =>
  new Intl.DateTimeFormat(locale, { hour: 'numeric', minute: '2-digit', timeZone }).format(date);

function english(news: News, timezone: string) {
  switch (news.kind) {
    case 'turn':
      return {
        title: `It's your turn, ${news.code}`,
        body: `Please go to ${news.room}. ${news.doctor} is ready for you.`,
      };
    case 'soon': {
      const expected = `Expected at ${clock(news.expectedAt, 'en-IN', timezone)}.`;
      if (news.ahead === 0) {
        return {
          title: `You are next, ${news.code}`,
          body: `Please be at the clinic. ${expected}`,
        };
      }
      const people = news.ahead === 1 ? '1 person' : `${news.ahead} people`;
      return { title: `${people} before you`, body: `Time to head back. ${expected}` };
    }
    case 'missed':
      return {
        title: `You missed your turn, ${news.code}`,
        body: 'Your token still works. Open it to rejoin the queue.',
      };
  }
}

function hindi(news: News, timezone: string) {
  switch (news.kind) {
    case 'turn':
      return {
        title: `आपकी बारी है, ${news.code}`,
        body: `कृपया ${news.doctor} के पास जाइए, ${news.room}।`,
      };
    case 'soon': {
      const expected = `अनुमानित समय ${clock(news.expectedAt, 'hi-IN', timezone)}।`;
      if (news.ahead === 0) {
        return { title: `अगली बारी आपकी है, ${news.code}`, body: `कृपया क्लिनिक में रहें। ${expected}` };
      }
      const people = news.ahead === 1 ? '1 व्यक्ति' : `${news.ahead} लोग`;
      return { title: `आपसे पहले ${people}`, body: `अब क्लिनिक लौट आइए। ${expected}` };
    }
    case 'missed':
      return {
        title: `आपकी बारी निकल गई, ${news.code}`,
        body: 'आपका टोकन अब भी चलेगा। दोबारा जुड़ने के लिए इसे खोलें।',
      };
  }
}
