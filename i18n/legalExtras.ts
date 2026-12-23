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
      'The 24-word phrase is the key to your account. It stays on this phone and in the backup you make; it is not written on the network. PIN, fingerprint and password only unlock this phone. Wallet addresses, credit, reputation, invitations and Reserva locks are written on a public network and can be seen by anyone who reads that network. A profile photo may stay on this phone; it is not sent to our files.',
    ],
    [
      'Permissions and third parties',
      'The app may ask for access to the gallery for the profile photo, notifications for payment alerts and biometrics to unlock this phone. If you link an external wallet, that wallet service and its connection layer apply their own policies. We do not sell your data, do not read your contacts to collect a debt and do not use location to approve credit.',
    ],
    [
      'Retention, children and your rights',
      'Local data and notice records are kept only while the account needs them. You may ask us to stop notices and to delete off-network copies. What is written on the public network cannot be erased. The service is only for people 18 or older. We do not knowingly serve children. Privacy: privacidad@quatriviumcredit.app',
    ],
    [
      'Changes to this policy',
      'If this policy changes in a material way, the app will ask you to read and accept the new version before you continue. The date of the version in force is shown when you accept. Version of 3 October 2026.',
    ],
    [
      'Reserva',
      'Reserva lets you lock LUSD for 30 days. The locked amount returns to your account when the period ends. If a separate provision has funds, an estimated yield of up to 12% a year may be added for those days. That yield is not guaranteed and can be zero. Reserva is not a bank deposit, not a fixed term and not an investment product. Locking is available from level 10.',
    ],
    [
      'Common fund and donations',
      'LUSD placed in the common fund stays there to lend. A contribution is not a product you can withdraw. Donations are voluntary, go to the project wallet and do not enter the fund. There are no purchases inside app: value moves on the public network.',
    ],
    [
      'Risks and the law where you live',
      'LUSD and network fees can change in value. Transfers on the network cannot be reversed. If you lose the recovery phrase, that account cannot be reopened. A high credit level may have no funds. Quatrivium Finance provides the application; the protocol runs on the network. Credit, referrals and Reserva may be regulated where you live. You are responsible for using the app only where you are allowed to do so. These texts are information, not a licence, not legal advice and not a promise that the service is authorised in every country.',
    ],
    [
      'Limits of the service',
      'We do not collect through your contacts or with threats. Late payment affects on-network reputation until you catch up. We may pause the protocol or refuse a request if the rules of the network or the law require it. Support: soporte@quatriviumcredit.app',
    ]
  ),
  es: sections(
    [
      'Datos en este teléfono y en la red pública',
      'La frase de 24 palabras es la llave de su cuenta. Queda en este teléfono y en el respaldo que usted haga; no se escribe en la red. PIN, huella y contraseña solo desbloquean este teléfono. Las direcciones, el crédito, la reputación, las invitaciones y los bloqueos de Reserva quedan en la red pública. La foto de perfil puede permanecer en este teléfono; no se envía a nuestros archivos.',
    ],
    [
      'Permisos y terceros',
      'La aplicación puede pedir acceso a la galería para la foto de perfil, notificaciones para los avisos de pago y biometría para desbloquear este teléfono. Si vincula una billetera externa, rigen también las políticas de ese servicio y de su capa de conexión. No vendemos sus datos, no leemos su agenda para cobrar y no usamos su ubicación para aprobar un crédito.',
    ],
    [
      'Conservación, menores y derechos',
      'Los datos locales y el registro de avisos se guardan solo mientras la cuenta los necesite. Puede pedirnos que dejemos de avisar y que borremos las copias fuera de la red. Lo escrito en la red pública no se puede borrar. El servicio es solo para mayores de 18 años. No atendemos a menores a sabiendas. Privacidad: privacidad@quatriviumcredit.app',
    ],
    [
      'Cambios de esta política',
      'Si esta política cambia de forma relevante, la aplicación le pedirá leer y aceptar la nueva versión antes de continuar. La fecha de la versión vigente se muestra al aceptar. Versión del 3 de octubre de 2026.',
    ],
    [
      'Reserva',
      'Reserva permite bloquear LUSD durante 30 días. El monto bloqueado vuelve a su cuenta al terminar el periodo. Si una provisión aparte tiene fondos, puede sumarse un rendimiento estimado de hasta el 12% anual sobre esos días. Ese rendimiento no está garantizado y puede ser cero. Reserva no es un depósito bancario, no es un plazo fijo y no es un producto de inversión. Se puede bloquear desde el nivel 10.',
    ],
    [
      'Fondo común y donaciones',
      'El LUSD que entra al fondo común permanece ahí para prestar. Aportar no es un producto que se pueda retirar. Donar es voluntario, va a la billetera del proyecto y no entra al fondo. No hay compras dentro de app: el valor se mueve en la red pública.',
    ],
    [
      'Riesgos y la ley de su país',
      'LUSD y las comisiones de red pueden cambiar de valor. Las transferencias en la red no se deshacen. Si pierde la frase de respaldo, esa cuenta no se reabre. Un nivel alto de crédito puede no tener fondos. Quatrivium Finance pone la aplicación; el protocolo se ejecuta en la red. El crédito, los referidos y Reserva pueden estar regulados donde usted vive. Usted es responsable de usar la aplicación solo donde le esté permitido. Estos textos informan; no son una licencia, no son asesoría legal y no prometen que el servicio esté autorizado en todos los países.',
    ],
    [
      'Límites del servicio',
      'No cobramos a través de sus contactos ni con amenazas. El retraso afecta la reputación en la red hasta ponerse al día. Podemos pausar el protocolo o rechazar una solicitud si las reglas de la red o la ley lo exigen. Atención: soporte@quatriviumcredit.app',
    ]
  ),
  zh: sections(
    [
      '本手机与公开网络上的数据',
      '24 个词是账户钥匙，留在本手机和您的备份中，不写入网络。PIN、指纹和密码只用于解锁本手机。钱包地址、信贷、声誉、邀请与储备锁定写入公开网络，任何查阅该网络的人都能看见。头像可留在本手机；不会发送到我们的档案。',
    ],
    [
      '权限与第三方',
      '应用可能请求访问图库以设置头像、访问通知以发送付款提醒，以及访问生物识别以解锁本机。若关联外部钱包，该钱包服务及其连接层适用其自身政策。我们不出售数据，不读取通讯录催收，也不用定位审批信贷。',
    ],
    [
      '保存期限、未成年人与权利',
      '本地数据和通知记录仅在账户需要时保存。您可要求我们停止通知并删除网络外副本。写入公开网络的内容无法删除。服务仅限 18 岁以上。我们不会在知情情况下向未成年人提供服务。隐私：privacidad@quatriviumcredit.app',
    ],
    [
      '本政策的变更',
      '若本政策发生重大变更，应用会要求您阅读并接受新版本后方可继续。接受时会显示生效版本日期。版本日期：2026 年 10 月 3 日。',
    ],
    [
      '储备',
      '储备可将 LUSD 锁定 30 天。期满后锁定金额退回账户。若另有资金池，可能就这些天数加算最高约每年 12% 的预估收益。该收益不保证，可为零。储备不是银行存款、不是定期、也不是投资产品。自 10 级起可锁定。',
    ],
    [
      '共同基金与捐赠',
      '进入共同基金的 LUSD 留作放贷。出资不是可赎回产品。捐赠出于自愿，进入项目钱包，不进入基金。没有应用内购：价值在公开网络上流动。',
    ],
    [
      '风险与所在地法律',
      'LUSD 与网络手续费可能波动。网络转账不可撤销。若丢失恢复短语，该账户无法重开。高等级可能没有资金。Quatrivium Finance 提供应用，协议在网络上执行。信贷、推荐与储备在您居住地可能受监管。您须仅在被允许的地方使用本应用。这些文本仅供说明，不是许可、不是法律意见，也不保证服务在各国均获授权。',
    ],
    [
      '服务限制',
      '我们不会通过通讯录或威胁催收。逾期会影响网络声誉，直至结清。若网络规则或法律要求，我们可暂停协议或拒绝申请。支持：soporte@quatriviumcredit.app',
    ]
  ),
  hi: sections(
    [
      'इस उपकरण और सार्वजनिक नेटवर्क पर डेटा',
      '24 शब्द खाते की कुंजी हैं। ये इस फ़ोन और आपके बैकअप में रहते हैं; नेटवर्क पर नहीं लिखे जाते। पिन, फ़िंगरप्रिंट और पासवर्ड केवल यह फ़ोन खोलते हैं। बटुआ पता, ऋण, प्रतिष्ठा, आमंत्रण और रिज़र्व लॉक सार्वजनिक नेटवर्क पर लिखे जाते हैं और जो उसे पढ़े वह देख सकता है। प्रोफ़ाइल फ़ोटो इस फ़ोन पर रह सकती है; हमारी फाइलों में नहीं भेजी जाती।',
    ],
    [
      'अनुमतियाँ और तृतीय पक्ष',
      'ऐप प्रोफ़ाइल फ़ोटो के लिए गैलरी, भुगतान सूचनाओं के लिए नोटिफ़िकेशन और फ़ोन खोलने के लिए बायोमेट्रिक्स माँग सकती है। बाहरी बटुआ जोड़ने पर उस सेवा और उसकी कनेक्शन परत की नीतियाँ भी लागू होती हैं। हम डेटा नहीं बेचते, वसूली के लिए संपर्क नहीं पढ़ते और ऋण मंज़ूर करने के लिए स्थान का उपयोग नहीं करते।',
    ],
    [
      'अवधि, नाबालिग और आपके अधिकार',
      'स्थानीय डेटा और सूचना अभिलेख केवल तब रखे जाते हैं जब खाते को आवश्यकता हो। आप हमसे सूचनाएँ रोकने और नेटवर्क के बाहर की प्रतियाँ मिटाने को कह सकते हैं। सार्वजनिक नेटवर्क पर लिखा मिटाया नहीं जा सकता। सेवा केवल 18 वर्ष या अधिक के लिए है। हम जानबूझकर बच्चों को सेवा नहीं देते। गोपनीयता: privacidad@quatriviumcredit.app',
    ],
    [
      'इस नीति में परिवर्तन',
      'यदि नीति में महत्वपूर्ण बदलाव हो, तो ऐप जारी रखने से पहले नया संस्करण पढ़कर स्वीकार करने को कहेगी। स्वीकार करते समय प्रभावी तिथि दिखती है। संस्करण: 3 अक्टूबर 2026।',
    ],
    [
      'रिज़र्व',
      'रिज़र्व LUSD को 30 दिन बाँधता है। अवधि समाप्त पर राशि खाते में लौटती है। यदि अलग निधि हो तो उन दिनों पर वार्षिक लगभग 12% तक अनुमानित प्रतिफल जुड़ सकता है। वह प्रतिफल गारंटी नहीं और शून्य हो सकता है। रिज़र्व बैंक जमा, सावधि या निवेश उत्पाद नहीं है। स्तर 10 से बाँधा जा सकता है।',
    ],
    [
      'साझा कोष और दान',
      'साझा कोष में गया LUSD उधार देने रहता है। अंशदान निकालने योग्य उत्पाद नहीं है। दान स्वैच्छिक है, परियोजना बटुए में जाता है, कोष में नहीं। app में खरीदारी नहीं: मूल्य सार्वजनिक नेटवर्क पर चलता है।',
    ],
    [
      'जोखिम और आपके देश का कानून',
      'LUSD और नेटवर्क शुल्क बदल सकते हैं। नेटवर्क अंतरण उल्टे नहीं होते। वाक्य खोएँ तो वह खाता नहीं खुलता। ऊँचे स्तर पर धन न हो। Quatrivium Finance ऐप देती है; प्रोटोकॉल नेटवर्क पर चलता है। ऋण, आमंत्रण और रिज़र्व आपके देश में विनियमित हो सकते हैं। आप केवल जहाँ अनुमति हो वहीं ऐप उपयोग के लिए जिम्मेदार हैं। ये पाठ जानकारी हैं; लाइसेंस, कानूनी सलाह या हर देश में अनुमति का वादा नहीं।',
    ],
    [
      'सेवा की सीमाएँ',
      'संपर्कों या धमकी से वसूली नहीं। देरी नेटवर्क प्रतिष्ठा को प्रभावित करती है जब तक चालू न हों। नेटवर्क नियमों या कानून की माँग हो तो हम प्रोटोकॉल रोक या अनुरोध अस्वीकार कर सकते हैं। सहायता: soporte@quatriviumcredit.app',
    ]
  ),
  ar: sections(
    [
      'البيانات على هذا الجهاز وعلى الشبكة العامة',
      'عبارة الـ24 كلمة مفتاح حسابك. تبقى على هذا الهاتف وفي نسختك الاحتياطية؛ لا تُكتب على الشبكة. رمز PIN والبصمة وكلمة المرور تفتح هذا الهاتف فقط. عناوين المحافظ والائتمان والسمعة والدعوات وأقفال الاحتياطي تُكتب على شبكة عامة ويمكن لمن يقرأها أن يراها. قد تبقى صورة الملف على هذا الهاتف؛ ولا تُرسل إلى ملفاتنا.',
    ],
    [
      'الأذونات والأطراف الثالثة',
      'قد تطلب التطبيق الوصول إلى المعرض لصورة الملف، والإشعارات لتنبيهات الدفع، والقياسات الحيوية لفتح هذا الهاتف. إذا ربطت محفظة خارجية تسري أيضاً سياسات تلك الخدمة وطبقة اتصالها. لا نبيع بياناتك، ولا نقرأ جهات الاتصال للتحصيل، ولا نستخدم الموقع للموافقة على ائتمان.',
    ],
    [
      'الاحتفاظ والأطفال وحقوقك',
      'تُحفظ البيانات المحلية وسجل التنبيهات فقط ما دام الحساب يحتاجها. يمكنك أن تطلب منا إيقاف التنبيهات وحذف النسخ خارج الشبكة. ما يُكتب على الشبكة العامة لا يمكن محوه. الخدمة فقط لمن هم في الـ18 أو أكبر. لا نخدم الأطفال عن علم. الخصوصية: privacidad@quatriviumcredit.app',
    ],
    [
      'التغييرات في هذه السياسة',
      'إذا تغيّرت هذه السياسة جوهرياً، ستطلب التطبيق قراءة النسخة الجديدة وقبولها قبل المتابعة. يظهر تاريخ النسخة السارية عند القبول. نسخة 3 أكتوبر 2026.',
    ],
    [
      'الاحتياطي',
      'يتيح الاحتياطي قفل LUSD لمدة 30 يوماً. يعود المبلغ المقفل إلى حسابك عند انتهاء المدة. إذا كان لدى تخصيص منفصل أموال، فقد يُضاف عائد مقدّر حتى 12% سنوياً لتلك الأيام. هذا العائد غير مضمون وقد يكون صفراً. الاحتياطي ليس وديعة بنكية ولا أجل ثابتاً ولا منتج استثمار. يمكن القفل من المستوى 10.',
    ],
    [
      'الصندوق المشترك والتبرعات',
      'يبقى LUSD الذي يدخل الصندوق المشترك فيه للإقراض. المساهمة ليست منتجاً قابلاً للسحب. التبرع تطوعي ويذهب إلى محفظة المشروع ولا يدخل الصندوق. لا مشتريات داخل التطبيق: القيمة تتحرك على الشبكة العامة.',
    ],
    [
      'المخاطر وقانون بلدك',
      'قد يتغيّر سعر LUSD ورسوم الشبكة. تحويلات الشبكة لا تُلغى. إذا فقدت عبارة الاسترداد فلا يُعاد فتح ذلك الحساب. قد لا يتوفر رصيد لمستوى عالٍ. Quatrivium Finance توفّر التطبيق؛ والبروتوكول يعمل على الشبكة. قد يخضع الائتمان والدعوات والاحتياطي للتنظيم حيث تعيش. أنت مسؤول عن استخدام التطبيق فقط حيث يُسمح لك. هذه النصوص معلومات؛ ليست ترخيصاً ولا استشارة قانونية ولا وعداً بأن الخدمة مرخّصة في كل بلد.',
    ],
    [
      'حدود الخدمة',
      'لا نحصّل عبر جهات الاتصال ولا عبر التهديد. يؤثر التأخير على السمعة في الشبكة حتى التسوية. يمكننا إيقاف البروتوكول أو رفض طلب إذا اقتضت قواعد الشبكة أو القانون. الدعم: soporte@quatriviumcredit.app',
    ]
  ),
  bn: sections(
    [
      'এই ফোন ও পাবলিক নেটওয়ার্কের ডেটা',
      '24 শব্দ অ্যাকাউন্টের চাবি। এগুলো এই ফোনে ও আপনার ব্যাকআপে থাকে; নেটওয়ার্কে লেখা হয় না। পিন, ফিঙ্গারপ্রিন্ট ও পাসওয়ার্ড শুধু এই ফোন খোলে। ওয়ালেট ঠিকানা, ঋণ, সুনাম, আমন্ত্রণ ও রিজার্ভ লক পাবলিক নেটওয়ার্কে লেখা হয় এবং যে পড়ে সে দেখতে পারে। প্রোফাইল ছবি এই ফোনে থাকতে পারে; আমাদের ফাইলে পাঠানো হয় না।',
    ],
    [
      'অনুমতি ও তৃতীয় পক্ষ',
      'অ্যাপটি প্রোফাইল ছবির জন্য গ্যালারি, পেমেন্ট সতর্কতার জন্য নোটিফিকেশন এবং ফোন খোলার জন্য বায়োমেট্রিক্স চাইতে পারে। বাইরের ওয়ালেট সংযুক্ত করলে তার সেবা ও সংযোগ স্তরের নীতিও প্রযোজ্য। আমরা ডেটা বিক্রি করি না, আদায়ের জন্য যোগাযোগ পড়ি না, এবং ঋণ অনুমোদনে অবস্থান ব্যবহার করি না।',
    ],
    [
      'সংরক্ষণ, শিশু ও আপনার অধিকার',
      'স্থানীয় ডেটা ও সতর্কতার রেকর্ড শুধু অ্যাকাউন্টের প্রয়োজন পর্যন্ত রাখা হয়। আপনি সতর্কতা বন্ধ ও নেটওয়ার্কের বাইরের কপি মুছতে বলতে পারেন। পাবলিক নেটওয়ার্কে লেখা মুছে ফেলা যায় না। সেবা শুধু ১৮ বছর বা তার বেশি বয়সীদের জন্য। আমরা জেনে শিশুদের সেবা দিই না। গোপনীয়তা: privacidad@quatriviumcredit.app',
    ],
    [
      'এই নীতির পরিবর্তন',
      'নীতিতে গুরুত্বপূর্ণ পরিবর্তন হলে, চালিয়ে যাওয়ার আগে অ্যাপ নতুন সংস্করণ পড়ে গ্রহণ করতে বলবে। গ্রহণের সময় বলবৎ সংস্করণের তারিখ দেখা যায়। সংস্করণ: ৩ অক্টোবর ২০২৬।',
    ],
    [
      'রিজার্ভ',
      'রিজার্ভ ৩০ দিনের জন্য LUSD লক করতে দেয়। মেয়াদ শেষে লক করা অঙ্ক ফেরত আসে। আলাদা তহবিলে অর্থ থাকলে সেই দিনগুলোর জন্য বছরে আনুমানিক ১২% পর্যন্ত যোগ হতে পারে। তা নিশ্চিত নয় এবং শূন্যও হতে পারে। রিজার্ভ ব্যাংক জমা, নির্দিষ্ট মেয়াদ বা বিনিয়োগ পণ্য নয়। স্তর ১০ থেকে লক করা যায়।',
    ],
    [
      'সাধারণ তহবিল ও দান',
      'সাধারণ তহবিলে ঢোকা LUSD ঋণ দেওয়ার জন্য থাকে। অংশ দেওয়া উত্তোলনযোগ্য পণ্য নয়। দান স্বেচ্ছায়, প্রকল্পের ওয়ালেটে যায়, তহবিলে নয়। অ্যাপে কেনাকাটা নেই: মূল্য পাবলিক নেটওয়ার্কে চলে।',
    ],
    [
      'ঝুঁকি ও আপনার দেশের আইন',
      'LUSD ও নেটওয়ার্ক ফি মান বদলাতে পারে। নেটওয়ার্ক স্থানান্তর ফেরানো যায় না। পুনরুদ্ধার বাক্যাংশ হারালে সেই অ্যাকাউন্ট আর খোলে না। উচ্চ স্তরে অর্থ না থাকতে পারে। Quatrivium Finance অ্যাপ দেয়; প্রোটোকল নেটওয়ার্কে চলে। ঋণ, রেফারেল ও রিজার্ভ আপনার দেশে নিয়ন্ত্রিত হতে পারে। আপনি শুধু অনুমোদিত জায়গায় অ্যাপ ব্যবহারের জন্য দায়ী। এই লেখা তথ্য; লাইসেন্স, আইনি পরামর্শ বা সব দেশে অনুমোদনের প্রতিশ্রুতি নয়।',
    ],
    [
      'সেবার সীমা',
      'আমরা যোগাযোগ বা হুমকির মাধ্যমে আদায় করি না। বিলম্ব নেটওয়ার্ক সুনামে প্রভাব ফেলে যতক্ষণ না নিয়মে ফেরেন। নেটওয়ার্কের নিয়ম বা আইন দাবি করলে প্রোটোকল স্থগিত বা অনুরোধ প্রত্যাখ্যান করতে পারি। সহায়তা: soporte@quatriviumcredit.app',
    ]
  ),
  pt: sections(
    [
      'Dados neste telefone e na rede pública',
      'A frase de 24 palavras é a chave da sua conta. Fica neste telefone e no backup que fizer; não é escrita na rede. PIN, impressão digital e palavra-passe só desbloqueiam este telefone. Endereços, crédito, reputação, convites e bloqueios de Reserva ficam na rede pública e podem ser vistos por quem a ler. A foto de perfil pode ficar neste telefone; não é enviada para os nossos ficheiros.',
    ],
    [
      'Permissões e terceiros',
      'A aplicação pode pedir acesso à galeria para a foto de perfil, notificações para os avisos de pagamento e biometria para desbloquear este telefone. Se vincular uma carteira externa, aplicam-se também as políticas desse serviço e da sua camada de ligação. Não vendemos os seus dados, não lemos a sua agenda para cobrar e não usamos a localização para aprovar crédito.',
    ],
    [
      'Conservação, menores e os seus direitos',
      'Os dados locais e o registo de avisos guardam-se só enquanto a conta precisar. Pode pedir-nos que paremos os avisos e que apaguemos as cópias fora da rede. O que está escrito na rede pública não se apaga. O serviço é só para maiores de 18 anos. Não atendemos menores de forma consciente. Privacidade: privacidad@quatriviumcredit.app',
    ],
    [
      'Alterações desta política',
      'Se esta política mudar de forma relevante, a aplicação pedirá para ler e aceitar a nova versão antes de continuar. A data da versão em vigor mostra-se ao aceitar. Versão de 3 de outubro de 2026.',
    ],
    [
      'Reserva',
      'A Reserva permite bloquear LUSD durante 30 dias. O montante bloqueado volta à conta no fim do período. Se uma provisão separada tiver fundos, pode acrescer-se um rendimento estimado até 12% anual sobre esses dias. Esse rendimento não é garantido e pode ser zero. A Reserva não é depósito bancário, não é prazo fixo nem produto de investimento. Pode bloquear desde o nível 10.',
    ],
    [
      'Fundo comum e donativos',
      'O LUSD que entra no fundo comum fica lá para emprestar. Aportar não é um produto que se possa levantar. Donar é voluntário, vai para a carteira do projeto e não entra no fundo. Não há compras dentro da aplicação: o valor move-se na rede pública.',
    ],
    [
      'Riscos e a lei do seu país',
      'O LUSD e as comissões de rede podem mudar de valor. As transferências na rede não se desfazem. Se perder a frase de recuperação, essa conta não se reabre. Um nível alto pode não ter fundos. A Quatrivium Finance disponibiliza a aplicação; o protocolo corre na rede. O crédito, os convites e a Reserva podem estar regulados onde vive. É responsável por usar a aplicação só onde lhe é permitido. Estes textos informam; não são uma licença, não são aconselhamento jurídico e não prometem autorização em todos os países.',
    ],
    [
      'Limites do serviço',
      'Não cobramos através dos seus contactos nem com ameaças. O atraso afeta a reputação na rede até regularizar. Podemos pausar o protocolo ou recusar um pedido se as regras da rede ou a lei o exigirem. Assistência: soporte@quatriviumcredit.app',
    ]
  ),
  ru: sections(
    [
      'Данные на этом телефоне и в публичной сети',
      'Фраза из 24 слов — ключ к вашему счёту. Она остаётся на этом телефоне и в вашей резервной копии; в сеть не записывается. PIN, отпечаток и пароль разблокируют только этот телефон. Адреса кошельков, кредит, репутация, приглашения и блокировки Резерва записываются в публичную сеть, и любой, кто её читает, их видит. Фото профиля может остаться на телефоне; в наши файлы оно не отправляется.',
    ],
    [
      'Разрешения и третьи стороны',
      'Приложение может запросить доступ к галерее для фото профиля, к уведомлениям для напоминаний о платежах и к биометрии для разблокировки телефона. Если вы привяжете внешний кошелёк, применяются также политики этого сервиса и его слоя подключения. Мы не продаём ваши данные, не читаем контакты для взыскания и не используем геолокацию для одобрения кредита.',
    ],
    [
      'Хранение, дети и ваши права',
      'Локальные данные и журнал уведомлений хранятся только пока они нужны счёту. Вы можете попросить остановить уведомления и удалить копии вне сети. То, что записано в публичной сети, стереть нельзя. Сервис только для лиц 18 лет и старше. Мы сознательно не обслуживаем детей. Конфиденциальность: privacidad@quatriviumcredit.app',
    ],
    [
      'Изменения этой политики',
      'Если политика существенно изменится, приложение попросит прочитать и принять новую версию до продолжения. Дата действующей версии показывается при принятии. Версия от 3 октября 2026 года.',
    ],
    [
      'Резерв',
      'Резерв позволяет заблокировать LUSD на 30 дней. Заблокированная сумма возвращается на счёт по окончании срока. Если в отдельном фонде есть средства, за эти дни может начисляться расчётная доходность до 12 % годовых. Эта доходность не гарантирована и может быть нулевой. Резерв не является банковским вкладом, срочным вкладом или инвестиционным продуктом. Блокировка доступна с уровня 10.',
    ],
    [
      'Общий фонд и пожертвования',
      'LUSD, поступающий в общий фонд, остаётся там для займов. Взнос не является продуктом, который можно вывести. Пожертвования добровольны, идут в кошелёк проекта и не входят в фонд. Внутри приложения покупок нет: стоимость движется в публичной сети.',
    ],
    [
      'Риски и закон вашей страны',
      'Стоимость LUSD и комиссии сети могут меняться. Переводы в сети необратимы. При утрате фразы восстановления этот счёт не открыть снова. На высоком уровне может не быть средств. Quatrivium Finance предоставляет приложение; протокол работает в сети. Кредит, приглашения и Резерв могут регулироваться в стране вашего проживания. Вы отвечаете за использование приложения только там, где это разрешено. Эти тексты — информация, не лицензия, не юридическая консультация и не обещание, что сервис разрешён во всех странах.',
    ],
    [
      'Ограничения сервиса',
      'Мы не взыскиваем через контакты или угрозы. Просрочка влияет на репутацию в сети до погашения. Мы можем приостановить протокол или отклонить заявку, если этого требуют правила сети или закон. Поддержка: soporte@quatriviumcredit.app',
    ]
  ),
  ur: sections(
    [
      'اس فون اور عوامی نیٹ ورک پر ڈیٹا',
      '24 الفاظ اکاؤنٹ کی کنجی ہیں۔ یہ اس فون اور آپ کے بیک اپ میں رہتے ہیں؛ نیٹ ورک پر نہیں لکھے جاتے۔ پن، فنگر پرنٹ اور پاس ورڈ صرف یہ فون کھولتے ہیں۔ والیٹ پتے، قرض، ساکھ، دعوتیں اور ریزرو لاک عوامی نیٹ ورک پر لکھے جاتے ہیں اور جو اسے پڑھے وہ دیکھ سکتا ہے۔ پروفائل تصویر اس فون پر رہ سکتی ہے؛ ہماری فائلوں میں نہیں بھیجی جاتی۔',
    ],
    [
      'اجازتیں اور فریق ثالث',
      'ایپ پروفائل تصویر کے لیے گیلری، ادائیگی کی اطلاع کے لیے نوٹیفکیشن اور فون کھولنے کے لیے بایومیٹرکس مانگ سکتی ہے۔ بیرونی والیٹ منسلک کرنے پر اس سروس اور اس کی کنکشن تہہ کی پالیسیاں بھی لاگو ہوتی ہیں۔ ہم ڈیٹا نہیں بیچتے، وصولی کے لیے رابطے نہیں پڑھتے اور قرض منظور کرنے کے لیے لوکیشن استعمال نہیں کرتے۔',
    ],
    [
      'محفوظ رکھنا، بچے اور آپ کے حقوق',
      'مقامی ڈیٹا اور اطلاع کا ریکارڈ صرف اس وقت تک رکھا جاتا ہے جب تک اکاؤنٹ کو ضرورت ہو۔ آپ ہم سے اطلاع بند کرنے اور نیٹ ورک سے باہر کی نقلیں مٹانے کو کہہ سکتے ہیں۔ عوامی نیٹ ورک پر لکھا مٹایا نہیں جا سکتا۔ سروس صرف 18 سال یا زیادہ عمر کے لیے ہے۔ ہم جان بوجھ کر بچوں کو سروس نہیں دیتے۔ رازداری: privacidad@quatriviumcredit.app',
    ],
    [
      'اس پالیسی میں تبدیلیاں',
      'اگر پالیسی میں اہم تبدیلی ہو، تو جاری رکھنے سے پہلے ایپ نئی نسخہ پڑھ کر قبول کرنے کو کہے گی۔ قبول کرتے وقت نافذ نسخہ کی تاریخ دکھائی جاتی ہے۔ نسخہ: 3 اکتوبر 2026۔',
    ],
    [
      'ریزرو',
      'ریزرو 30 دن کے لیے LUSD بلاک کرنے دیتا ہے۔ مدت ختم ہونے پر بلاک رقم واپس اکاؤنٹ میں آتی ہے۔ اگر الگ فنڈ میں رقم ہو تو ان دنوں پر سالانہ تقریباً 12% تک تخمینی منافع شامل ہو سکتا ہے۔ وہ منافع ضمانتی نہیں اور صفر بھی ہو سکتا ہے۔ ریزرو بینک ڈپازٹ، مقررہ مدت یا سرمایہ کاری کی مصنوع نہیں۔ درجہ 10 سے بلاک کیا جا سکتا ہے۔',
    ],
    [
      'مشترکہ فنڈ اور عطیات',
      'مشترکہ فنڈ میں آنے والا LUSD قرض دینے کے لیے رہتا ہے۔ حصہ دینا نکالنے والی مصنوع نہیں۔ عطیہ رضاکارانہ ہے، منصوبے کے والیٹ میں جاتا ہے، فنڈ میں نہیں۔ ایپ میں خریداری نہیں: قیمت عوامی نیٹ ورک پر چلتی ہے۔',
    ],
    [
      'خطرات اور آپ کے ملک کا قانون',
      'LUSD اور نیٹ ورک فیس قیمت بدل سکتے ہیں۔ نیٹ ورک کی منتقلی واپس نہیں ہوتی۔ ریکوری جملہ کھو جائے تو وہ اکاؤنٹ دوبارہ نہیں کھلتا۔ اعلیٰ درجے پر رقم نہ ہو سکتی ہے۔ Quatrivium Finance ایپ دیتی ہے؛ پروٹوکول نیٹ ورک پر چلتا ہے۔ قرض، ریفرل اور ریزرو آپ کے ملک میں ضابطے کے تحت ہو سکتے ہیں۔ آپ صرف اجازت والی جگہ ایپ استعمال کرنے کے ذمہ دار ہیں۔ یہ تحریریں معلومات ہیں؛ لائسنس، قانونی مشورہ یا ہر ملک میں اجازت کا وعدہ نہیں۔',
    ],
    [
      'سروس کی حدود',
      'ہم رابطوں یا دھمکی سے وصولی نہیں کرتے۔ تاخیر نیٹ ورک ساکھ پر اثر ڈالتی ہے جب تک باقاعدہ نہ ہوں۔ نیٹ ورک قواعد یا قانون طلب کرے تو ہم پروٹوکول روک یا درخواست رد کر سکتے ہیں۔ معاونت: soporte@quatriviumcredit.app',
    ]
  ),
  id: sections(
    [
      'Data di ponsel ini dan di jaringan publik',
      'Frasa 24 kata adalah kunci akun Anda. Frasa itu tetap di ponsel ini dan di cadangan yang Anda buat; tidak ditulis di jaringan. PIN, sidik jari, dan kata sandi hanya membuka ponsel ini. Alamat dompet, kredit, reputasi, undangan, dan kunci Reserva ditulis di jaringan publik dan dapat dilihat siapa pun yang membacanya. Foto profil dapat tetap di ponsel ini; tidak dikirim ke berkas kami.',
    ],
    [
      'Izin dan pihak ketiga',
      'Aplikasi dapat meminta akses ke galeri untuk foto profil, notifikasi untuk pengingat pembayaran, dan biometrik untuk membuka ponsel ini. Jika Anda menghubungkan dompet eksternal, kebijakan layanan dompet itu dan lapisan koneksinya juga berlaku. Kami tidak menjual data Anda, tidak membaca kontak untuk menagih, dan tidak memakai lokasi untuk menyetujui kredit.',
    ],
    [
      'Penyimpanan, anak-anak, dan hak Anda',
      'Data lokal dan catatan notifikasi disimpan hanya selama akun membutuhkannya. Anda dapat meminta kami menghentikan notifikasi dan menghapus salinan di luar jaringan. Yang ditulis di jaringan publik tidak dapat dihapus. Layanan hanya untuk usia 18 tahun ke atas. Kami tidak dengan sengaja melayani anak-anak. Privasi: privacidad@quatriviumcredit.app',
    ],
    [
      'Perubahan kebijakan ini',
      'Jika kebijakan ini berubah secara material, aplikasi akan meminta Anda membaca dan menyetujui versi baru sebelum melanjutkan. Tanggal versi yang berlaku ditampilkan saat menyetujui. Versi 3 Oktober 2026.',
    ],
    [
      'Reserva',
      'Reserva memungkinkan penguncian LUSD selama 30 hari. Jumlah yang dikunci kembali ke akun Anda saat periode berakhir. Jika provisi terpisah memiliki dana, imbal hasil perkiraan hingga 12% per tahun dapat ditambahkan untuk hari-hari itu. Imbal hasil itu tidak dijamin dan bisa nol. Reserva bukan simpanan bank, bukan deposito berjangka, dan bukan produk investasi. Penguncian tersedia mulai level 10.',
    ],
    [
      'Dana bersama dan donasi',
      'LUSD yang masuk dana bersama tetap di sana untuk dipinjamkan. Setoran bukan produk yang dapat ditarik. Donasi bersifat sukarela, masuk ke dompet proyek, dan tidak masuk dana. Tidak ada pembelian di dalam aplikasi: nilai bergerak di jaringan publik.',
    ],
    [
      'Risiko dan hukum di tempat Anda tinggal',
      'Nilai LUSD dan biaya jaringan dapat berubah. Transfer di jaringan tidak dapat dibatalkan. Jika Anda kehilangan frasa pemulihan, akun itu tidak dapat dibuka kembali. Level tinggi mungkin tidak punya dana. Quatrivium Finance menyediakan aplikasi; protokol berjalan di jaringan. Kredit, referensi, dan Reserva dapat diatur di tempat Anda tinggal. Anda bertanggung jawab memakai aplikasi hanya di tempat yang diizinkan. Teks ini informasi, bukan lisensi, bukan nasihat hukum, dan bukan janji bahwa layanan berizin di semua negara.',
    ],
    [
      'Batas layanan',
      'Kami tidak menagih melalui kontak atau ancaman. Keterlambatan memengaruhi reputasi di jaringan sampai Anda mengejar. Kami dapat menjeda protokol atau menolak permintaan jika aturan jaringan atau hukum mensyaratkannya. Dukungan: soporte@quatriviumcredit.app',
    ]
  ),
  fr: sections(
    [
      'Données sur ce téléphone et sur le réseau public',
      'La phrase de 24 mots est la clé de votre compte. Elle reste sur ce téléphone et dans la sauvegarde que vous faites ; elle n’est pas inscrite sur le réseau. PIN, empreinte et mot de passe ne déverrouillent que ce téléphone. Les adresses, le crédit, la réputation, les invitations et les blocages de Réserve sont inscrits sur le réseau public et visibles par ceux qui le consultent. La photo de profil peut rester sur ce téléphone ; elle n’est pas envoyée dans nos fichiers.',
    ],
    [
      'Autorisations et tiers',
      'L’application peut demander l’accès à la galerie pour la photo de profil, aux notifications pour les rappels de paiement et à la biométrie pour déverrouiller ce téléphone. Si vous associez un portefeuille externe, les politiques de ce service et de sa couche de connexion s’appliquent aussi. Nous ne vendons pas vos données, ne lisons pas vos contacts pour recouvrer et n’utilisons pas votre position pour approuver un crédit.',
    ],
    [
      'Conservation, mineurs et vos droits',
      'Les données locales et le registre des notifications sont conservés seulement le temps nécessaire au compte. Vous pouvez nous demander d’arrêter les notifications et de supprimer les copies hors réseau. Ce qui est inscrit sur le réseau public ne s’efface pas. Le service est réservé aux 18 ans et plus. Nous ne servons pas sciemment les mineurs. Confidentialité : privacidad@quatriviumcredit.app',
    ],
    [
      'Modifications de cette politique',
      'Si cette politique change de manière importante, l’application vous demandera de lire et d’accepter la nouvelle version avant de continuer. La date de la version en vigueur s’affiche à l’acceptation. Version du 3 octobre 2026.',
    ],
    [
      'Réserve',
      'La Réserve permet de bloquer des LUSD pendant 30 jours. Le montant bloqué revient sur votre compte à la fin de la période. Si une provision séparée dispose de fonds, un rendement estimé jusqu’à 12 % par an peut s’ajouter pour ces jours. Ce rendement n’est pas garanti et peut être nul. La Réserve n’est ni un dépôt bancaire, ni un placement à terme, ni un produit d’investissement. Le blocage est possible à partir du niveau 10.',
    ],
    [
      'Fonds commun et dons',
      'Les LUSD entrés dans le fonds commun y restent pour prêter. Un apport n’est pas un produit que l’on peut retirer. Les dons sont volontaires, vont au portefeuille du projet et n’entrent pas dans le fonds. Pas d’achats dans l’application : la valeur circule sur le réseau public.',
    ],
    [
      'Risques et loi de votre pays',
      'La valeur du LUSD et les frais du réseau peuvent varier. Les transferts sur le réseau ne s’annulent pas. Si vous perdez la phrase de récupération, ce compte ne se rouvre pas. Un niveau élevé peut manquer de fonds. Quatrivium Finance fournit l’application ; le protocole s’exécute sur le réseau. Le crédit, les parrainages et la Réserve peuvent être réglementés là où vous vivez. Vous êtes responsable d’utiliser l’application uniquement là où vous y êtes autorisé. Ces textes sont des informations ; ce ne sont ni une licence, ni un conseil juridique, ni une promesse d’autorisation dans tous les pays.',
    ],
    [
      'Limites du service',
      'Nous ne recouvrons pas par vos contacts ni par des menaces. Le retard affecte la réputation sur le réseau jusqu’à régularisation. Nous pouvons suspendre le protocole ou refuser une demande si les règles du réseau ou la loi l’exigent. Assistance : soporte@quatriviumcredit.app',
    ]
  ),
  ja: sections(
    [
      'この端末と公開ネットワーク上のデータ',
      '24語のフレーズは口座の鍵です。この携帯電話とお客様のバックアップに残り、ネットワークには書き込まれません。PIN、指紋、パスワードはこの携帯電話のロック解除にのみ使います。ウォレットアドレス、与信、評判、招待、リザーブのロックは公開ネットワークに書き込まれ、閲覧する誰でも見られます。プロフィール写真はこの携帯電話に残ることがあり、当社のファイルには送られません。',
    ],
    [
      '権限と第三者',
      'アプリはプロフィール写真のためにギャラリー、支払い通知のために通知、この携帯電話のロック解除のために生体認証を求めることがあります。外部ウォレットを連携すると、そのサービスの方針と接続層の方針も適用されます。当社はデータを販売せず、回収のために連絡先を読み取らず、与信承認に位置情報を使いません。',
    ],
    [
      '保存、未成年者、お客様の権利',
      'ローカルデータと通知の記録は口座が必要とする間だけ保存します。通知の停止とネットワーク外のコピーの削除を求めることができます。公開ネットワークに書かれたものは消せません。サービスは18歳以上のみです。未成年者に故意にサービスを提供しません。プライバシー：privacidad@quatriviumcredit.app',
    ],
    [
      'この方針の変更',
      'この方針に重要な変更がある場合、続行前に新しい版を読み、同意するようアプリが求めます。同意時に有効版の日付が表示されます。2026年10月3日版。',
    ],
    [
      'リザーブ',
      'リザーブは LUSD を30日間ロックします。期間終了時にロック額が口座に戻ります。別の準備金に資金があれば、その日数に年率最大12%の推定利回りが加算されることがあります。その利回りは保証されず、ゼロになることもあります。リザーブは銀行預金、定期預金、投資商品ではありません。レベル10からロックできます。',
    ],
    [
      '共通ファンドと寄付',
      '共通ファンドに入った LUSD は貸付のために残ります。拠出は引き出せる商品ではありません。寄付は任意で、プロジェクトのウォレットに入り、ファンドには入りません。アプリ内購入はありません：価値は公開ネットワーク上を移動します。',
    ],
    [
      'リスクとお住まいの国の法律',
      'LUSD の価値とネットワーク手数料は変動することがあります。ネットワーク上の送金は取り消せません。復元フレーズを失うとその口座は再開できません。高いレベルでは資金がないことがあります。Quatrivium Finance はアプリを提供し、プロトコルはネットワーク上で動きます。与信、紹介、リザーブはお住まいの国で規制されることがあります。許可された場所でのみアプリを使う責任はお客様にあります。これらの文書は情報であり、許認可、法的助言、すべての国で認められる保証ではありません。',
    ],
    [
      'サービスの限界',
      '当社は連絡先や脅しによる回収を行いません。遅延は完済までネットワーク上の評判に影響します。ネットワークの規則や法律が求める場合、プロトコルを一時停止したり申請を拒否したりできます。サポート：soporte@quatriviumcredit.app',
    ]
  ),
  de: sections(
    [
      'Daten auf diesem Telefon und im öffentlichen Netzwerk',
      'Die 24-Wort-Phrase ist der Schlüssel zu Ihrem Konto. Sie bleibt auf diesem Telefon und in Ihrer Sicherung; sie wird nicht ins Netzwerk geschrieben. PIN, Fingerabdruck und Passwort entsperren nur dieses Telefon. Adressen, Kredit, Reputation, Einladungen und Reserva-Sperren werden in ein öffentliches Netzwerk geschrieben und sind für jeden lesbar. Das Profilfoto kann auf diesem Telefon bleiben; es wird nicht an unsere Dateien gesendet.',
    ],
    [
      'Berechtigungen und Dritte',
      'Die App kann Zugriff auf die Galerie für das Profilfoto, auf Benachrichtigungen für Zahlungshinweise und auf Biometrie zum Entsperren dieses Telefons anfordern. Wenn Sie eine externe Wallet verbinden, gelten auch die Richtlinien dieses Dienstes und seiner Verbindungsschicht. Wir verkaufen Ihre Daten nicht, lesen Ihre Kontakte nicht zum Eintreiben und nutzen Ihren Standort nicht zur Kreditgenehmigung.',
    ],
    [
      'Aufbewahrung, Kinder und Ihre Rechte',
      'Lokale Daten und Benachrichtigungsprotokolle werden nur so lange gespeichert, wie das Konto sie braucht. Sie können uns bitten, Benachrichtigungen zu stoppen und Kopien außerhalb des Netzwerks zu löschen. Was im öffentlichen Netzwerk geschrieben ist, kann nicht gelöscht werden. Der Dienst ist nur für Personen ab 18 Jahren. Wir bedienen Kinder nicht wissentlich. Datenschutz: privacidad@quatriviumcredit.app',
    ],
    [
      'Änderungen dieser Richtlinie',
      'Ändert sich diese Richtlinie wesentlich, fordert die App Sie auf, die neue Version zu lesen und zu akzeptieren, bevor Sie fortfahren. Das Datum der geltenden Version wird bei der Annahme angezeigt. Version vom 3. Oktober 2026.',
    ],
    [
      'Reserva',
      'Mit Reserva können Sie LUSD für 30 Tage sperren. Der gesperrte Betrag kehrt nach Ablauf auf Ihr Konto zurück. Hat eine getrennte Rückstellung Mittel, kann für diese Tage eine geschätzte Rendite von bis zu 12 % pro Jahr hinzukommen. Diese Rendite ist nicht garantiert und kann null sein. Reserva ist keine Bankeinlage, kein Festgeld und kein Anlageprodukt. Sperren ist ab Stufe 10 möglich.',
    ],
    [
      'Gemeinschaftsfonds und Spenden',
      'LUSD, das in den Gemeinschaftsfonds gelangt, bleibt dort zum Verleihen. Ein Beitrag ist kein Produkt, das man abheben kann. Spenden sind freiwillig, gehen an die Projekt-Wallet und nicht in den Fonds. Es gibt keine Käufe in der App: Der Wert bewegt sich im öffentlichen Netzwerk.',
    ],
    [
      'Risiken und das Recht Ihres Landes',
      'Der Wert von LUSD und die Netzwerkgebühren können sich ändern. Überweisungen im Netzwerk sind nicht rückgängig zu machen. Verlieren Sie die Wiederherstellungsphrase, kann dieses Konto nicht wieder geöffnet werden. Auf einer hohen Stufe kann es keine Mittel geben. Quatrivium Finance stellt die App bereit; das Protokoll läuft im Netzwerk. Kredit, Empfehlungen und Reserva können dort reguliert sein, wo Sie leben. Sie sind dafür verantwortlich, die App nur dort zu nutzen, wo es erlaubt ist. Diese Texte sind Informationen, keine Lizenz, keine Rechtsberatung und kein Versprechen, dass der Dienst in jedem Land zugelassen ist.',
    ],
    [
      'Grenzen des Dienstes',
      'Wir treiben nicht über Ihre Kontakte oder mit Drohungen ein. Verspätung beeinflusst die Reputation im Netzwerk bis zum Ausgleich. Wir können das Protokoll pausieren oder eine Anfrage ablehnen, wenn Netzwerkregeln oder Gesetze es verlangen. Unterstützung: soporte@quatriviumcredit.app',
    ]
  ),
  ko: sections(
    [
      '이 휴대폰과 공개 네트워크의 데이터',
      '24단어 구문은 계정의 열쇠입니다. 이 휴대폰과 귀하가 만든 백업에 남으며 네트워크에는 기록되지 않습니다. PIN, 지문, 비밀번호는 이 휴대폰만 잠금 해제합니다. 지갑 주소, 신용, 평판, 초대, 리저브 잠금은 공개 네트워크에 기록되며 누구나 볼 수 있습니다. 프로필 사진은 이 휴대폰에 남을 수 있으며 우리 파일로 전송되지 않습니다.',
    ],
    [
      '권한과 제3자',
      '앱은 프로필 사진을 위해 갤러리, 결제 알림을 위해 알림, 이 휴대폰 잠금 해제를 위해 생체 인식을 요청할 수 있습니다. 외부 지갑을 연결하면 그 서비스와 연결 계층의 정책도 적용됩니다. 우리는 데이터를 판매하지 않고, 추심을 위해 연락처를 읽지 않으며, 신용 승인에 위치를 사용하지 않습니다.',
    ],
    [
      '보관, 아동 및 귀하의 권리',
      '로컬 데이터와 알림 기록은 계정에 필요한 동안만 보관합니다. 알림 중단과 네트워크 밖 사본 삭제를 요청할 수 있습니다. 공개 네트워크에 기록된 내용은 지울 수 없습니다. 서비스는 18세 이상만 이용할 수 있습니다. 아동에게 고의로 서비스를 제공하지 않습니다. 개인정보: privacidad@quatriviumcredit.app',
    ],
    [
      '이 정책의 변경',
      '정책이 중대하게 바뀌면 계속하기 전에 앱이 새 버전을 읽고 동의하도록 요청합니다. 동의 시 시행 중인 버전의 날짜가 표시됩니다. 2026년 10월 3일 버전.',
    ],
    [
      '리저브',
      '리저브는 LUSD를 30일 동안 잠글 수 있습니다. 잠긴 금액은 기간이 끝나면 계좌로 돌아옵니다. 별도 준비금에 자금이 있으면 그 기간 동안 연 최대 12%의 예상 수익률이 더해질 수 있습니다. 그 수익률은 보장되지 않으며 0일 수 있습니다. 리저브는 은행 예금, 정기 예금, 투자 상품이 아닙니다. 10단계부터 잠글 수 있습니다.',
    ],
    [
      '공동 기금과 기부',
      '공동 기금에 들어간 LUSD는 대출을 위해 남습니다. 출자는 인출할 수 있는 상품이 아닙니다. 기부는 자발적이며 프로젝트 지갑으로 가고 기금에는 들어가지 않습니다. 앱 내 구매는 없습니다: 가치는 공개 네트워크에서 이동합니다.',
    ],
    [
      '위험과 거주 국가의 법',
      'LUSD의 가치와 네트워크 수수료는 변할 수 있습니다. 네트워크 송금은 취소되지 않습니다. 복구 구문을 잃으면 그 계정은 다시 열 수 없습니다. 높은 단계에는 자금이 없을 수 있습니다. Quatrivium Finance는 앱을 제공하고 프로토콜은 네트워크에서 실행됩니다. 신용, 추천, 리저브는 거주 국가에서 규제될 수 있습니다. 허용된 곳에서만 앱을 사용할 책임은 귀하에게 있습니다. 이 문서는 정보이며 라이선스, 법률 자문, 모든 국가에서 허가된다는 약속이 아닙니다.',
    ],
    [
      '서비스의 한계',
      '우리는 연락처나 협박으로 징수하지 않습니다. 연체는 완납할 때까지 네트워크 평판에 영향을 줍니다. 네트워크 규칙이나 법이 요구하면 프로토콜을 일시 중지하거나 요청을 거절할 수 있습니다. 지원: soporte@quatriviumcredit.app',
    ]
  ),
  tr: sections(
    [
      'Bu telefondaki ve herkese açık ağdaki veriler',
      '24 kelimelik ifade hesabınızın anahtarıdır. Bu telefonda ve yaptığınız yedekte kalır; ağa yazılmaz. PIN, parmak izi ve parola yalnızca bu telefonu açar. Cüzdan adresleri, kredi, itibar, davetler ve Rezerv kilitleri herkese açık bir ağa yazılır ve okuyan herkes görebilir. Profil fotoğrafı bu telefonda kalabilir; dosyalarımıza gönderilmez.',
    ],
    [
      'İzinler ve üçüncü taraflar',
      'Uygulama profil fotoğrafı için galeriye, ödeme hatırlatmaları için bildirimlere ve bu telefonu açmak için biyometriye erişim isteyebilir. Harici bir cüzdan bağlarsanız o hizmetin ve bağlantı katmanının politikaları da geçerlidir. Verilerinizi satmayız, tahsilat için kişilerinizi okumayız ve kredi onayı için konumunuzu kullanmayız.',
    ],
    [
      'Saklama, çocuklar ve haklarınız',
      'Yerel veriler ve bildirim kayıtları yalnızca hesabın ihtiyaç duyduğu süre boyunca tutulur. Bildirimleri durdurmamızı ve ağ dışındaki kopyaları silmemizi isteyebilirsiniz. Herkese açık ağa yazılan silinemez. Hizmet yalnızca 18 yaş ve üzeri içindir. Çocuklara bilerek hizmet vermeyiz. Gizlilik: privacidad@quatriviumcredit.app',
    ],
    [
      'Bu politikanın değişiklikleri',
      'Bu politika önemli ölçüde değişirse uygulama devam etmeden önce yeni sürümü okuyup kabul etmenizi ister. Kabulde yürürlükteki sürümün tarihi gösterilir. 3 Ekim 2026 sürümü.',
    ],
    [
      'Rezerv',
      'Rezerv, LUSD’yi 30 gün kilitlemeye izin verir. Kilitlenen tutar süre sonunda hesabınıza döner. Ayrı bir karşılıkta fon varsa o günler için yıllık %12’ye kadar tahmini getiri eklenebilir. Bu getiri garanti değildir ve sıfır olabilir. Rezerv banka mevduatı, vadeli hesap veya yatırım ürünü değildir. 10. seviyeden itibaren kilitlenebilir.',
    ],
    [
      'Ortak fon ve bağışlar',
      'Ortak fona giren LUSD ödünç vermek için orada kalır. Katkı çekilebilen bir ürün değildir. Bağışlar gönüllüdür, proje cüzdanına gider ve fona girmez. Uygulama içinde satın alma yoktur: değer herkese açık ağda hareket eder.',
    ],
    [
      'Riskler ve yaşadığınız ülkenin hukuku',
      'LUSD’nin değeri ve ağ ücretleri değişebilir. Ağdaki transferler geri alınamaz. Kurtarma ifadesini kaybederseniz o hesap yeniden açılmaz. Yüksek bir seviyede fon olmayabilir. Quatrivium Finance uygulamayı sağlar; protokol ağda çalışır. Kredi, yönlendirmeler ve Rezerv yaşadığınız yerde düzenlenebilir. Uygulamayı yalnızca izin verilen yerlerde kullanmaktan siz sorumlusunuz. Bu metinler bilgidir; lisans, hukuki tavsiye veya her ülkede yetkili olduğuna dair bir söz değildir.',
    ],
    [
      'Hizmetin sınırları',
      'Kişileriniz üzerinden veya tehditle tahsilat yapmayız. Gecikme, düzeltene kadar ağdaki itibarı etkiler. Ağ kuralları veya hukuk gerektirirse protokolü duraklatabilir veya bir talebi reddedebiliriz. Destek: soporte@quatriviumcredit.app',
    ]
  ),
  vi: sections(
    [
      'Dữ liệu trên điện thoại này và trên mạng công khai',
      'Cụm 24 từ là chìa khóa tài khoản của bạn. Nó ở lại trên điện thoại này và trong bản sao lưu bạn tạo; không được ghi lên mạng. PIN, vân tay và mật khẩu chỉ mở khóa điện thoại này. Địa chỉ ví, tín dụng, uy tín, lời mời và khóa Dự trữ được ghi lên mạng công khai và ai đọc mạng đều thấy. Ảnh hồ sơ có thể ở lại điện thoại này; không gửi vào hồ sơ của chúng tôi.',
    ],
    [
      'Quyền truy cập và bên thứ ba',
      'Ứng dụng có thể xin quyền thư viện ảnh cho ảnh hồ sơ, thông báo cho nhắc nhở thanh toán và sinh trắc học để mở khóa điện thoại này. Nếu bạn liên kết ví bên ngoài, chính sách của dịch vụ đó và lớp kết nối của nó cũng áp dụng. Chúng tôi không bán dữ liệu của bạn, không đọc danh bạ để thu nợ và không dùng vị trí để duyệt tín dụng.',
    ],
    [
      'Lưu giữ, trẻ em và quyền của bạn',
      'Dữ liệu cục bộ và nhật ký thông báo chỉ được giữ khi tài khoản cần. Bạn có thể yêu cầu chúng tôi ngừng thông báo và xóa các bản sao ngoài mạng. Những gì đã ghi trên mạng công khai không thể xóa. Dịch vụ chỉ dành cho người từ 18 tuổi trở lên. Chúng tôi không cố ý phục vụ trẻ em. Quyền riêng tư: privacidad@quatriviumcredit.app',
    ],
    [
      'Thay đổi chính sách này',
      'Nếu chính sách thay đổi trọng yếu, ứng dụng sẽ yêu cầu bạn đọc và chấp nhận phiên bản mới trước khi tiếp tục. Ngày của phiên bản hiện hành hiện khi chấp nhận. Bản ngày 3 tháng 10 năm 2026.',
    ],
    [
      'Dự trữ',
      'Dự trữ cho phép khóa LUSD trong 30 ngày. Số tiền khóa trở về tài khoản khi hết kỳ. Nếu quỹ riêng có nguồn, lợi suất ước tính tối đa 12%/năm có thể được cộng cho những ngày đó. Lợi suất đó không được bảo đảm và có thể bằng không. Dự trữ không phải tiền gửi ngân hàng, không phải kỳ hạn cố định và không phải sản phẩm đầu tư. Có thể khóa từ cấp 10.',
    ],
    [
      'Quỹ chung và quyên góp',
      'LUSD vào quỹ chung ở lại để cho vay. Góp vốn không phải sản phẩm có thể rút. Quyên góp tự nguyện, vào ví dự án và không vào quỹ. Không có mua hàng trong ứng dụng: giá trị chuyển trên mạng công khai.',
    ],
    [
      'Rủi ro và luật nơi bạn sống',
      'Giá trị LUSD và phí mạng có thể thay đổi. Chuyển tiền trên mạng không thể hoàn tác. Mất cụm khôi phục thì tài khoản đó không mở lại được. Cấp cao có thể không có tiền. Quatrivium Finance cung cấp ứng dụng; giao thức chạy trên mạng. Tín dụng, giới thiệu và Dự trữ có thể bị điều tiết nơi bạn sống. Bạn chịu trách nhiệm chỉ dùng ứng dụng ở nơi được phép. Các văn bản này là thông tin, không phải giấy phép, không phải tư vấn pháp lý và không phải lời hứa dịch vụ được cấp phép ở mọi quốc gia.',
    ],
    [
      'Giới hạn dịch vụ',
      'Chúng tôi không thu qua danh bạ hay đe dọa. Trễ hạn ảnh hưởng uy tín trên mạng đến khi hoàn tất. Chúng tôi có thể tạm dừng giao thức hoặc từ chối yêu cầu nếu quy tắc mạng hoặc luật đòi hỏi. Hỗ trợ: soporte@quatriviumcredit.app',
    ]
  ),
  it: sections(
    [
      'Dati su questo telefono e sulla rete pubblica',
      'La frase di 24 parole è la chiave del conto. Resta su questo telefono e nel backup che fa; non viene scritta sulla rete. PIN, impronta e password sbloccano solo questo telefono. Indirizzi, credito, reputazione, inviti e blocchi di Riserva vengono scritti su una rete pubblica e chiunque la legga può vederli. La foto del profilo può restare su questo telefono; non viene inviata ai nostri archivi.',
    ],
    [
      'Permessi e terzi',
      'L’applicazione può chiedere accesso alla galleria per la foto del profilo, alle notifiche per gli avvisi di pagamento e alla biometria per sbloccare questo telefono. Se collega un portafoglio esterno, valgono anche le politiche di quel servizio e del relativo strato di connessione. Non vendiamo i suoi dati, non leggiamo la rubrica per riscuotere e non usiamo la posizione per approvare un credito.',
    ],
    [
      'Conservazione, minori e i suoi diritti',
      'I dati locali e il registro degli avvisi si conservano solo finché il conto ne ha bisogno. Può chiederci di interrompere gli avvisi e di cancellare le copie fuori rete. Quanto è scritto sulla rete pubblica non si cancella. Il servizio è solo per chi ha 18 anni o più. Non serviamo consapevolmente i minori. Privacy: privacidad@quatriviumcredit.app',
    ],
    [
      'Modifiche di questa informativa',
      'Se questa informativa cambia in modo rilevante, l’applicazione le chiederà di leggere e accettare la nuova versione prima di continuare. La data della versione vigente compare all’accettazione. Versione del 3 ottobre 2026.',
    ],
    [
      'Riserva',
      'Riserva consente di bloccare LUSD per 30 giorni. L’importo bloccato torna sul conto al termine del periodo. Se un fondo separato ha risorse, può aggiungersi un rendimento stimato fino al 12% annuo per quei giorni. Quel rendimento non è garantito e può essere zero. Riserva non è un deposito bancario, non è un vincolo a termine e non è un prodotto di investimento. Il blocco è disponibile dal livello 10.',
    ],
    [
      'Fondo comune e donazioni',
      'Gli LUSD che entrano nel fondo comune restano destinati a prestare. Un versamento non è un prodotto di prelievo. Donare è volontario, va al portafoglio del progetto e non entra nel fondo. Non ci sono acquisti dentro l’applicazione: il valore si muove sulla rete pubblica.',
    ],
    [
      'Rischi e la legge del suo Paese',
      'LUSD e le commissioni di rete possono cambiare valore. I trasferimenti in rete non si annullano. Se perde la frase di ripristino, quel conto non si riapre. Un livello alto può restare senza fondi. Quatrivium Finance offre l’applicazione; il protocollo gira sulla rete. Il credito, gli inviti e Riserva possono essere regolati dove vive. È responsabile di usare l’applicazione solo dove le è consentito. Questi testi informano; non sono una licenza, non sono consulenza legale e non promettono l’autorizzazione in tutti i Paesi.',
    ],
    [
      'Limiti del servizio',
      'Non riscuotiamo tramite i contatti né con minacce. Il ritardo influisce sulla reputazione in rete fino al saldo. Possiamo sospendere il protocollo o rifiutare una richiesta se le regole della rete o la legge lo impongono. Assistenza: soporte@quatriviumcredit.app',
    ]
  ),
};

export function legalExtrasFor(lang: Lang): ExtraDoc {
  return docs[lang] || docs.en;
}
