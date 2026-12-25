// Common contest wording in the languages that have no translated data yet. Anything not covered here stays in English and is labelled so.
type Row = [en: string, es: string, fr: string, ar: string, hi: string];
const ROWS: Row[] = [
  ['Registered researchers. Follow the program scope exactly; testing outside it can be illegal.', 'Investigadores registrados. Respeta exactamente el alcance del programa; probar fuera de él puede ser ilegal.', 'Chercheurs inscrits. Respectez exactement le périmètre du programme ; tester en dehors peut être illégal.', 'باحثون مسجّلون. التزم بنطاق البرنامج تماماً، فالاختبار خارجه قد يكون غير قانوني.', 'पंजीकृत शोधकर्ता। कार्यक्रम के दायरे का ठीक से पालन करें; उसके बाहर परीक्षण गैरकानूनी हो सकता है।'],
  ['Free', 'Gratis', 'Gratuit', 'مجاناً', 'मुफ़्त'],
  ['Cash per finding, amounts on the program page', 'Dinero por hallazgo; los importes están en la página del programa', 'Argent par faille ; montants sur la page du programme', 'مبلغ نقدي لكل ثغرة، والمبالغ في صفحة البرنامج', 'हर खोज पर नकद, राशि कार्यक्रम के पेज पर'],
  ['Not stated', 'No indicado', 'Non précisé', 'غير مذكور', 'नहीं बताया गया'],
  ['Not stated on the page read', 'No indicado en la página leída', 'Non précisé sur la page lue', 'غير مذكور في الصفحة المقروءة', 'पढ़े गए पेज पर नहीं बताया गया'],
  ['No cash', 'Sin efectivo', 'Pas d’argent', 'لا جائزة نقدية', 'नकद नहीं'],
  ['No cash, practice', 'Sin efectivo, práctica', 'Pas d’argent, entraînement', 'لا جائزة نقدية، للتدريب', 'नकद नहीं, अभ्यास'],
  ['Rating only', 'Solo puntuación', 'Classement seulement', 'تصنيف فقط', 'केवल रेटिंग'],
  ['No cash listed; certificates or other prizes', 'Sin efectivo indicado; certificados u otros premios', 'Pas d’argent indiqué ; certificats ou autres prix', 'لا مبلغ نقدي مذكور؛ شهادات أو جوائز أخرى', 'नकद का ज़िक्र नहीं; प्रमाणपत्र या अन्य इनाम'],
  ['Prizes without a cash amount', 'Premios sin importe en efectivo', 'Prix sans montant en argent', 'جوائز بلا مبلغ نقدي', 'इनाम हैं, नकद राशि नहीं'],
  ['Cash, amount not published', 'Efectivo, importe sin publicar', 'Argent, montant non publié', 'مبلغ نقدي غير معلن', 'नकद, राशि प्रकाशित नहीं'],
  ['Sponsor Bounties & Tracks', 'Premios de patrocinadores y categorías', 'Primes des sponsors et parcours', 'جوائز الرعاة والمسارات', 'प्रायोजकों के इनाम और ट्रैक'],
  ['MLH & Sponsor Prizes', 'Premios de MLH y patrocinadores', 'Prix de MLH et des sponsors', 'جوائز MLH والرعاة', 'MLH और प्रायोजकों के इनाम'],
  ['Open worldwide to Kaggle account holders who are 18 or an adult where they live. Residents of Crimea, Donetsk, Luhansk, Cuba, Iran and North Korea cannot enter.', 'Abierto en todo el mundo a titulares de una cuenta de Kaggle de 18 años o mayores de edad donde viven. No pueden participar residentes de Crimea, Donetsk, Luhansk, Cuba, Irán y Corea del Norte.', 'Ouvert dans le monde entier aux titulaires d’un compte Kaggle de 18 ans ou majeurs là où ils vivent. Les résidents de Crimée, Donetsk, Louhansk, Cuba, Iran et Corée du Nord sont exclus.', 'مفتوحة عالمياً لأصحاب حسابات Kaggle ممن بلغوا 18 عاماً أو سن الرشد في بلدهم. لا يمكن للمقيمين في القرم ودونيتسك ولوغانسك وكوبا وإيران وكوريا الشمالية المشاركة.', 'दुनिया भर के Kaggle खाताधारकों के लिए, जो 18 वर्ष के या अपने यहाँ वयस्क हों। क्रीमिया, डोनेट्स्क, लुहान्स्क, क्यूबा, ईरान और उत्तर कोरिया के निवासी भाग नहीं ले सकते।'],
  ['Scored automatically on a leaderboard', 'Puntuación automática en una clasificación', 'Noté automatiquement dans un classement', 'تقييم آلي على لوحة الترتيب', 'लीडरबोर्ड पर अपने आप अंक'],
  ['Scored automatically on hidden data', 'Puntuación automática con datos ocultos', 'Noté automatiquement sur des données cachées', 'تقييم آلي على بيانات مخفية', 'छिपे डेटा पर अपने आप अंक'],
  ['Reviewers score it on a rubric', 'Un jurado puntúa con criterios fijos', 'Des évaluateurs notent selon une grille', 'محكّمون يقيّمون وفق معايير محددة', 'समीक्षक तय मानदंड पर अंक देते हैं'],
  ['Prediction file', 'Archivo de predicciones', 'Fichier de prédictions', 'ملف التوقعات', 'पूर्वानुमान की फ़ाइल'],
  ['Prediction file; top entries also send their code', 'Archivo de predicciones; los mejores envían también su código', 'Fichier de prédictions ; les meilleurs envoient aussi leur code', 'ملف التوقعات؛ وترسل أفضل المشاركات شيفرتها أيضاً', 'पूर्वानुमान की फ़ाइल; शीर्ष प्रविष्टियाँ कोड भी भेजती हैं'],
  ['Kaggle notebook that makes the predictions', 'Notebook de Kaggle que genera las predicciones', 'Notebook Kaggle qui produit les prédictions', 'Notebook على Kaggle ينتج التوقعات', 'Kaggle नोटबुक जो पूर्वानुमान बनाती है'],
  ['Kaggle write-up', 'Informe en Kaggle', 'Compte rendu sur Kaggle', 'تقرير على Kaggle', 'Kaggle पर लिखित विवरण'],
  ['Not confirmed yet. The list we found it on gives no entry rules.', 'Sin confirmar. La lista donde se encontró no indica requisitos.', 'Pas encore confirmé. La liste d’origine ne donne aucune condition.', 'غير مؤكد بعد. القائمة التي وُجدت فيها لا تذكر شروط المشاركة.', 'अभी पुष्टि नहीं। जिस सूची में मिली, उसमें पात्रता के नियम नहीं हैं।'],
  ['Solo only', 'Solo individual', 'Individuel seulement', 'للأفراد فقط', 'केवल अकेले'],
  ['Anyone, students and professionals', 'Cualquiera, estudiantes y profesionales', 'Tout le monde, étudiants et professionnels', 'الجميع، طلاباً ومحترفين', 'कोई भी, छात्र और पेशेवर'],
  ['Anyone', 'Cualquiera', 'Tout le monde', 'الجميع', 'कोई भी'],
  ['Open to all', 'Abierto a todos', 'Ouvert à tous', 'مفتوحة للجميع', 'सबके लिए खुली'],
  ['In person', 'Presencial', 'En présentiel', 'حضورياً', 'मौके पर उपस्थिति'],
  ['In person. Check the place on the official page.', 'Presencial. Consulta el lugar en la página oficial.', 'En présentiel. Vérifiez le lieu sur la page officielle.', 'حضورياً. تحقق من المكان في الصفحة الرسمية.', 'मौके पर उपस्थिति। जगह आधिकारिक पेज पर देखें।'],
  ['Part of the contest is in person in India.', 'Parte del concurso es presencial en India.', 'Une partie du concours a lieu en présentiel en Inde.', 'جزء من المسابقة حضوري في الهند.', 'प्रतियोगिता का एक हिस्सा भारत में मौके पर होगा।'],
  ['Part of the contest is in person in India. The page does not say whether entrants abroad qualify.', 'Parte del concurso es presencial en India. La página no dice si se admiten participantes del extranjero.', 'Une partie du concours a lieu en Inde. La page ne dit pas si les candidats de l’étranger sont admis.', 'جزء من المسابقة حضوري في الهند. لا تذكر الصفحة هل يُقبل المشاركون من الخارج.', 'प्रतियोगिता का एक हिस्सा भारत में मौके पर होगा। पेज नहीं बताता कि विदेश के लोग पात्र हैं या नहीं।'],
  ['Solve security puzzles and submit the flags', 'Resolver retos de seguridad y enviar las banderas', 'Résoudre des énigmes de sécurité et envoyer les drapeaux', 'حل ألغاز أمنية وإرسال الأعلام', 'सुरक्षा पहेलियाँ हल करें और फ़्लैग जमा करें'],
  ['Points for each solved puzzle', 'Puntos por cada reto resuelto', 'Des points pour chaque énigme résolue', 'نقاط لكل لغز محلول', 'हर हल की गई पहेली पर अंक'],
  ['Open to anyone on CTFtime', 'Abierto a cualquiera en CTFtime', 'Ouvert à tous sur CTFtime', 'مفتوحة للجميع على CTFtime', 'CTFtime पर सबके लिए खुली'],
  ['Open to anyone on CTFtime, solo only', 'Abierto a cualquiera en CTFtime, solo individual', 'Ouvert à tous sur CTFtime, individuel seulement', 'مفتوحة للجميع على CTFtime، للأفراد فقط', 'CTFtime पर सबके लिए खुली, केवल अकेले'],
  ['An online capture-the-flag security contest.', 'Concurso de seguridad en línea de captura la bandera.', 'Concours de sécurité en ligne de type capture du drapeau.', 'مسابقة أمنية عبر الإنترنت من نوع التقاط العلم.', 'ऑनलाइन कैप्चर-द-फ़्लैग सुरक्षा प्रतियोगिता।'],
  ['Devfolio builder hackathon (In-Person).', 'Hackatón de Devfolio, presencial.', 'Hackathon Devfolio, en présentiel.', 'هاكاثون على Devfolio، حضوري.', 'Devfolio हैकाथॉन, मौके पर।'],
  ['Medical imaging AI challenge.', 'Reto de IA en imagen médica.', 'Défi d’IA en imagerie médicale.', 'تحدي ذكاء اصطناعي للتصوير الطبي.', 'मेडिकल इमेजिंग AI चुनौती।'],
  ['18 or older', '18 años o más', '18 ans ou plus', '18 عاماً فأكثر', '18 वर्ष या अधिक'],
  ['18 or older. Check the country limits in the rules.', '18 años o más. Consulta los límites de país en las reglas.', '18 ans ou plus. Vérifiez les pays admis dans le règlement.', '18 عاماً فأكثر. راجع قيود الدول في القواعد.', '18 वर्ष या अधिक। नियमों में देश की सीमाएँ देखें।'],
  ['US citizens and permanent residents, 18 or older, and US companies. Others can join a team but cannot be paid.', 'Ciudadanos y residentes permanentes de EE. UU. de 18 años o más, y empresas de EE. UU. Otros pueden unirse a un equipo, pero no cobrar.', 'Citoyens et résidents permanents des États-Unis de 18 ans ou plus, et entreprises américaines. D’autres peuvent rejoindre une équipe mais ne peuvent pas être payés.', 'مواطنو الولايات المتحدة والمقيمون الدائمون بعمر 18 فأكثر، والشركات الأمريكية. يمكن لغيرهم الانضمام إلى فريق دون تقاضي مال.', '18 वर्ष या अधिक के अमेरिकी नागरिक व स्थायी निवासी, और अमेरिकी कंपनियाँ। अन्य लोग टीम में आ सकते हैं, पर भुगतान नहीं मिलेगा।'],
  ['Prizes for US citizens and permanent residents only', 'Premios solo para ciudadanos y residentes permanentes de EE. UU.', 'Prix réservés aux citoyens et résidents permanents des États-Unis', 'الجوائز لمواطني الولايات المتحدة والمقيمين الدائمين فقط', 'इनाम केवल अमेरिकी नागरिकों और स्थायी निवासियों के लिए'],
  ['Team lead must be a US citizen', 'El líder del equipo debe ser ciudadano de EE. UU.', 'Le chef d’équipe doit être citoyen des États-Unis', 'يجب أن يكون قائد الفريق مواطناً أمريكياً', 'टीम लीडर अमेरिकी नागरिक होना चाहिए'],
  ['Cash prizes for Saudi residents only', 'Premios en efectivo solo para residentes de Arabia Saudí', 'Prix en argent réservés aux résidents d’Arabie saoudite', 'الجوائز النقدية للمقيمين في السعودية فقط', 'नकद इनाम केवल सऊदी निवासियों के लिए'],
  ['Nationals of Arab countries only', 'Solo nacionales de países árabes', 'Ressortissants des pays arabes seulement', 'لمواطني الدول العربية فقط', 'केवल अरब देशों के नागरिक'],
  ['Published criteria; AI helps score and people decide', 'Criterios publicados; la IA ayuda a puntuar y deciden personas', 'Critères publiés ; l’IA aide à noter, des personnes décident', 'معايير معلنة؛ يساعد الذكاء الاصطناعي في التقييم والقرار للبشر', 'घोषित मानदंड; AI अंक देने में मदद करता है, फ़ैसला लोग करते हैं'],
  ['Rules and support are in Chinese. Confirm that entrants outside China can enter and be paid.', 'Las reglas y la ayuda están en chino. Confirma que se puede participar y cobrar desde fuera de China.', 'Règles et assistance en chinois. Vérifiez qu’on peut participer et être payé hors de Chine.', 'القواعد والدعم بالصينية. تأكد من إمكانية المشاركة وتلقي المال من خارج الصين.', 'नियम और सहायता चीनी में हैं। पक्का करें कि चीन के बाहर के लोग भाग ले सकते हैं और भुगतान पा सकते हैं।'],
  ['To be paid you must also sign up on the host\'s own site; see the quote.', 'Para cobrar también debes inscribirte en el sitio de la organización; lee la cita.', 'Pour être payé, il faut aussi s’inscrire sur le site de l’organisateur ; voir la citation.', 'لتقاضي الجائزة يجب التسجيل أيضاً في موقع الجهة المنظمة؛ انظر الاقتباس.', 'भुगतान के लिए आयोजक की अपनी साइट पर भी पंजीकरण ज़रूरी है; उद्धरण देखें।'],
];
// Single words and short items that appear inside longer patterns.
const ITEMS: Row[] = [
  ['Code repository', 'repositorio de código', 'dépôt de code', 'مستودع الشيفرة', 'कोड रिपॉज़िटरी'], ['video', 'vídeo', 'vidéo', 'فيديو', 'वीडियो'], ['working prototype', 'prototipo que funcione', 'prototype fonctionnel', 'نموذج أولي يعمل', 'चालू प्रोटोटाइप'], ['slides', 'presentación', 'présentation', 'عرض شرائح', 'स्लाइड'], ['written proposal or report', 'propuesta o informe escrito', 'proposition ou rapport écrit', 'مقترح أو تقرير مكتوب', 'लिखित प्रस्ताव या रिपोर्ट'],
  ['undergraduate', 'grado', 'licence', 'المرحلة الجامعية', 'स्नातक'], ['postgraduate', 'posgrado', 'master et doctorat', 'الدراسات العليا', 'स्नातकोत्तर'], ['engineering students', 'ingeniería', 'ingénierie', 'الهندسة', 'इंजीनियरिंग'], ['management', 'gestión', 'gestion', 'الإدارة', 'प्रबंधन'], ['arts', 'humanidades', 'lettres', 'الآداب', 'कला'], ['commerce', 'comercio', 'commerce', 'التجارة', 'वाणिज्य'], ['sciences & others', 'ciencias y otros', 'sciences et autres', 'العلوم وغيرها', 'विज्ञान व अन्य'], ['law', 'derecho', 'droit', 'القانون', 'विधि'], ['medical', 'medicina', 'médecine', 'الطب', 'चिकित्सा'], ['fresher', 'recién titulados', 'jeunes diplômés', 'حديثو التخرج', 'नए स्नातक'], ['experienced professionals', 'profesionales con experiencia', 'professionnels expérimentés', 'محترفون ذوو خبرة', 'अनुभवी पेशेवर'],
  ['Beginner Friendly', 'para principiantes', 'pour débutants', 'مناسب للمبتدئين', 'शुरुआती लोगों के लिए'], ['Machine Learning/AI', 'aprendizaje automático e IA', 'apprentissage automatique et IA', 'تعلّم الآلة والذكاء الاصطناعي', 'मशीन लर्निंग/AI'], ['Social Good', 'bien social', 'intérêt général', 'النفع العام', 'सामाजिक भलाई'], ['Open Ended', 'tema libre', 'thème libre', 'موضوع مفتوح', 'खुला विषय'], ['Education', 'educación', 'éducation', 'التعليم', 'शिक्षा'], ['Design', 'diseño', 'design', 'التصميم', 'डिज़ाइन'], ['Health', 'salud', 'santé', 'الصحة', 'स्वास्थ्य'], ['Mobile', 'móvil', 'mobile', 'الهاتف', 'मोबाइल'], ['Web', 'web', 'web', 'الويب', 'वेब'], ['Cybersecurity', 'ciberseguridad', 'cybersécurité', 'الأمن السيبراني', 'साइबर सुरक्षा'], ['Fintech', 'finanzas', 'finance', 'التقنية المالية', 'फिनटेक'], ['Gaming', 'juegos', 'jeux', 'الألعاب', 'गेमिंग'], ['Databases', 'bases de datos', 'bases de données', 'قواعد البيانات', 'डेटाबेस'], ['Low/No Code', 'poco o ningún código', 'peu ou pas de code', 'قليل البرمجة أو بلا برمجة', 'कम/बिना कोड'], ['IoT', 'internet de las cosas', 'objets connectés', 'إنترنت الأشياء', 'IoT'], ['Robotic Process Automation', 'automatización', 'automatisation', 'الأتمتة', 'ऑटोमेशन'], ['Productivity', 'productividad', 'productivité', 'الإنتاجية', 'उत्पादकता'], ['Enterprise', 'empresa', 'entreprise', 'المؤسسات', 'उद्यम'], ['Blockchain', 'blockchain', 'blockchain', 'سلسلة الكتل', 'ब्लॉकचेन'], ['DevOps', 'DevOps', 'DevOps', 'DevOps', 'DevOps'], ['Voice skills', 'voz', 'voix', 'الصوت', 'वॉइस'], ['E-commerce/Retail', 'comercio', 'commerce', 'التجارة والتجزئة', 'ई-कॉमर्स/रिटेल'], ['Music/Art', 'música y arte', 'musique et art', 'الموسيقى والفن', 'संगीत/कला'], ['Lifehacks', 'trucos cotidianos', 'astuces du quotidien', 'حيل يومية', 'लाइफ़हैक'], ['Communication', 'comunicación', 'communication', 'التواصل', 'संचार'], ['AR/VR', 'RA y RV', 'RA et RV', 'الواقع المعزز والافتراضي', 'AR/VR'], ['Quantum', 'cuántica', 'quantique', 'الكم', 'क्वांटम'],
];
// Pattern, then a template per language. $1 and $2 are translated as lists of items; #1 is copied as it is.
const SHAPES: [RegExp, string, string, string, string][] = [
  [/^Up to (\S+) per finding$/, 'Hasta #1 por hallazgo', 'Jusqu’à #1 par faille', 'حتى #1 لكل ثغرة', 'हर खोज पर #1 तक'],
  [/^([^\s]+\d) in total$/, '#1 en total', '#1 au total', '#1 إجمالاً', 'कुल #1'],
  [/^([^\sa-z]+) total: ([^a-z]+)$/, '#1 en total: #2', '#1 au total : #2', '#1 إجمالاً: #2', 'कुल #1: #2'],
  [/^(\d+) to (\d+)$/, 'De #1 a #2', 'De #1 à #2', 'من #1 إلى #2', '#1 से #2'], [/^Up to (\d+)$/, 'Hasta #1', '#1 au maximum', 'حتى #1', 'अधिकतम #1'],
  [/^Themes: (.+)\.$/, 'Temas: $1.', 'Thèmes : $1.', 'المواضيع: $1.', 'विषय: $1।'],
  [/^Capture-the-flag security contest, jeopardy style, (\d+) hours\.$/, 'Concurso de seguridad de captura la bandera por retos, #1 horas.', 'Concours de sécurité de type capture du drapeau par épreuves, #1 heures.', 'مسابقة أمنية من نوع التقاط العلم بنظام الأسئلة، #1 ساعة.', 'चुनौती शैली की कैप्चर-द-फ़्लैग सुरक्षा प्रतियोगिता, #1 घंटे।'],
  [/^(.+), as mentioned on the page$/, 'Según la página: $1', 'Selon la page : $1', 'بحسب الصفحة: $1', 'पेज के अनुसार: $1'],
  [/^Students only: (.+), in India only$/, 'Solo estudiantes en India: $1', 'Étudiants en Inde seulement : $1', 'للطلاب في الهند فقط: $1', 'केवल भारत के छात्र: $1'], [/^Students only: (.+)$/, 'Solo estudiantes: $1', 'Étudiants seulement : $1', 'للطلاب فقط: $1', 'केवल छात्र: $1'],
  [/^Students only, in India only$/, 'Solo estudiantes en India', 'Étudiants en Inde seulement', 'للطلاب في الهند فقط', 'केवल भारत के छात्र'], [/^Students only$/, 'Solo estudiantes', 'Étudiants seulement', 'للطلاب فقط', 'केवल छात्र'],
  [/^Students aged (\d+) to (\d+)$/, 'Estudiantes de #1 a #2 años', 'Élèves de #1 à #2 ans', 'طلاب من #1 إلى #2 عاماً', '#1 से #2 वर्ष के छात्र'], [/^High school students aged (\d+) to (\d+)$/, 'Estudiantes de bachillerato de #1 a #2 años', 'Lycéens de #1 à #2 ans', 'طلاب ثانوية من #1 إلى #2 عاماً', 'हाई स्कूल के #1 से #2 वर्ष के छात्र'],
  [/^Students aged (\d+) or older, any country$/, 'Estudiantes de #1 años o más, de cualquier país', 'Étudiants de #1 ans ou plus, tous pays', 'طلاب بعمر #1 فأكثر من أي بلد', 'किसी भी देश के #1 वर्ष या अधिक के छात्र'], [/^Students aged (\d+) or older, not companies$/, 'Estudiantes de #1 años o más, no empresas', 'Étudiants de #1 ans ou plus, pas d’entreprises', 'طلاب بعمر #1 فأكثر، لا شركات', '#1 वर्ष या अधिक के छात्र, कंपनियाँ नहीं'], [/^Students aged (\d+) or older$/, 'Estudiantes de #1 años o más', 'Étudiants de #1 ans ou plus', 'طلاب بعمر #1 فأكثر', '#1 वर्ष या अधिक के छात्र'],
  [/^((?:Undergraduate|Postgraduate|Engineering Students|Fresher)(?:, .+)?)$/, '$1', '$1', '$1', '$1'],
];
const AT = { es: 1, fr: 2, ar: 3, hi: 4 } as const;
export type Extra = keyof typeof AT;
const items = new Map(ITEMS.map(r => [r[0].toLowerCase(), r])), rows = new Map(ROWS.map(r => [r[0], r]));
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export function phrase(text: string, lang: Extra): string | undefined {
  const i = AT[lang], hit = rows.get(text);
  if (hit) return hit[i];
  for (const shape of SHAPES) {
    const m = text.match(shape[0]);
    if (!m) continue;
    let whole = true;
    const out = shape[i].toString().replace(/([$#])(\d)/g, (_, how, n) => {
      const part = m[+n];
      if (how === '#') return part;
      return part.split(/, (?=\S)/).map(x => { const r = items.get(x.trim().toLowerCase()); if (!r) whole = false; return r ? r[i] : x; }).join(lang === 'ar' ? '، ' : ', ');
    });
    if (whole) return cap(out);
  }
  return undefined;
}
