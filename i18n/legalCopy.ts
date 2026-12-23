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
      'Sus créditos, su reputación, sus invitaciones y sus bloqueos de Reserva quedan registrados en la red pública, donde son visibles.',
    ],
    [
      'Permisos',
      'La aplicación puede solicitar acceso a la galería para la foto de perfil, a las notificaciones para los avisos de pago y a la biometría (huella o rostro) para desbloquearla.',
    ]
  ),
  terms: sections(
    [
      'El crédito',
      'El sistema cuenta con mil niveles, que avanzan a medida que paga a tiempo. Puede mantener un crédito activo a la vez, y entre el pago que cierra uno y la solicitud del siguiente deben pasar 48 horas. Antes de confirmar, la aplicación le muestra el monto, el plazo y el interés. El alta de 15 LUSD se paga una sola vez.',
    ],
    [
      'Su billetera',
      'Los créditos se reciben y se pagan desde la billetera de la aplicación. Los retiros se envían a la dirección que haya vinculado.',
    ],
    [
      'Pagos y retrasos',
      'Si no paga a tiempo, a las 48 horas el crédito puede cerrarse como impagado. La deuda queda pendiente y no podrá solicitar un nuevo crédito hasta saldarla. Dispone de 30 días desde el vencimiento para pagar sin afectar su reputación. Después se descuentan 200 puntos una sola vez y, por cada día adicional sin pagar, 10 puntos por nivel.',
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
      'Your credits, reputation, invitations and Reserva locks are recorded on the public network, where they are visible.',
    ],
    [
      'Permissions',
      'The app may request access to the gallery for the profile photo, to notifications for payment alerts and to biometrics (fingerprint or face) to unlock it.',
    ]
  ),
  terms: sections(
    [
      'Credit',
      'The system has one thousand levels, which advance as you pay on time. You may keep one active credit at a time, and 48 hours must pass between the payment that closes one and requesting the next. Before confirming, the app shows the amount, term and interest. The 15 LUSD onboarding fee is paid only once.',
    ],
    [
      'Your wallet',
      'Credits are received and repaid from the app wallet. Withdrawals are sent to the address you linked.',
    ],
    [
      'Payments and delays',
      'If you do not pay on time, 48 hours later the credit may be closed as unpaid. The debt remains outstanding and you cannot request a new credit until you settle it. You have 30 days from the due date to pay without affecting your reputation. After that, 200 points are deducted once and, for each additional day unpaid, 10 points per level.',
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
      ['记录在网络上的信息', '您的信贷、声誉、邀请以及储备锁定会记录在公开网络上，并可见。'],
      [
        '权限',
        '应用可能请求访问图库以设置头像、访问通知以发送付款提醒，以及访问生物识别（指纹或面容）以解锁。',
      ]
    ),
    terms: sections(
      [
        '信贷',
        '系统设有一千个等级，按时还款即可提升。同一时间可保留一笔有效信贷，从结清一笔到申请下一笔之间需经过 48 小时。确认前，应用会显示金额、期限和利息。15 LUSD 开通费仅支付一次。',
      ],
      ['您的钱包', '信贷通过应用钱包收取和偿还。提现会发送到您已关联的地址。'],
      [
        '付款与逾期',
        '如未按时付款，48 小时后信贷可能被关闭为未付。债务仍会保留，结清前无法申请新信贷。自到期日起有 30 天可付款而不影响声誉。之后一次性扣除 200 分，此后每多欠一天，按等级每天扣 10 分。',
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
        'आपके ऋण, प्रतिष्ठा, आमंत्रण और रिज़र्व लॉक सार्वजनिक नेटवर्क पर दर्ज होते हैं, जहाँ वे दिखते हैं।',
      ],
      [
        'अनुमतियाँ',
        'ऐप प्रोफ़ाइल फ़ोटो के लिए गैलरी, भुगतान सूचनाओं के लिए नोटिफ़िकेशन और अनलॉक के लिए बायोमेट्रिक्स (फ़िंगरप्रिंट या चेहरा) माँग सकती है।',
      ]
    ),
    terms: sections(
      [
        'ऋण',
        'इसमें एक हज़ार स्तर हैं, जो समय पर भुगतान करने से बढ़ते हैं। एक समय पर एक सक्रिय ऋण रख सकते हैं, और एक ऋण बंद करने वाले भुगतान से अगले अनुरोध के बीच 48 घंटे होने चाहिए। पुष्टि से पहले ऐप राशि, अवधि और ब्याज दिखाती है। 15 LUSD का प्रवेश शुल्क एक बार ही दिया जाता है।',
      ],
      [
        'आपका बटुआ',
        'ऋण ऐप बटुए से प्राप्त और चुकाए जाते हैं। निकासी आपके जोड़े गए पते पर भेजी जाती है।',
      ],
      [
        'भुगतान और देरी',
        'समय पर भुगतान न करने पर 48 घंटे बाद ऋण अदत्त के रूप में बंद हो सकता है। कर्ज बना रहता है और उसे चुकाने तक नया ऋण नहीं माँगा जा सकता। देय तिथि से 30 दिन तक बिना प्रतिष्ठा प्रभावित किए भुगतान कर सकते हैं। उसके बाद एक बार 200 अंक घटते हैं और हर अतिरिक्त अदत्त दिन के लिए प्रति स्तर 10 अंक।',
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
        'تُسجَّل ائتماناتك وسمعتك ودعواتك وأقفال الاحتياطي على الشبكة العامة، حيث تكون مرئية.',
      ],
      [
        'الأذونات',
        'قد تطلب التطبيق الوصول إلى المعرض لصورة الملف، والإشعارات لتنبيهات الدفع، والقياسات الحيوية (بصمة أو وجه) لفتح القفل.',
      ]
    ),
    terms: sections(
      [
        'الائتمان',
        'يتضمّن النظام ألف مستوى، تتقدّم عند الدفع في الوقت. يمكنك إبقاء ائتمان واحد نشط في كل مرة، ويجب أن تمر 48 ساعة بين الدفعة التي تغلق ائتماناً وطلب التالي. قبل التأكيد تعرض التطبيق المبلغ والمدة والفائدة. تُدفع رسوم الانضمام البالغة 15 LUSD مرة واحدة.',
      ],
      [
        'محفظتك',
        'تُستلم الائتمانات وتُسدَّد من محفظة التطبيق. تُرسَل السحوبات إلى العنوان الذي ربطته.',
      ],
      [
        'المدفوعات والتأخير',
        'إذا لم تدفع في الوقت، يمكن بعد 48 ساعة إغلاق الائتمان كمتأخر. يبقى الدين قائماً ولا يمكنك طلب ائتمان جديد حتى تسدّده. لديك 30 يوماً من تاريخ الاستحقاق للدفع دون التأثير على سمعتك. بعد ذلك تُخصم 200 نقطة مرة واحدة، وعن كل يوم إضافي دون دفع 10 نقاط لكل مستوى.',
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
        'আপনার ঋণ, সুনাম, আমন্ত্রণ ও রিজার্ভ লক পাবলিক নেটওয়ার্কে নথিভুক্ত হয়, যেখানে তা দেখা যায়।',
      ],
      [
        'অনুমতি',
        'অ্যাপটি প্রোফাইল ছবির জন্য গ্যালারি, পেমেন্ট সতর্কতার জন্য নোটিফিকেশন এবং আনলকের জন্য বায়োমেট্রিক্স (ফিঙ্গারপ্রিন্ট বা মুখ) চাইতে পারে।',
      ]
    ),
    terms: sections(
      [
        'ঋণ',
        'ব্যবস্থায় এক হাজার স্তর আছে, সময়মতো পরিশোধে তা এগোয়। একসঙ্গে একটি সক্রিয় ঋণ রাখা যায়, এবং একটি বন্ধ করা পরিশোধ ও পরের আবেদনের মাঝে ৪৮ ঘণ্টা থাকতে হবে। নিশ্চিত করার আগে অ্যাপ পরিমাণ, মেয়াদ ও সুদ দেখায়। ১৫ LUSD প্রবেশ ফি একবারই দিতে হয়।',
      ],
      [
        'আপনার ওয়ালেট',
        'ঋণ অ্যাপ ওয়ালেট থেকে নেওয়া ও শোধ করা হয়। উত্তোলন আপনার সংযুক্ত ঠিকানায় পাঠানো হয়।',
      ],
      [
        'পরিশোধ ও বিলম্ব',
        'সময়মতো না দিলে ৪৮ ঘণ্টা পরে ঋণ অপরিশোধিত হিসেবে বন্ধ হতে পারে। ঋণ থাকে এবং শোধ না করা পর্যন্ত নতুন ঋণ চাওয়া যায় না। মেয়াদ থেকে ৩০ দিনের মধ্যে সুনাম অক্ষুণ্ণ রেখে দিতে পারেন। এরপর একবারে ২০০ পয়েন্ট কাটে এবং প্রতিদিন অতিরিক্ত বাকির জন্য প্রতি স্তরে ১০ পয়েন্ট।',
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
        'Os seus créditos, a sua reputação, os seus convites e os bloqueios de Reserva ficam registados na rede pública, onde são visíveis.',
      ],
      [
        'Permissões',
        'A aplicação pode pedir acesso à galeria para a foto de perfil, às notificações para os avisos de pagamento e à biometria (impressão digital ou rosto) para a desbloquear.',
      ]
    ),
    terms: sections(
      [
        'O crédito',
        'O sistema tem mil níveis, que avançam à medida que paga a tempo. Pode manter um crédito ativo de cada vez, e entre o pagamento que fecha um e o pedido do seguinte devem passar 48 horas. Antes de confirmar, a aplicação mostra o montante, o prazo e o juro. A adesão de 15 LUSD paga-se uma só vez.',
      ],
      [
        'A sua carteira',
        'Os créditos recebem-se e pagam-se a partir da carteira da aplicação. Os levantamentos são enviados para o endereço que tiver vinculado.',
      ],
      [
        'Pagamentos e atrasos',
        'Se não pagar a tempo, ao fim de 48 horas o crédito pode ser fechado como incumprido. A dívida fica pendente e não poderá pedir novo crédito até a saldar. Dispõe de 30 dias desde o vencimento para pagar sem afetar a sua reputação. Depois descontam-se 200 pontos uma só vez e, por cada dia adicional sem pagar, 10 pontos por nível.',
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
        'Ваши кредиты, репутация, приглашения и блокировки Резерва записываются в публичную сеть, где они видны.',
      ],
      [
        'Разрешения',
        'Приложение может запросить доступ к галерее для фото профиля, к уведомлениям для напоминаний о платежах и к биометрии (отпечаток или лицо) для разблокировки.',
      ]
    ),
    terms: sections(
      [
        'Кредит',
        'В системе тысяча уровней, которые растут по мере своевременных платежей. Одновременно можно иметь один активный кредит, и между платежом, закрывающим один, и заявкой на следующий должно пройти 48 часов. Перед подтверждением приложение показывает сумму, срок и процент. Вступительный взнос 15 LUSD платится один раз.',
      ],
      [
        'Ваш кошелёк',
        'Кредиты получаются и погашаются из кошелька приложения. Выводы отправляются на привязанный вами адрес.',
      ],
      [
        'Платежи и просрочки',
        'При несвоевременной оплате через 48 часов кредит может быть закрыт как неоплаченный. Долг остаётся, и до его погашения нельзя запросить новый кредит. У вас есть 30 дней с даты платежа, чтобы заплатить без влияния на репутацию. После этого один раз списываются 200 баллов, а за каждый дополнительный день просрочки — 10 баллов за уровень.',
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
        'آپ کے قرض، ساکھ، دعوتیں اور ریزرو لاک عوامی نیٹ ورک پر درج ہوتے ہیں، جہاں وہ نظر آتے ہیں۔',
      ],
      [
        'اجازتیں',
        'ایپ پروفائل تصویر کے لیے گیلری، ادائیگی کی اطلاع کے لیے نوٹیفکیشن اور کھولنے کے لیے بایومیٹرکس (فنگر پرنٹ یا چہرہ) کی اجازت مانگ سکتی ہے۔',
      ]
    ),
    terms: sections(
      [
        'قرض',
        'نظام میں ایک ہزار درجے ہیں، جو وقت پر ادائیگی سے آگے بڑھتے ہیں۔ ایک وقت میں ایک فعال قرض رکھا جا سکتا ہے، اور ایک قرض بند کرنے والی ادائیگی اور اگلی درخواست کے درمیان 48 گھنٹے ہونا ضروری ہیں۔ تصدیق سے پہلے ایپ رقم، مدت اور سود دکھاتی ہے۔ 15 LUSD کا داخلہ فیس صرف ایک بار ادا ہوتا ہے۔',
      ],
      [
        'آپ کا والیٹ',
        'قرض ایپ والیٹ سے لیا اور ادا کیا جاتا ہے۔ رقم نکالنے والی ادائیگیاں آپ کے منسلک پتے پر بھیجی جاتی ہیں۔',
      ],
      [
        'ادائیگی اور تاخیر',
        'وقت پر ادا نہ کرنے پر 48 گھنٹے بعد قرض نادہندہ کے طور پر بند ہو سکتا ہے۔ قرض برقرار رہتا ہے اور اسے چکائے بغیر نیا قرض نہیں مانگا جا سکتا۔ مقررہ تاریخ سے 30 دن تک ساکھ پر اثر ڈالے بغیر ادائیگی کر سکتے ہیں۔ اس کے بعد ایک بار 200 پوائنٹ کٹتے ہیں اور ہر اضافی نادہندہ دن کے لیے فی درجہ 10 پوائنٹ۔',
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
        'Kredit, reputasi, undangan, dan kunci Reserva Anda dicatat di jaringan publik dan dapat dilihat.',
      ],
      [
        'Izin',
        'Aplikasi dapat meminta akses ke galeri untuk foto profil, ke notifikasi untuk pengingat pembayaran, dan ke biometrik (sidik jari atau wajah) untuk membukanya.',
      ]
    ),
    terms: sections(
      [
        'Kredit',
        'Sistem memiliki seribu level yang naik saat Anda membayar tepat waktu. Anda dapat memiliki satu kredit aktif pada satu waktu, dan harus ada jeda 48 jam antara pembayaran yang menutup satu kredit dan pengajuan berikutnya. Sebelum mengonfirmasi, aplikasi menampilkan jumlah, tenor, dan bunga. Biaya masuk 15 LUSD dibayar sekali saja.',
      ],
      [
        'Dompet Anda',
        'Kredit diterima dan dibayar dari dompet aplikasi. Penarikan dikirim ke alamat yang Anda hubungkan.',
      ],
      [
        'Pembayaran dan keterlambatan',
        'Jika tidak membayar tepat waktu, setelah 48 jam kredit dapat ditutup sebagai menunggak. Utang tetap ada dan Anda tidak dapat mengajukan kredit baru sampai melunasinya. Anda punya 30 hari sejak jatuh tempo untuk membayar tanpa memengaruhi reputasi. Setelah itu 200 poin dipotong sekali dan untuk setiap hari tambahan menunggak, 10 poin per level.',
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
        'Vos crédits, votre réputation, vos invitations et vos blocages de Réserve sont inscrits sur le réseau public, où ils sont visibles.',
      ],
      [
        'Autorisations',
        'L’application peut demander l’accès à la galerie pour la photo de profil, aux notifications pour les rappels de paiement et à la biométrie (empreinte ou visage) pour la déverrouiller.',
      ]
    ),
    terms: sections(
      [
        'Le crédit',
        'Le système compte mille niveaux, qui avancent à mesure que vous payez à temps. Vous pouvez garder un crédit actif à la fois, et 48 heures doivent s’écouler entre le paiement qui en clôt un et la demande du suivant. Avant de confirmer, l’application affiche le montant, la durée et les intérêts. Les frais d’adhésion de 15 LUSD se paient une seule fois.',
      ],
      [
        'Votre portefeuille',
        'Les crédits sont reçus et remboursés depuis le portefeuille de l’application. Les retraits sont envoyés à l’adresse que vous avez associée.',
      ],
      [
        'Paiements et retards',
        'En cas de retard, 48 heures plus tard le crédit peut être clôturé comme impayé. La dette reste due et vous ne pouvez pas demander un nouveau crédit avant de l’avoir réglée. Vous disposez de 30 jours à compter de l’échéance pour payer sans affecter votre réputation. Ensuite, 200 points sont retirés une seule fois et, pour chaque jour supplémentaire impayé, 10 points par niveau.',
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
        'お客様の与信、評判、招待、リザーブのロックは公開ネットワークに記録され、閲覧できます。',
      ],
      [
        '権限',
        'アプリはプロフィール写真のためにギャラリー、支払い通知のために通知、ロック解除のために生体認証（指紋または顔）へのアクセスを求めることがあります。',
      ]
    ),
    terms: sections(
      [
        '与信',
        'システムには千のレベルがあり、期日どおりの支払いで進みます。同時に一つだけ有効な与信を保持でき、一つを閉じる支払いから次の申請まで48時間必要です。確定前にアプリが金額、期間、利息を表示します。15 LUSD の入会費は一度だけ支払います。',
      ],
      [
        'お客様のウォレット',
        '与信はアプリのウォレットで受け取り、返済します。出金は連携したアドレスに送られます。',
      ],
      [
        '支払いと遅延',
        '期日どおりに支払わない場合、48時間後に与信が未払いとして閉じられることがあります。債務は残り、完済するまで新しい与信を申請できません。満期から30日間は評判に影響させずに支払えます。その後、一度に200ポイントが差し引かれ、追加で未払いの日ごとにレベル当たり10ポイントが差し引かれます。',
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
        'Ihre Kredite, Ihre Reputation, Ihre Einladungen und Ihre Reserva-Sperren werden im öffentlichen Netzwerk gespeichert und sind dort sichtbar.',
      ],
      [
        'Berechtigungen',
        'Die App kann Zugriff auf die Galerie für das Profilfoto, auf Benachrichtigungen für Zahlungshinweise und auf Biometrie (Fingerabdruck oder Gesicht) zum Entsperren anfordern.',
      ]
    ),
    terms: sections(
      [
        'Der Kredit',
        'Das System hat tausend Stufen, die mit pünktlicher Zahlung steigen. Sie können jeweils einen aktiven Kredit halten, und zwischen der Zahlung, die einen schließt, und dem Antrag auf den nächsten müssen 48 Stunden liegen. Vor der Bestätigung zeigt die App Betrag, Laufzeit und Zinsen. Die Aufnahmegebühr von 15 LUSD wird nur einmal gezahlt.',
      ],
      [
        'Ihre Wallet',
        'Kredite werden über die App-Wallet empfangen und zurückgezahlt. Auszahlungen gehen an die von Ihnen verbundene Adresse.',
      ],
      [
        'Zahlungen und Verzögerungen',
        'Bei nicht rechtzeitiger Zahlung kann der Kredit 48 Stunden später als unbezahlt geschlossen werden. Die Schuld bleibt bestehen und Sie können keinen neuen Kredit beantragen, bis Sie sie beglichen haben. Sie haben 30 Tage ab Fälligkeit, um ohne Auswirkung auf Ihre Reputation zu zahlen. Danach werden einmalig 200 Punkte abgezogen und für jeden weiteren unbezahlten Tag 10 Punkte pro Stufe.',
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
        '귀하의 신용, 평판, 초대, 리저브 잠금은 공개 네트워크에 기록되며 누구나 볼 수 있습니다.',
      ],
      [
        '권한',
        '앱은 프로필 사진을 위해 갤러리, 결제 알림을 위해 알림, 잠금 해제를 위해 생체 인식(지문 또는 얼굴) 접근을 요청할 수 있습니다.',
      ]
    ),
    terms: sections(
      [
        '신용',
        '시스템에는 천 개의 단계가 있으며 제때 갚을수록 올라갑니다. 한 번에 하나의 활성 신용만 유지할 수 있고, 한 신용을 닫는 결제와 다음 신청 사이에는 48시간이 지나야 합니다. 확인 전에 앱이 금액, 기간, 이자를 보여줍니다. 15 LUSD 가입비는 한 번만 냅니다.',
      ],
      ['귀하의 지갑', '신용은 앱 지갑에서 받고 갚습니다. 출금은 연결한 주소로 보내집니다.'],
      [
        '결제와 연체',
        '제때 갚지 않으면 48시간 후 신용이 미납으로 닫힐 수 있습니다. 채무는 남으며 완납할 때까지 새 신용을 신청할 수 없습니다. 만기일부터 30일 동안은 평판에 영향을 주지 않고 갚을 수 있습니다. 그 후 200점이 한 번 차감되고, 추가 미납일마다 단계당 10점이 차감됩니다.',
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
        'Kredileriniz, itibarınız, davetleriniz ve Rezerv kilitleriniz herkese açık ağa kaydedilir ve orada görülebilir.',
      ],
      [
        'İzinler',
        'Uygulama profil fotoğrafı için galeriye, ödeme hatırlatmaları için bildirimlere ve kilidi açmak için biyometriye (parmak izi veya yüz) erişim isteyebilir.',
      ]
    ),
    terms: sections(
      [
        'Kredi',
        'Sistemde zamanında ödeme yaptıkça ilerleyen bin seviye vardır. Aynı anda bir etkin kredi tutabilirsiniz ve birini kapatan ödeme ile sonraki talep arasında 48 saat geçmelidir. Onaydan önce uygulama tutarı, süreyi ve faizi gösterir. 15 LUSD giriş ücreti yalnızca bir kez ödenir.',
      ],
      [
        'Cüzdanınız',
        'Krediler uygulama cüzdanından alınır ve ödenir. Çekimler bağladığınız adrese gönderilir.',
      ],
      [
        'Ödemeler ve gecikmeler',
        'Zamanında ödeme yapmazsanız 48 saat sonra kredi ödenmemiş olarak kapatılabilir. Borç kalır ve ödeyene kadar yeni kredi isteyemezsiniz. Vadeden itibaren 30 gün boyunca itibarınızı etkilemeden ödeyebilirsiniz. Sonrasında bir kez 200 puan düşülür ve ödenmeyen her ek gün için seviye başına 10 puan düşülür.',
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
        'Tín dụng, uy tín, lời mời và các lần khóa Dự trữ của bạn được ghi trên mạng công khai và có thể nhìn thấy.',
      ],
      [
        'Quyền truy cập',
        'Ứng dụng có thể xin quyền thư viện ảnh cho ảnh hồ sơ, thông báo cho nhắc nhở thanh toán và sinh trắc học (vân tay hoặc khuôn mặt) để mở khóa.',
      ]
    ),
    terms: sections(
      [
        'Tín dụng',
        'Hệ thống có một nghìn cấp, tăng khi bạn trả đúng hạn. Bạn có thể giữ một khoản tín dụng hoạt động mỗi lần, và phải 48 giờ giữa lần trả đóng một khoản và yêu cầu tiếp theo. Trước khi xác nhận, ứng dụng hiển thị số tiền, kỳ hạn và lãi. Phí vào 15 LUSD chỉ trả một lần.',
      ],
      [
        'Ví của bạn',
        'Tín dụng được nhận và trả từ ví của ứng dụng. Rút tiền được gửi đến địa chỉ bạn đã liên kết.',
      ],
      [
        'Thanh toán và chậm trễ',
        'Nếu không trả đúng hạn, sau 48 giờ khoản tín dụng có thể bị đóng là chưa thanh toán. Khoản nợ vẫn còn và bạn không thể yêu cầu tín dụng mới cho đến khi trả xong. Bạn có 30 ngày kể từ ngày đến hạn để trả mà không ảnh hưởng uy tín. Sau đó trừ một lần 200 điểm và mỗi ngày chưa trả thêm trừ 10 điểm cho mỗi cấp.',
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
        'I suoi crediti, la sua reputazione, i suoi inviti e i blocchi di Riserva vengono registrati sulla rete pubblica, dove sono visibili.',
      ],
      [
        'Permessi',
        'L’applicazione può chiedere accesso alla galleria per la foto del profilo, alle notifiche per gli avvisi di pagamento e alla biometria (impronta o volto) per sbloccarla.',
      ]
    ),
    terms: sections(
      [
        'Il credito',
        'Il sistema ha mille livelli, che avanzano man mano che paga in tempo. Può tenere un credito attivo alla volta, e tra il pagamento che ne chiude uno e la richiesta del successivo devono passare 48 ore. Prima di confermare, l’applicazione mostra importo, durata e interesse. L’adesione di 15 LUSD si paga una sola volta.',
      ],
      [
        'Il suo portafoglio',
        'I crediti si ricevono e si pagano dal portafoglio dell’applicazione. I prelievi vengono inviati all’indirizzo che ha collegato.',
      ],
      [
        'Pagamenti e ritardi',
        'Se non paga in tempo, dopo 48 ore il credito può essere chiuso come insoluto. Il debito resta e non può richiedere un nuovo credito finché non lo salda. Ha 30 giorni dalla scadenza per pagare senza incidere sulla reputazione. Dopo vengono detratti 200 punti una sola volta e, per ogni giorno aggiuntivo non pagato, 10 punti per livello.',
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
