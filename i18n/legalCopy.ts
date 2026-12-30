import type { Lang } from './languages';
import { legalExtrasFor } from './legalExtras';

export type LegalSection = {
  title: string;
  body: string;
};

export type LegalDoc = {
  privacy: LegalSection[];
  terms: LegalSection[];
};

function sections(...pairs: [string, string][]): LegalSection[] {
  return pairs.map(([title, body]) => ({ title, body }));
}

const es: LegalDoc = {
  privacy: sections(
    [
      'Qué es Quatrivium',
      'Quatrivium ofrece líneas de crédito en LUSD sobre Arbitrum One, una red pública. Las condiciones de cada crédito se ejecutan automáticamente en esa red.',
    ],
    [
      'Información registrada en la red',
      'Sus créditos, fama, referidos y sus depósitos a plazo fijo en la aplicación quedan registrados en la red pública.',
    ],
    [
      'Permisos',
      'La aplicación puede solicitar acceso a la galería para la foto de perfil, a las notificaciones para los avisos de pago y a la biometría (huella o rostro) para desbloquearla.',
    ]
  ),
  terms: sections(
    [
      'El crédito',
      'El sistema comprende mil niveles que progresan conforme usted paga puntualmente. Solo puede mantener un crédito activo a la vez y, entre el pago que cierra uno y la solicitud del siguiente, deben transcurrir 24 horas. Antes de confirmar, la aplicación le muestra el monto, el plazo y el interés. El alta de 15 LUSD se paga una sola vez.',
    ],
    [
      'Su billetera',
      'Los créditos se reciben y se pagan desde la billetera de la aplicación. Los retiros se envían a la dirección que haya vinculado.',
    ],
    [
      'Pagos y retrasos',
      'Si no paga dentro del plazo, la deuda queda vencida: no podrá solicitar un nuevo crédito hasta saldarla y ese pago no cuenta para subir de nivel. Dispone de 30 días desde el vencimiento para pagar sin afectar su reputación. Transcurrido ese plazo, el préstamo podrá darse por impagado en la contabilidad (la deuda no se borra), se retienen sus comisiones y bonos de red y se descontarán 200 puntos una sola vez y, por cada día adicional sin pago, 10 puntos por nivel.',
    ],
    [
      'Invitaciones, bonos, fondo y Reserva',
      'Puede invitar a otras personas, obtener comisiones y reclamar bonos al alcanzar hitos. Los aportes al fondo común se destinan a financiar préstamos. Reserva permite bloquear LUSD durante 30 días a partir del nivel 10, con un rendimiento estimado de hasta el 12 % anual.',
    ],
    ['Riesgos', 'El valor de LUSD y las comisiones de la red pueden variar con el tiempo.']
  ),
};

const en: LegalDoc = {
  privacy: sections(
    [
      'What Quatrivium is',
      'Quatrivium offers LUSD credit lines on Arbitrum One, a public network. The terms of each credit execute automatically on that network.',
    ],
    [
      'Information recorded on the network',
      'Your credits, fame, referrals and your fixed-term deposits in the app are recorded on the public network.',
    ],
    [
      'Permissions',
      'The app may request access to the gallery for the profile photo, to notifications for payment alerts and to biometrics (fingerprint or face) to unlock it.',
    ]
  ),
  terms: sections(
    [
      'Credit',
      'The system comprises one thousand levels that progress as you pay on time. You can keep only one active credit at a time and, between the payment that closes one and requesting the next, 24 hours must pass. Before confirming, the app shows you the amount, term and interest. The 15 LUSD fee is paid only once.',
    ],
    [
      'Your wallet',
      'Credits are received and repaid from the app wallet. Withdrawals are sent to the address you linked.',
    ],
    [
      'Payments and delays',
      'If you do not pay within the term, the debt becomes overdue: you cannot request a new credit until you settle it, and that payment does not count toward leveling up. You have 30 days from the due date to pay without affecting your reputation. After that period, the loan may be recorded as unpaid in the accounts (the debt is not erased), your network commissions and bonuses are withheld, and 200 points will be deducted once and, for each additional day unpaid, 10 points per level.',
    ],
    [
      'Invitations, bonuses, fund and Reserva',
      'You may invite others, earn commissions and claim bonuses at milestones. Contributions to the common fund are used to finance loans. Reserva allows locking LUSD for 30 days from level 10, with an estimated yield of up to 12% per year.',
    ],
    ['Risks', 'The value of LUSD and network fees may change over time.']
  ),
};

export const legalCopy: Record<Lang, LegalDoc> = {
  es,
  en,
  zh: {
    privacy: sections(
      [
        '什么是 Quatrivium',
        'Quatrivium 在 Arbitrum One 这一公开网络上提供 LUSD 信贷额度。每笔信贷的条款在该网络上自动执行。',
      ],
      ['记录在网络上的信息', '您的贷款、声望、推荐以及在应用中的定期存款都会记录在公共网络上。'],
      [
        '权限',
        '应用可能请求访问图库以设置头像、访问通知以发送付款提醒，以及访问生物识别（指纹或面容）以解锁。',
      ]
    ),
    terms: sections(
      [
        '信贷',
        '系统设有一千个等级，随着您按时付款而提升。同一时间只能保留一笔有效信贷，并且从结清一笔的付款到申请下一笔之间必须经过 24 小时。确认前，应用会向您显示金额、期限和利息。15 LUSD 开通费只支付一次。',
      ],
      ['您的钱包', '信贷通过应用钱包收取和偿还。提现会发送到您已关联的地址。'],
      [
        '付款与逾期',
        '如果您未在期限内付款，债务即告逾期：在结清之前无法申请新信贷，且该付款不计入升级。您有从到期日起 30 天的时间付款而不影响声誉。期限过后，该贷款可能在账目上记为未付（债务不会消除），您的网络佣金和奖金将被扣留，并将一次性扣除 200 分；此后每多一天未付款，按等级每天扣 10 分。',
      ],
      [
        '邀请、奖金、基金与储备',
        '您可以邀请他人、获得佣金并在达到里程碑时领取奖金。共同基金的出资用于资助贷款。储备允许从 10 级起锁定 LUSD 30 天，预计年化收益最高 12%。',
      ],
      ['风险', 'LUSD 的价值和网络手续费可能随时间变化。']
    ),
  },
  hi: {
    privacy: sections(
      [
        'Quatrivium क्या है',
        'Quatrivium सार्वजनिक नेटवर्क Arbitrum One पर LUSD में ऋण रेखाएँ देता है। हर ऋण की शर्तें उसी नेटवर्क पर अपने-आप निष्पादित होती हैं।',
      ],
      [
        'नेटवर्क पर दर्ज जानकारी',
        'आपके ऋण, प्रतिष्ठा, रेफ़रल और एप में आपकी सावधि जमा सार्वजनिक नेटवर्क पर दर्ज होती हैं।',
      ],
      [
        'अनुमतियाँ',
        'ऐप प्रोफ़ाइल फ़ोटो के लिए गैलरी, भुगतान सूचनाओं के लिए नोटिफ़िकेशन और अनलॉक के लिए बायोमेट्रिक्स (फ़िंगरप्रिंट या चेहरा) माँग सकती है।',
      ]
    ),
    terms: sections(
      [
        'ऋण',
        'सिस्टम में एक हज़ार स्तर हैं जो आपके समय पर भुगतान करने पर आगे बढ़ते हैं। एक समय में केवल एक सक्रिय ऋण रख सकते हैं और एक को बंद करने वाले भुगतान से अगले के अनुरोध के बीच 24 घंटे बीतने चाहिए। पुष्टि से पहले ऐप आपको राशि, अवधि और ब्याज दिखाती है। 15 LUSD का प्रवेश शुल्क केवल एक बार दिया जाता है।',
      ],
      [
        'आपका बटुआ',
        'ऋण ऐप बटुए से प्राप्त और चुकाए जाते हैं। निकासी आपके जोड़े गए पते पर भेजी जाती है।',
      ],
      [
        'भुगतान और देरी',
        'यदि आप अवधि के भीतर भुगतान नहीं करते, तो ऋण बकाया हो जाता है: जब तक आप उसे चुकाते नहीं, नया ऋण नहीं माँग सकते और वह भुगतान स्तर बढ़ाने में नहीं गिना जाता। आपके पास देय तिथि से 30 दिन हैं भुगतान करने के लिए बिना प्रतिष्ठा प्रभावित किए। उस अवधि के बाद, ऋण को लेखों में अदत्त दर्ज किया जा सकता है (ऋण मिटता नहीं), आपके नेटवर्क कमीशन और बोनस रोक लिए जाएँगे, और एक बार 200 अंक काटे जाएँगे तथा हर अतिरिक्त बिना भुगतान वाले दिन पर, प्रति स्तर 10 अंक।',
      ],
      [
        'आमंत्रण, बोनस, कोष और रिज़र्व',
        'आप दूसरों को आमंत्रित कर सकते हैं, कमीशन कमा सकते हैं और पड़ाव पूरे होने पर बोनस माँग सकते हैं। साझा कोष में दिए अंशदान ऋण देने के लिए उपयोग होते हैं। रिज़र्व स्तर 10 से LUSD को 30 दिन बाँधने देता है, अनुमानित प्रतिफल वार्षिक 12% तक।',
      ],
      ['जोखिम', 'LUSD का मूल्य और नेटवर्क शुल्क समय के साथ बदल सकते हैं।']
    ),
  },
  ar: {
    privacy: sections(
      [
        'ما هو Quatrivium',
        'يقدّم Quatrivium خطوط ائتمان بـ LUSD على Arbitrum One، وهي شبكة عامة. تُنفَّذ شروط كل ائتمان تلقائياً على تلك الشبكة.',
      ],
      [
        'المعلومات المسجّلة على الشبكة',
        'تُسجَّل قروضك وشهرتك وإحالاتك وودائعك لأجل محدد في التطبيق على الشبكة العامة.',
      ],
      [
        'الأذونات',
        'قد تطلب التطبيق الوصول إلى المعرض لصورة الملف، والإشعارات لتنبيهات الدفع، والقياسات الحيوية (بصمة أو وجه) لفتح القفل.',
      ]
    ),
    terms: sections(
      [
        'الائتمان',
        'يتألف النظام من ألف مستوى تتقدّم كلما دفعتم في الموعد. لا يمكنكم الاحتفاظ إلا بائتمان نشط واحد في كل مرة، وبين الدفعة التي تغلق واحداً وطلب التالي يجب أن تمرّ 24 ساعة. قبل التأكيد، يعرض لكم التطبيق المبلغ والمدة والفائدة. يُدفع تفعيل 15 LUSD مرة واحدة فقط.',
      ],
      [
        'محفظتك',
        'تُستلم الائتمانات وتُسدَّد من محفظة التطبيق. تُرسَل السحوبات إلى العنوان الذي ربطته.',
      ],
      [
        'المدفوعات والتأخير',
        'إذا لم تدفعوا داخل المهلة، يصبح الدين متأخراً: لا يمكنكم طلب ائتمان جديد حتى تسديده، ولا يُحتسب ذلك الدفع لرفع المستوى. لديكم 30 يوماً من الاستحقاق للدفع دون التأثير في سمعتكم. بعد انقضاء تلك المهلة، قد يُسجَّل القرض كغير مدفوع في الحسابات (لا يُلغى الدين)، وتُحتجز عمولاتكم ومكافآتكم من الشبكة، وتُخصم 200 نقطة مرة واحدة، وعن كل يوم إضافي دون دفع، 10 نقاط لكل مستوى.',
      ],
      [
        'الدعوات والجوائز والصندوق والاحتياطي',
        'يمكنك دعوة آخرين والحصول على عمولات والمطالبة بجوائز عند بلوغ المحطات. تُستخدم المساهمات في الصندوق المشترك لتمويل القروض. يتيح الاحتياطي قفل LUSD لمدة 30 يوماً من المستوى 10، بعائد مقدّر حتى 12% سنوياً.',
      ],
      ['المخاطر', 'قد يتغيّر سعر LUSD ورسوم الشبكة مع الوقت.']
    ),
  },
  bn: {
    privacy: sections(
      [
        'Quatrivium কী',
        'Quatrivium পাবলিক নেটওয়ার্ক Arbitrum One-এ LUSD-এ ঋণের লাইন দেয়। প্রতিটি ঋণের শর্ত সেই নেটওয়ার্কে স্বয়ংক্রিয়ভাবে কার্যকর হয়।',
      ],
      [
        'নেটওয়ার্কে নথিভুক্ত তথ্য',
        'আপনার ঋণ, খ্যাতি, রেফারেল এবং অ্যাপে আপনার নির্দিষ্ট মেয়াদের আমানত সর্বজনীন নেটওয়ার্কে লিপিবদ্ধ হয়।',
      ],
      [
        'অনুমতি',
        'অ্যাপটি প্রোফাইল ছবির জন্য গ্যালারি, পেমেন্ট সতর্কতার জন্য নোটিফিকেশন এবং আনলকের জন্য বায়োমেট্রিক্স (ফিঙ্গারপ্রিন্ট বা মুখ) চাইতে পারে।',
      ]
    ),
    terms: sections(
      [
        'ঋণ',
        'ব্যবস্থায় এক হাজার স্তর আছে যা আপনি সময়মতো পরিশোধ করলে এগোয়। একবারে কেবল একটি সক্রিয় ঋণ রাখা যায়, এবং একটিকে বন্ধ করা পরিশোধ থেকে পরের আবেদনের মধ্যে ২৪ ঘণ্টা পার হতে হবে। নিশ্চিত করার আগে অ্যাপ আপনাকে পরিমাণ, মেয়াদ ও সুদ দেখায়। ১৫ LUSD প্রবেশ ফি একবারই দেওয়া হয়।',
      ],
      [
        'আপনার ওয়ালেট',
        'ঋণ অ্যাপ ওয়ালেট থেকে নেওয়া ও শোধ করা হয়। উত্তোলন আপনার সংযুক্ত ঠিকানায় পাঠানো হয়।',
      ],
      [
        'পরিশোধ ও বিলম্ব',
        'সময়ের মধ্যে পরিশোধ না করলে, ঋণটি বকেয়া হয়ে যায়: এটি পরিশোধ না করা পর্যন্ত নতুন ঋণ চাওয়া যায় না এবং সেই পরিশোধ স্তর বাড়ানোর জন্য গণ্য হয় না। মেয়াদ থেকে আপনার ৩০ দিন আছে সুনাম অক্ষত রেখে পরিশোধের জন্য। সেই সময় পেরোলে, ঋণটি হিসাবরক্ষণে অনাদায়ী হিসেবে নথিভুক্ত হতে পারে (ঋণ মুছে যায় না), আপনার নেটওয়ার্ক কমিশন ও বোনাস আটকে রাখা হবে, এবং ২০০ পয়েন্ট একবার কাটা হবে এবং প্রতিটি অতিরিক্ত অনাদায়ী দিনে প্রতি স্তরে ১০ পয়েন্ট।',
      ],
      [
        'আমন্ত্রণ, বোনাস, তহবিল ও রিজার্ভ',
        'আপনি অন্যদের আমন্ত্রণ জানাতে, কমিশন পেতে এবং মাইলফলকে বোনাস দাবি করতে পারেন। সাধারণ তহবিলে দেওয়া অংশ ঋণ দিতে ব্যবহৃত হয়। রিজার্ভ স্তর ১০ থেকে ৩০ দিন LUSD লক করতে দেয়, আনুমানিক বার্ষিক রিটার্ন ১২% পর্যন্ত।',
      ],
      ['ঝুঁকি', 'LUSD-এর মূল্য ও নেটওয়ার্ক ফি সময়ের সঙ্গে বদলাতে পারে।']
    ),
  },
  pt: {
    privacy: sections(
      [
        'O que é a Quatrivium',
        'A Quatrivium oferece linhas de crédito em LUSD na Arbitrum One, uma rede pública. As condições de cada crédito executam-se automaticamente nessa rede.',
      ],
      [
        'Informação registada na rede',
        'Os seus créditos, fama, indicações e os seus depósitos a prazo fixo na aplicação ficam registrados na rede pública.',
      ],
      [
        'Permissões',
        'A aplicação pode pedir acesso à galeria para a foto de perfil, às notificações para os avisos de pagamento e à biometria (impressão digital ou rosto) para a desbloquear.',
      ]
    ),
    terms: sections(
      [
        'O crédito',
        'O sistema compreende mil níveis que progridem conforme paga pontualmente. Só pode manter um crédito ativo de cada vez e, entre o pagamento que fecha um e o pedido do seguinte, devem decorrer 24 horas. Antes de confirmar, a aplicação mostra-lhe o montante, o prazo e o juro. A adesão de 15 LUSD paga-se uma única vez.',
      ],
      [
        'A sua carteira',
        'Os créditos recebem-se e pagam-se a partir da carteira da aplicação. Os levantamentos são enviados para o endereço que tiver vinculado.',
      ],
      [
        'Pagamentos e atrasos',
        'Se não pagar dentro do prazo, a dívida fica vencida: não pode pedir um novo crédito até a saldar e esse pagamento não conta para subir de nível. Dispõe de 30 dias desde o vencimento para pagar sem afetar a sua reputação. Decorrido esse prazo, o empréstimo poderá ser registado como incumprido na contabilidade (a dívida não é apagada), as suas comissões e bónus de rede ficam retidos e serão descontados 200 pontos uma única vez e, por cada dia adicional sem pagamento, 10 pontos por nível.',
      ],
      [
        'Convites, bónus, fundo e Reserva',
        'Pode convidar outras pessoas, obter comissões e reclamar bónus ao atingir marcos. Os aportes ao fundo comum destinam-se a financiar empréstimos. A Reserva permite bloquear LUSD durante 30 dias a partir do nível 10, com um rendimento estimado até 12 % ao ano.',
      ],
      ['Riscos', 'O valor do LUSD e as comissões da rede podem variar com o tempo.']
    ),
  },
  ru: {
    privacy: sections(
      [
        'Что такое Quatrivium',
        'Quatrivium предоставляет кредитные линии в LUSD в сети Arbitrum One, публичной сети. Условия каждого кредита автоматически исполняются в этой сети.',
      ],
      [
        'Информация, записанная в сети',
        'Ваши кредиты, слава, рефералы и ваши срочные вклады в приложении записываются в публичной сети.',
      ],
      [
        'Разрешения',
        'Приложение может запросить доступ к галерее для фото профиля, к уведомлениям для напоминаний о платежах и к биометрии (отпечаток или лицо) для разблокировки.',
      ]
    ),
    terms: sections(
      [
        'Кредит',
        'В системе тысяча уровней, которые продвигаются по мере своевременной оплаты. Одновременно можно держать только один активный кредит, и между платежом, закрывающим один, и запросом следующего должно пройти 24 часов. Перед подтверждением приложение показывает вам сумму, срок и проценты. Вступительный взнос 15 LUSD платится один раз.',
      ],
      [
        'Ваш кошелёк',
        'Кредиты получаются и погашаются из кошелька приложения. Выводы отправляются на привязанный вами адрес.',
      ],
      [
        'Платежи и просрочки',
        'Если вы не платите в срок, долг становится просроченным: запросить новый кредит нельзя, пока вы его не погасите, и этот платёж не засчитывается для повышения уровня. У вас есть 30 дней с даты платежа, чтобы заплатить без влияния на репутацию. По истечении этого срока кредит может быть учтён как неоплаченный (долг не аннулируется), ваши сетевые комиссии и бонусы удерживаются, а один раз списываются 200 баллов и, за каждый дополнительный день без оплаты, 10 баллов за уровень.',
      ],
      [
        'Приглашения, бонусы, фонд и Резерв',
        'Вы можете приглашать других, получать комиссии и забирать бонусы на этапах. Взносы в общий фонд идут на финансирование займов. Резерв позволяет блокировать LUSD на 30 дней начиная с уровня 10, с расчётной доходностью до 12 % годовых.',
      ],
      ['Риски', 'Стоимость LUSD и комиссии сети могут меняться со временем.']
    ),
  },
  ur: {
    privacy: sections(
      [
        'Quatrivium کیا ہے',
        'Quatrivium عوامی نیٹ ورک Arbitrum One پر LUSD میں قرض کی لائنیں دیتا ہے۔ ہر قرض کی شرائط اسی نیٹ ورک پر خودکار طور پر نافذ ہوتی ہیں۔',
      ],
      [
        'نیٹ ورک پر درج معلومات',
        'آپ کے قرضے، شہرت، حوالہ جات اور ایپ میں آپ کی مدتی جمع رقوم عوامی نیٹ ورک پر درج ہوتی ہیں۔',
      ],
      [
        'اجازتیں',
        'ایپ پروفائل تصویر کے لیے گیلری، ادائیگی کی اطلاع کے لیے نوٹیفکیشن اور کھولنے کے لیے بایومیٹرکس (فنگر پرنٹ یا چہرہ) کی اجازت مانگ سکتی ہے۔',
      ]
    ),
    terms: sections(
      [
        'قرض',
        'نظام میں ایک ہزار درجے ہیں جو آپ کے وقت پر ادائیگی کرنے کے ساتھ آگے بڑھتے ہیں۔ ایک وقت میں صرف ایک فعال قرض رکھ سکتے ہیں اور ایک کو بند کرنے والی ادائیگی سے اگلے کی درخواست کے درمیان 24 گھنٹے گزرنے چاہیے۔ تصدیق سے پہلے ایپ آپ کو رقم، مدت اور سود دکھاتی ہے۔ 15 LUSD کا داخلہ صرف ایک بار ادا کیا جاتا ہے۔',
      ],
      [
        'آپ کا والیٹ',
        'قرض ایپ والیٹ سے لیا اور ادا کیا جاتا ہے۔ رقم نکالنے والی ادائیگیاں آپ کے منسلک پتے پر بھیجی جاتی ہیں۔',
      ],
      [
        'ادائیگی اور تاخیر',
        'اگر آپ مدت کے اندر ادائیگی نہ کریں تو قرض نادہندہ ہو جاتا ہے: جب تک اسے ادا نہ کریں نیا قرض نہیں مانگ سکتے اور وہ ادائیگی درجہ بڑھانے میں شمار نہیں ہوتی۔ تاریخِ ادائیگی سے آپ کے پاس 30 دن ہیں کہ شہرت متاثر کیے بغیر ادا کریں۔ اس مدت کے بعد قرضہ کھاتوں میں نادہندہ درج ہو سکتا ہے (قرض ختم نہیں ہوتا)، آپ کے نیٹ ورک کمیشن اور بونس روک لیے جائیں گے اور ایک بار 200 پوائنٹس کاٹے جائیں گے اور ہر اضافی بغیر ادائیگی والے دن پر فی درجہ 10 پوائنٹس۔',
      ],
      [
        'دعوتیں، بونس، فنڈ اور ریزرو',
        'آپ دوسروں کو مدعو کر سکتے ہیں، کمیشن کما سکتے ہیں اور سنگ میل پورے کرنے پر بونس لے سکتے ہیں۔ مشترکہ فنڈ میں دی گئی رقم قرض دینے کے لیے استعمال ہوتی ہے۔ ریزرو درجہ 10 سے 30 دن کے لیے LUSD بلاک کرتا ہے، تخمینی سالانہ منافع 12% تک۔',
      ],
      ['خطرات', 'LUSD کی قیمت اور نیٹ ورک فیس وقت کے ساتھ بدل سکتی ہے۔']
    ),
  },
  id: {
    privacy: sections(
      [
        'Apa itu Quatrivium',
        'Quatrivium menawarkan garis kredit dalam LUSD di Arbitrum One, jaringan publik. Ketentuan setiap kredit dijalankan otomatis di jaringan itu.',
      ],
      [
        'Informasi yang dicatat di jaringan',
        'Kredit, ketenaran, referensi, dan setoran berjangka tetap Anda di aplikasi tercatat di jaringan publik.',
      ],
      [
        'Izin',
        'Aplikasi dapat meminta akses ke galeri untuk foto profil, ke notifikasi untuk pengingat pembayaran, dan ke biometrik (sidik jari atau wajah) untuk membukanya.',
      ]
    ),
    terms: sections(
      [
        'Kredit',
        'Sistem terdiri dari seribu tingkat yang maju saat Anda membayar tepat waktu. Anda hanya dapat memegang satu kredit aktif pada satu waktu dan, antara pembayaran yang menutup satu dan pengajuan berikutnya, harus berlalu 24 jam. Sebelum mengonfirmasi, aplikasi menampilkan jumlah, jangka waktu, dan bunga. Biaya aktivasi 15 LUSD dibayar satu kali.',
      ],
      [
        'Dompet Anda',
        'Kredit diterima dan dibayar dari dompet aplikasi. Penarikan dikirim ke alamat yang Anda hubungkan.',
      ],
      [
        'Pembayaran dan keterlambatan',
        'Jika Anda tidak membayar dalam jangka waktu, utang menjadi jatuh tempo: Anda tidak dapat mengajukan kredit baru sampai melunasinya dan pembayaran itu tidak dihitung untuk menaikkan tingkat. Anda memiliki 30 hari sejak jatuh tempo untuk membayar tanpa memengaruhi reputasi. Setelah periode itu, pinjaman dapat dicatat sebagai tidak terbayar dalam pembukuan (utang tidak dihapus), komisi dan bonus jaringan Anda ditahan, dan 200 poin dipotong satu kali serta, untuk setiap hari tambahan tanpa pembayaran, 10 poin per tingkat.',
      ],
      [
        'Undangan, bonus, dana, dan Reserva',
        'Anda dapat mengundang orang lain, mendapat komisi, dan mengklaim bonus saat mencapai tonggak. Setoran ke dana bersama dipakai untuk membiayai pinjaman. Reserva memungkinkan penguncian LUSD selama 30 hari mulai level 10, dengan perkiraan imbal hasil hingga 12% per tahun.',
      ],
      ['Risiko', 'Nilai LUSD dan biaya jaringan dapat berubah dari waktu ke waktu.']
    ),
  },
  fr: {
    privacy: sections(
      [
        'Ce qu’est Quatrivium',
        'Quatrivium propose des lignes de crédit en LUSD sur Arbitrum One, un réseau public. Les conditions de chaque crédit s’exécutent automatiquement sur ce réseau.',
      ],
      [
        'Informations inscrites sur le réseau',
        "Vos crédits, votre renommée, vos parrainages et vos dépôts à terme fixe dans l'application sont inscrits sur le réseau public.",
      ],
      [
        'Autorisations',
        'L’application peut demander l’accès à la galerie pour la photo de profil, aux notifications pour les rappels de paiement et à la biométrie (empreinte ou visage) pour la déverrouiller.',
      ]
    ),
    terms: sections(
      [
        'Le crédit',
        'Le système comprend mille niveaux qui progressent au fur et à mesure que vous payez ponctuellement. Vous ne pouvez tenir qu’un seul crédit actif à la fois et, entre le paiement qui en clôt un et la demande du suivant, 24 heures doivent s’écouler. Avant de confirmer, l’application vous montre le montant, le délai et l’intérêt. L’activation de 15 LUSD se paie une seule fois.',
      ],
      [
        'Votre portefeuille',
        'Les crédits sont reçus et remboursés depuis le portefeuille de l’application. Les retraits sont envoyés à l’adresse que vous avez associée.',
      ],
      [
        'Paiements et retards',
        'Si vous ne payez pas dans le délai, la dette devient échue : vous ne pourrez pas demander un nouveau crédit avant de l’avoir soldée et ce paiement ne compte pas pour monter de niveau. Vous disposez de 30 jours à compter de l’échéance pour payer sans affecter votre réputation. Passé ce délai, le prêt pourra être enregistré comme impayé en comptabilité (la dette n’est pas effacée), vos commissions et bonus de réseau sont retenus et 200 points seront déduits une seule fois et, pour chaque jour supplémentaire sans paiement, 10 points par niveau.',
      ],
      [
        'Invitations, bonus, fonds et Réserve',
        'Vous pouvez inviter d’autres personnes, obtenir des commissions et réclamer des bonus aux étapes. Les apports au fonds commun servent à financer des prêts. La Réserve permet de bloquer des LUSD pendant 30 jours à partir du niveau 10, avec un rendement estimé jusqu’à 12 % par an.',
      ],
      ['Risques', 'La valeur du LUSD et les frais du réseau peuvent varier avec le temps.']
    ),
  },
  ja: {
    privacy: sections(
      [
        'Quatrivium とは',
        'Quatrivium は公開ネットワーク Arbitrum One 上で LUSD の与信枠を提供します。各与信の条件はそのネットワーク上で自動的に実行されます。',
      ],
      [
        'ネットワークに記録される情報',
        'お客様のローン、名声、紹介、およびアプリ内の定期預金は公開ネットワークに記録されます。',
      ],
      [
        '権限',
        'アプリはプロフィール写真のためにギャラリー、支払い通知のために通知、ロック解除のために生体認証（指紋または顔）へのアクセスを求めることがあります。',
      ]
    ),
    terms: sections(
      [
        '与信',
        'システムは千の等級からなり、お客さまが期限どおりに支払うにつれて進みます。同時に保持できる有効な与信は 1 つだけで、1 つを閉じる支払いから次の申し込みまでの間に 24 時間が経過する必要があります。確認の前に、アプリは金額、期間、利息を表示します。15 LUSD の有効化は一度だけ支払います。',
      ],
      [
        'お客様のウォレット',
        '与信はアプリのウォレットで受け取り、返済します。出金は連携したアドレスに送られます。',
      ],
      [
        '支払いと遅延',
        '期限内に支払わない場合、負債は期限超過となります。完済するまで新しい与信を申し込めず、その支払いはレベルアップに算入されません。満期から 30 日間は評判に影響させずに支払えます。その期間を過ぎると、貸付は会計上未払いとして記録されることがあり（負債は消えません）、ネットワークの手数料とボーナスは保留され、200 点が一度だけ差し引かれ、未払いの追加 1 日ごとに等級ごと 10 点が差し引かれます。',
      ],
      [
        '招待、ボーナス、ファンド、リザーブ',
        '他の人を招待し、手数料を得て、節目でボーナスを請求できます。共通ファンドへの拠出は貸付資金に充てられます。リザーブはレベル10から LUSD を30日間ロックでき、推定年率最高12%です。',
      ],
      ['リスク', 'LUSD の価値とネットワーク手数料は時間とともに変動することがあります。']
    ),
  },
  de: {
    privacy: sections(
      [
        'Was Quatrivium ist',
        'Quatrivium bietet LUSD-Kreditlinien auf Arbitrum One, einem öffentlichen Netzwerk. Die Bedingungen jedes Kredits werden automatisch in diesem Netzwerk ausgeführt.',
      ],
      [
        'Im Netzwerk gespeicherte Informationen',
        'Ihre Kredite, Ihr Ruhm, Ihre Empfehlungen und Ihre Festgeldanlagen in der App werden im öffentlichen Netzwerk festgehalten.',
      ],
      [
        'Berechtigungen',
        'Die App kann Zugriff auf die Galerie für das Profilfoto, auf Benachrichtigungen für Zahlungshinweise und auf Biometrie (Fingerabdruck oder Gesicht) zum Entsperren anfordern.',
      ]
    ),
    terms: sections(
      [
        'Der Kredit',
        'Das System umfasst tausend Stufen, die fortschreiten, während Sie pünktlich zahlen. Sie können nur einen aktiven Kredit gleichzeitig halten, und zwischen der Zahlung, die einen schließt, und dem Antrag auf den nächsten müssen 24 Stunden vergehen. Vor der Bestätigung zeigt Ihnen die App Betrag, Laufzeit und Zinsen. Die Aufnahme von 15 LUSD wird nur einmal gezahlt.',
      ],
      [
        'Ihre Wallet',
        'Kredite werden über die App-Wallet empfangen und zurückgezahlt. Auszahlungen gehen an die von Ihnen verbundene Adresse.',
      ],
      [
        'Zahlungen und Verzögerungen',
        'Wenn Sie nicht innerhalb der Frist zahlen, wird die Schuld fällig: Sie können keinen neuen Kredit beantragen, bis Sie sie beglichen haben, und diese Zahlung zählt nicht für den Stufenaufstieg. Sie haben 30 Tage ab Fälligkeit, um ohne Auswirkung auf Ihren Ruf zu zahlen. Nach Ablauf dieser Frist kann der Kredit in der Buchhaltung als unbezahlt verbucht werden (die Schuld wird nicht gelöscht), Ihre Netzwerkprovisionen und -boni werden einbehalten und einmalig 200 Punkte abgezogen sowie für jeden weiteren Tag ohne Zahlung 10 Punkte je Stufe.',
      ],
      [
        'Einladungen, Boni, Fonds und Reserva',
        'Sie können andere einladen, Provisionen verdienen und Boni bei Meilensteinen beanspruchen. Beiträge zum Gemeinschaftsfonds finanzieren Darlehen. Mit Reserva können Sie ab Stufe 10 LUSD für 30 Tage sperren, mit einer geschätzten Rendite von bis zu 12 % pro Jahr.',
      ],
      ['Risiken', 'Der Wert von LUSD und die Netzwerkgebühren können sich mit der Zeit ändern.']
    ),
  },
  ko: {
    privacy: sections(
      [
        'Quatrivium이란',
        'Quatrivium은 공개 네트워크인 Arbitrum One에서 LUSD 신용 한도를 제공합니다. 각 신용의 조건은 그 네트워크에서 자동으로 실행됩니다.',
      ],
      [
        '네트워크에 기록되는 정보',
        '귀하의 대출, 명성, 추천, 그리고 앱 안의 정기 예치는 공개 네트워크에 기록됩니다.',
      ],
      [
        '권한',
        '앱은 프로필 사진을 위해 갤러리, 결제 알림을 위해 알림, 잠금 해제를 위해 생체 인식(지문 또는 얼굴) 접근을 요청할 수 있습니다.',
      ]
    ),
    terms: sections(
      [
        '신용',
        '시스템은 천 개의 등급으로 이루어지며 회원님이 제때 지불함에 따라 진행됩니다. 한 번에 하나의 활성 신용만 유지할 수 있고, 하나를 닫는 지불과 다음 신청 사이에는 24시간이 지나야 합니다. 확인 전에 앱은 금액, 기간, 이자를 보여 줍니다. 15 LUSD 활성화는 한 번만 지불합니다.',
      ],
      ['귀하의 지갑', '신용은 앱 지갑에서 받고 갚습니다. 출금은 연결한 주소로 보내집니다.'],
      [
        '결제와 연체',
        '기한 안에 지불하지 않으면 채무는 연체 상태가 됩니다: 갚을 때까지 새 신용을 신청할 수 없으며 그 지불은 등급 상승에 산입되지 않습니다. 만기부터 30일 동안은 평판에 영향을 주지 않고 지불할 수 있습니다. 그 기간이 지나면 대출은 회계상 미지급으로 기록될 수 있으며(채무는 지워지지 않습니다), 네트워크 수수료와 보너스는 보류되고 200점이 한 번 차감되며, 지불하지 않은 추가 하루마다 등급당 10점이 차감됩니다.',
      ],
      [
        '초대, 보너스, 기금, 리저브',
        '다른 사람을 초대하고 수수료를 받으며 이정표에서 보너스를 청구할 수 있습니다. 공동 기금에 넣은 돈은 대출 자금으로 쓰입니다. 리저브는 10단계부터 LUSD를 30일 잠글 수 있으며 예상 연 수익률은 최대 12%입니다.',
      ],
      ['위험', 'LUSD의 가치와 네트워크 수수료는 시간이 지나며 변할 수 있습니다.']
    ),
  },
  tr: {
    privacy: sections(
      [
        'Quatrivium nedir',
        'Quatrivium, herkese açık bir ağ olan Arbitrum One üzerinde LUSD kredi limitleri sunar. Her kredinin koşulları o ağda otomatik olarak yürütülür.',
      ],
      [
        'Ağda kayıtlı bilgiler',
        'Kredileriniz, şöhretiniz, davetleriniz ve uygulamadaki vadeli mevduatlarınız genel ağda kaydedilir.',
      ],
      [
        'İzinler',
        'Uygulama profil fotoğrafı için galeriye, ödeme hatırlatmaları için bildirimlere ve kilidi açmak için biyometriye (parmak izi veya yüz) erişim isteyebilir.',
      ]
    ),
    terms: sections(
      [
        'Kredi',
        'Sistem, zamanında ödedikçe ilerleyen bin düzeyden oluşur. Aynı anda yalnızca bir etkin kredi tutabilirsiniz ve birini kapatan ödemeden sonrakinin talebine kadar 24 saat geçmelidir. Onaylamadan önce uygulama size tutarı, süreyi ve faizi gösterir. 15 LUSD giriş ücreti yalnızca bir kez ödenir.',
      ],
      [
        'Cüzdanınız',
        'Krediler uygulama cüzdanından alınır ve ödenir. Çekimler bağladığınız adrese gönderilir.',
      ],
      [
        'Ödemeler ve gecikmeler',
        'Süre içinde ödeme yapmazsanız borç vadesi geçmiş olur: ödenene kadar yeni kredi talep edemezsiniz ve o ödeme seviye atlamaya sayılmaz. Vadeden itibaren itibarınızı etkilemeden ödeme yapmak için 30 gününüz vardır. Bu süre geçtikten sonra kredi muhasebede ödenmemiş olarak kaydedilebilir (borç silinmez), ağ komisyonlarınız ve bonuslarınız tutulur, 200 puan bir kez düşülür ve ödenmeyen her ek gün için düzey başına 10 puan düşülür.',
      ],
      [
        'Davetler, bonuslar, fon ve Rezerv',
        'Başkalarını davet edebilir, komisyon kazanabilir ve dönüm noktalarında bonus talep edebilirsiniz. Ortak fona yapılan katkılar kredi vermeyi finanse eder. Rezerv, 10. seviyeden itibaren LUSD’yi 30 gün kilitlemeye izin verir; tahmini yıllık getiri %12’ye kadar.',
      ],
      ['Riskler', 'LUSD’nin değeri ve ağ ücretleri zamanla değişebilir.']
    ),
  },
  vi: {
    privacy: sections(
      [
        'Quatrivium là gì',
        'Quatrivium cung cấp hạn mức tín dụng bằng LUSD trên Arbitrum One, một mạng công khai. Điều khoản của mỗi khoản tín dụng được thực thi tự động trên mạng đó.',
      ],
      [
        'Thông tin ghi trên mạng',
        'Các khoản vay, danh tiếng, giới thiệu và các khoản tiền gửi kỳ hạn cố định của bạn trong ứng dụng được ghi trên mạng công khai.',
      ],
      [
        'Quyền truy cập',
        'Ứng dụng có thể xin quyền thư viện ảnh cho ảnh hồ sơ, thông báo cho nhắc nhở thanh toán và sinh trắc học (vân tay hoặc khuôn mặt) để mở khóa.',
      ]
    ),
    terms: sections(
      [
        'Tín dụng',
        'Hệ thống gồm một nghìn cấp tiến triển khi quý vị thanh toán đúng hạn. Quý vị chỉ có thể giữ một khoản tín dụng đang hoạt động mỗi lúc và, giữa lần thanh toán đóng một khoản và yêu cầu khoản tiếp theo, phải trôi qua 24 giờ. Trước khi xác nhận, ứng dụng hiển thị cho quý vị số tiền, thời hạn và lãi. Phí vào 15 LUSD chỉ được trả một lần.',
      ],
      [
        'Ví của bạn',
        'Tín dụng được nhận và trả từ ví của ứng dụng. Rút tiền được gửi đến địa chỉ bạn đã liên kết.',
      ],
      [
        'Thanh toán và chậm trễ',
        'Nếu quý vị không thanh toán trong thời hạn, khoản nợ trở thành quá hạn: quý vị không thể yêu cầu tín dụng mới cho đến khi trả xong và khoản thanh toán đó không được tính để lên cấp. Quý vị có 30 ngày kể từ ngày đến hạn để thanh toán mà không ảnh hưởng uy tín. Sau thời hạn đó, khoản vay có thể được ghi nhận là chưa thanh toán trong sổ sách (khoản nợ không bị xóa), hoa hồng và thưởng mạng của quý vị bị giữ lại, 200 điểm bị trừ một lần và, cho mỗi ngày chưa thanh toán thêm, 10 điểm mỗi cấp.',
      ],
      [
        'Lời mời, thưởng, quỹ và Dự trữ',
        'Bạn có thể mời người khác, nhận hoa hồng và nhận thưởng khi đạt mốc. Phần góp vào quỹ chung dùng để cho vay. Dự trữ cho phép khóa LUSD 30 ngày từ cấp 10, lợi suất ước tính đến 12%/năm.',
      ],
      ['Rủi ro', 'Giá trị LUSD và phí mạng có thể thay đổi theo thời gian.']
    ),
  },
  it: {
    privacy: sections(
      [
        'Cos’è Quatrivium',
        'Quatrivium offre linee di credito in LUSD su Arbitrum One, una rete pubblica. Le condizioni di ogni credito si eseguono automaticamente su quella rete.',
      ],
      [
        'Informazioni registrate sulla rete',
        "I Suoi crediti, fama, referral e i Suoi depositi a termine fisso nell'applicazione restano registrati sulla rete pubblica.",
      ],
      [
        'Permessi',
        'L’applicazione può chiedere accesso alla galleria per la foto del profilo, alle notifiche per gli avvisi di pagamento e alla biometria (impronta o volto) per sbloccarla.',
      ]
    ),
    terms: sections(
      [
        'Il credito',
        'Il sistema comprende mille livelli che avanzano man mano che paga puntualmente. Può tenere un solo credito attivo alla volta e, tra il pagamento che ne chiude uno e la richiesta del successivo, devono trascorrere 24 ore. Prima di confermare, l’applicazione le mostra importo, durata e interesse. L’attivazione di 15 LUSD si paga una sola volta.',
      ],
      [
        'Il suo portafoglio',
        'I crediti si ricevono e si pagano dal portafoglio dell’applicazione. I prelievi vengono inviati all’indirizzo che ha collegato.',
      ],
      [
        'Pagamenti e ritardi',
        'Se non paga entro il termine, il debito diventa scaduto: non può richiedere un nuovo credito finché non lo salda e quel pagamento non conta per salire di livello. Ha 30 giorni dalla scadenza per pagare senza incidere sulla reputazione. Trascorso quel termine, il prestito potrà essere registrato come insoluto in contabilità (il debito non viene cancellato), le sue commissioni e i bonus di rete vengono trattenuti e verranno detratti 200 punti una sola volta e, per ogni giorno aggiuntivo senza pagamento, 10 punti per livello.',
      ],
      [
        'Inviti, bonus, fondo e Riserva',
        'Può invitare altre persone, ottenere commissioni e richiedere bonus al raggiungimento delle tappe. I versamenti al fondo comune servono a finanziare prestiti. La Riserva permette di bloccare LUSD per 30 giorni dal livello 10, con un rendimento stimato fino al 12 % annuo.',
      ],
      ['Rischi', 'Il valore di LUSD e le commissioni di rete possono variare nel tempo.']
    ),
  },
};

export function legalDocsFor(lang: Lang): LegalDoc {
  const base = legalCopy[lang] || legalCopy.es;
  const extra = legalExtrasFor(lang);
  return {
    privacy: [...base.privacy, ...extra.privacy],
    terms: [...base.terms, ...extra.terms],
  };
}
