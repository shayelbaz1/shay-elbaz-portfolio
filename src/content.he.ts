import type { Content } from './content'

/** Hebrew text. Links, years, company names and contact details come from the English content. */
export const hebrew = (en: Content): Content => {
  const job = (i: number, role: string, points: string[]) => ({ ...en.jobs[i], role, points })
  const skill = (i: number, layer: string, title: string, items = en.skills[i].items) => ({ layer, title, items })
  return {
    ...en,
    person: { first: 'שי', last: 'אלבז', title: 'ראש צוות פיתוח תוכנה', focus: 'React Native ו-Full-Stack', location: 'הרצליה' },
    summary: [
      'ראש צוות פיתוח ומפתח מובייל ו-Full-Stack בכיר, עם יותר מ-6 שנות ניסיון בפיתוח אפליקציות ווב ומובייל לארגונים גדולים ולמגזר הציבורי.',
      'ניסיון עם React Native, React, Node.js ו-AWS, כולל פתרון תקלות מורכבות, שיפור ביצועים וחיבור בין מערכות.',
    ],
    skills: [
      skill(0, 'זכוכית המסך', 'מובייל ו-Frontend'),
      skill(1, 'לוח האם', 'Backend וענן'),
      skill(2, 'מסגרת המתכת', 'הנדסה וניהול', ['קבלת החלטות טכניות', 'ניהול מפתחים', 'תכנון לוחות זמנים', 'עבודה מול לקוחות', 'שיפור ביצועים', 'חיבור בין מערכות']),
      skill(3, 'סוללה ומודולים', 'כלים נוספים'),
    ],
    jobs: [
      job(0, 'ראש צוות React Native בכיר', [
        'ניהלתי ישירות 2 מפתחים, לצד פיתוח שוטף ב-React Native.',
        'תעדפתי את העבודה היומית, קיבלתי החלטות טכניות, עבדתי מול לקוחות, הערכתי זמני פיתוח והשתתפתי בתכנון גרסאות.',
        'הייתי שותף עם הצוות לפיתוח אפליקציות לחברת החשמל, ללאומי קארד ולעיריית רמת גן, בין היתר.',
        'עבדתי על ביצועים, שדרוג ספריות, באגים מורכבים, פיצ׳רים חדשים ואינטגרציות.',
      ]),
      job(1, 'מפתח Full-Stack ומובייל בכיר', [
        'פיתחתי אפליקציות ווב ומובייל מקצה לקצה עם React, React Native ו-Node.js.',
        'השתתפתי בתכנון טכני, בהובלת פרויקטים עד למסירה ובחניכת מפתחים.',
        'בניתי ותחזקתי יכולות מבוססות ענן ב-AWS.',
      ]),
      job(2, 'מפתח Full-Stack', ['פיתחתי יכולות לפלטפורמת מסחר במטבעות קריפטו וניהלתי אתרי וורדפרס עם תנועה גבוהה.']),
    ],
    project: {
      ...en.project,
      kind: 'אפליקציית כושר ואירועים',
      text: 'במסגרת הפרויקט פיתחתי יכולות ב-React Native ושרת Node.js על AWS. לפי הדיווחים, בפלטפורמה יש יותר מ-100,000 משתמשים פעילים.',
      note: 'המסך הוא איור מקורי, לא צילום מסך של המוצר.',
    },
    wacue: {
      ...en.wacue,
      kind: 'תוסף כרום עם AI ל-WhatsApp Web',
      text: 'תוסף שתכננתי, בניתי והשקתי באופן עצמאי. הוא מתמלל הודעות קוליות, מציע תשובות ומסכם שיחות, ישר בתוך WhatsApp Web. זמין בחנות של כרום, עם יותר מ-600 משתמשים.',
      cta: 'לצפייה בחנות של כרום',
      note: 'הצ׳אט הוא איור מקורי, לא שיחה אמיתית.',
    },
    klil: {
      ...en.klil,
      name: 'קליל',
      kind: 'אפליקציה לשורת התפריטים ב-Mac',
      text: 'אפליקציה שתכננתי, בניתי והשקתי באופן עצמאי ב-Swift. היא מראה אילו אפליקציות מאטות את ה-Mac ומפנה זיכרון בלי הפעלה מחדש. חינמית, בקוד פתוח, בעברית ובאנגלית.',
      link: 'https://shayelbaz1.github.io/klil/',
      cta: 'לאתר של קליל',
      note: 'המסך הוא איור מקורי עם נתונים מומצאים. קליל רצה על macOS.',
    },
    education: [
      { ...en.education[0], name: 'תואר ראשון במדעי המחשב', place: 'המכללה האקדמית אשקלון' },
      { ...en.education[1], name: 'קורס Full Stack', place: 'קודינג אקדמי' },
    ],
    languages: [
      { name: 'עברית', level: 'שפת אם' },
      { name: 'אנגלית', level: 'רמה מקצועית' },
      { name: 'ספרדית', level: 'שוטפת' },
      { name: 'צרפתית', level: 'מתחיל' },
    ],
    ui: {
      skip: 'דילוג לתוכן', main: 'ראשי', intro: 'פתיחה', portraitAlt: 'תמונה של שי אלבז על מסך של טלפון',
      about: 'אודות', skills: 'כישורים', experience: 'ניסיון', experienceShort: 'ניסיון', projects: 'פרויקטים', contact: 'צור קשר',
      summary: 'תקציר', project: 'פרויקט', education: 'השכלה', languages: 'שפות',
      email: 'מייל', whatsapp: 'וואטסאפ', whatsappNote: 'שליחת הודעה', phone: 'טלפון',
      otherLang: 'English', otherLangShort: 'EN', otherLangCode: 'en', otherLangUrl: '/',
    },
    screen: {
      today: 'היום', move: 'תנועה', events: 'אירועים', eventNames: ['ריצת בוקר', 'יוגה בפארק', 'רכיבה קבוצתית'],
      contactName: 'נועה', contactInitial: 'נ',
      voice: ['היי! יום חמישי ב-10', 'עדיין פנוי? וכמה', 'זמן זה לוקח?'],
      suggested: 'תשובות מוצעות',
      replies: [['כן, חמישי ב-10', 'מתאים. בערך שעה.'], ['חמישי פנוי! לקבוע', 'לך ל-10?'], ['10 כבר תפוס,', '11:30 מתאים לך?']],
      message: 'הודעה',
      ofTotal: 'בשימוש מתוך 8GB', light: 'קליל ומהיר', pressure: 'בעומס', closed: 'נסגרה', free: 'פנה זיכרון', freed: 'פונו 2.9GB',
      apps: ['תמונות', 'תצוגה מקדימה', 'מוזיקה', 'פתקים'],
      hello: ['בואו', 'נדבר.'],
    },
  }
}
