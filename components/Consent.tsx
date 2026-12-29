/** The European Economic Area, the United Kingdom and Switzerland, where cookies for statistics and ads need a yes. */
const ASK_FIRST = 'AT BE BG HR CY CZ DK EE FI FR DE GR HU IE IT LV LT LU MT NL PL PT RO SK SI ES SE IS LI NO GB CH'.split(' ');

const all = (value: 'granted' | 'denied') => `{ad_storage:'${value}',ad_user_data:'${value}',ad_personalization:'${value}',analytics_storage:'${value}'}`;

/** Has to stand above Google's scripts. It tells them to work without cookies in Europe until the visitor agrees, and everywhere after a no. */
export default function Consent() {
    const script = `window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}
gtag('consent','default',Object.assign(${all('denied')},{region:${JSON.stringify(ASK_FIRST)},wait_for_update:500}));
gtag('consent','default',${all('granted')});
try{var answer=localStorage.getItem('cookies');if(answer==='yes')gtag('consent','update',{analytics_storage:'granted'});if(answer==='no')gtag('consent','update',${all('denied')})}catch(e){}`;
    return <script dangerouslySetInnerHTML={{ __html: script }} />;
}
