// Descriptions that follow a fixed pattern are translated by rule, so hand translation goes to real sentences.
const THEMES = {
  'Beginner Friendly': ['para principiantes', 'pour débutants', 'مناسب للمبتدئين', 'शुरुआती लोगों के लिए'], 'Machine Learning/AI': ['aprendizaje automático/IA', 'apprentissage automatique/IA', 'تعلم الآلة والذكاء الاصطناعي', 'मशीन लर्निंग/AI'],
  'Open Ended': ['tema libre', 'sujet libre', 'موضوع مفتوح', 'खुला विषय'], Web: ['web', 'web', 'الويب', 'वेब'], 'Social Good': ['bien social', 'bien social', 'الخير الاجتماعي', 'सामाजिक भलाई'], Education: ['educación', 'éducation', 'التعليم', 'शिक्षा'],
  Health: ['salud', 'santé', 'الصحة', 'स्वास्थ्य'], Databases: ['bases de datos', 'bases de données', 'قواعد البيانات', 'डेटाबेस'], Productivity: ['productividad', 'productivité', 'الإنتاجية', 'उत्पादकता'], Gaming: ['videojuegos', 'jeux vidéo', 'الألعاب', 'गेमिंग'],
  Design: ['diseño', 'design', 'التصميم', 'डिज़ाइन'], 'Low/No Code': ['poco o ningún código', 'peu ou pas de code', 'برمجة قليلة أو بلا برمجة', 'कम या बिना कोड'], IoT: ['IoT', 'IoT', 'إنترنت الأشياء', 'IoT'], Cybersecurity: ['ciberseguridad', 'cybersécurité', 'الأمن السيبراني', 'साइबर सुरक्षा'],
  DevOps: ['DevOps', 'DevOps', 'DevOps', 'DevOps'], 'Music/Art': ['música/arte', 'musique/art', 'الموسيقى والفن', 'संगीत/कला'], Fintech: ['fintech', 'fintech', 'التقنية المالية', 'फ़िनटेक'], 'AR/VR': ['AR/VR', 'AR/VR', 'الواقع المعزز والافتراضي', 'AR/VR'],
  Quantum: ['cuántica', 'quantique', 'الحوسبة الكمية', 'क्वांटम'], Serverless: ['sin servidor', 'sans serveur', 'بلا خوادم', 'सर्वरलेस'], Lifehacks: ['trucos prácticos', 'astuces du quotidien', 'حيل عملية', 'रोज़मर्रा के नुस्खे'], Blockchain: ['blockchain', 'blockchain', 'البلوك تشين', 'ब्लॉकचेन'],
  Mobile: ['móvil', 'mobile', 'الهاتف المحمول', 'मोबाइल'], 'Robotic Process Automation': ['automatización robótica de procesos', 'automatisation robotisée des processus', 'أتمتة العمليات الروبوتية', 'रोबोटिक प्रोसेस ऑटोमेशन'], 'COVID-19': ['COVID-19', 'COVID-19', 'COVID-19', 'COVID-19'],
};
const AT = { es: 0, fr: 1, ar: 2, hi: 3 };
const PLACE = { 'In-Person': ['presencial', 'sur place', 'حضوري', 'आमने-सामने'], Online: ['en línea', 'en ligne', 'عبر الإنترنت', 'ऑनलाइन'], Hybrid: ['híbrido', 'hybride', 'حضوري وعبر الإنترنت', 'हाइब्रिड'] };
const STYLE = { 'jeopardy style': ['por retos', 'par épreuves', 'بنظام الأسئلة', 'चुनौती शैली'], 'attack-defense style': ['de ataque y defensa', 'attaque-défense', 'بنظام الهجوم والدفاع', 'हमला-बचाव शैली'] };

export function made(lang, en) {
  const i = AT[lang]; let m;
  if ((m = en.match(/^Themes: (.+)\.$/))) {
    const parts = m[1].split(', ').map(x => THEMES[x]?.[i]);
    return parts.every(Boolean) ? [`Temas: ${parts.join(', ')}.`, `Thèmes : ${parts.join(', ')}.`, `المواضيع: ${parts.join('، ')}.`, `विषय: ${parts.join(', ')}।`][i] : undefined;
  }
  if ((m = en.match(/^Capture-the-flag security contest, (jeopardy style|attack-defense style)(?:, (\d+) hours)?\.$/))) {
    const s = STYLE[m[1]][i], h = m[2];
    return [`Concurso de seguridad captura la bandera, ${s}${h ? `, ${h} horas` : ''}.`, `Concours de sécurité de type capture du drapeau, ${s}${h ? `, ${h} heures` : ''}.`, `مسابقة أمنية من نوع التقاط العلم ${s}${h ? `، المدة بالساعات: ${h}` : ''}.`, `कैप्चर-द-फ़्लैग सुरक्षा प्रतियोगिता, ${s}${h ? `, ${h} घंटे` : ''}।`][i];
  }
  if ((m = en.match(/^Official Major League Hacking \((\d{4}) Season\) hackathon · (.+) \((In-Person|Online|Hybrid)\)\.$/))) {
    const p = PLACE[m[3]][i];
    return [`Hackathon oficial de Major League Hacking (temporada ${m[1]}) · ${m[2]} (${p}).`, `Hackathon officiel de Major League Hacking (saison ${m[1]}) · ${m[2]} (${p}).`, `هاكاثون رسمي من Major League Hacking (موسم ${m[1]}) · ${m[2]} (${p}).`, `Major League Hacking का आधिकारिक हैकाथॉन (${m[1]} सीज़न) · ${m[2]} (${p})।`][i];
  }
  if ((m = en.match(/^Devfolio builder hackathon \((In-Person|Online|Hybrid)\)( · tracks: .+)?\.$/))) {
    const p = PLACE[m[1]][i], t = m[2] ? m[2].slice(11) : '';
    return [`Hackathon de Devfolio (${p})${t && ` · categorías: ${t}`}.`, `Hackathon Devfolio (${p})${t && ` · catégories : ${t}`}.`, `هاكاثون Devfolio (${p})${t && ` · المسارات: ${t}`}.`, `Devfolio हैकाथॉन (${p})${t && ` · ट्रैक: ${t}`}।`][i];
  }
  return undefined;
}
