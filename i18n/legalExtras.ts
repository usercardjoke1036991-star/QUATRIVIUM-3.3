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
      'The 24-word phrase is the key to your account. It stays in the backup you make; it is not written on the network. PIN, fingerprint and password only unlock this phone. Addresses, credit, reputation, invitations and Reserva locks stay on the public network. A profile photo may stay on this phone; it is not sent to our files.',
    ],
    [
      'Permissions and third parties',
      'The app may request access to the gallery for the profile photo, to notifications for payment alerts and to biometrics to unlock this phone. If you link an external wallet, the policies of that service and of its connection layer also apply. We do not sell your data, do not read your contacts to collect a debt and do not use your location to approve credit.',
    ],
    [
      'Retention, children and your rights',
      'Local data and notice records are kept only while the account needs them. What is written on the public network cannot be erased. The service is only for people 18 or older. We do not knowingly serve children.',
    ],
    [
      'Changes to this policy',
      'If this policy changes in a relevant way, the app will ask you to read and accept the new version before you continue.',
    ],
    [
      'Reserva',
      'Reserva lets you lock LUSD for 30 days. The locked amount returns to your account at the end of the period. If the Reserva provision has funds, an estimated yield of up to 12% per year may be added for those days; such yield is not guaranteed and may be zero. Reserva is not a bank deposit, nor a fixed term, nor an investment product. Locking is available from level 10.',
    ],
    [
      'Common fund and donations',
      'LUSD entering the common fund remains there immutably to fund credits. Contributing or donating does not constitute a product that can be withdrawn. Donating is voluntary: it goes to the project fund for its growth and does not enter the common fund. There are no purchases inside the app: value moves on the public network.',
    ],
    [
      'Risks and the law where you live',
      'LUSD and network fees may change in value. Transfers on the network are immutable. If you lose the backup phrase, you lose access to your account. Quatrivium Finance provides the access bridge; the protocol runs on the network. Credit, referrals and Reserva may be regulated in the country where you reside. You are responsible for using the app only where it is permitted. These texts are informative; they do not constitute a licence, they are not legal advice and they do not guarantee that the service is authorised in every country.',
    ],
    [
      'Limits of the service',
      'We do not collect through your contacts or through threats. Late payment affects your reputation on the network and your benefits until you catch up. We may pause the protocol or reject a request if the rules of the network or the law require it.',
    ]
  ),
  es: sections(
    [
      'Datos en este teléfono y en la red pública',
      'La frase de 24 palabras es la llave de su cuenta. Queda en el respaldo que usted haga; no se escribe en la red. PIN, huella y contraseña solo desbloquean este teléfono. Las direcciones, el crédito, la reputación, las invitaciones y los bloqueos de Reserva quedan en la red pública. La foto de perfil puede permanecer en este teléfono; no se envía a nuestros archivos.',
    ],
    [
      'Permisos y terceros',
      'La aplicación puede solicitar acceso a la galería para la foto de perfil, a las notificaciones para los avisos de pago y a la biometría para desbloquear este teléfono. Si vincula una billetera externa, también rigen las políticas de ese servicio y de su capa de conexión. No vendemos sus datos, no leemos su agenda para cobrar y no utilizamos su ubicación para aprobar un crédito.',
    ],
    [
      'Conservación, menores y derechos',
      'Los datos locales y el registro de avisos se conservan únicamente mientras la cuenta los necesite. Lo escrito en la red pública no se puede borrar. El servicio es solo para mayores de 18 años. No atendemos a menores a sabiendas.',
    ],
    [
      'Cambios de esta política',
      'Si esta política cambia de forma relevante, la aplicación le pedirá leer y aceptar la nueva versión antes de continuar.',
    ],
    [
      'Reserva',
      'Reserva permite bloquear LUSD durante 30 días. El monto bloqueado vuelve a su cuenta al terminar el periodo. Si la provisión de Reserva dispone de fondos, podrá añadirse un rendimiento estimado de hasta el 12 % anual sobre esos días; dicho rendimiento no está garantizado y puede ser cero. Reserva no es un depósito bancario, ni un plazo fijo, ni un producto de inversión. Se puede bloquear desde el nivel 10.',
    ],
    [
      'Fondo común y donaciones',
      'El LUSD que ingresa al fondo común permanece allí de forma inmutable para financiar los créditos. Aportar o donar no constituye un producto que pueda retirarse. Donar es voluntario: se destina al fondo del proyecto para su crecimiento y no entra al fondo común. No hay compras dentro de la aplicación: el valor se mueve en la red pública.',
    ],
    [
      'Riesgos y la ley de su país',
      'LUSD y las comisiones de red pueden cambiar de valor. Las transferencias en la red son inmutables. Si pierde la frase de respaldo, pierde el acceso a su cuenta. Quatrivium Finance brinda el puente de acceso; el protocolo se ejecuta en la red. El crédito, los referidos y Reserva pueden estar regulados en el país donde usted reside. Usted es responsable de usar la aplicación únicamente donde esté permitido. Estos textos son informativos; no constituyen una licencia, no son asesoría legal y no garantizan que el servicio esté autorizado en todos los países.',
    ],
    [
      'Límites del servicio',
      'No cobramos a través de sus contactos ni mediante amenazas. El retraso en el pago afecta su reputación en la red y sus beneficios hasta que se ponga al día. Podemos pausar el protocolo o rechazar una solicitud si las reglas de la red o la ley lo exigen.',
    ]
  ),
  zh: sections(
    [
      '本手机与公开网络上的数据',
      '24 个词是账户钥匙。留在您所做的备份中；不写入网络。PIN、指纹和密码只用于解锁本手机。地址、信贷、声誉、邀请与储备锁定留在公开网络上。头像可留在本手机；不会发送到我们的档案。',
    ],
    [
      '权限与第三方',
      '应用可以请求访问图库以设置头像、访问通知以获取付款提醒，以及访问生物识别以解锁本手机。如果关联外部钱包，该服务的政策及其连接层同样适用。我们不出售您的数据，不读取您的通讯录来催收，也不使用您的位置来批准信贷。',
    ],
    [
      '保存期限、未成年人与权利',
      '本地数据和通知记录仅在账户需要时保存。写入公开网络的内容无法删除。服务仅限 18 岁以上。我们不会在知情情况下向未成年人提供服务。',
    ],
    ['本政策的变更', '如果本政策发生重大变更，应用会要求您阅读并接受新版本后再继续。'],
    [
      '储备',
      '储备允许锁定 LUSD 30 天。锁定的金额在期满后回到您的账户。如果储备的准备金有资金，这些天可加计最高约每年 12% 的估计收益；该收益不保证，可能为零。储备不是银行存款，也不是定期存款，也不是投资产品。可从 10 级起锁定。',
    ],
    [
      '共同基金与捐赠',
      '进入共同基金的 LUSD 以不可变的方式留在那里用于资助信贷。出资或捐赠不构成可提取的产品。捐赠是自愿的：用于项目基金以促进其发展，不进入共同基金。应用内没有购买：价值在公开网络上流动。',
    ],
    [
      '风险与所在地法律',
      'LUSD 和网络手续费的价值可能变化。网络上的转账不可变。如果您丢失备用短语，就会失去对账户的访问。Quatrivium Finance 提供接入桥梁；协议在网络上执行。信贷、推荐和储备可能在您居住的国家受到监管。您有责任仅在允许的地方使用该应用。这些文本仅供参考；不构成许可，不是法律建议，也不保证服务在所有国家均获授权。',
    ],
    [
      '服务限制',
      '我们不通过您的联系人收费，也不通过威胁收费。付款延迟会影响您在网络上的声誉和您的收益，直到您补齐为止。如果网络规则或法律要求，我们可以暂停协议或拒绝申请。',
    ]
  ),
  hi: sections(
    [
      'इस उपकरण और सार्वजनिक नेटवर्क पर डेटा',
      '24 शब्द खाते की कुंजी हैं। ये आपके बनाए बैकअप में रहते हैं; नेटवर्क पर नहीं लिखे जाते। पिन, फ़िंगरप्रिंट और पासवर्ड केवल यह फ़ोन खोलते हैं। पता, ऋण, प्रतिष्ठा, आमंत्रण और रिज़र्व लॉक सार्वजनिक नेटवर्क पर रहते हैं। प्रोफ़ाइल फ़ोटो इस फ़ोन पर रह सकती है; हमारी फाइलों में नहीं भेजी जाती।',
    ],
    [
      'अनुमतियाँ और तृतीय पक्ष',
      'ऐप प्रोफ़ाइल फ़ोटो के लिए गैलरी, भुगतान सूचनाओं के लिए नोटिफ़िकेशन और इस फ़ोन को खोलने के लिए बायोमेट्रिक्स का अनुरोध कर सकती है। बाहरी बटुआ जोड़ने पर उस सेवा और उसकी कनेक्शन परत की नीतियाँ भी लागू होती हैं। हम आपका डेटा नहीं बेचते, वसूली के लिए आपकी संपर्क सूची नहीं पढ़ते और ऋण मंज़ूर करने के लिए आपके स्थान का उपयोग नहीं करते।',
    ],
    [
      'अवधि, नाबालिग और आपके अधिकार',
      'स्थानीय डेटा और सूचना अभिलेख केवल तब तक रखे जाते हैं जब तक खाते को उनकी आवश्यकता हो। सार्वजनिक नेटवर्क पर लिखा हुआ मिटाया नहीं जा सकता। सेवा केवल 18 वर्ष या अधिक आयु के लिए है। हम जानबूझकर नाबालिगों को सेवा नहीं देते।',
    ],
    [
      'इस नीति में परिवर्तन',
      'यदि यह नीति किसी महत्वपूर्ण तरीके से बदलती है, तो जारी रखने से पहले ऐप आपसे नया संस्करण पढ़ने और स्वीकार करने को कहेगी।',
    ],
    [
      'रिज़र्व',
      'Reserva LUSD को 30 दिन के लिए स्थिर करने देता है। स्थिर राशि अवधि समाप्त होने पर आपके खाते में लौटती है। यदि Reserva के प्रावधान में धन है, तो उन दिनों पर प्रति वर्ष 12 % तक का अनुमानित प्रतिफल जोड़ा जा सकता है; वह प्रतिफल गारंटीकृत नहीं है और शून्य हो सकता है। Reserva न बैंक जमा है, न सावधि जमा, न निवेश उत्पाद। स्तर 10 से स्थिर कर सकते हैं।',
    ],
    [
      'साझा कोष और दान',
      'साझा कोष में आने वाला LUSD ऋणों के वित्तपोषण के लिए अपरिवर्तनीय रूप से वहीं रहता है। अंशदान या दान ऐसा उत्पाद नहीं है जिसे निकाला जा सके। दान स्वैच्छिक है: यह परियोजना कोष में उसकी वृद्धि के लिए जाता है और साझा कोष में नहीं आता। ऐप के भीतर कोई खरीदारी नहीं है: मूल्य सार्वजनिक नेटवर्क पर चलता है।',
    ],
    [
      'जोखिम और आपके देश का कानून',
      'LUSD और नेटवर्क शुल्क का मूल्य बदल सकता है। नेटवर्क पर स्थानांतरण अपरिवर्तनीय हैं। बैकअप वाक्यांश खोने पर आप अपने खाते तक पहुँच खो देते हैं। Quatrivium Finance पहुँच का पुल प्रदान करता है; प्रोटोकॉल नेटवर्क पर चलता है। ऋण, रेफ़रल और Reserva उस देश में विनियमित हो सकते हैं जहाँ आप रहते हैं। केवल अनुमत स्थान पर ऐप का उपयोग करने की ज़िम्मेदारी आपकी है। ये पाठ सूचनात्मक हैं; ये लाइसेंस नहीं हैं, कानूनी सलाह नहीं हैं और यह गारंटी नहीं देते कि सेवा हर देश में अधिकृत है।',
    ],
    [
      'सेवा की सीमाएँ',
      'हम आपकी संपर्क सूची के ज़रिए या धमकियों से वसूली नहीं करते। भुगतान में देरी आपकी नेटवर्क प्रतिष्ठा और लाभ को प्रभावित करती है जब तक आप अद्यतन नहीं करते। यदि नेटवर्क के नियम या कानून आवश्यकता करें, तो हम प्रोटोकॉल को रोक सकते हैं या अनुरोध अस्वीकार कर सकते हैं।',
    ]
  ),
  ar: sections(
    [
      'البيانات على هذا الجهاز وعلى الشبكة العامة',
      'عبارة الكلمات الـ24 هي مفتاح حسابكم. تبقى في النسخة الاحتياطية التي تُنشئونها؛ ولا تُكتب على الشبكة. PIN والبصمة وكلمة المرور تفتح هذا الهاتف فقط. العناوين والائتمان والسمعة والدعوات وأقفال Reserva تبقى على الشبكة العامة. قد تبقى صورة الملف على هذا الهاتف؛ ولا تُرسل إلى ملفاتنا.',
    ],
    [
      'الأذونات والأطراف الثالثة',
      'قد تطلب التطبيق الوصول إلى المعرض لصورة الملف، وإلى الإشعارات لتنبيهات الدفع، وإلى البيومترية لفتح هذا الهاتف. إذا ربطتم محفظة خارجية، تنطبق أيضاً سياسات تلك الخدمة وطبقة اتصالها. لا نبيع بياناتكم، ولا نقرأ جهات اتصالكم للتحصيل، ولا نستخدم موقعكم لموافقة ائتمان.',
    ],
    [
      'الاحتفاظ والأطفال وحقوقك',
      'تُحفظ البيانات المحلية وسجل التنبيهات فقط ما دام الحساب يحتاجها. ما يُكتب على الشبكة العامة لا يمكن محوه. الخدمة فقط لمن عمرهم 18 عاماً أو أكثر. لا نخدم القُصّر عن علم.',
    ],
    [
      'التغييرات في هذه السياسة',
      'إذا تغيّرت هذه السياسة تغييراً جوهرياً، سيطلب التطبيق قراءة النسخة الجديدة وقبولها قبل المتابعة.',
    ],
    [
      'الاحتياطي',
      'Reserva يسمح بتجميد LUSD لمدة 30 يوماً. يعود المبلغ المجمّد إلى حسابكم عند انتهاء المدة. إذا كان لدى مخصص Reserva أموال، يمكن إضافة عائد تقديري حتى 12 % سنوياً عن تلك الأيام؛ ذلك العائد غير مضمون وقد يكون صفراً. Reserva ليس وديعة بنكية ولا أجل ثابتاً ولا منتج استثمار. يمكن التجميد من المستوى 10.',
    ],
    [
      'الصندوق المشترك والتبرعات',
      'يبقى LUSD الذي يدخل الصندوق المشترك هناك بشكل غير قابل للتغيير لتمويل الائتمانات. المساهمة أو التبرع لا يشكلان منتجاً قابلاً للسحب. التبرع تطوعي: يُخصص لصندوق المشروع لنموه ولا يدخل الصندوق المشترك. لا توجد مشتريات داخل التطبيق: القيمة تتحرك على الشبكة العامة.',
    ],
    [
      'المخاطر وقانون بلدك',
      'يمكن أن تتغير قيمة LUSD وعمولات الشبكة. التحويلات على الشبكة غير قابلة للتغيير. إذا فقدتم عبارة النسخ الاحتياطي، تفقدون الوصول إلى حسابكم. Quatrivium Finance يوفّر جسر الوصول؛ والبروتوكول يعمل على الشبكة. قد يخضع الائتمان والإحالات وReserva للتنظيم في البلد الذي تقيمون فيه. أنتم مسؤولون عن استخدام التطبيق فقط حيث يُسمح. هذه النصوص إعلامية؛ لا تشكّل ترخيصاً ولا استشارة قانونية ولا تضمن أن الخدمة مرخّصة في جميع البلدان.',
    ],
    [
      'حدود الخدمة',
      'لا نحصّل عبر جهات اتصالكم ولا بالتهديد. تأخر الدفع يؤثر في سمعتكم على الشبكة وفي مزاياكم حتى تسدوّوا. يمكننا إيقاف البروتوكول مؤقتاً أو رفض طلب إذا تطلّبت قواعد الشبكة أو القانون ذلك.',
    ]
  ),
  bn: sections(
    [
      'এই ফোন ও পাবলিক নেটওয়ার্কের ডেটা',
      '২৪ শব্দ অ্যাকাউন্টের চাবি। এগুলো আপনার তৈরি ব্যাকআপে থাকে; নেটওয়ার্কে লেখা হয় না। পিন, ফিঙ্গারপ্রিন্ট ও পাসওয়ার্ড কেবল এই ফোন খোলে। ঠিকানা, ঋণ, সুনাম, আমন্ত্রণ ও রিজার্ভ লক পাবলিক নেটওয়ার্কে থাকে। প্রোফাইল ছবি এই ফোনে থাকতে পারে; আমাদের ফাইলে পাঠানো হয় না।',
    ],
    [
      'অনুমতি ও তৃতীয় পক্ষ',
      'অ্যাপ প্রোফাইল ছবির জন্য গ্যালারি, পেমেন্ট সতর্কতার জন্য নোটিফিকেশন এবং এই ফোন খোলার জন্য বায়োমেট্রিক চাইতে পারে। বাইরের ওয়ালেট সংযুক্ত করলে সেই সেবা ও তার সংযোগ স্তরের নীতিও প্রযোজ্য। আমরা আপনার তথ্য বিক্রি করি না, আদায়ের জন্য আপনার ঠিকানা বই পড়ি না এবং ঋণ অনুমোদনে আপনার অবস্থান ব্যবহার করি না।',
    ],
    [
      'সংরক্ষণ, শিশু ও আপনার অধিকার',
      'স্থানীয় তথ্য ও সতর্কতা তালিকা কেবলই সংরক্ষিত থাকে যতক্ষণ অ্যাকাউন্টের প্রয়োজন হয়। পাবলিক নেটওয়ার্কে লেখা মুছে ফেলা যায় না। সেবা কেবল ১৮ বছর বা তার বেশি বয়সীদের জন্য। আমরা জেনে অপ্রাপ্তবয়স্কদের সেবা দিই না।',
    ],
    [
      'এই নীতির পরিবর্তন',
      'এই নীতি গুরুত্বপূর্ণভাবে বদলে গেলে চালিয়ে যাওয়ার আগে অ্যাপ আপনাকে নতুন সংস্করণ পড়ে গ্রহণ করতে বলবে।',
    ],
    [
      'রিজার্ভ',
      'Reserva ৩০ দিনের জন্য LUSD আটকাতে দেয়। আটকানো পরিমাণ মেয়াদ শেষে আপনার অ্যাকাউন্টে ফেরে। Reserva-র সংরক্ষণে তহবিল থাকলে সেই দিনগুলোর জন্য বছরে ১২ % পর্যন্ত আনুমানিক আয় যোগ হতে পারে; সেই আয় নিশ্চিত নয় এবং শূন্যও হতে পারে। Reserva ব্যাংক আমানত নয়, নির্দিষ্ট মেয়াদ নয় এবং বিনিয়োগ পণ্যও নয়। ১০ স্তর থেকে আটকানো যায়।',
    ],
    [
      'সাধারণ তহবিল ও দান',
      'সাধারণ তহবিলে আসা LUSD ঋণের অর্থায়নের জন্য অপরিবর্তনীয়ভাবে সেখানেই থাকে। অবদান বা দান উত্তোলনযোগ্য পণ্য নয়। দান স্বেচ্ছায়: তা প্রকল্প তহবিলে বৃদ্ধির জন্য যায় এবং সাধারণ তহবিলে ঢোকে না। অ্যাপের ভেতরে خرید নেই: মূল্য পাবলিক নেটওয়ার্কে চলে।',
    ],
    [
      'ঝুঁকি ও আপনার দেশের আইন',
      'LUSD ও নেটওয়ার্ক ফি-র মূল্য বদলাতে পারে। নেটওয়ার্কে স্থানান্তর অপরিবর্তনীয়। ব্যাকআপ বাক্যাংশ হারালে অ্যাকাউন্টে প্রবেশ হারাবেন। Quatrivium Finance প্রবেশের সেতু দেয়; প্রোটোকল নেটওয়ার্কে চলে। ঋণ, রেফারেল ও Reserva আপনি যে দেশে থাকেন সেখানে নিয়ন্ত্রিত হতে পারে। কেবল অনুমোদিত জায়গায় অ্যাপ ব্যবহারের দায়িত্ব আপনার। এই লেখা তথ্যমূলক; এগুলো লাইসেন্স নয়, আইনি পরামর্শ নয় এবং সব দেশে সেবা অনুমোদিত হওয়ার নিশ্চয়তা নয়।',
    ],
    [
      'সেবার সীমা',
      'আমরা আপনার ঠিকানা বইয়ের মাধ্যমে বা হুমকি দিয়ে আদায় করি না। পরিশোধে দেরি আপনার নেটওয়ার্ক সুনাম ও সুবিধাগুলো প্রভাবিত করে যতক্ষণ না আপনি হালনাগাদ করেন। নেটওয়ার্কের নিয়ম বা আইন দাবি করলে আমরা প্রোটোকল স্থগিত বা আবেদন প্রত্যাখ্যান করতে পারি।',
    ]
  ),
  pt: sections(
    [
      'Dados neste telefone e na rede pública',
      'A frase de 24 palavras é a chave da sua conta. Fica no backup que fizer; não se escreve na rede. PIN, impressão digital e palavra-passe só desbloqueiam este telefone. Os endereços, o crédito, a reputação, os convites e os bloqueios de Reserva ficam na rede pública. A foto de perfil pode permanecer neste telefone; não é enviada para os nossos ficheiros.',
    ],
    [
      'Permissões e terceiros',
      'A aplicação pode solicitar acesso à galeria para a foto de perfil, às notificações para os avisos de pagamento e à biometria para desbloquear este telefone. Se vincular uma carteira externa, também vigoram as políticas desse serviço e da sua camada de ligação. Não vendemos os seus dados, não lemos a sua agenda para cobrar e não utilizamos a sua localização para aprovar um crédito.',
    ],
    [
      'Conservação, menores e os seus direitos',
      'Os dados locais e o registo de avisos conservam-se apenas enquanto a conta deles necessitar. O que está escrito na rede pública não se pode apagar. O serviço é só para maiores de 18 anos. Não atendemos menores com conhecimento.',
    ],
    [
      'Alterações desta política',
      'Se esta política mudar de forma relevante, a aplicação pedirá que leia e aceite a nova versão antes de continuar.',
    ],
    [
      'Reserva',
      'A Reserva permite imobilizar LUSD durante 30 dias. O montante imobilizado regressa à sua conta no fim do período. Se a provisão da Reserva dispuser de fundos, poderá acrescentar-se um rendimento estimado de até 12 % ao ano sobre esses dias; esse rendimento não é garantido e pode ser zero. A Reserva não é um depósito bancário, nem um prazo fixo, nem um produto de investimento. Pode imobilizar-se a partir do nível 10.',
    ],
    [
      'Fundo comum e donativos',
      'O LUSD que entra no fundo comum permanece lá de forma imutável para financiar os créditos. Aportar ou doar não constitui um produto que possa ser retirado. Doar é voluntário: destina-se ao fundo do projeto para o seu crescimento e não entra no fundo comum. Não há compras dentro da aplicação: o valor move-se na rede pública.',
    ],
    [
      'Riscos e a lei do seu país',
      'O valor de LUSD e as comissões de rede podem mudar. As transferências na rede são imutáveis. Se perder a frase de reserva, perde o acesso à sua conta. A Quatrivium Finance faculta a ponte de acesso; o protocolo executa-se na rede. O crédito, as indicações e a Reserva podem estar regulados no país onde reside. É responsável por usar a aplicação apenas onde estiver permitido. Estes textos são informativos; não constituem uma licença, não são aconselhamento jurídico e não garantem que o serviço esteja autorizado em todos os países.',
    ],
    [
      'Limites do serviço',
      'Não cobramos através dos seus contactos nem por meio de ameaças. O atraso no pagamento afeta a sua reputação na rede e os seus benefícios até regularizar. Podemos suspender o protocolo ou recusar um pedido se as regras da rede ou a lei o exigirem.',
    ]
  ),
  ru: sections(
    [
      'Данные на этом телефоне и в публичной сети',
      'Фраза из 24 слов — ключ от вашего счёта. Она остаётся в резервной копии, которую вы сделаете; в сеть она не записывается. PIN, отпечаток и пароль открывают только этот телефон. Адреса, кредит, репутация, приглашения и блокировки Reserva остаются в публичной сети. Фото профиля может оставаться на этом телефоне; оно не отправляется в наши архивы.',
    ],
    [
      'Разрешения и третьи стороны',
      'Приложение может запросить доступ к галерее для фото профиля, к уведомлениям для напоминаний об оплате и к биометрии для разблокировки этого телефона. Если вы привяжете внешний кошелёк, также действуют правила этой службы и её слоя подключения. Мы не продаём ваши данные, не читаем вашу адресную книгу для взыскания и не используем ваше местоположение для одобрения кредита.',
    ],
    [
      'Хранение, дети и ваши права',
      'Локальные данные и журнал уведомлений хранятся только пока они нужны счёту. То, что записано в публичной сети, стереть нельзя. Сервис только для лиц 18 лет и старше. Мы сознательно не обслуживаем несовершеннолетних.',
    ],
    [
      'Изменения этой политики',
      'Если эта политика существенно изменится, приложение попросит прочитать и принять новую версию перед продолжением.',
    ],
    [
      'Резерв',
      'Reserva позволяет заблокировать LUSD на 30 дней. Заблокированная сумма возвращается на ваш счёт по окончании срока. Если в резерве Reserva есть средства, за эти дни может быть добавлена расчётная доходность до 12 % годовых; такая доходность не гарантирована и может быть нулевой. Reserva не является банковским вкладом, ни срочным вкладом, ни инвестиционным продуктом. Блокировка доступна с уровня 10.',
    ],
    [
      'Общий фонд и пожертвования',
      'LUSD, поступающий в общий фонд, остаётся там неизменно для финансирования кредитов. Взнос или пожертвование не является продуктом, который можно вывести. Пожертвование добровольно: оно идёт в фонд проекта для его роста и не входит в общий фонд. Внутри приложения нет покупок: стоимость движется в публичной сети.',
    ],
    [
      'Риски и закон вашей страны',
      'Стоимость LUSD и сетевые комиссии могут меняться. Переводы в сети неизменяемы. Если вы потеряете фразу восстановления, вы потеряете доступ к своему счёту. Quatrivium Finance предоставляет мост доступа; протокол работает в сети. Кредит, рефералы и Reserva могут регулироваться в стране, где вы проживаете. Вы отвечаете за использование приложения только там, где это разрешено. Эти тексты информативны; они не являются лицензией, не являются юридической консультацией и не гарантируют, что сервис разрешён во всех странах.',
    ],
    [
      'Ограничения сервиса',
      'Мы не взыскиваем через ваши контакты и не угрозами. Задержка платежа влияет на вашу репутацию в сети и ваши выгоды, пока вы не погасите. Мы можем приостановить протокол или отклонить запрос, если этого требуют правила сети или закон.',
    ]
  ),
  ur: sections(
    [
      'اس فون اور عوامی نیٹ ورک پر ڈیٹا',
      '24 الفاظ اس کھاتے کی کنجی ہیں۔ یہ آپ کے بنائے بیک اپ میں رہتے ہیں؛ نیٹ ورک پر نہیں لکھے جاتے۔ PIN، فنگر پرنٹ اور پاسورڈ صرف یہ فون کھولتے ہیں۔ پتے، قرض، شہرت، دعوتیں اور Reserva کے مقفل ریکارڈ عوامی نیٹ ورک پر رہتے ہیں۔ پروفائل تصویر اس فون پر رہ سکتی ہے؛ ہماری فائلوں کو نہیں بھیجی جاتی۔',
    ],
    [
      'اجازتیں اور فریق ثالث',
      'ایپ پروفائل تصویر کے لیے گیلری، ادائیگی کے انتباہ کے لیے اطلاعات اور یہ فون کھولنے کے لیے بایومیٹرک کی اجازت مانگ سکتی ہے۔ بیرونی والیٹ منسلک کریں تو اس سروس اور اس کی کنکشن پرت کی پالیسیاں بھی لاگو ہوتی ہیں۔ ہم آپ کا ڈیٹا نہیں بیچتے، وصولی کے لیے آپ کی ایڈریس بک نہیں پڑھتے اور قرض منظور کرنے کے لیے آپ کی لوکیشن استعمال نہیں کرتے۔',
    ],
    [
      'محفوظ رکھنا، بچے اور آپ کے حقوق',
      'مقامی ڈیٹا اور اطلاعی ریکارڈ صرف اسی وقت رکھے جاتے ہیں جب کھاتے کو ان کی ضرورت ہو۔ عوامی نیٹ ورک پر لکھی گئی چیز مٹائی نہیں جا سکتی۔ سروس صرف 18 سال یا اس سے زیادہ عمر کے لیے ہے۔ ہم جان بوجھ کر نابالغوں کو سروس نہیں دیتے۔',
    ],
    [
      'اس پالیسی میں تبدیلیاں',
      'اگر یہ پالیسی کسی اہم طریقے سے بدلے، جاری رکھنے سے پہلے ایپ آپ سے نئی ورژن پڑھنے اور قبول کرنے کو کہے گی۔',
    ],
    [
      'ریزرو',
      'Reserva 30 دن کے لیے LUSD مقفل کرنے دیتا ہے۔ مقفل رقم مدت ختم ہونے پر آپ کے کھاتے میں لوٹتی ہے۔ اگر Reserva کے مخصوص ذخیرے میں رقم ہو تو ان دنوں پر سالانہ 12 % تک کا تخمینی منافع بڑھایا جا سکتا ہے؛ وہ منافع ضمانت شدہ نہیں اور صفر بھی ہو سکتا ہے۔ Reserva نہ بینک جمع ہے، نہ مقررہ مدت، نہ سرمایہ کاری کی مصنوعات۔ درجہ 10 سے مقفل کیا جا سکتا ہے۔',
    ],
    [
      'مشترکہ فنڈ اور عطیات',
      'مشترکہ فنڈ میں آنے والا LUSD قرضوں کی مالی معاونت کے لیے ناقابلِ تغیر طور پر وہیں رہتا ہے۔ حصہ ڈالنا یا عطیہ کرنا ایسی مصنوعات نہیں جو نکالی جا سکیں۔ عطیہ رضاکارانہ ہے: یہ منصوبے کے فنڈ میں اس کی ترقی کے لیے جاتا ہے اور مشترکہ فنڈ میں نہیں آتا۔ ایپ کے اندر کوئی خریداری نہیں: قدر عوامی نیٹ ورک پر حرکت کرتی ہے۔',
    ],
    [
      'خطرات اور آپ کے ملک کا قانون',
      'LUSD اور نیٹ ورک فیس کی قدر بدل سکتی ہے۔ نیٹ ورک پر منتقلیاں ناقابلِ تغیر ہیں۔ بیک اپ جملہ کھونے سے آپ اپنے کھاتے تک رسائی کھو دیتے ہیں۔ Quatrivium Finance رسائی کا پل فراہم کرتا ہے؛ پروٹوکول نیٹ ورک پر چلتا ہے۔ قرض، ریفرل اور Reserva اس ملک میں منظم ہو سکتے ہیں جہاں آپ رہتے ہیں۔ صرف جائز جگہ پر ایپ استعمال کرنے کی ذمہ داری آپ کی ہے۔ یہ متن معلوماتی ہیں؛ یہ لائسنس نہیں، قانونی مشورہ نہیں اور ضمانت نہیں کہ سروس ہر ملک میں مجاز ہے۔',
    ],
    [
      'سروس کی حدود',
      'ہم آپ کی ایڈریس بک کے ذریعے یا دھمکی سے وصولی نہیں کرتے۔ ادائیگی میں تاخیر آپ کی نیٹ ورک شہرت اور فوائد کو متاثر کرتی ہے جب تک آپ بروقت نہ ہوں۔ اگر نیٹ ورک کے قواعد یا قانون کا تقاضا ہو تو ہم پروٹوکول روک یا درخواست مسترد کر سکتے ہیں۔',
    ]
  ),
  id: sections(
    [
      'Data di ponsel ini dan di jaringan publik',
      'Frasa 24 kata adalah kunci akun Anda. Tersimpan di cadangan yang Anda buat; tidak ditulis di jaringan. PIN, sidik jari, dan kata sandi hanya membuka ponsel ini. Alamat, kredit, reputasi, undangan, dan kunci Reserva tetap di jaringan publik. Foto profil dapat tetap di ponsel ini; tidak dikirim ke arsip kami.',
    ],
    [
      'Izin dan pihak ketiga',
      'Aplikasi dapat meminta akses ke galeri untuk foto profil, ke notifikasi untuk peringatan pembayaran, dan ke biometrik untuk membuka ponsel ini. Jika Anda menautkan dompet eksternal, kebijakan layanan itu dan lapisan koneksinya juga berlaku. Kami tidak menjual data Anda, tidak membaca kontak Anda untuk menagih, dan tidak menggunakan lokasi Anda untuk menyetujui kredit.',
    ],
    [
      'Penyimpanan, anak-anak, dan hak Anda',
      'Data lokal dan catatan peringatan disimpan hanya selama akun membutuhkannya. Yang tertulis di jaringan publik tidak dapat dihapus. Layanan hanya untuk usia 18 tahun atau lebih. Kami tidak melayani anak di bawah umur secara sadar.',
    ],
    [
      'Perubahan kebijakan ini',
      'Jika kebijakan ini berubah secara penting, aplikasi akan meminta Anda membaca dan menerima versi baru sebelum melanjutkan.',
    ],
    [
      'Reserva',
      'Reserva memungkinkan mengunci LUSD selama 30 hari. Jumlah terkunci kembali ke akun Anda pada akhir periode. Jika provisi Reserva memiliki dana, imbal hasil perkiraan hingga 12% per tahun dapat ditambahkan untuk hari-hari itu; imbal hasil tersebut tidak dijamin dan bisa nol. Reserva bukan simpanan bank, bukan jangka waktu tetap, dan bukan produk investasi. Penguncian tersedia mulai tingkat 10.',
    ],
    [
      'Dana bersama dan donasi',
      'LUSD yang masuk ke dana bersama tetap di sana secara tidak berubah untuk membiayai kredit. Menyumbang atau berdonasi bukan produk yang dapat ditarik. Berdonasi bersifat sukarela: ditujukan ke dana proyek untuk pertumbuhannya dan tidak masuk ke dana bersama. Tidak ada pembelian di dalam aplikasi: nilai bergerak di jaringan publik.',
    ],
    [
      'Risiko dan hukum di tempat Anda tinggal',
      'Nilai LUSD dan biaya jaringan dapat berubah. Transfer di jaringan tidak dapat diubah. Jika Anda kehilangan frasa cadangan, Anda kehilangan akses ke akun Anda. Quatrivium Finance menyediakan jembatan akses; protokol berjalan di jaringan. Kredit, referral, dan Reserva dapat diatur di negara tempat Anda tinggal. Anda bertanggung jawab menggunakan aplikasi hanya di tempat yang diizinkan. Teks ini bersifat informatif; tidak merupakan lisensi, bukan nasihat hukum, dan tidak menjamin layanan diizinkan di semua negara.',
    ],
    [
      'Batas layanan',
      'Kami tidak menagih melalui kontak Anda maupun melalui ancaman. Keterlambatan pembayaran memengaruhi reputasi Anda di jaringan dan manfaat Anda sampai Anda melunasi. Kami dapat menjeda protokol atau menolak pengajuan jika aturan jaringan atau hukum mengharuskan.',
    ]
  ),
  fr: sections(
    [
      'Données sur ce téléphone et sur le réseau public',
      'La phrase de 24 mots est la clé de votre compte. Elle reste dans la sauvegarde que vous faites ; elle n’est pas écrite sur le réseau. PIN, empreinte et mot de passe déverrouillent uniquement ce téléphone. Les adresses, le crédit, la réputation, les invitations et les blocages de Reserva restent sur le réseau public. La photo de profil peut rester sur ce téléphone ; elle n’est pas envoyée dans nos fichiers.',
    ],
    [
      'Autorisations et tiers',
      'L’application peut demander l’accès à la galerie pour la photo de profil, aux notifications pour les avis de paiement et à la biométrie pour déverrouiller ce téléphone. Si vous liez un portefeuille externe, les politiques de ce service et de sa couche de connexion s’appliquent aussi. Nous ne vendons pas vos données, ne lisons pas votre carnet d’adresses pour recouvrer une dette et n’utilisons pas votre position pour approuver un crédit.',
    ],
    [
      'Conservation, mineurs et vos droits',
      'Les données locales et le registre des avis sont conservés uniquement pendant que le compte en a besoin. Ce qui est écrit sur le réseau public ne peut pas être effacé. Le service est réservé aux personnes de 18 ans ou plus. Nous ne servons pas sciemment des mineurs.',
    ],
    [
      'Modifications de cette politique',
      'Si cette politique change de manière significative, l’application vous demandera de lire et d’accepter la nouvelle version avant de continuer.',
    ],
    [
      'Réserve',
      'Reserva permet d’immobiliser des LUSD pendant 30 jours. Le montant bloqué revient sur votre compte à la fin de la période. Si la provision de Reserva dispose de fonds, un rendement estimé jusqu’à 12 % l’an peut être ajouté pour ces jours ; ce rendement n’est pas garanti et peut être nul. Reserva n’est pas un dépôt bancaire, ni un terme fixe, ni un produit d’investissement. L’immobilisation est possible à partir du niveau 10.',
    ],
    [
      'Fonds commun et dons',
      'Les LUSD qui entrent dans le fonds commun y restent de manière immuable pour financer les crédits. Apporter ou donner ne constitue pas un produit que l’on peut retirer. Donner est volontaire : cela va au fonds du projet pour sa croissance et n’entre pas dans le fonds commun. Il n’y a pas d’achats dans l’application : la valeur circule sur le réseau public.',
    ],
    [
      'Risques et loi de votre pays',
      'La valeur des LUSD et des frais de réseau peut changer. Les transferts sur le réseau sont immuables. Si vous perdez la phrase de sauvegarde, vous perdez l’accès à votre compte. Quatrivium Finance fournit le pont d’accès ; le protocole s’exécute sur le réseau. Le crédit, les parrainages et Reserva peuvent être réglementés dans le pays où vous résidez. Vous êtes responsable d’utiliser l’application uniquement là où c’est permis. Ces textes sont informatifs ; ils ne constituent pas une licence, ne sont pas un avis juridique et ne garantissent pas que le service soit autorisé dans tous les pays.',
    ],
    [
      'Limites du service',
      'Nous ne recouvrons pas par vos contacts ni par des menaces. Le retard de paiement affecte votre réputation sur le réseau et vos avantages jusqu’à votre mise à jour. Nous pouvons suspendre le protocole ou refuser une demande si les règles du réseau ou la loi l’exigent.',
    ]
  ),
  ja: sections(
    [
      'この端末と公開ネットワーク上のデータ',
      '24語のフレーズは口座の鍵です。お客さまが作成するバックアップに残り、ネットワークには書かれません。PIN・指紋・パスワードはこの端末のロックだけを解除します。アドレス、与信、評判、招待、Reserva のロックは公開ネットワークに残ります。プロフィール画像はこの端末に残ることがあり、当方のファイルには送られません。',
    ],
    [
      '権限と第三者',
      'アプリはプロフィール画像のためのギャラリー、支払い通知のための通知、この端末のロック解除のための生体認証へのアクセスを求めることがあります。外部ウォレットを連携すると、そのサービスの方針と接続層の方針も適用されます。当方はお客さまのデータを販売せず、回収のために連絡先を読み取らず、与信の承認に位置情報を使用しません。',
    ],
    [
      '保存、未成年者、お客様の権利',
      'ローカルデータと通知の記録は、口座が必要とする間だけ保存されます。公開ネットワークに書かれたものは消せません。サービスは18歳以上のみが対象です。当方は未成年者と承知の上でサービスを提供しません。',
    ],
    [
      'この方針の変更',
      'この方針が重要に変わる場合、アプリは続行の前に新しい版を読み、同意するよう求めます。',
    ],
    [
      'リザーブ',
      'Reserva は LUSD を30日間ロックできるものです。ロックした金額は期間終了時に口座へ戻ります。Reserva の積立に資金がある場合、その日数に年率最高12％の推定収益が加算されることがあります。その収益は保証されず、ゼロになることもあります。Reserva は銀行預金でも定期でも投資商品でもありません。等級10からロックできます。',
    ],
    [
      '共通ファンドと寄付',
      '共通基金に入る LUSD は、与信を賄うため不可変のままそこに留まります。拠出や寄付は引き出せる商品ではありません。寄付は任意で、プロジェクトの発展のための基金に充てられ、共通基金には入りません。アプリ内での購入はありません。価値は公開ネットワーク上で動きます。',
    ],
    [
      'リスクとお住まいの国の法律',
      'LUSD とネットワーク手数料の価値は変わる場合があります。ネットワーク上の送金は不可変です。バックアップのフレーズを失うと口座へのアクセスを失います。Quatrivium Finance はアクセスの橋を提供し、プロトコルはネットワーク上で実行されます。与信、紹介、Reserva はお客さまの居住国で規制されている場合があります。許可された場所でのみアプリを使う責任はお客さまにあります。これらの文書は情報であり、免許でも法的助言でもなく、すべての国でサービスが許可されていることを保証するものではありません。',
    ],
    [
      'サービスの限界',
      '当方はお客さまの連絡先を通じても脅しによっても徴収しません。支払いの遅延は、お客さまが追いつくまでネットワーク上の評判と利益に影響します。ネットワークの規則または法律が求める場合、プロトコルを一時停止したり申請を拒否したりできます。',
    ]
  ),
  de: sections(
    [
      'Daten auf diesem Telefon und im öffentlichen Netzwerk',
      'Die 24-Wörter-Phrase ist der Schlüssel Ihres Kontos. Sie bleibt in der Sicherung, die Sie anlegen; sie wird nicht ins Netz geschrieben. PIN, Fingerabdruck und Passwort entsperren nur dieses Telefon. Adressen, Kredit, Ruf, Einladungen und Reserva-Sperren bleiben im öffentlichen Netz. Das Profilbild kann auf diesem Telefon bleiben; es wird nicht in unsere Dateien gesendet.',
    ],
    [
      'Berechtigungen und Dritte',
      'Die App kann Zugriff auf die Galerie für das Profilbild, auf Benachrichtigungen für Zahlungshinweise und auf die Biometrie zum Entsperren dieses Telefons anfragen. Wenn Sie eine externe Wallet verknüpfen, gelten auch die Richtlinien dieses Dienstes und seiner Verbindungsschicht. Wir verkaufen Ihre Daten nicht, lesen Ihr Adressbuch nicht zum Eintreiben und verwenden Ihren Standort nicht zur Kreditgenehmigung.',
    ],
    [
      'Aufbewahrung, Kinder und Ihre Rechte',
      'Lokale Daten und das Benachrichtigungsregister werden nur gespeichert, solange das Konto sie benötigt. Was im öffentlichen Netz geschrieben ist, kann nicht gelöscht werden. Der Dienst ist nur für Personen ab 18 Jahren. Wir bedienen Minderjährige nicht wissentlich.',
    ],
    [
      'Änderungen dieser Richtlinie',
      'Wenn sich diese Richtlinie wesentlich ändert, bittet die App Sie, die neue Version zu lesen und zu akzeptieren, bevor Sie fortfahren.',
    ],
    [
      'Reserva',
      'Reserva bindet LUSD 30 Tage. Der gebundene Betrag kehrt am Ende des Zeitraums auf Ihr Konto zurück. Verfügt die Reserva-Rückstellung über Mittel, kann für diese Tage eine geschätzte Rendite von bis zu 12 % jährlich hinzugefügt werden; diese Rendite ist nicht garantiert und kann null sein. Reserva ist keine Bankeinlage, keine Festanlage und kein Anlageprodukt. Die Bindung ist ab Stufe 10 möglich.',
    ],
    [
      'Gemeinschaftsfonds und Spenden',
      'LUSD, das in den gemeinsamen Fonds gelangt, bleibt dort unveränderlich zur Finanzierung der Kredite. Ein Beitrag oder eine Spende ist kein Produkt, das man abheben kann. Spenden ist freiwillig: Es geht an den Projektfonds für dessen Wachstum und gelangt nicht in den gemeinsamen Fonds. Innerhalb der App gibt es keine Käufe: Der Wert bewegt sich im öffentlichen Netz.',
    ],
    [
      'Risiken und das Recht Ihres Landes',
      'Der Wert von LUSD und die Netzgebühren können sich ändern. Überweisungen im Netz sind unveränderlich. Wenn Sie die Sicherungsphrase verlieren, verlieren Sie den Zugang zu Ihrem Konto. Quatrivium Finance bietet die Zugangsbrücke; das Protokoll läuft im Netz. Kredit, Empfehlungen und Reserva können in dem Land geregelt sein, in dem Sie wohnen. Sie sind dafür verantwortlich, die App nur dort zu nutzen, wo es erlaubt ist. Diese Texte sind informativ; sie sind keine Lizenz, keine Rechtsberatung und garantieren nicht, dass der Dienst in allen Ländern autorisiert ist.',
    ],
    [
      'Grenzen des Dienstes',
      'Wir treiben nicht über Ihre Kontakte und nicht mit Drohungen ein. Zahlungsverzug beeinflusst Ihren Ruf im Netz und Ihre Vorteile, bis Sie aufholen. Wir können das Protokoll pausieren oder einen Antrag ablehnen, wenn die Regeln des Netzes oder das Gesetz es verlangen.',
    ]
  ),
  ko: sections(
    [
      '이 휴대폰과 공개 네트워크의 데이터',
      '24단어 문구는 계정의 열쇠입니다. 회원님이 만든 백업에 남으며 네트워크에 쓰이지 않습니다. PIN, 지문, 비밀번호는 이 휴대폰만 잠금 해제합니다. 주소, 신용, 평판, 초대, Reserva 잠금은 공개 네트워크에 남습니다. 프로필 사진은 이 휴대폰에 남을 수 있으며 저희 파일로 전송되지 않습니다.',
    ],
    [
      '권한과 제3자',
      '앱은 프로필 사진을 위한 갤러리, 결제 알림을 위한 알림, 이 휴대폰 잠금 해제를 위한 생체 인증에 대한 접근을 요청할 수 있습니다. 외부 지갑을 연결하면 그 서비스와 연결 계층의 정책도 적용됩니다. 저희는 회원님의 데이터를 판매하지 않고, 추심을 위해 연락처를 읽지 않으며, 신용 승인에 위치를 사용하지 않습니다.',
    ],
    [
      '보관, 아동 및 귀하의 권리',
      '로컬 데이터와 알림 기록은 계정이 필요로 하는 동안에만 보관됩니다. 공개 네트워크에 쓰인 내용은 지울 수 없습니다. 서비스는 18세 이상만 이용할 수 있습니다. 저희는 알면서 미성년자에게 서비스를 제공하지 않습니다.',
    ],
    [
      '이 정책의 변경',
      '이 정책이 중요한 방식으로 바뀌면 앱은 계속하기 전에 새 버전을 읽고 수락하도록 요청합니다.',
    ],
    [
      '리저브',
      'Reserva는 LUSD를 30일 동안 잠글 수 있습니다. 잠긴 금액은 기간이 끝나면 계정으로 돌아옵니다. Reserva 적립금에 자금이 있으면 그 기간에 연 최대 12 %의 추정 수익이 더해질 수 있습니다. 그 수익은 보장되지 않으며 0일 수 있습니다. Reserva는 은행 예금도, 정기 예금도, 투자 상품도 아닙니다. 10등급부터 잠글 수 있습니다.',
    ],
    [
      '공동 기금과 기부',
      '공동 기금에 들어온 LUSD는 신용을 조달하기 위해 불변으로 그곳에 남습니다. 납입이나 기부는 인출할 수 있는 상품이 아닙니다. 기부는 자발적이며 프로젝트 기금의 성장을 위해 쓰이고 공동 기금에는 들어가지 않습니다. 앱 안에는 구매가 없습니다. 가치는 공개 네트워크에서 이동합니다.',
    ],
    [
      '위험과 거주 국가의 법',
      'LUSD와 네트워크 수수료의 가치는 변할 수 있습니다. 네트워크의 이체는 불변입니다. 백업 문구를 잃으면 계정에 대한 접근을 잃습니다. Quatrivium Finance는 접근의 다리를 제공하며 프로토콜은 네트워크에서 실행됩니다. 신용, 추천, Reserva는 회원님이 거주하는 국가에서 규제될 수 있습니다. 허용된 곳에서만 앱을 사용할 책임은 회원님에게 있습니다. 이 문서는 정보이며 라이선스도 법적 조언도 아니고 모든 국가에서 서비스가 허가됨을 보장하지 않습니다.',
    ],
    [
      '서비스의 한계',
      '저희는 회원님의 연락처를 통해서도 협박을 통해서도 징수하지 않습니다. 지불 지연은 회원님이 따라잡을 때까지 네트워크 평판과 혜택에 영향을 줍니다. 네트워크 규칙이나 법이 요구하면 프로토콜을 일시 중지하거나 신청을 거부할 수 있습니다.',
    ]
  ),
  tr: sections(
    [
      'Bu telefondaki ve herkese açık ağdaki veriler',
      '24 kelimelik ifade hesabınızın anahtarıdır. Yaptığınız yedekte kalır; ağa yazılmaz. PIN, parmak izi ve parola yalnızca bu telefonun kilidini açar. Adresler, kredi, itibar, davetler ve Reserva kilitleri herkese açık ağda kalır. Profil fotoğrafı bu telefonda kalabilir; dosyalarımıza gönderilmez.',
    ],
    [
      'İzinler ve üçüncü taraflar',
      'Uygulama profil fotoğrafı için galeriye, ödeme uyarıları için bildirimlere ve bu telefonun kilidini açmak için biyometriye erişim isteyebilir. Harici bir cüzdan bağlarsanız o hizmetin ve bağlantı katmanının politikaları da geçerlidir. Verilerinizi satmayız, tahsilat için kişilerinizi okumayız ve kredi onayı için konumunuzu kullanmayız.',
    ],
    [
      'Saklama, çocuklar ve haklarınız',
      'Yerel veriler ve bildirim kaydı yalnızca hesabın ihtiyaç duyduğu sürece saklanır. Herkese açık ağa yazılan silinemez. Hizmet yalnızca 18 yaş ve üzeri içindir. Reşit olmayanlara bilerek hizmet vermeyiz.',
    ],
    [
      'Bu politikanın değişiklikleri',
      'Bu politika önemli biçimde değişirse uygulama devam etmeden önce yeni sürümü okuyup kabul etmenizi ister.',
    ],
    [
      'Rezerv',
      'Reserva, LUSD’yi 30 gün süreyle kilitlemenizi sağlar. Kilitlenen tutar süre sonunda hesabınıza döner. Reserva karşılığında fon varsa o günler için yılda %12’ye kadar tahmini getiri eklenebilir; bu getiri garanti edilmez ve sıfır olabilir. Reserva banka mevduatı, vadeli hesap ya da yatırım ürünü değildir. 10. düzeyden itibaren kilitlenebilir.',
    ],
    [
      'Ortak fon ve bağışlar',
      'Ortak fona giren LUSD kredileri finanse etmek için değişmez biçimde orada kalır. Katkı ya da bağış çekilebilir bir ürün değildir. Bağış isteğe bağlıdır: proje fonuna büyümesi için gider ve ortak fona girmez. Uygulama içinde satın alma yoktur: değer herkese açık ağda hareket eder.',
    ],
    [
      'Riskler ve yaşadığınız ülkenin hukuku',
      'LUSD’nin değeri ve ağ komisyonları değişebilir. Ağdaki transferler değişmezdir. Yedek ifadeyi kaybederseniz hesabınıza erişimi kaybedersiniz. Quatrivium Finance erişim köprüsünü sağlar; protokol ağda çalışır. Kredi, referanslar ve Reserva, ikamet ettiğiniz ülkede düzenlenmiş olabilir. Uygulamayı yalnızca izin verilen yerde kullanmak sizin sorumluluğunuzdadır. Bu metinler bilgilendiricidir; lisans değildir, hukuki danışmanlık değildir ve hizmetin tüm ülkelerde yetkili olduğunu garanti etmez.',
    ],
    [
      'Hizmetin sınırları',
      'Kişileriniz üzerinden ya da tehditlerle tahsilat yapmayız. Ödeme gecikmesi, açığa kapanana kadar ağdaki itibarınızı ve avantajlarınızı etkiler. Ağın kuralları ya da yasa gerektirirse protokolü duraklatabilir veya bir talebi reddedebiliriz.',
    ]
  ),
  vi: sections(
    [
      'Dữ liệu trên điện thoại này và trên mạng công khai',
      'Cụm 24 từ là chìa khóa của tài khoản quý vị. Nó nằm trong bản sao lưu quý vị tạo; không được ghi lên mạng. PIN, vân tay và mật khẩu chỉ mở khóa điện thoại này. Địa chỉ, tín dụng, uy tín, lời mời và các khóa Dự trữ nằm trên mạng công khai. Ảnh hồ sơ có thể ở lại điện thoại này; không được gửi vào hồ sơ của chúng tôi.',
    ],
    [
      'Quyền truy cập và bên thứ ba',
      'Ứng dụng có thể yêu cầu quyền vào thư viện ảnh cho ảnh hồ sơ, thông báo cho cảnh báo thanh toán và sinh trắc học để mở khóa điện thoại này. Nếu quý vị liên kết ví ngoài, chính sách của dịch vụ đó và lớp kết nối của nó cũng áp dụng. Chúng tôi không bán dữ liệu của quý vị, không đọc danh bạ để thu nợ và không dùng vị trí để duyệt tín dụng.',
    ],
    [
      'Lưu giữ, trẻ em và quyền của bạn',
      'Dữ liệu cục bộ và nhật ký thông báo chỉ được lưu khi tài khoản cần đến. Những gì đã ghi trên mạng công khai không thể xóa. Dịch vụ chỉ dành cho người từ 18 tuổi trở lên. Chúng tôi không cố ý phục vụ người chưa thành niên.',
    ],
    [
      'Thay đổi chính sách này',
      'Nếu chính sách này thay đổi đáng kể, ứng dụng sẽ yêu cầu quý vị đọc và chấp nhận phiên bản mới trước khi tiếp tục.',
    ],
    [
      'Dự trữ',
      'Dự trữ cho phép khóa LUSD trong 30 ngày. Số tiền đã khóa trở lại tài khoản của quý vị khi kết thúc kỳ hạn. Nếu quỹ dự phòng của Dự trữ có tiền, có thể cộng thêm lợi suất ước tính tối đa 12 %/năm cho những ngày đó; lợi suất đó không được bảo đảm và có thể bằng không. Dự trữ không phải tiền gửi ngân hàng, không phải kỳ hạn cố định và không phải sản phẩm đầu tư. Có thể khóa từ cấp 10.',
    ],
    [
      'Quỹ chung và quyên góp',
      'LUSD đi vào quỹ chung ở lại đó một cách bất biến để tài trợ các khoản tín dụng. Góp hoặc quyên góp không phải là sản phẩm có thể rút. Quyên góp là tự nguyện: được dành cho quỹ dự án để phát triển và không vào quỹ chung. Không có mua hàng trong ứng dụng: giá trị di chuyển trên mạng công khai.',
    ],
    [
      'Rủi ro và luật nơi bạn sống',
      'Giá trị của LUSD và phí mạng có thể thay đổi. Các giao dịch chuyển trên mạng là bất biến. Nếu quý vị mất cụm từ sao lưu, quý vị mất quyền truy cập tài khoản. Quatrivium Finance cung cấp cầu nối truy cập; giao thức chạy trên mạng. Tín dụng, giới thiệu và Dự trữ có thể bị điều tiết tại quốc gia nơi quý vị cư trú. Quý vị chịu trách nhiệm sử dụng ứng dụng chỉ ở nơi được phép. Các văn bản này mang tính thông tin; chúng không phải là giấy phép, không phải tư vấn pháp lý và không bảo đảm dịch vụ được cấp phép ở mọi quốc gia.',
    ],
    [
      'Giới hạn dịch vụ',
      'Chúng tôi không thu qua danh bạ của quý vị hay bằng lời đe dọa. Chậm thanh toán ảnh hưởng đến uy tín trên mạng và quyền lợi của quý vị cho đến khi quý vị cập nhật. Chúng tôi có thể tạm dừng giao thức hoặc từ chối yêu cầu nếu quy tắc mạng hoặc pháp luật đòi hỏi.',
    ]
  ),
  it: sections(
    [
      'Dati su questo telefono e sulla rete pubblica',
      'La frase di 24 parole è la chiave del conto. Rimane nel backup che fa; non viene scritta sulla rete. PIN, impronta e password sbloccano solo questo telefono. Indirizzi, credito, reputazione, inviti e blocchi di Riserva restano sulla rete pubblica. La foto del profilo può restare su questo telefono; non viene inviata ai nostri archivi.',
    ],
    [
      'Permessi e terzi',
      'L’applicazione può chiedere accesso alla galleria per la foto del profilo, alle notifiche per gli avvisi di pagamento e alla biometria per sbloccare questo telefono. Se collega un portafoglio esterno, valgono anche le politiche di quel servizio e del relativo strato di connessione. Non vendiamo i suoi dati, non leggiamo la rubrica per riscuotere e non utilizziamo la sua posizione per approvare un credito.',
    ],
    [
      'Conservazione, minori e i suoi diritti',
      'I dati locali e il registro degli avvisi si conservano solo finché il conto ne ha bisogno. Quanto è scritto sulla rete pubblica non si cancella. Il servizio è solo per chi ha 18 anni o più. Non serviamo consapevolmente i minori.',
    ],
    [
      'Modifiche di questa informativa',
      'Se questa informativa cambia in modo rilevante, l’applicazione le chiederà di leggere e accettare la nuova versione prima di continuare.',
    ],
    [
      'Riserva',
      'Riserva permette di bloccare LUSD per 30 giorni. L’importo bloccato torna sul conto al termine del periodo. Se la provvista di Riserva dispone di fondi, può aggiungersi un rendimento stimato fino al 12 % annuo su quei giorni; tale rendimento non è garantito e può essere zero. Riserva non è un deposito bancario, né un vincolo a termine, né un prodotto di investimento. Il blocco è disponibile dal livello 10.',
    ],
    [
      'Fondo comune e donazioni',
      'Gli LUSD che entrano nel fondo comune restano lì in modo immutabile per finanziare i crediti. Apportare o donare non costituisce un prodotto che possa essere ritirato. Donare è volontario: si destina al fondo del progetto per la sua crescita e non entra nel fondo comune. Non ci sono acquisti dentro l’applicazione: il valore si muove sulla rete pubblica.',
    ],
    [
      'Rischi e la legge del suo Paese',
      'LUSD e le commissioni di rete possono cambiare di valore. I trasferimenti sulla rete sono immutabili. Se perde la frase di backup, perde l’accesso al conto. Quatrivium Finance offre il ponte di accesso; il protocollo gira sulla rete. Il credito, i referral e Riserva possono essere regolati nel Paese in cui risiede. È responsabile di usare l’applicazione solo dove è consentito. Questi testi sono informativi; non costituiscono una licenza, non sono consulenza legale e non garantiscono che il servizio sia autorizzato in tutti i Paesi.',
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
