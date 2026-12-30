import type { Lang } from './languages';

type ExtraDoc = {
  privacy: { title: string; body: string }[];
  terms: { title: string; body: string }[];
};

function sections(...pairs: [string, string][]): ExtraDoc {
  return {
    privacy: pairs.filter((_, i) => i < 4).map(([title, body]) => ({ title, body })),
    terms: pairs.filter((_, i) => i >= 4).map(([title, body]) => ({ title, body })),
  };
}

const docs: Record<Lang, ExtraDoc> = {
  en: sections(
    [
      'Data on this device and on the public network',
      'The 24-word phrase is the key to your account. Only you know it; keep it in a safe place. Addresses stay on the public network, where they are visible. The profile photo is not sent to any server.',
    ],
    [
      'Third parties',
      'If you link an external wallet, the policies of that service and of its connection layer also apply. We do not sell your data, do not read your contacts to collect a debt and do not use your location to approve credit.',
    ],
    [
      'Retention, children and your rights',
      'Local data and notice records are kept only while the account needs them. What is written on the public network is immutable. The service is only for people aged 18 or older.',
    ],
    [
      'Changes to this policy',
      'If this policy changes in a relevant way, the app will ask you to read and accept the new version before you continue.',
    ],
    [
      'Reserva',
      'Reserva lets you lock LUSD for 30 days. The locked amount returns to your account at the end of the period. Reserva is not a bank deposit. Locking is available from level 10.',
    ],
    [
      'Common fund and donations',
      'LUSD entering the common fund remains there immutably to fund credits. Contributing or donating does not constitute a product that can be withdrawn. Donating is voluntary: it goes to the project fund for its growth and does not enter the common fund. There are no purchases inside the app: value moves on the public network.',
    ],
    [
      'The law where you live',
      'Transfers on the network are immutable. If you lose the backup phrase, you lose access to your account. Quatrivium Finance provides the access bridge; the protocol runs on the network. Credit, referrals and Reserva may be regulated in the country where you reside. You are responsible for using the app only where it is permitted. These texts are informative; they do not constitute a licence, they are not legal advice and they do not guarantee that the service is authorised in every country.',
    ],
    [
      'Limits of the service',
      'We do not collect through your contacts or through threats. Late payment affects your reputation on the network and your benefits until you catch up. We may pause the protocol or reject a request if the rules of the network or the law require it.',
    ]
  ),
  es: sections(
    [
      'Datos en este teléfono y en la red pública',
      'La frase de 24 palabras es la llave de su cuenta. Solo usted la conoce; conviene que la guarde en un lugar seguro. Las direcciones quedan en la red pública, donde son visibles. La foto de perfil no se envía a ningún servidor.',
    ],
    [
      'Terceros',
      'Si vincula una billetera externa, también rigen las políticas de ese servicio y de su capa de conexión. No vendemos sus datos, no leemos su agenda para cobrar y no utilizamos su ubicación para aprobar un crédito.',
    ],
    [
      'Conservación, menores y derechos',
      'Los datos locales y el registro de avisos se conservan únicamente mientras la cuenta los necesite. Lo escrito en la red pública es inmutable. El servicio es solo para mayores de 18 años.',
    ],
    [
      'Cambios de esta política',
      'Si esta política cambia de forma relevante, la aplicación le pedirá leer y aceptar la nueva versión antes de continuar.',
    ],
    [
      'Reserva',
      'Reserva permite bloquear LUSD durante 30 días. El monto bloqueado vuelve a su cuenta al terminar el periodo. Reserva no es un depósito bancario. Se puede bloquear desde el nivel 10.',
    ],
    [
      'Fondo común y donaciones',
      'El LUSD que ingresa al fondo común permanece allí de forma inmutable para financiar los créditos. Aportar o donar no constituye un producto que pueda retirarse. Donar es voluntario: se destina al fondo del proyecto para su crecimiento y no entra al fondo común. No hay compras dentro de la aplicación: el valor se mueve en la red pública.',
    ],
    [
      'La ley de su país',
      'Las transferencias en la red son inmutables. Si pierde la frase de respaldo, pierde el acceso a su cuenta. Quatrivium Finance brinda el puente de acceso; el protocolo se ejecuta en la red. El crédito, los referidos y Reserva pueden estar regulados en el país donde usted reside. Usted es responsable de usar la aplicación únicamente donde esté permitido. Estos textos son informativos; no constituyen una licencia, no son asesoría legal y no garantizan que el servicio esté autorizado en todos los países.',
    ],
    [
      'Límites del servicio',
      'No cobramos a través de sus contactos ni mediante amenazas. El retraso en el pago afecta su reputación en la red y sus beneficios hasta que se ponga al día. Podemos pausar el protocolo o rechazar una solicitud si las reglas de la red o la ley lo exigen.',
    ]
  ),
  zh: sections(
    [
      '本手机与公开网络上的数据',
      '24 个词的短语是您账户的钥匙。只有您知道它；请把它保存在安全的地方。地址留在公共网络上，在那里可见。头像不会发送到任何服务器。',
    ],
    [
      '第三方',
      '如果关联外部钱包，该服务的政策及其连接层同样适用。我们不出售您的数据，不读取您的通讯录来催收，也不使用您的位置来批准信贷。',
    ],
    [
      '保存期限、未成年人与权利',
      '本地数据和通知记录仅在账户需要时保存。写在公共网络上的内容不可更改。本服务仅限 18 岁及以上人士。',
    ],
    ['本政策的变更', '如果本政策发生重大变更，应用会要求您阅读并接受新版本后再继续。'],
    [
      '储备',
      '储备允许锁定 LUSD 30 天。锁定的金额在期限结束后回到您的账户。储备不是银行存款。从 10 级起可以锁定。',
    ],
    [
      '共同基金与捐赠',
      '进入共同基金的 LUSD 以不可变的方式留在那里用于资助信贷。出资或捐赠不构成可提取的产品。捐赠是自愿的：用于项目基金以促进其发展，不进入共同基金。应用内没有购买：价值在公开网络上流动。',
    ],
    [
      '您所在国家的法律',
      '网络上的转账不可变。如果您丢失备用短语，就会失去对账户的访问。Quatrivium Finance 提供接入桥梁；协议在网络上执行。信贷、推荐和储备可能在您居住的国家受到监管。您有责任仅在允许的地方使用该应用。这些文本仅供参考；不构成许可，不是法律建议，也不保证服务在所有国家均获授权。',
    ],
    [
      '服务限制',
      '我们不通过您的联系人收费，也不通过威胁收费。付款延迟会影响您在网络上的声誉和您的收益，直到您补齐为止。如果网络规则或法律要求，我们可以暂停协议或拒绝申请。',
    ]
  ),
  hi: sections(
    [
      'इस उपकरण और सार्वजनिक नेटवर्क पर डेटा',
      '24 शब्दों का वाक्यांश आपके खाते की कुंजी है। इसे केवल आप जानते हैं; इसे सुरक्षित जगह पर रखें। पते सार्वजनिक नेटवर्क पर रहते हैं, जहाँ वे दिखते हैं। प्रोफ़ाइल तस्वीर किसी सर्वर पर नहीं भेजी जाती।',
    ],
    [
      'तीसरे पक्ष',
      'बाहरी बटुआ जोड़ने पर उस सेवा और उसकी कनेक्शन परत की नीतियाँ भी लागू होती हैं। हम आपका डेटा नहीं बेचते, वसूली के लिए आपकी संपर्क सूची नहीं पढ़ते और ऋण मंज़ूर करने के लिए आपके स्थान का उपयोग नहीं करते।',
    ],
    [
      'अवधि, नाबालिग और आपके अधिकार',
      'स्थानीय डेटा और सूचना रजिस्टर केवल तब तक रखे जाते हैं जब तक खाते को उनकी ज़रूरत हो। सार्वजनिक नेटवर्क पर लिखा हुआ अपरिवर्तनीय है। सेवा केवल 18 वर्ष या अधिक आयु के लोगों के लिए है।',
    ],
    [
      'इस नीति में परिवर्तन',
      'यदि यह नीति किसी महत्वपूर्ण तरीके से बदलती है, तो जारी रखने से पहले ऐप आपसे नया संस्करण पढ़ने और स्वीकार करने को कहेगी।',
    ],
    [
      'रिज़र्व',
      'Reserva से LUSD को 30 दिनों के लिए स्थिर किया जा सकता है। स्थिर राशि अवधि के अंत में आपके खाते में लौटती है। Reserva बैंक जमा नहीं है। स्तर 10 से स्थिर करना शुरू होता है।',
    ],
    [
      'साझा कोष और दान',
      'साझा कोष में आने वाला LUSD ऋणों के वित्तपोषण के लिए अपरिवर्तनीय रूप से वहीं रहता है। अंशदान या दान ऐसा उत्पाद नहीं है जिसे निकाला जा सके। दान स्वैच्छिक है: यह परियोजना कोष में उसकी वृद्धि के लिए जाता है और साझा कोष में नहीं आता। ऐप के भीतर कोई खरीदारी नहीं है: मूल्य सार्वजनिक नेटवर्क पर चलता है।',
    ],
    [
      'आपके देश का कानून',
      'नेटवर्क पर स्थानांतरण अपरिवर्तनीय हैं। बैकअप वाक्यांश खोने पर आप अपने खाते तक पहुँच खो देते हैं। Quatrivium Finance पहुँच का पुल प्रदान करता है; प्रोटोकॉल नेटवर्क पर चलता है। ऋण, रेफ़रल और Reserva उस देश में विनियमित हो सकते हैं जहाँ आप रहते हैं। केवल अनुमत स्थान पर ऐप का उपयोग करने की ज़िम्मेदारी आपकी है। ये पाठ सूचनात्मक हैं; ये लाइसेंस नहीं हैं, कानूनी सलाह नहीं हैं और यह गारंटी नहीं देते कि सेवा हर देश में अधिकृत है।',
    ],
    [
      'सेवा की सीमाएँ',
      'हम आपकी संपर्क सूची के ज़रिए या धमकियों से वसूली नहीं करते। भुगतान में देरी आपकी नेटवर्क प्रतिष्ठा और लाभ को प्रभावित करती है जब तक आप अद्यतन नहीं करते। यदि नेटवर्क के नियम या कानून आवश्यकता करें, तो हम प्रोटोकॉल को रोक सकते हैं या अनुरोध अस्वीकार कर सकते हैं।',
    ]
  ),
  ar: sections(
    [
      'البيانات على هذا الجهاز وعلى الشبكة العامة',
      'عبارة الكلمات الـ24 هي مفتاح حسابك. لا يعرفها إلا أنت؛ احفظها في مكان آمن. تبقى العناوين على الشبكة العامة حيث تكون مرئية. لا تُرسَل صورة الملف الشخصي إلى أي خادم.',
    ],
    [
      'الأطراف الثالثة',
      'إذا ربطتم محفظة خارجية، تنطبق أيضاً سياسات تلك الخدمة وطبقة اتصالها. لا نبيع بياناتكم، ولا نقرأ جهات اتصالكم للتحصيل، ولا نستخدم موقعكم لموافقة ائتمان.',
    ],
    [
      'الاحتفاظ والأطفال وحقوقك',
      'تُحفظ البيانات المحلية وسجل الإشعارات ما دام الحساب يحتاج إليها فقط. ما يُكتب على الشبكة العامة غير قابل للتغيير. الخدمة مخصصة فقط لمن هم في سن 18 أو أكثر.',
    ],
    [
      'التغييرات في هذه السياسة',
      'إذا تغيّرت هذه السياسة تغييراً جوهرياً، سيطلب التطبيق قراءة النسخة الجديدة وقبولها قبل المتابعة.',
    ],
    [
      'الاحتياطي',
      'Reserva يتيح تجميد LUSD لمدة 30 يوماً. يعود المبلغ المجمّد إلى حسابك عند انتهاء المدة. Reserva ليس وديعة بنكية. يمكن التجميد من المستوى 10.',
    ],
    [
      'الصندوق المشترك والتبرعات',
      'يبقى LUSD الذي يدخل الصندوق المشترك هناك بشكل غير قابل للتغيير لتمويل الائتمانات. المساهمة أو التبرع لا يشكلان منتجاً قابلاً للسحب. التبرع تطوعي: يُخصص لصندوق المشروع لنموه ولا يدخل الصندوق المشترك. لا توجد مشتريات داخل التطبيق: القيمة تتحرك على الشبكة العامة.',
    ],
    [
      'قانون بلدك',
      'التحويلات على الشبكة غير قابلة للتغيير. إذا فقدتم عبارة النسخ الاحتياطي، تفقدون الوصول إلى حسابكم. Quatrivium Finance يوفّر جسر الوصول؛ والبروتوكول يعمل على الشبكة. قد يخضع الائتمان والإحالات وReserva للتنظيم في البلد الذي تقيمون فيه. أنتم مسؤولون عن استخدام التطبيق فقط حيث يُسمح. هذه النصوص إعلامية؛ لا تشكّل ترخيصاً ولا استشارة قانونية ولا تضمن أن الخدمة مرخّصة في جميع البلدان.',
    ],
    [
      'حدود الخدمة',
      'لا نحصّل عبر جهات اتصالكم ولا بالتهديد. تأخر الدفع يؤثر في سمعتكم على الشبكة وفي مزاياكم حتى تسدوّوا. يمكننا إيقاف البروتوكول مؤقتاً أو رفض طلب إذا تطلّبت قواعد الشبكة أو القانون ذلك.',
    ]
  ),
  bn: sections(
    [
      'এই ফোন ও পাবলিক নেটওয়ার্কের ডেটা',
      '24 শব্দের বাক্যাংশটি আপনার অ্যাকাউন্টের চাবি। কেবল আপনিই এটি জানেন; নিরাপদ জায়গায় রাখুন। ঠিকানাগুলো সর্বজনীন নেটওয়ার্কে থাকে, যেখানে সেগুলো দৃশ্যমান। প্রোফাইল ছবি কোনো সার্ভারে পাঠানো হয় না।',
    ],
    [
      'তৃতীয় পক্ষ',
      'বাইরের ওয়ালেট সংযুক্ত করলে সেই সেবা ও তার সংযোগ স্তরের নীতিও প্রযোজ্য। আমরা আপনার তথ্য বিক্রি করি না, আদায়ের জন্য আপনার ঠিকানা বই পড়ি না এবং ঋণ অনুমোদনে আপনার অবস্থান ব্যবহার করি না।',
    ],
    [
      'সংরক্ষণ, শিশু ও আপনার অধিকার',
      'স্থানীয় ডেটা ও বিজ্ঞপ্তির নথি কেবল ততদিন রাখা হয় যতদিন অ্যাকাউন্টের প্রয়োজন হয়। সর্বজনীন নেটওয়ার্কে লেখা কিছু অপরিবর্তনীয়। সেবাটি কেবল 18 বছর বা তার বেশি বয়সীদের জন্য।',
    ],
    [
      'এই নীতির পরিবর্তন',
      'এই নীতি গুরুত্বপূর্ণভাবে বদলে গেলে চালিয়ে যাওয়ার আগে অ্যাপ আপনাকে নতুন সংস্করণ পড়ে গ্রহণ করতে বলবে।',
    ],
    [
      'রিজার্ভ',
      'Reserva দিয়ে LUSD 30 দিনের জন্য স্থির করা যায়। স্থির করা অর্থ মেয়াদ শেষে আপনার অ্যাকাউন্টে ফিরে আসে। Reserva কোনো ব্যাংক আমানত নয়। স্তর 10 থেকে স্থির করা যায়।',
    ],
    [
      'সাধারণ তহবিল ও দান',
      'সাধারণ তহবিলে আসা LUSD ঋণের অর্থায়নের জন্য অপরিবর্তনীয়ভাবে সেখানেই থাকে। অবদান বা দান উত্তোলনযোগ্য পণ্য নয়। দান স্বেচ্ছায়: তা প্রকল্প তহবিলে বৃদ্ধির জন্য যায় এবং সাধারণ তহবিলে ঢোকে না। অ্যাপের ভেতরে خرید নেই: মূল্য পাবলিক নেটওয়ার্কে চলে।',
    ],
    [
      'আপনার দেশের আইন',
      'নেটওয়ার্কে স্থানান্তর অপরিবর্তনীয়। ব্যাকআপ বাক্যাংশ হারালে অ্যাকাউন্টে প্রবেশ হারাবেন। Quatrivium Finance প্রবেশের সেতু দেয়; প্রোটোকল নেটওয়ার্কে চলে। ঋণ, রেফারেল ও Reserva আপনি যে দেশে থাকেন সেখানে নিয়ন্ত্রিত হতে পারে। কেবল অনুমোদিত জায়গায় অ্যাপ ব্যবহারের দায়িত্ব আপনার। এই লেখা তথ্যমূলক; এগুলো লাইসেন্স নয়, আইনি পরামর্শ নয় এবং সব দেশে সেবা অনুমোদিত হওয়ার নিশ্চয়তা নয়।',
    ],
    [
      'সেবার সীমা',
      'আমরা আপনার ঠিকানা বইয়ের মাধ্যমে বা হুমকি দিয়ে আদায় করি না। পরিশোধে দেরি আপনার নেটওয়ার্ক সুনাম ও সুবিধাগুলো প্রভাবিত করে যতক্ষণ না আপনি হালনাগাদ করেন। নেটওয়ার্কের নিয়ম বা আইন দাবি করলে আমরা প্রোটোকল স্থগিত বা আবেদন প্রত্যাখ্যান করতে পারি।',
    ]
  ),
  pt: sections(
    [
      'Dados neste telefone e na rede pública',
      'A frase de 24 palavras é a chave da sua conta. Só você a conhece; convém guardá-la em um lugar seguro. Os endereços ficam na rede pública, onde são visíveis. A foto de perfil não é enviada a nenhum servidor.',
    ],
    [
      'Terceiros',
      'Se vincular uma carteira externa, também vigoram as políticas desse serviço e da sua camada de ligação. Não vendemos os seus dados, não lemos a sua agenda para cobrar e não utilizamos a sua localização para aprovar um crédito.',
    ],
    [
      'Conservação, menores e os seus direitos',
      'Os dados locais e o registro de avisos conservam-se apenas enquanto a conta os precisar. O que está escrito na rede pública é imutável. O serviço é só para maiores de 18 anos.',
    ],
    [
      'Alterações desta política',
      'Se esta política mudar de forma relevante, a aplicação pedirá que leia e aceite a nova versão antes de continuar.',
    ],
    [
      'Reserva',
      'A Reserva permite bloquear LUSD durante 30 dias. O valor bloqueado volta para a sua conta ao terminar o período. A Reserva não é um depósito bancário. Pode-se bloquear a partir do nível 10.',
    ],
    [
      'Fundo comum e donativos',
      'O LUSD que entra no fundo comum permanece lá de forma imutável para financiar os créditos. Aportar ou doar não constitui um produto que possa ser retirado. Doar é voluntário: destina-se ao fundo do projeto para o seu crescimento e não entra no fundo comum. Não há compras dentro da aplicação: o valor move-se na rede pública.',
    ],
    [
      'A lei do seu país',
      'As transferências na rede são imutáveis. Se perder a frase de reserva, perde o acesso à sua conta. A Quatrivium Finance faculta a ponte de acesso; o protocolo executa-se na rede. O crédito, as indicações e a Reserva podem estar regulados no país onde reside. É responsável por usar a aplicação apenas onde estiver permitido. Estes textos são informativos; não constituem uma licença, não são aconselhamento jurídico e não garantem que o serviço esteja autorizado em todos os países.',
    ],
    [
      'Limites do serviço',
      'Não cobramos através dos seus contactos nem por meio de ameaças. O atraso no pagamento afeta a sua reputação na rede e os seus benefícios até regularizar. Podemos suspender o protocolo ou recusar um pedido se as regras da rede ou a lei o exigirem.',
    ]
  ),
  ru: sections(
    [
      'Данные на этом телефоне и в публичной сети',
      'Фраза из 24 слов — ключ к вашему счёту. Её знаете только вы; храните её в надёжном месте. Адреса остаются в публичной сети, где они видны. Фото профиля не отправляется ни на один сервер.',
    ],
    [
      'Третьи стороны',
      'Если вы привяжете внешний кошелёк, также действуют правила этой службы и её слоя подключения. Мы не продаём ваши данные, не читаем вашу адресную книгу для взыскания и не используем ваше местоположение для одобрения кредита.',
    ],
    [
      'Хранение, дети и ваши права',
      'Локальные данные и журнал уведомлений хранятся только пока они нужны счёту. Записанное в публичной сети неизменно. Сервис предназначен только для лиц от 18 лет.',
    ],
    [
      'Изменения этой политики',
      'Если эта политика существенно изменится, приложение попросит прочитать и принять новую версию перед продолжением.',
    ],
    [
      'Резерв',
      'Reserva позволяет заморозить LUSD на 30 дней. Замороженная сумма возвращается на ваш счёт по окончании срока. Reserva не является банковским вкладом. Заморозка доступна с уровня 10.',
    ],
    [
      'Общий фонд и пожертвования',
      'LUSD, поступающий в общий фонд, остаётся там неизменно для финансирования кредитов. Взнос или пожертвование не является продуктом, который можно вывести. Пожертвование добровольно: оно идёт в фонд проекта для его роста и не входит в общий фонд. Внутри приложения нет покупок: стоимость движется в публичной сети.',
    ],
    [
      'Закон вашей страны',
      'Переводы в сети неизменяемы. Если вы потеряете фразу восстановления, вы потеряете доступ к своему счёту. Quatrivium Finance предоставляет мост доступа; протокол работает в сети. Кредит, рефералы и Reserva могут регулироваться в стране, где вы проживаете. Вы отвечаете за использование приложения только там, где это разрешено. Эти тексты информативны; они не являются лицензией, не являются юридической консультацией и не гарантируют, что сервис разрешён во всех странах.',
    ],
    [
      'Ограничения сервиса',
      'Мы не взыскиваем через ваши контакты и не угрозами. Задержка платежа влияет на вашу репутацию в сети и ваши выгоды, пока вы не погасите. Мы можем приостановить протокол или отклонить запрос, если этого требуют правила сети или закон.',
    ]
  ),
  ur: sections(
    [
      'اس فون اور عوامی نیٹ ورک پر ڈیٹا',
      '24 الفاظ کا جملہ آپ کے اکاؤنٹ کی کنجی ہے۔ اسے صرف آپ جانتے ہیں؛ اسے محفوظ جگہ پر رکھیں۔ پتے عوامی نیٹ ورک پر رہتے ہیں، جہاں وہ نظر آتے ہیں۔ پروفائل تصویر کسی سرور پر نہیں بھیجی جاتی۔',
    ],
    [
      'فریق ثالث',
      'بیرونی والیٹ منسلک کریں تو اس سروس اور اس کی کنکشن پرت کی پالیسیاں بھی لاگو ہوتی ہیں۔ ہم آپ کا ڈیٹا نہیں بیچتے، وصولی کے لیے آپ کی ایڈریس بک نہیں پڑھتے اور قرض منظور کرنے کے لیے آپ کی لوکیشن استعمال نہیں کرتے۔',
    ],
    [
      'محفوظ رکھنا، بچے اور آپ کے حقوق',
      'مقامی ڈیٹا اور اطلاع کا رجسٹر صرف اس وقت تک رکھا جاتا ہے جب تک اکاؤنٹ کو اس کی ضرورت ہو۔ عوامی نیٹ ورک پر لکھی گئی بات ناقابلِ تبدیل ہے۔ یہ سروس صرف 18 سال یا اس سے زیادہ عمر کے لوگوں کے لیے ہے۔',
    ],
    [
      'اس پالیسی میں تبدیلیاں',
      'اگر یہ پالیسی کسی اہم طریقے سے بدلے، جاری رکھنے سے پہلے ایپ آپ سے نئی ورژن پڑھنے اور قبول کرنے کو کہے گی۔',
    ],
    [
      'ریزرو',
      'Reserva کے ذریعے LUSD کو 30 دن کے لیے مقفل کیا جا سکتا ہے۔ مقفل رقم مدت کے اختتام پر آپ کے اکاؤنٹ میں لوٹ آتی ہے۔ Reserva بینک جمع نہیں ہے۔ سطح 10 سے مقفل کیا جا سکتا ہے۔',
    ],
    [
      'مشترکہ فنڈ اور عطیات',
      'مشترکہ فنڈ میں آنے والا LUSD قرضوں کی مالی معاونت کے لیے ناقابلِ تغیر طور پر وہیں رہتا ہے۔ حصہ ڈالنا یا عطیہ کرنا ایسی مصنوعات نہیں جو نکالی جا سکیں۔ عطیہ رضاکارانہ ہے: یہ منصوبے کے فنڈ میں اس کی ترقی کے لیے جاتا ہے اور مشترکہ فنڈ میں نہیں آتا۔ ایپ کے اندر کوئی خریداری نہیں: قدر عوامی نیٹ ورک پر حرکت کرتی ہے۔',
    ],
    [
      'آپ کے ملک کا قانون',
      'نیٹ ورک پر منتقلیاں ناقابلِ تغیر ہیں۔ بیک اپ جملہ کھونے سے آپ اپنے کھاتے تک رسائی کھو دیتے ہیں۔ Quatrivium Finance رسائی کا پل فراہم کرتا ہے؛ پروٹوکول نیٹ ورک پر چلتا ہے۔ قرض، ریفرل اور Reserva اس ملک میں منظم ہو سکتے ہیں جہاں آپ رہتے ہیں۔ صرف جائز جگہ پر ایپ استعمال کرنے کی ذمہ داری آپ کی ہے۔ یہ متن معلوماتی ہیں؛ یہ لائسنس نہیں، قانونی مشورہ نہیں اور ضمانت نہیں کہ سروس ہر ملک میں مجاز ہے۔',
    ],
    [
      'سروس کی حدود',
      'ہم آپ کی ایڈریس بک کے ذریعے یا دھمکی سے وصولی نہیں کرتے۔ ادائیگی میں تاخیر آپ کی نیٹ ورک شہرت اور فوائد کو متاثر کرتی ہے جب تک آپ بروقت نہ ہوں۔ اگر نیٹ ورک کے قواعد یا قانون کا تقاضا ہو تو ہم پروٹوکول روک یا درخواست مسترد کر سکتے ہیں۔',
    ]
  ),
  id: sections(
    [
      'Data di ponsel ini dan di jaringan publik',
      'Frasa 24 kata adalah kunci akun Anda. Hanya Anda yang mengetahuinya; simpanlah di tempat yang aman. Alamat tetap di jaringan publik, tempat alamat itu terlihat. Foto profil tidak dikirim ke server mana pun.',
    ],
    [
      'Pihak ketiga',
      'Jika Anda menautkan dompet eksternal, kebijakan layanan itu dan lapisan koneksinya juga berlaku. Kami tidak menjual data Anda, tidak membaca kontak Anda untuk menagih, dan tidak menggunakan lokasi Anda untuk menyetujui kredit.',
    ],
    [
      'Penyimpanan, anak-anak, dan hak Anda',
      'Data lokal dan catatan pemberitahuan disimpan hanya selama akun membutuhkannya. Yang tertulis di jaringan publik tidak dapat diubah. Layanan ini hanya untuk orang berusia 18 tahun ke atas.',
    ],
    [
      'Perubahan kebijakan ini',
      'Jika kebijakan ini berubah secara penting, aplikasi akan meminta Anda membaca dan menerima versi baru sebelum melanjutkan.',
    ],
    [
      'Reserva',
      'Reserva memungkinkan Anda mengunci LUSD selama 30 hari. Jumlah yang dikunci kembali ke akun Anda pada akhir periode. Reserva bukan simpanan bank. Penguncian tersedia mulai level 10.',
    ],
    [
      'Dana bersama dan donasi',
      'LUSD yang masuk ke dana bersama tetap di sana secara tidak berubah untuk membiayai kredit. Menyumbang atau berdonasi bukan produk yang dapat ditarik. Berdonasi bersifat sukarela: ditujukan ke dana proyek untuk pertumbuhannya dan tidak masuk ke dana bersama. Tidak ada pembelian di dalam aplikasi: nilai bergerak di jaringan publik.',
    ],
    [
      'Hukum negara Anda',
      'Transfer di jaringan tidak dapat diubah. Jika Anda kehilangan frasa cadangan, Anda kehilangan akses ke akun Anda. Quatrivium Finance menyediakan jembatan akses; protokol berjalan di jaringan. Kredit, referral, dan Reserva dapat diatur di negara tempat Anda tinggal. Anda bertanggung jawab menggunakan aplikasi hanya di tempat yang diizinkan. Teks ini bersifat informatif; tidak merupakan lisensi, bukan nasihat hukum, dan tidak menjamin layanan diizinkan di semua negara.',
    ],
    [
      'Batas layanan',
      'Kami tidak menagih melalui kontak Anda maupun melalui ancaman. Keterlambatan pembayaran memengaruhi reputasi Anda di jaringan dan manfaat Anda sampai Anda melunasi. Kami dapat menjeda protokol atau menolak pengajuan jika aturan jaringan atau hukum mengharuskan.',
    ]
  ),
  fr: sections(
    [
      'Données sur ce téléphone et sur le réseau public',
      "La phrase de 24 mots est la clé de votre compte. Vous seul la connaissez ; il convient de la garder en lieu sûr. Les adresses restent sur le réseau public, où elles sont visibles. La photo de profil n'est envoyée à aucun serveur.",
    ],
    [
      'Tiers',
      'Si vous liez un portefeuille externe, les politiques de ce service et de sa couche de connexion s’appliquent aussi. Nous ne vendons pas vos données, ne lisons pas votre carnet d’adresses pour recouvrer une dette et n’utilisons pas votre position pour approuver un crédit.',
    ],
    [
      'Conservation, mineurs et vos droits',
      'Les données locales et le registre des avis sont conservés uniquement tant que le compte en a besoin. Ce qui est écrit sur le réseau public est immuable. Le service est réservé aux personnes de 18 ans ou plus.',
    ],
    [
      'Modifications de cette politique',
      'Si cette politique change de manière significative, l’application vous demandera de lire et d’accepter la nouvelle version avant de continuer.',
    ],
    [
      'Réserve',
      "Reserva permet d'immobiliser des LUSD pendant 30 jours. Le montant bloqué revient sur votre compte à la fin de la période. Reserva n'est pas un dépôt bancaire. On peut immobiliser à partir du niveau 10.",
    ],
    [
      'Fonds commun et dons',
      'Les LUSD qui entrent dans le fonds commun y restent de manière immuable pour financer les crédits. Apporter ou donner ne constitue pas un produit que l’on peut retirer. Donner est volontaire : cela va au fonds du projet pour sa croissance et n’entre pas dans le fonds commun. Il n’y a pas d’achats dans l’application : la valeur circule sur le réseau public.',
    ],
    [
      'La loi de votre pays',
      'Les transferts sur le réseau sont immuables. Si vous perdez la phrase de sauvegarde, vous perdez l’accès à votre compte. Quatrivium Finance fournit le pont d’accès ; le protocole s’exécute sur le réseau. Le crédit, les parrainages et Reserva peuvent être réglementés dans le pays où vous résidez. Vous êtes responsable d’utiliser l’application uniquement là où c’est permis. Ces textes sont informatifs ; ils ne constituent pas une licence, ne sont pas un avis juridique et ne garantissent pas que le service soit autorisé dans tous les pays.',
    ],
    [
      'Limites du service',
      'Nous ne recouvrons pas par vos contacts ni par des menaces. Le retard de paiement affecte votre réputation sur le réseau et vos avantages jusqu’à votre mise à jour. Nous pouvons suspendre le protocole ou refuser une demande si les règles du réseau ou la loi l’exigent.',
    ]
  ),
  ja: sections(
    [
      'この端末と公開ネットワーク上のデータ',
      '24 語のフレーズは口座の鍵です。知っているのはお客様だけです。安全な場所に保管してください。アドレスは公開ネットワークに残り、そこに表示されます。プロフィール写真はどのサーバーにも送られません。',
    ],
    [
      '第三者',
      '外部ウォレットを連携すると、そのサービスの方針と接続層の方針も適用されます。当方はお客さまのデータを販売せず、回収のために連絡先を読み取らず、与信の承認に位置情報を使用しません。',
    ],
    [
      '保存、未成年者、お客様の権利',
      'ローカルデータと通知の記録は、口座が必要とする間だけ保存されます。公開ネットワークに書かれた内容は変更できません。本サービスは 18 歳以上の方のみご利用いただけます。',
    ],
    [
      'この方針の変更',
      'この方針が重要に変わる場合、アプリは続行の前に新しい版を読み、同意するよう求めます。',
    ],
    [
      'リザーブ',
      'Reserva では LUSD を 30 日間ロックできます。ロックした金額は期間の終了時にお客様の口座へ戻ります。Reserva は銀行預金ではありません。レベル 10 からロックできます。',
    ],
    [
      '共通ファンドと寄付',
      '共通基金に入る LUSD は、与信を賄うため不可変のままそこに留まります。拠出や寄付は引き出せる商品ではありません。寄付は任意で、プロジェクトの発展のための基金に充てられ、共通基金には入りません。アプリ内での購入はありません。価値は公開ネットワーク上で動きます。',
    ],
    [
      'お住まいの国の法律',
      'ネットワーク上の送金は不可変です。バックアップのフレーズを失うと口座へのアクセスを失います。Quatrivium Finance はアクセスの橋を提供し、プロトコルはネットワーク上で実行されます。与信、紹介、Reserva はお客さまの居住国で規制されている場合があります。許可された場所でのみアプリを使う責任はお客さまにあります。これらの文書は情報であり、免許でも法的助言でもなく、すべての国でサービスが許可されていることを保証するものではありません。',
    ],
    [
      'サービスの限界',
      '当方はお客さまの連絡先を通じても脅しによっても徴収しません。支払いの遅延は、お客さまが追いつくまでネットワーク上の評判と利益に影響します。ネットワークの規則または法律が求める場合、プロトコルを一時停止したり申請を拒否したりできます。',
    ]
  ),
  de: sections(
    [
      'Daten auf diesem Telefon und im öffentlichen Netzwerk',
      'Die 24-Wort-Phrase ist der Schlüssel zu Ihrem Konto. Nur Sie kennt sie; bewahren Sie sie an einem sicheren Ort auf. Adressen bleiben im öffentlichen Netzwerk, wo sie sichtbar sind. Das Profilbild wird an keinen Server gesendet.',
    ],
    [
      'Dritte',
      'Wenn Sie eine externe Wallet verknüpfen, gelten auch die Richtlinien dieses Dienstes und seiner Verbindungsschicht. Wir verkaufen Ihre Daten nicht, lesen Ihr Adressbuch nicht zum Eintreiben und verwenden Ihren Standort nicht zur Kreditgenehmigung.',
    ],
    [
      'Aufbewahrung, Kinder und Ihre Rechte',
      'Lokale Daten und das Hinweisregister werden nur aufbewahrt, solange das Konto sie braucht. Was im öffentlichen Netzwerk steht, ist unveränderlich. Der Dienst ist nur für Personen ab 18 Jahren.',
    ],
    [
      'Änderungen dieser Richtlinie',
      'Wenn sich diese Richtlinie wesentlich ändert, bittet die App Sie, die neue Version zu lesen und zu akzeptieren, bevor Sie fortfahren.',
    ],
    [
      'Reserva',
      'Reserva bindet LUSD 30 Tage. Der gebundene Betrag kehrt am Ende des Zeitraums auf Ihr Konto zurück. Reserva ist keine Bankeinlage. Binden ist ab Stufe 10 möglich.',
    ],
    [
      'Gemeinschaftsfonds und Spenden',
      'LUSD, das in den gemeinsamen Fonds gelangt, bleibt dort unveränderlich zur Finanzierung der Kredite. Ein Beitrag oder eine Spende ist kein Produkt, das man abheben kann. Spenden ist freiwillig: Es geht an den Projektfonds für dessen Wachstum und gelangt nicht in den gemeinsamen Fonds. Innerhalb der App gibt es keine Käufe: Der Wert bewegt sich im öffentlichen Netz.',
    ],
    [
      'Das Recht Ihres Landes',
      'Überweisungen im Netz sind unveränderlich. Wenn Sie die Sicherungsphrase verlieren, verlieren Sie den Zugang zu Ihrem Konto. Quatrivium Finance bietet die Zugangsbrücke; das Protokoll läuft im Netz. Kredit, Empfehlungen und Reserva können in dem Land geregelt sein, in dem Sie wohnen. Sie sind dafür verantwortlich, die App nur dort zu nutzen, wo es erlaubt ist. Diese Texte sind informativ; sie sind keine Lizenz, keine Rechtsberatung und garantieren nicht, dass der Dienst in allen Ländern autorisiert ist.',
    ],
    [
      'Grenzen des Dienstes',
      'Wir treiben nicht über Ihre Kontakte und nicht mit Drohungen ein. Zahlungsverzug beeinflusst Ihren Ruf im Netz und Ihre Vorteile, bis Sie aufholen. Wir können das Protokoll pausieren oder einen Antrag ablehnen, wenn die Regeln des Netzes oder das Gesetz es verlangen.',
    ]
  ),
  ko: sections(
    [
      '이 휴대폰과 공개 네트워크의 데이터',
      '24단어 문구는 계정의 열쇠입니다. 아는 사람은 본인뿐이니 안전한 곳에 보관하세요. 주소는 공개 네트워크에 남아 그곳에서 보입니다. 프로필 사진은 어떤 서버로도 전송되지 않습니다.',
    ],
    [
      '제3자',
      '외부 지갑을 연결하면 그 서비스와 연결 계층의 정책도 적용됩니다. 저희는 회원님의 데이터를 판매하지 않고, 추심을 위해 연락처를 읽지 않으며, 신용 승인에 위치를 사용하지 않습니다.',
    ],
    [
      '보관, 아동 및 귀하의 권리',
      '로컬 데이터와 알림 기록은 계정이 필요로 하는 동안만 보관됩니다. 공개 네트워크에 적힌 내용은 바꿀 수 없습니다. 이 서비스는 18세 이상만 이용할 수 있습니다.',
    ],
    [
      '이 정책의 변경',
      '이 정책이 중요한 방식으로 바뀌면 앱은 계속하기 전에 새 버전을 읽고 수락하도록 요청합니다.',
    ],
    [
      '리저브',
      'Reserva로 LUSD를 30일 동안 잠글 수 있습니다. 잠긴 금액은 기간이 끝나면 계정으로 돌아옵니다. Reserva는 은행 예금이 아닙니다. 레벨 10부터 잠글 수 있습니다.',
    ],
    [
      '공동 기금과 기부',
      '공동 기금에 들어온 LUSD는 신용을 조달하기 위해 불변으로 그곳에 남습니다. 납입이나 기부는 인출할 수 있는 상품이 아닙니다. 기부는 자발적이며 프로젝트 기금의 성장을 위해 쓰이고 공동 기금에는 들어가지 않습니다. 앱 안에는 구매가 없습니다. 가치는 공개 네트워크에서 이동합니다.',
    ],
    [
      '거주 국가의 법',
      '네트워크의 이체는 불변입니다. 백업 문구를 잃으면 계정에 대한 접근을 잃습니다. Quatrivium Finance는 접근의 다리를 제공하며 프로토콜은 네트워크에서 실행됩니다. 신용, 추천, Reserva는 회원님이 거주하는 국가에서 규제될 수 있습니다. 허용된 곳에서만 앱을 사용할 책임은 회원님에게 있습니다. 이 문서는 정보이며 라이선스도 법적 조언도 아니고 모든 국가에서 서비스가 허가됨을 보장하지 않습니다.',
    ],
    [
      '서비스의 한계',
      '저희는 회원님의 연락처를 통해서도 협박을 통해서도 징수하지 않습니다. 지불 지연은 회원님이 따라잡을 때까지 네트워크 평판과 혜택에 영향을 줍니다. 네트워크 규칙이나 법이 요구하면 프로토콜을 일시 중지하거나 신청을 거부할 수 있습니다.',
    ]
  ),
  tr: sections(
    [
      'Bu telefondaki ve herkese açık ağdaki veriler',
      '24 kelimelik ifade hesabınızın anahtarıdır. Yalnızca siz bilirsiniz; güvenli bir yerde saklayın. Adresler genel ağda kalır ve orada görünür. Profil fotoğrafı hiçbir sunucuya gönderilmez.',
    ],
    [
      'Üçüncü taraflar',
      'Harici bir cüzdan bağlarsanız o hizmetin ve bağlantı katmanının politikaları da geçerlidir. Verilerinizi satmayız, tahsilat için kişilerinizi okumayız ve kredi onayı için konumunuzu kullanmayız.',
    ],
    [
      'Saklama, çocuklar ve haklarınız',
      'Yerel veriler ve bildirim kayıtları yalnızca hesap ihtiyaç duyduğu sürece saklanır. Genel ağda yazılan değiştirilemez. Hizmet yalnızca 18 yaş ve üstü içindir.',
    ],
    [
      'Bu politikanın değişiklikleri',
      'Bu politika önemli biçimde değişirse uygulama devam etmeden önce yeni sürümü okuyup kabul etmenizi ister.',
    ],
    [
      'Rezerv',
      "Reserva, LUSD'yi 30 gün kilitlemenizi sağlar. Kilitlenen tutar dönem sonunda hesabınıza döner. Reserva bir banka mevduatı değildir. Kilitleme 10. seviyeden itibaren yapılabilir.",
    ],
    [
      'Ortak fon ve bağışlar',
      'Ortak fona giren LUSD kredileri finanse etmek için değişmez biçimde orada kalır. Katkı ya da bağış çekilebilir bir ürün değildir. Bağış isteğe bağlıdır: proje fonuna büyümesi için gider ve ortak fona girmez. Uygulama içinde satın alma yoktur: değer herkese açık ağda hareket eder.',
    ],
    [
      'Ülkenizin kanunu',
      'Ağdaki transferler değişmezdir. Yedek ifadeyi kaybederseniz hesabınıza erişimi kaybedersiniz. Quatrivium Finance erişim köprüsünü sağlar; protokol ağda çalışır. Kredi, referanslar ve Reserva, ikamet ettiğiniz ülkede düzenlenmiş olabilir. Uygulamayı yalnızca izin verilen yerde kullanmak sizin sorumluluğunuzdadır. Bu metinler bilgilendiricidir; lisans değildir, hukuki danışmanlık değildir ve hizmetin tüm ülkelerde yetkili olduğunu garanti etmez.',
    ],
    [
      'Hizmetin sınırları',
      'Kişileriniz üzerinden ya da tehditlerle tahsilat yapmayız. Ödeme gecikmesi, açığa kapanana kadar ağdaki itibarınızı ve avantajlarınızı etkiler. Ağın kuralları ya da yasa gerektirirse protokolü duraklatabilir veya bir talebi reddedebiliriz.',
    ]
  ),
  vi: sections(
    [
      'Dữ liệu trên điện thoại này và trên mạng công khai',
      'Cụm từ 24 từ là chìa khóa tài khoản của bạn. Chỉ bạn biết; nên giữ nó ở nơi an toàn. Địa chỉ nằm trên mạng công khai và hiển thị ở đó. Ảnh hồ sơ không được gửi đến máy chủ nào.',
    ],
    [
      'Bên thứ ba',
      'Nếu quý vị liên kết ví ngoài, chính sách của dịch vụ đó và lớp kết nối của nó cũng áp dụng. Chúng tôi không bán dữ liệu của quý vị, không đọc danh bạ để thu nợ và không dùng vị trí để duyệt tín dụng.',
    ],
    [
      'Lưu giữ, trẻ em và quyền của bạn',
      'Dữ liệu cục bộ và sổ thông báo chỉ được lưu khi tài khoản còn cần. Những gì đã ghi trên mạng công khai là không thể thay đổi. Dịch vụ chỉ dành cho người từ 18 tuổi trở lên.',
    ],
    [
      'Thay đổi chính sách này',
      'Nếu chính sách này thay đổi đáng kể, ứng dụng sẽ yêu cầu quý vị đọc và chấp nhận phiên bản mới trước khi tiếp tục.',
    ],
    [
      'Dự trữ',
      'Dự trữ cho phép khóa LUSD trong 30 ngày. Số tiền đã khóa trở lại tài khoản của bạn khi hết kỳ hạn. Dự trữ không phải tiền gửi ngân hàng. Có thể khóa từ cấp 10.',
    ],
    [
      'Quỹ chung và quyên góp',
      'LUSD đi vào quỹ chung ở lại đó một cách bất biến để tài trợ các khoản tín dụng. Góp hoặc quyên góp không phải là sản phẩm có thể rút. Quyên góp là tự nguyện: được dành cho quỹ dự án để phát triển và không vào quỹ chung. Không có mua hàng trong ứng dụng: giá trị di chuyển trên mạng công khai.',
    ],
    [
      'Luật của nước bạn',
      'Các giao dịch chuyển trên mạng là bất biến. Nếu quý vị mất cụm từ sao lưu, quý vị mất quyền truy cập tài khoản. Quatrivium Finance cung cấp cầu nối truy cập; giao thức chạy trên mạng. Tín dụng, giới thiệu và Dự trữ có thể bị điều tiết tại quốc gia nơi quý vị cư trú. Quý vị chịu trách nhiệm sử dụng ứng dụng chỉ ở nơi được phép. Các văn bản này mang tính thông tin; chúng không phải là giấy phép, không phải tư vấn pháp lý và không bảo đảm dịch vụ được cấp phép ở mọi quốc gia.',
    ],
    [
      'Giới hạn dịch vụ',
      'Chúng tôi không thu qua danh bạ của quý vị hay bằng lời đe dọa. Chậm thanh toán ảnh hưởng đến uy tín trên mạng và quyền lợi của quý vị cho đến khi quý vị cập nhật. Chúng tôi có thể tạm dừng giao thức hoặc từ chối yêu cầu nếu quy tắc mạng hoặc pháp luật đòi hỏi.',
    ]
  ),
  it: sections(
    [
      'Dati su questo telefono e sulla rete pubblica',
      'La frase di 24 parole è la chiave del Suo conto. Solo Lei la conosce; conviene custodirla in un luogo sicuro. Gli indirizzi restano sulla rete pubblica, dove sono visibili. La foto del profilo non viene inviata a nessun server.',
    ],
    [
      'Terze parti',
      'Se collega un portafoglio esterno, valgono anche le politiche di quel servizio e del relativo strato di connessione. Non vendiamo i suoi dati, non leggiamo la rubrica per riscuotere e non utilizziamo la sua posizione per approvare un credito.',
    ],
    [
      'Conservazione, minori e i suoi diritti',
      'I dati locali e il registro degli avvisi si conservano solo finché il conto ne ha bisogno. Ciò che è scritto sulla rete pubblica è immutabile. Il servizio è solo per maggiori di 18 anni.',
    ],
    [
      'Modifiche di questa informativa',
      'Se questa informativa cambia in modo rilevante, l’applicazione le chiederà di leggere e accettare la nuova versione prima di continuare.',
    ],
    [
      'Riserva',
      "Riserva permette di bloccare LUSD per 30 giorni. L'importo bloccato torna nel Suo conto alla fine del periodo. Riserva non è un deposito bancario. Si può bloccare dal livello 10.",
    ],
    [
      'Fondo comune e donazioni',
      'Gli LUSD che entrano nel fondo comune restano lì in modo immutabile per finanziare i crediti. Apportare o donare non costituisce un prodotto che possa essere ritirato. Donare è volontario: si destina al fondo del progetto per la sua crescita e non entra nel fondo comune. Non ci sono acquisti dentro l’applicazione: il valore si muove sulla rete pubblica.',
    ],
    [
      'La legge del Suo paese',
      'I trasferimenti sulla rete sono immutabili. Se perde la frase di backup, perde l’accesso al conto. Quatrivium Finance offre il ponte di accesso; il protocollo gira sulla rete. Il credito, i referral e Riserva possono essere regolati nel Paese in cui risiede. È responsabile di usare l’applicazione solo dove è consentito. Questi testi sono informativi; non costituiscono una licenza, non sono consulenza legale e non garantiscono che il servizio sia autorizzato in tutti i Paesi.',
    ],
    [
      'Limiti del servizio',
      'Non riscuotiamo attraverso i suoi contatti né mediante minacce. Il ritardo nel pagamento influisce sulla reputazione in rete e sui suoi benefici fino a quando non si mette in regola. Possiamo sospendere il protocollo o rifiutare una richiesta se le regole della rete o la legge lo impongono.',
    ]
  ),
};

export function legalExtrasFor(lang: Lang): ExtraDoc {
  return docs[lang] || docs.en;
}
